import asyncio
from datetime import datetime, timedelta, timezone

import pytest

from tests.helpers import (
    auth_headers,
    book_tickets,
    create_event,
    find_event,
    login_token,
    register_user,
)


async def test_list_upcoming_events_is_public(client):
    response = await client.get("/api/events")
    assert response.status_code == 200
    assert response.json() == []


async def test_create_event_requires_authentication(client, event_payload):
    response = await client.post("/api/events", json=event_payload())
    assert response.status_code == 401


async def test_create_event_requires_admin_role(client, user_token, event_payload):
    response = await client.post(
        "/api/events", json=event_payload(), headers=auth_headers(user_token)
    )
    assert response.status_code == 403


async def test_create_event_success(client, admin_token, event_payload):
    payload = event_payload(name="Neon Nights", venue="Aurora Dome", category="concert")
    created = await create_event(client, admin_token, payload)
    assert created["id"] > 0
    assert created["event_code"] == payload["event_code"]
    assert created["name"] == "Neon Nights"
    assert created["venue"] == "Aurora Dome"
    assert created["category"] == "concert"
    assert float(created["ticket_price"]) == pytest.approx(49.99)
    assert created["seats_available"] == 100


async def test_create_event_rejects_duplicate_event_code(client, admin_token, event_payload):
    payload = event_payload()
    await create_event(client, admin_token, payload)
    duplicate = await client.post(
        "/api/events",
        json=event_payload(event_code=payload["event_code"]),
        headers=auth_headers(admin_token),
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"] == "event_code already exists"


async def test_create_event_rejects_negative_price(client, admin_token, event_payload):
    response = await client.post(
        "/api/events",
        json=event_payload(ticket_price="-5.00"),
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_create_event_rejects_naive_datetime(client, admin_token, event_payload):
    response = await client.post(
        "/api/events",
        json=event_payload(starts_at="2030-05-01T19:30:00"),
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_create_event_rejects_unknown_category(client, admin_token, event_payload):
    response = await client.post(
        "/api/events",
        json=event_payload(category="opera"),
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_create_event_rejects_malformed_event_code(client, admin_token, event_payload):
    response = await client.post(
        "/api/events",
        json=event_payload(event_code="bad code!"),
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_create_event_rejects_negative_seats(client, admin_token, event_payload):
    response = await client.post(
        "/api/events",
        json=event_payload(seats_available=-10),
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_create_event_rejects_float_seats(client, admin_token, event_payload):
    response = await client.post(
        "/api/events",
        json=event_payload(seats_available=10.5),
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_update_event_success(client, admin_token, created_event):
    response = await client.put(
        f"/api/events/{created_event['id']}",
        json={"name": "Renamed Gala", "ticket_price": "75.50"},
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Renamed Gala"
    assert float(body["ticket_price"]) == pytest.approx(75.50)
    assert body["event_code"] == created_event["event_code"]


async def test_update_event_rejects_duplicate_event_code(client, admin_token, event_payload):
    first = await create_event(client, admin_token, event_payload())
    second = await create_event(client, admin_token, event_payload())
    response = await client.put(
        f"/api/events/{second['id']}",
        json={"event_code": first["event_code"]},
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "event_code already exists"


async def test_update_event_not_found(client, admin_token):
    response = await client.put(
        "/api/events/999999",
        json={"name": "Ghost"},
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 404


async def test_update_event_requires_admin_role(client, user_token, created_event):
    response = await client.put(
        f"/api/events/{created_event['id']}",
        json={"name": "Hijacked"},
        headers=auth_headers(user_token),
    )
    assert response.status_code == 403


async def test_approved_manager_can_create_and_update_events(
    client, admin_token, created_event, event_payload
):
    email = "event-manager@example.com"
    password = "Sup3rSecret!"
    registration = await register_user(client, email, password, account_type="manager")
    assert registration.status_code == 201
    application_id = (
        await client.get(
            "/api/auth/manager-applications", headers=auth_headers(admin_token)
        )
    ).json()[0]["id"]

    approved = await client.post(
        f"/api/auth/manager-applications/{application_id}/approve",
        headers=auth_headers(admin_token),
    )
    assert approved.status_code == 204
    manager_token = await login_token(
        client, email, password, account_type="manager"
    )

    create_response = await client.post(
        "/api/events",
        json=event_payload(name="Manager-created event"),
        headers=auth_headers(manager_token),
    )
    assert create_response.status_code == 201
    event_id = create_response.json()["id"]
    managed_events = await client.get(
        "/api/events/manage", headers=auth_headers(manager_token)
    )
    assert [event["id"] for event in managed_events.json()] == [event_id]

    other_event_update = await client.put(
        f"/api/events/{created_event['id']}",
        json={"name": "Another manager's event"},
        headers=auth_headers(manager_token),
    )
    assert other_event_update.status_code == 403
    assert other_event_update.json()["detail"] == "You can only manage events you created"

    update_response = await client.put(
        f"/api/events/{event_id}",
        json={"name": "Manager-updated event"},
        headers=auth_headers(manager_token),
    )
    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Manager-updated event"


async def test_candidate_cannot_approve_manager_applications(client, user_token):
    response = await client.get(
        "/api/auth/manager-applications", headers=auth_headers(user_token)
    )
    assert response.status_code == 403


async def test_candidate_cannot_list_manageable_events(client, user_token):
    response = await client.get(
        "/api/events/manage", headers=auth_headers(user_token)
    )
    assert response.status_code == 403


async def test_delete_event_success(client, admin_token, created_event):
    response = await client.delete(
        f"/api/events/{created_event['id']}", headers=auth_headers(admin_token)
    )
    assert response.status_code == 204
    assert await find_event(client, created_event["id"]) is None


async def test_delete_event_not_found(client, admin_token):
    response = await client.delete("/api/events/999999", headers=auth_headers(admin_token))
    assert response.status_code == 404


async def test_delete_event_requires_admin_role(client, user_token, created_event):
    response = await client.delete(
        f"/api/events/{created_event['id']}", headers=auth_headers(user_token)
    )
    assert response.status_code == 403


async def test_delete_event_with_bookings_is_rejected(client, admin_token, created_event):
    await register_user(client, "booker@example.com", "Sup3rSecret!")
    token = await login_token(client, "booker@example.com", "Sup3rSecret!")
    booking = await book_tickets(client, token, created_event["id"], 1)
    assert booking.status_code == 201
    response = await client.delete(
        f"/api/events/{created_event['id']}", headers=auth_headers(admin_token)
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "Cannot delete an event with existing bookings"


async def test_add_seats_increases_availability(client, admin_token, created_event):
    response = await client.post(
        f"/api/events/{created_event['id']}/add-seats",
        json={"seats": 50},
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 200
    assert response.json()["seats_available"] == 150


@pytest.mark.parametrize("seats", [0, -5, 2.5, "ten"])
async def test_add_seats_rejects_invalid_counts(client, admin_token, created_event, seats):
    response = await client.post(
        f"/api/events/{created_event['id']}/add-seats",
        json={"seats": seats},
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 422


async def test_add_seats_not_found(client, admin_token):
    response = await client.post(
        "/api/events/999999/add-seats",
        json={"seats": 10},
        headers=auth_headers(admin_token),
    )
    assert response.status_code == 404


async def test_add_seats_requires_admin_role(client, user_token, created_event):
    response = await client.post(
        f"/api/events/{created_event['id']}/add-seats",
        json={"seats": 10},
        headers=auth_headers(user_token),
    )
    assert response.status_code == 403


async def test_concurrent_add_seats_is_atomic(client, admin_token, created_event):
    async def add_ten():
        return await client.post(
            f"/api/events/{created_event['id']}/add-seats",
            json={"seats": 10},
            headers=auth_headers(admin_token),
        )

    results = await asyncio.gather(*(add_ten() for _ in range(5)))
    assert all(result.status_code == 200 for result in results)
    final = await find_event(client, created_event["id"])
    assert final["seats_available"] == 150


async def test_upcoming_events_exclude_past_events(client, admin_token, event_payload):
    future = await create_event(client, admin_token, event_payload(name="Future Show"))
    past_starts = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
    await create_event(client, admin_token, event_payload(name="Past Show", starts_at=past_starts))
    response = await client.get("/api/events")
    ids = [event["id"] for event in response.json()]
    assert future["id"] in ids
    assert all(event["name"] != "Past Show" for event in response.json())


async def test_search_filters_by_name(client, admin_token, event_payload):
    target = await create_event(client, admin_token, event_payload(name="Velvet Jazz Night"))
    await create_event(client, admin_token, event_payload(name="Rock Marathon"))
    response = await client.get("/api/events/search", params={"name": "jazz"})
    assert response.status_code == 200
    ids = [event["id"] for event in response.json()]
    assert target["id"] in ids
    assert all("jazz" in event["name"].lower() for event in response.json())


async def test_search_filters_by_venue(client, admin_token, event_payload):
    target = await create_event(client, admin_token, event_payload(venue="Grand Opera House"))
    await create_event(client, admin_token, event_payload(venue="Underground Club"))
    response = await client.get("/api/events/search", params={"venue": "opera"})
    ids = [event["id"] for event in response.json()]
    assert target["id"] in ids
    assert all("opera" in event["venue"].lower() for event in response.json())


async def test_search_filters_by_category(client, admin_token, event_payload):
    target = await create_event(client, admin_token, event_payload(category="sports"))
    await create_event(client, admin_token, event_payload(category="theatre"))
    response = await client.get("/api/events/search", params={"category": "sports"})
    ids = [event["id"] for event in response.json()]
    assert target["id"] in ids
    assert all(event["category"] == "sports" for event in response.json())


async def test_search_filters_by_date_range(client, admin_token, event_payload):
    soon = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    later = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    near_event = await create_event(client, admin_token, event_payload(name="Near", starts_at=soon))
    far_event = await create_event(client, admin_token, event_payload(name="Far", starts_at=later))
    boundary = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
    response = await client.get("/api/events/search", params={"date_from": boundary})
    ids = [event["id"] for event in response.json()]
    assert far_event["id"] in ids
    assert near_event["id"] not in ids
    response = await client.get("/api/events/search", params={"date_to": boundary})
    ids = [event["id"] for event in response.json()]
    assert near_event["id"] in ids
    assert far_event["id"] not in ids


async def test_search_filters_by_price_range(client, admin_token, event_payload):
    cheap = await create_event(client, admin_token, event_payload(ticket_price="10.00"))
    pricey = await create_event(client, admin_token, event_payload(ticket_price="99.99"))
    response = await client.get("/api/events/search", params={"price_min": "50"})
    ids = [event["id"] for event in response.json()]
    assert pricey["id"] in ids
    assert cheap["id"] not in ids
    response = await client.get("/api/events/search", params={"price_max": "50"})
    ids = [event["id"] for event in response.json()]
    assert cheap["id"] in ids
    assert pricey["id"] not in ids


async def test_search_rejects_invalid_category(client):
    response = await client.get("/api/events/search", params={"category": "wizardry"})
    assert response.status_code == 422


async def test_search_rejects_negative_price_bound(client):
    response = await client.get("/api/events/search", params={"price_min": "-1"})
    assert response.status_code == 422


async def test_search_rejects_excessive_limit(client):
    response = await client.get("/api/events/search", params={"limit": 5000})
    assert response.status_code == 422
