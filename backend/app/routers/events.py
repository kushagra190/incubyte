from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Query, Response, status

from app.models.event import EventCategory
from app.routers.deps import CurrentUser, EventManagerUser, SessionDep
from app.schemas.booking import BookingResponse
from app.schemas.event import (
    AddSeatsRequest,
    BookRequest,
    EventCategoryCount,
    EventCreate,
    EventResponse,
    EventUpdate,
)
from app.services import booking_service, event_service

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("/featured", response_model=list[EventResponse])
async def featured_events(
    session: SessionDep,
    limit: int = Query(default=5, ge=1, le=5),
):
    return await event_service.list_featured(session, limit)


@router.get("/categories", response_model=list[EventCategoryCount])
async def event_categories(session: SessionDep):
    return await event_service.list_category_counts(session)


@router.get("", response_model=list[EventResponse])
async def list_upcoming_events(
    session: SessionDep,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    return await event_service.list_upcoming(session, limit, offset)


@router.get("/search", response_model=list[EventResponse])
async def search_events(
    session: SessionDep,
    name: str | None = Query(default=None, min_length=1, max_length=200),
    venue: str | None = Query(default=None, min_length=1, max_length=200),
    category: EventCategory | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    price_min: Decimal | None = Query(default=None, ge=0),
    price_max: Decimal | None = Query(default=None, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    return await event_service.search(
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


@router.get("/manage", response_model=list[EventResponse])
async def list_manageable_events(session: SessionDep, manager: EventManagerUser):
    return await event_service.list_manageable(session, manager)


@router.get("/{event_id}", response_model=EventResponse)
async def get_event(event_id: int, session: SessionDep):
    return await event_service.get_event(session, event_id)


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(data: EventCreate, session: SessionDep, manager: EventManagerUser):
    return await event_service.create_event(session, data, manager)


@router.put("/{event_id}", response_model=EventResponse)
async def update_event(
    event_id: int, data: EventUpdate, session: SessionDep, manager: EventManagerUser
):
    return await event_service.update_event(session, event_id, data, manager)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(event_id: int, session: SessionDep, manager: EventManagerUser):
    await event_service.delete_event(session, event_id, manager)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
async def add_seats(
    event_id: int, data: AddSeatsRequest, session: SessionDep, manager: EventManagerUser
):
    return await event_service.add_seats(session, event_id, data.seats, manager)


@router.post("/{event_id}/book", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
async def book_event(event_id: int, data: BookRequest, session: SessionDep, current_user: CurrentUser):
    return await booking_service.book_tickets(session, current_user, event_id, data.tickets)
