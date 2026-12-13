import secrets
from datetime import datetime, timezone

from google.auth.transport.requests import Request
from google.oauth2 import id_token
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.core.errors import AppError, ConflictError, NotFoundError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.core.terms import TERMS_VERSION
from app.models.manager_application import ManagerApplication
from app.models.user import User, UserRole
from app.repositories import user_repository
from app.schemas.auth import GoogleLoginRequest, LoginRequest, RegisterRequest, TokenResponse


def normalize_email(email: str) -> str:
    return email.strip().lower()


def _record_terms_acceptance(user: User) -> None:
    if user.terms_accepted_at is None:
        user.terms_accepted_at = datetime.now(timezone.utc)
        user.terms_version = TERMS_VERSION


async def register(session: AsyncSession, data: RegisterRequest) -> tuple[User, bool]:
    email = normalize_email(data.email)
    existing = await user_repository.get_by_email(session, email)
    if existing is not None:
        raise ConflictError("Email is already registered")
    user = User(
        email=email,
        password_hash=hash_password(data.password),
        terms_accepted_at=datetime.now(timezone.utc),
        terms_version=TERMS_VERSION,
    )
    session.add(user)
    manager_pending = data.account_type == "manager"
    if manager_pending:
        await session.flush()
        session.add(ManagerApplication(user_id=user.id))
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise ConflictError("Email is already registered") from exc
    return user, manager_pending


async def login(session: AsyncSession, data: LoginRequest) -> TokenResponse:
    user = await user_repository.get_by_email(session, normalize_email(data.email))
    if user is None or not verify_password(data.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password")
    if user.terms_accepted_at is None:
        if data.terms_accepted is not True:
            raise AppError("You must accept the Terms & Conditions to continue")
        _record_terms_acceptance(user)
        await session.commit()
    if user.role == UserRole.user:
        pending = await session.scalar(
            select(ManagerApplication.id).where(ManagerApplication.user_id == user.id)
        )
        if pending is not None:
            raise UnauthorizedError("Manager account is awaiting admin approval")
    if data.account_type == "manager" and user.role not in {UserRole.manager, UserRole.admin}:
        raise UnauthorizedError("This account does not have approved manager access")
    if data.account_type == "candidate" and user.role == UserRole.manager:
        raise UnauthorizedError("Select event manager sign in for this account")
    token, expires_in = create_access_token(subject=str(user.id), role=user.role)
    return TokenResponse(access_token=token, expires_in=expires_in)


async def list_manager_applications(session: AsyncSession) -> list[dict]:
    result = await session.execute(
        select(ManagerApplication)
        .options(joinedload(ManagerApplication.user))
        .order_by(ManagerApplication.created_at.asc(), ManagerApplication.id.asc())
    )
    return [
        {
            "id": application.id,
            "email": application.user.email,
            "created_at": application.created_at,
        }
        for application in result.scalars().all()
    ]


async def approve_manager_application(
    session: AsyncSession, application_id: int
) -> None:
    application = await session.scalar(
        select(ManagerApplication)
        .where(ManagerApplication.id == application_id)
        .with_for_update()
    )
    if application is None:
        raise NotFoundError("Manager application not found")
    user = await session.get(User, application.user_id)
    if user is None:
        raise NotFoundError("Manager applicant not found")
    user.role = UserRole.manager
    await session.delete(application)
    await session.commit()


async def reject_manager_application(session: AsyncSession, application_id: int) -> None:
    application = await session.get(ManagerApplication, application_id)
    if application is None:
        raise NotFoundError("Manager application not found")
    await session.delete(application)
    await session.commit()


async def google_login(session: AsyncSession, data: GoogleLoginRequest) -> TokenResponse:
    client_id = get_settings().google_client_id
    if not client_id:
        raise ConflictError("Google sign-in is not configured")

    try:
        claims = await run_in_threadpool(
            id_token.verify_oauth2_token, data.credential, Request(), client_id
        )
    except ValueError as exc:
        raise UnauthorizedError("Invalid Google credential") from exc

    email = claims.get("email")
    if not isinstance(email, str) or claims.get("email_verified") is not True:
        raise UnauthorizedError("Google account must have a verified email")

    normalized_email = normalize_email(email)
    user = await user_repository.get_by_email(session, normalized_email)
    if user is None:
        user = User(
            email=normalized_email,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            role=UserRole.user,
            terms_accepted_at=datetime.now(timezone.utc),
            terms_version=TERMS_VERSION,
        )
        session.add(user)
        try:
            await session.commit()
        except IntegrityError:
            await session.rollback()
            user = await user_repository.get_by_email(session, normalized_email)
            if user is None:
                raise

    if user.role == UserRole.user:
        pending = await session.scalar(
            select(ManagerApplication.id).where(ManagerApplication.user_id == user.id)
        )
        if pending is not None:
            raise UnauthorizedError("Manager account is awaiting admin approval")

    token, expires_in = create_access_token(subject=str(user.id), role=user.role)
    return TokenResponse(access_token=token, expires_in=expires_in)
