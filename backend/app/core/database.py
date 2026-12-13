from collections.abc import AsyncIterator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


_engine: AsyncEngine | None = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def get_engine() -> AsyncEngine:
    global _engine
    if _engine is None:
        _engine = create_async_engine(
            get_settings().database_url,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
        )
    return _engine


def get_session_factory() -> async_sessionmaker[AsyncSession]:
    global _session_factory
    if _session_factory is None:
        _session_factory = async_sessionmaker(get_engine(), class_=AsyncSession, expire_on_commit=False)
    return _session_factory


async def get_session() -> AsyncIterator[AsyncSession]:
    session_factory = get_session_factory()
    async with session_factory() as session:
        yield session


async def prepare_database(engine: AsyncEngine) -> None:
    from app.models import Base

    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
                        ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'manager';
                    END IF;
                END;
                $$;
                """
            )
        )
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                ALTER TABLE events
                ADD COLUMN IF NOT EXISTS created_by_id INTEGER
                REFERENCES users(id) ON DELETE SET NULL
                """
            )
        )


async def migrate_event_catalog(engine: AsyncEngine) -> None:
    category_values = ("comedy", "workshop", "festival")
    async with engine.begin() as connection:
        for category in category_values:
            await connection.execute(
                text(
                    f"ALTER TYPE event_category ADD VALUE IF NOT EXISTS '{category}'"
                )
            )
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                ALTER TABLE events
                    ADD COLUMN IF NOT EXISTS image_url VARCHAR(2048),
                    ADD COLUMN IF NOT EXISTS performer VARCHAR(100),
                    ADD COLUMN IF NOT EXISTS description TEXT
                """
            )
        )


async def migrate_user_terms(engine: AsyncEngine) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                ALTER TABLE users
                    ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
                    ADD COLUMN IF NOT EXISTS terms_version VARCHAR(32)
                """
            )
        )
