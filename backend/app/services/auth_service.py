from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories import user_repository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse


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
