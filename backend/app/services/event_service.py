from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.models.event import Event, EventCategory
from app.models.user import User, UserRole
from app.repositories import booking_repository, event_repository
from app.schemas.event import EventCategoryCount, EventCreate, EventUpdate

CATEGORY_LABELS = {
    EventCategory.concert: "Music",
    EventCategory.comedy: "Comedy",
    EventCategory.theatre: "Theatre",
    EventCategory.sports: "Sports",
    EventCategory.workshop: "Workshops",
    EventCategory.festival: "Festivals",
    EventCategory.conference: "Conference",
    EventCategory.other: "Other",
}


async def list_upcoming(session: AsyncSession, limit: int, offset: int) -> list[Event]:
    return await event_repository.list_upcoming(session, limit, offset)


async def list_featured(session: AsyncSession, limit: int) -> list[Event]:
    return await event_repository.list_upcoming(session, limit, 0)


async def list_category_counts(
    session: AsyncSession,
) -> list[EventCategoryCount]:
    counts = await event_repository.count_upcoming_by_category(session)
    return [
        EventCategoryCount(
            category=category,
            label=CATEGORY_LABELS[category],
            upcoming_count=counts.get(category, 0),
        )
        for category in EventCategory
    ]


async def get_event(session: AsyncSession, event_id: int) -> Event:
    event = await event_repository.get_by_id(session, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    return event


async def list_manageable(session: AsyncSession, manager: User) -> list[Event]:
    return await event_repository.list_manageable(session, manager)


def ensure_manager_owns_event(event: Event, manager: User) -> None:
    if manager.role != UserRole.admin and event.created_by_id != manager.id:
        raise ForbiddenError("You can only manage events you created")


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
    if date_from is not None and date_from.tzinfo is None:
        date_from = date_from.replace(tzinfo=timezone.utc)
    if date_to is not None and date_to.tzinfo is None:
        date_to = date_to.replace(tzinfo=timezone.utc)
    return await event_repository.search(
        session,
        name=name,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        price_min=price_min,
        price_max=price_max,
        limit=limit,
        offset=offset,
    )


async def create_event(session: AsyncSession, data: EventCreate, manager: User) -> Event:
    existing = await event_repository.get_by_event_code(session, data.event_code)
    if existing is not None:
        raise ConflictError("event_code already exists")
    event = Event(**data.model_dump(), created_by_id=manager.id)
    session.add(event)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise ConflictError("event_code already exists") from exc
    return event


async def update_event(
    session: AsyncSession, event_id: int, data: EventUpdate, manager: User
) -> Event:
    event = await event_repository.get_by_id(session, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    ensure_manager_owns_event(event, manager)
    changes = data.model_dump(exclude_unset=True)
    new_code = changes.get("event_code")
    if new_code is not None and new_code != event.event_code:
        existing = await event_repository.get_by_event_code(session, new_code)
        if existing is not None and existing.id != event.id:
            raise ConflictError("event_code already exists")
    for field, value in changes.items():
        setattr(event, field, value)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise ConflictError("event_code already exists") from exc
    return event


async def delete_event(session: AsyncSession, event_id: int, manager: User) -> None:
    event = await event_repository.get_by_id(session, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    ensure_manager_owns_event(event, manager)
    booking_count = await booking_repository.count_for_event(session, event_id)
    if booking_count > 0:
        raise ConflictError("Cannot delete an event with existing bookings")
    await session.delete(event)
    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise ConflictError("Cannot delete an event with existing bookings") from exc


async def add_seats(
    session: AsyncSession, event_id: int, seats: int, manager: User
) -> Event:
    event = await event_repository.get_by_id_for_update(session, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    ensure_manager_owns_event(event, manager)
    event.seats_available += seats
    await session.commit()
    return event
