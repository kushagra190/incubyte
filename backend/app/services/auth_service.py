import secrets

from google.auth.transport.requests import Request
from google.oauth2 import id_token
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.core.errors import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories import user_repository
from app.schemas.auth import GoogleLoginRequest, LoginRequest, RegisterRequest, TokenResponse


def normalize_email(email: str) -> str:
    return email.strip().lower()


async def register(session: AsyncSession, data: RegisterRequest) -> User:
    email = normalize_email(data.email)
    existing = await user_repository.get_by_email(session, email)
    if existing is not None:
        raise ConflictError("Email is already registered")
    user = User(email=email, password_hash=hash_password(data.password))
    session.add(user)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise ConflictError("Email is already registered") from exc
    return user


async def login(session: AsyncSession, data: LoginRequest) -> TokenResponse:
    user = await user_repository.get_by_email(session, normalize_email(data.email))
    if user is None or not verify_password(data.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password")
    token, expires_in = create_access_token(subject=str(user.id), role=user.role)
    return TokenResponse(access_token=token, expires_in=expires_in)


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
        )
        session.add(user)
        try:
            await session.commit()
        except IntegrityError:
            await session.rollback()
            user = await user_repository.get_by_email(session, normalized_email)
            if user is None:
                raise

    token, expires_in = create_access_token(subject=str(user.id), role=user.role)
    return TokenResponse(access_token=token, expires_in=expires_in)
