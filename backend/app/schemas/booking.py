from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.booking import BookingStatus
from app.schemas.event import EventResponse


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tickets: int
    total_price: Decimal
    status: BookingStatus
    booked_at: datetime
    event: EventResponse


class ManagerBookingResponse(BaseModel):
    id: int
    tickets: int
    total_price: Decimal
    status: BookingStatus
    booked_at: datetime
    customer_email: str
    event: EventResponse
