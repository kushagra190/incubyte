from fastapi import APIRouter, Response, status

from app.models.user import User
from app.routers.deps import AdminUser, CurrentUser, SessionDep
from app.schemas.auth import (
    GoogleLoginRequest,
    LoginRequest,
    ManagerApplicationResponse,
    RegisterRequest,
    RegisterResponse,
    TokenResponse,
    UserResponse,
)
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/me", response_model=UserResponse)
async def get_current_account(current_user: CurrentUser):
    return current_user


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest, session: SessionDep) -> RegisterResponse:
    user, manager_pending = await auth_service.register(session, data)
    return RegisterResponse(
        id=user.id,
        email=user.email,
        role=user.role,
        created_at=user.created_at,
        manager_pending=manager_pending,
    )


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, session: SessionDep) -> TokenResponse:
    return await auth_service.login(session, data)


@router.post("/google", response_model=TokenResponse)
async def google_login(data: GoogleLoginRequest, session: SessionDep) -> TokenResponse:
    return await auth_service.google_login(session, data)


@router.get(
    "/manager-applications",
    response_model=list[ManagerApplicationResponse],
)
async def list_manager_applications(session: SessionDep, admin: AdminUser):
    return await auth_service.list_manager_applications(session)


@router.post("/manager-applications/{application_id}/approve", status_code=status.HTTP_204_NO_CONTENT)
async def approve_manager_application(
    application_id: int, session: SessionDep, admin: AdminUser
):
    await auth_service.approve_manager_application(session, application_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/manager-applications/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
async def reject_manager_application(
    application_id: int, session: SessionDep, admin: AdminUser
):
    await auth_service.reject_manager_application(session, application_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
