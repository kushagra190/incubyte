from fastapi import APIRouter

from app.routers.deps import CurrentUser, EventManagerUser, SessionDep
from app.schemas.booking import BookingResponse, ManagerBookingResponse
from app.services import booking_service

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/manage", response_model=list[ManagerBookingResponse])
async def list_managed_bookings(session: SessionDep, manager: EventManagerUser):
    return await booking_service.list_manager_bookings(session, manager)


@router.get("/me", response_model=list[BookingResponse])
async def list_my_bookings(session: SessionDep, current_user: CurrentUser):
    return await booking_service.list_my_bookings(session, current_user)


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
async def cancel_booking(booking_id: int, session: SessionDep, current_user: CurrentUser):
    return await booking_service.cancel_booking(session, current_user, booking_id)
