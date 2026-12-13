import os
from urllib.parse import urlparse, urlunparse

import pytest


def load_test_environment() -> None:
    from dotenv import load_dotenv

    load_dotenv()
    database_url = os.environ.get("DATABASE_URL")
    if database_url is None:
        raise RuntimeError(
            "DATABASE_URL is not configured; copy .env.example to .env and provide local PostgreSQL credentials"
        )
    parsed = urlparse(database_url)
    derived_test_url = urlunparse(parsed._replace(path="/ticket_booking_test"))
    os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", derived_test_url)
    os.environ.setdefault("SECRET_KEY", "test-only-secret-key-0123456789abcdef0123456789")
    os.environ.setdefault("ALGORITHM", "HS256")
    os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
    os.environ.setdefault("CORS_ORIGINS", "http://localhost:5173")
    os.environ["RATE_LIMIT_REQUESTS"] = "100000"
    os.environ["RATE_LIMIT_WINDOW_SECONDS"] = "60"


load_test_environment()

import asyncio
import uuid
from datetime import datetime, timedelta, timezone

import asyncpg
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, update
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.database import (
    get_session,
    migrate_event_catalog,
    migrate_user_terms,
    prepare_database,
)
from app.core.rate_limit import RateLimiter
from app.main import app
from app.models import Booking, Event, ManagerApplication, User, UserRole, WishlistItem
from tests.helpers import login_token, register_user


def admin_dsn_and_test_db_name() -> tuple[str, str]:
    url = os.environ["DATABASE_URL"].replace("+asyncpg", "")
    parsed = urlparse(url)
    admin_url = urlunparse(parsed._replace(path="/postgres"))
    return admin_url, parsed.path.lstrip("/")


@pytest.fixture(scope="session", autouse=True)
def create_test_database():
    admin_url, database_name = admin_dsn_and_test_db_name()

    async def ensure_database() -> None:
        connection = await asyncpg.connect(admin_url)
        try:
            exists = await connection.fetchval(
                "SELECT 1 FROM pg_database WHERE datname = $1", database_name
            )
            if not exists:
                await connection.execute(f'CREATE DATABASE "{database_name}"')
        finally:
            await connection.close()

    asyncio.run(ensure_database())


@pytest_asyncio.fixture
async def engine():
    test_engine = create_async_engine(os.environ["DATABASE_URL"])
    await prepare_database(test_engine)
    await migrate_event_catalog(test_engine)
    await migrate_user_terms(test_engine)
    yield test_engine
    await test_engine.dispose()


@pytest_asyncio.fixture
async def session_factory(engine):
    return async_sessionmaker(engine, expire_on_commit=False)


@pytest_asyncio.fixture(autouse=True)
async def clean_tables(session_factory):
    async with session_factory() as session:
        await session.execute(delete(WishlistItem))
        await session.execute(delete(ManagerApplication))
        await session.execute(delete(Booking))
        await session.execute(delete(Event))
        await session.execute(delete(User))
        await session.commit()


@pytest_asyncio.fixture
async def client(session_factory):
    async def override_get_session():
        async with session_factory() as session:
            yield session

    app.state.rate_limiter = RateLimiter(100000, 60)
    app.dependency_overrides[get_session] = override_get_session
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def strong_password() -> str:
    return "Sup3rSecret!"


@pytest_asyncio.fixture
async def user_credentials(client, strong_password):
    credentials = {
        "email": f"user-{uuid.uuid4().hex[:10]}@example.com",
        "password": strong_password,
    }
    response = await register_user(client, credentials["email"], credentials["password"])
    assert response.status_code == 201, response.text
    return credentials


@pytest_asyncio.fixture
async def user_token(client, user_credentials):
    return await login_token(client, user_credentials["email"], user_credentials["password"])


@pytest_asyncio.fixture
async def admin_credentials(client, session_factory, strong_password):
    credentials = {
        "email": f"admin-{uuid.uuid4().hex[:10]}@example.com",
        "password": strong_password,
    }
    response = await register_user(client, credentials["email"], credentials["password"])
    assert response.status_code == 201, response.text
    async with session_factory() as session:
        await session.execute(
            update(User).where(User.email == credentials["email"]).values(role=UserRole.admin)
        )
        await session.commit()
    return credentials


@pytest_asyncio.fixture
async def admin_token(client, admin_credentials):
    return await login_token(client, admin_credentials["email"], admin_credentials["password"])


@pytest.fixture
def event_payload():
    def build(**overrides):
        payload = {
            "event_code": f"EVT-{uuid.uuid4().hex[:8].upper()}",
            "name": "Midnight Symphony",
            "venue": "Velvet Hall",
            "category": "concert",
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "ticket_price": "49.99",
            "seats_available": 100,
        }
        payload.update(overrides)
        return payload

    return build


@pytest_asyncio.fixture
async def created_event(client, admin_token, event_payload):
    from tests.helpers import create_event

    return await create_event(client, admin_token, event_payload())
