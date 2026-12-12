from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.models.booking import Booking, BookingStatus
from app.models.user import User
from app.repositories import booking_repository, event_repository


async def book_tickets(
    session: AsyncSession, user: User, event_id: int, tickets: int
) -> Booking:
    event = await event_repository.get_by_id_for_update(session, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    now = datetime.now(timezone.utc)
    if event.starts_at <= now:
        raise ConflictError("Cannot book tickets for an event that has already started")
    if tickets > event.seats_available:
        raise ConflictError("Not enough seats available")
    event.seats_available -= tickets
    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=event.ticket_price * tickets,
        status=BookingStatus.confirmed,
    )
    booking.event = event
    session.add(booking)
    await session.commit()
    return booking


async def list_my_bookings(session: AsyncSession, user: User) -> list[Booking]:
    return await booking_repository.list_for_user(session, user.id)


async def list_manager_bookings(session: AsyncSession, manager: User) -> list[dict]:
    bookings = await booking_repository.list_for_manager(session, manager)
    return [
        {
            "id": booking.id,
            "tickets": booking.tickets,
            "total_price": booking.total_price,
            "status": booking.status,
            "booked_at": booking.booked_at,
            "customer_email": booking.user.email,
            "event": booking.event,
        }
        for booking in bookings
    ]


async def cancel_booking(session: AsyncSession, user: User, booking_id: int) -> Booking:
    booking = await booking_repository.get_by_id_for_update(session, booking_id)
    if booking is None:
        raise NotFoundError("Booking not found")
    if booking.user_id != user.id:
        raise ForbiddenError("You can only cancel your own bookings")
    if booking.status == BookingStatus.cancelled:
        raise ConflictError("Booking has already been cancelled")
    event = await event_repository.get_by_id_for_update(session, booking.event_id)
    now = datetime.now(timezone.utc)
    if event.starts_at <= now:
        raise ConflictError("Cannot cancel a booking for an event that has already started")
    booking.status = BookingStatus.cancelled
    event.seats_available += booking.tickets
    booking.event = event
    await session.commit()
    return booking
