from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.event import Event, EventCategory
from app.models.user import User, UserRole


def escape_like_pattern(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


async def get_by_id(session: AsyncSession, event_id: int) -> Event | None:
    return await session.get(Event, event_id)


async def get_by_id_for_update(session: AsyncSession, event_id: int) -> Event | None:
    result = await session.execute(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    return result.scalar_one_or_none()


async def get_by_event_code(session: AsyncSession, event_code: str) -> Event | None:
    result = await session.execute(select(Event).where(Event.event_code == event_code))
    return result.scalar_one_or_none()


async def list_upcoming(session: AsyncSession, limit: int, offset: int) -> list[Event]:
    now = datetime.now(timezone.utc)
    result = await session.execute(
        select(Event)
        .where(Event.starts_at > now)
        .order_by(Event.starts_at.asc(), Event.id.asc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


async def count_upcoming_by_category(
    session: AsyncSession,
) -> dict[EventCategory, int]:
    now = datetime.now(timezone.utc)
    result = await session.execute(
        select(Event.category, func.count(Event.id))
        .where(Event.starts_at > now)
        .group_by(Event.category)
    )
    return {category: count for category, count in result.all()}


async def list_manageable(session: AsyncSession, manager: User) -> list[Event]:
    statement = select(Event)
    if manager.role != UserRole.admin:
        statement = statement.where(Event.created_by_id == manager.id)
    result = await session.execute(statement.order_by(Event.starts_at.asc(), Event.id.asc()))
    return list(result.scalars().all())


async def search(
    session: AsyncSession,
    *,
    name: str | None,
    venue: str | None,
    category: EventCategory | None,
    date_from: datetime | None,
    date_to: datetime | None,
    price_min: Decimal | None,
    price_max: Decimal | None,
    limit: int,
    offset: int,
) -> list[Event]:
    statement = select(Event)
    if name is not None:
        statement = statement.where(
            Event.name.ilike(f"%{escape_like_pattern(name)}%", escape="\\")
        )
    if venue is not None:
        statement = statement.where(
            Event.venue.ilike(f"%{escape_like_pattern(venue)}%", escape="\\")
        )
    if category is not None:
        statement = statement.where(Event.category == category)
    if date_from is not None:
        statement = statement.where(Event.starts_at >= date_from)
    if date_to is not None:
        statement = statement.where(Event.starts_at <= date_to)
    if price_min is not None:
        statement = statement.where(Event.ticket_price >= price_min)
    if price_max is not None:
        statement = statement.where(Event.ticket_price <= price_max)
    statement = statement.order_by(Event.starts_at.asc(), Event.id.asc()).limit(limit).offset(offset)
    result = await session.execute(statement)
    return list(result.scalars().all())


async def increment_seats(session: AsyncSession, event_id: int, seats: int) -> Event | None:
    result = await session.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(seats_available=Event.seats_available + seats)
        .returning(Event)
    )
    return result.scalar_one_or_none()
