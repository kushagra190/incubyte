from fastapi import APIRouter, status

from app.models.user import User
from app.routers.deps import SessionDep
from app.schemas.auth import (
    GoogleLoginRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest, session: SessionDep) -> User:
    return await auth_service.register(session, data)


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, session: SessionDep) -> TokenResponse:
    return await auth_service.login(session, data)


@router.post("/google", response_model=TokenResponse)
async def google_login(data: GoogleLoginRequest, session: SessionDep) -> TokenResponse:
    return await auth_service.google_login(session, data)
