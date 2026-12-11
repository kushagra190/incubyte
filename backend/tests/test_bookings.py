import asyncio
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import update

from app.models import Event
from tests.helpers import (
    auth_headers,
    book_tickets,
    create_event,
    find_event,
    login_token,
    register_user,
)


async def test_booking_success_decrements_seats_and_computes_total(
    client, admin_token, user_token, created_event
):
    response = await book_tickets(client, user_token, created_event["id"], 2)
    assert response.status_code == 201
    body = response.json()
    assert body["tickets"] == 2
    assert float(body["total_price"]) == pytest.approx(99.98)
    assert body["status"] == "confirmed"
    assert body["event"]["id"] == created_event["id"]
    assert body["event"]["event_code"] == created_event["event_code"]
    assert "booked_at" in body
    event = await find_event(client, created_event["id"])
    assert event["seats_available"] == 98


async def test_booking_requires_authentication(client, created_event):
    response = await client.post(f"/api/events/{created_event['id']}/book", json={"tickets": 1})
    assert response.status_code == 401


@pytest.mark.parametrize("tickets", [0, -3, 1.5, "two", None])
async def test_booking_rejects_invalid_ticket_counts(client, user_token, created_event, tickets):
    response = await book_tickets(client, user_token, created_event["id"], tickets)
    assert response.status_code == 422
    event = await find_event(client, created_event["id"])
    assert event["seats_available"] == 100


async def test_booking_rejects_more_tickets_than_available(
    client, admin_token, user_token, event_payload
):
    event = await create_event(client, admin_token, event_payload(seats_available=3))
    response = await book_tickets(client, user_token, event["id"], 4)
    assert response.status_code == 409
    assert response.json()["detail"] == "Not enough seats available"
    unchanged = await find_event(client, event["id"])
    assert unchanged["seats_available"] == 3


async def test_booking_rejects_past_event(client, admin_token, user_token, event_payload):
    past_starts = (datetime.now(timezone.utc) - timedelta(hours=3)).isoformat()
    event = await create_event(client, admin_token, event_payload(starts_at=past_starts))
    response = await book_tickets(client, user_token, event["id"], 1)
    assert response.status_code == 409
    assert response.json()["detail"] == "Cannot book tickets for an event that has already started"


async def test_booking_unknown_event_returns_not_found(client, user_token):
    response = await book_tickets(client, user_token, 999999, 1)
    assert response.status_code == 404


async def test_my_bookings_returns_only_own_bookings(
    client, admin_token, user_token, created_event, strong_password
):
    first = await book_tickets(client, user_token, created_event["id"], 2)
    assert first.status_code == 201
    await register_user(client, "second@example.com", strong_password)
    second_token = await login_token(client, "second@example.com", strong_password)
    second = await book_tickets(client, second_token, created_event["id"], 1)
    assert second.status_code == 201
    mine = await client.get("/api/bookings/me", headers=auth_headers(user_token))
    assert mine.status_code == 200
    bookings = mine.json()
    assert len(bookings) == 1
    assert bookings[0]["id"] == first.json()["id"]
    assert bookings[0]["tickets"] == 2
    assert bookings[0]["event"]["id"] == created_event["id"]
    theirs = await client.get("/api/bookings/me", headers=auth_headers(second_token))
    assert len(theirs.json()) == 1
    assert theirs.json()[0]["id"] == second.json()["id"]


async def test_cancel_restores_seats_and_marks_status(
    client, admin_token, user_token, event_payload
):
    event = await create_event(client, admin_token, event_payload(seats_available=10))
    booking = await book_tickets(client, user_token, event["id"], 4)
    assert booking.status_code == 201
    assert (await find_event(client, event["id"]))["seats_available"] == 6
    cancel = await client.post(
        f"/api/bookings/{booking.json()['id']}/cancel", headers=auth_headers(user_token)
    )
    assert cancel.status_code == 200
    assert cancel.json()["status"] == "cancelled"
    restored = await find_event(client, event["id"])
    assert restored["seats_available"] == 10


async def test_double_cancellation_is_rejected(client, user_token, created_event):
    booking = await book_tickets(client, user_token, created_event["id"], 1)
    booking_id = booking.json()["id"]
    first = await client.post(f"/api/bookings/{booking_id}/cancel", headers=auth_headers(user_token))
    assert first.status_code == 200
    second = await client.post(
        f"/api/bookings/{booking_id}/cancel", headers=auth_headers(user_token)
    )
    assert second.status_code == 409
    assert second.json()["detail"] == "Booking has already been cancelled"
    event = await find_event(client, created_event["id"])
    assert event["seats_available"] == 100


async def test_cancel_rejects_non_owner(client, user_token, created_event, strong_password):
    booking = await book_tickets(client, user_token, created_event["id"], 1)
    await register_user(client, "intruder@example.com", strong_password)
    intruder_token = await login_token(client, "intruder@example.com", strong_password)
    response = await client.post(
        f"/api/bookings/{booking.json()['id']}/cancel", headers=auth_headers(intruder_token)
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "You can only cancel your own bookings"


async def test_cancel_unknown_booking_returns_not_found(client, user_token):
    response = await client.post("/api/bookings/999999/cancel", headers=auth_headers(user_token))
    assert response.status_code == 404


async def test_cancel_requires_authentication(client):
    response = await client.post("/api/bookings/1/cancel")
    assert response.status_code == 401


async def test_cancel_after_event_start_is_rejected(
    client, user_token, created_event, session_factory
):
    booking = await book_tickets(client, user_token, created_event["id"], 2)
    booking_id = booking.json()["id"]
    past = datetime.now(timezone.utc) - timedelta(hours=1)
    async with session_factory() as session:
        await session.execute(
            update(Event).where(Event.id == created_event["id"]).values(starts_at=past)
        )
        await session.commit()
    response = await client.post(f"/api/bookings/{booking_id}/cancel", headers=auth_headers(user_token))
    assert response.status_code == 409
    assert response.json()["detail"] == "Cannot cancel a booking for an event that has already started"
    mine = await client.get("/api/bookings/me", headers=auth_headers(user_token))
    assert mine.json()[0]["status"] == "confirmed"


async def test_concurrent_bookings_do_not_oversell(
    client, admin_token, event_payload, strong_password
):
    event = await create_event(client, admin_token, event_payload(seats_available=1))
    tokens = []
    for alias in ("racer-a", "racer-b"):
        email = f"{alias}@example.com"
        await register_user(client, email, strong_password)
        tokens.append(await login_token(client, email, strong_password))
    results = await asyncio.gather(
        book_tickets(client, tokens[0], event["id"], 1),
        book_tickets(client, tokens[1], event["id"], 1),
    )
    statuses = sorted(result.status_code for result in results)
    assert statuses == [201, 409]
    final = await find_event(client, event["id"])
    assert final["seats_available"] == 0


async def test_concurrent_cancellation_is_applied_once(client, user_token, created_event):
    booking = await book_tickets(client, user_token, created_event["id"], 2)
    booking_id = booking.json()["id"]
    results = await asyncio.gather(
        client.post(f"/api/bookings/{booking_id}/cancel", headers=auth_headers(user_token)),
        client.post(f"/api/bookings/{booking_id}/cancel", headers=auth_headers(user_token)),
    )
    statuses = sorted(result.status_code for result in results)
    assert statuses == [200, 409]
    event = await find_event(client, created_event["id"])
    assert event["seats_available"] == 100
