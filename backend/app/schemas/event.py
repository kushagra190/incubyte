from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.event import EventCategory

EVENT_CODE_PATTERN = r"^[A-Za-z0-9][A-Za-z0-9-]{2,31}$"


def ensure_timezone_aware(value: datetime) -> datetime:
    if value.tzinfo is None:
        raise ValueError("Datetime must include timezone information")
    return value


class EventCreate(BaseModel):
    event_code: str = Field(pattern=EVENT_CODE_PATTERN)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: EventCategory
    starts_at: datetime
    ticket_price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(strict=True, ge=0, le=1_000_000)

    validate_starts_at = field_validator("starts_at")(ensure_timezone_aware)


class EventUpdate(BaseModel):
    event_code: str | None = Field(default=None, pattern=EVENT_CODE_PATTERN)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: EventCategory | None = None
    starts_at: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    seats_available: int | None = Field(default=None, strict=True, ge=0, le=1_000_000)

    validate_starts_at = field_validator("starts_at")(ensure_timezone_aware)


class AddSeatsRequest(BaseModel):
    seats: int = Field(strict=True, ge=1, le=100_000)


class BookRequest(BaseModel):
    tickets: int = Field(strict=True, ge=1, le=100)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: EventCategory
    starts_at: datetime
    ticket_price: Decimal
    seats_available: int
