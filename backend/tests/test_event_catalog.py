from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.models.event import Event, EventCategory
from scripts.seed_events import seed_events
from tests.helpers import auth_headers, create_event


@pytest.mark.parametrize(
    "image_url",
    [
        "https://images.example.com/riwayaat.jpg",
        "http://localhost:8000/posters/riwayaat.jpg",
        "/posters/riwayaat.jpg",
        None,
    ],
)
async def test_create_event_accepts_optional_catalog_fields(
    client, admin_token, event_payload, image_url
):
    payload = event_payload(
        image_url=image_url,
        performer="Aarav Sen",
        description="An evening of live music and independent artists.",
    )

    response = await client.post(
        "/api/events", json=payload, headers=auth_headers(admin_token)
    )

    assert response.status_code == 201
    body = response.json()
    assert body["image_url"] == image_url
    assert body["performer"] == "Aarav Sen"
    assert body["description"] == "An evening of live music and independent artists."


@pytest.mark.parametrize(
    "image_url",
    [
        "ftp://images.example.com/poster.jpg",
        "https://images.example.com:invalid/poster.jpg",
        "//images.example.com/poster.jpg",
        "/images/poster.jpg",
        "/posters/../private.jpg",
        "not-a-url",
    ],
)
async def test_create_event_rejects_invalid_image_url(
    client, admin_token, event_payload, image_url
):
    response = await client.post(
        "/api/events",
        json=event_payload(image_url=image_url),
        headers=auth_headers(admin_token),
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "field,value",
    [
        ("performer", "x" * 101),
        ("description", "x" * 2001),
    ],
)
async def test_create_event_rejects_oversized_optional_fields(
    client, admin_token, event_payload, field, value
):
    response = await client.post(
        "/api/events",
        json=event_payload(**{field: value}),
        headers=auth_headers(admin_token),
    )

    assert response.status_code == 422


async def test_update_event_accepts_and_returns_catalog_fields(
    client, admin_token, created_event
):
    response = await client.put(
        f"/api/events/{created_event['id']}",
        json={
            "image_url": "/posters/independent-music.jpg",
            "performer": "Mira Rao",
            "description": "A live performance with guest musicians.",
        },
        headers=auth_headers(admin_token),
    )

    assert response.status_code == 200
    assert response.json()["image_url"] == "/posters/independent-music.jpg"
    assert response.json()["performer"] == "Mira Rao"
    assert response.json()["description"] == "A live performance with guest musicians."


async def test_event_search_includes_catalog_fields(
    client, admin_token, event_payload
):
    event = await create_event(
        client,
        admin_token,
        event_payload(
            name="Catalog Search Showcase",
            image_url="/posters/catalog-search.jpg",
            performer="Nila Das",
            description="A search result with editorial event details.",
        ),
    )

    response = await client.get(
        "/api/events/search", params={"name": "Catalog Search Showcase"}
    )

    assert response.status_code == 200
    result = next(item for item in response.json() if item["id"] == event["id"])
    assert result["image_url"] == "/posters/catalog-search.jpg"
    assert result["performer"] == "Nila Das"
    assert result["description"] == "A search result with editorial event details."


async def test_featured_events_are_public_upcoming_and_soonest_first(
    client, admin_token, event_payload
):
    now = datetime.now(timezone.utc)
    events = [
        await create_event(
            client,
            admin_token,
            event_payload(
                name=f"Featured {days} days",
                starts_at=(now + timedelta(days=days)).isoformat(),
            ),
        )
        for days in (8, 2, 5, 1, 3, 6)
    ]
    await create_event(
        client,
        admin_token,
        event_payload(
            name="Past featured event",
            starts_at=(now - timedelta(days=1)).isoformat(),
        ),
    )

    response = await client.get("/api/events/featured")

    assert response.status_code == 200
    featured = response.json()
    assert len(featured) == 5
    assert [item["id"] for item in featured] == [
        event["id"] for event in sorted(events, key=lambda event: event["starts_at"])[:5]
    ]
    assert all(item["name"] != "Past featured event" for item in featured)


async def test_featured_events_limit_cannot_exceed_five(client):
    valid_response = await client.get("/api/events/featured", params={"limit": 5})
    response = await client.get("/api/events/featured", params={"limit": 6})

    assert valid_response.status_code == 200
    assert response.status_code == 422


async def test_categories_return_upcoming_event_counts(client, admin_token, event_payload):
    now = datetime.now(timezone.utc)
    await create_event(
        client,
        admin_token,
        event_payload(category="comedy", starts_at=(now + timedelta(days=2)).isoformat()),
    )
    await create_event(
        client,
        admin_token,
        event_payload(category="comedy", starts_at=(now + timedelta(days=4)).isoformat()),
    )
    await create_event(
        client,
        admin_token,
        event_payload(category="festival", starts_at=(now + timedelta(days=6)).isoformat()),
    )
    await create_event(
        client,
        admin_token,
        event_payload(
            category="comedy", starts_at=(now - timedelta(days=1)).isoformat()
        ),
    )

    response = await client.get("/api/events/categories")

    assert response.status_code == 200
    categories = {item["category"]: item for item in response.json()}
    assert categories["comedy"] == {
        "category": "comedy",
        "label": "Comedy",
        "upcoming_count": 2,
    }
    assert categories["festival"] == {
        "category": "festival",
        "label": "Festivals",
        "upcoming_count": 1,
    }
    assert categories["concert"]["label"] == "Music"
    assert categories["workshop"]["upcoming_count"] == 0


async def test_seed_events_creates_local_catalog_and_is_idempotent(session_factory):
    await seed_events(session_factory)
    await seed_events(session_factory)

    async with session_factory() as session:
        result = await session.execute(select(Event))
        events = list(result.scalars().all())

    assert 20 <= len(events) <= 30
    assert {event.category for event in events} == set(EventCategory)
    assert all(
        event.image_url.startswith("/posters/") and event.image_url.endswith(".jpg")
        for event in events
    )
    assert all(event.performer and event.description for event in events)
