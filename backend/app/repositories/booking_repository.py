from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User, UserRole


async def get_by_id_for_update(session: AsyncSession, booking_id: int) -> Booking | None:
    result = await session.execute(
        select(Booking).where(Booking.id == booking_id).with_for_update()
    )
    return result.scalar_one_or_none()


async def list_for_user(session: AsyncSession, user_id: int) -> list[Booking]:
    result = await session.execute(
        select(Booking)
        .options(selectinload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(result.scalars().all())


async def list_for_manager(session: AsyncSession, manager: User) -> list[Booking]:
    statement = (
        select(Booking)
        .join(Event, Booking.event_id == Event.id)
        .options(selectinload(Booking.event), selectinload(Booking.user))
    )
    if manager.role != UserRole.admin:
        statement = statement.where(Event.created_by_id == manager.id)
    result = await session.execute(
        statement.order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(result.scalars().all())


async def count_for_event(session: AsyncSession, event_id: int) -> int:
    result = await session.execute(
        select(func.count(Booking.id)).where(Booking.event_id == event_id)
    )
    return int(result.scalar_one())
