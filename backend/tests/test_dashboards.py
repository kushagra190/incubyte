from tests.helpers import (
    auth_headers,
    book_tickets,
    create_event,
    login_token,
    register_user,
)


async def test_current_account_returns_only_public_account_fields(
    client, user_token, user_credentials
):
    response = await client.get("/api/auth/me", headers=auth_headers(user_token))

    assert response.status_code == 200
    assert response.json()["email"] == user_credentials["email"]
    assert response.json()["role"] == "user"
    assert "password_hash" not in response.json()


async def test_wishlist_is_persistent_idempotent_and_private(
    client, user_token, event_payload, admin_token
):
    event = await create_event(client, admin_token, event_payload())
    other_credentials = {
        "email": "wishlist-other@example.com",
        "password": "Sup3rSecret!",
    }
    registration = await register_user(
        client, other_credentials["email"], other_credentials["password"]
    )
    assert registration.status_code == 201
    other_token = await login_token(
        client, other_credentials["email"], other_credentials["password"]
    )

    saved = await client.post(
        f"/api/wishlist/{event['id']}", headers=auth_headers(user_token)
    )
    repeated_save = await client.post(
        f"/api/wishlist/{event['id']}", headers=auth_headers(user_token)
    )
    own_list = await client.get("/api/wishlist", headers=auth_headers(user_token))
    other_list = await client.get("/api/wishlist", headers=auth_headers(other_token))

    assert saved.status_code == repeated_save.status_code == 204
    assert [item["id"] for item in own_list.json()] == [event["id"]]
    assert other_list.json() == []

    await client.delete(
        f"/api/wishlist/{event['id']}", headers=auth_headers(other_token)
    )
    unchanged_list = await client.get(
        "/api/wishlist", headers=auth_headers(user_token)
    )
    assert [item["id"] for item in unchanged_list.json()] == [event["id"]]


async def test_wishlist_rejects_missing_event(client, user_token):
    response = await client.post(
        "/api/wishlist/999999", headers=auth_headers(user_token)
    )

    assert response.status_code == 404


async def test_manager_bookings_are_scoped_to_owned_events(
    client, admin_token, user_token, event_payload
):
    credentials = {
        "email": "dashboard-manager@example.com",
        "password": "Sup3rSecret!",
    }
    registration = await register_user(
        client,
        credentials["email"],
        credentials["password"],
        account_type="manager",
    )
    assert registration.status_code == 201
    application = (
        await client.get(
            "/api/auth/manager-applications", headers=auth_headers(admin_token)
        )
    ).json()[0]
    approved = await client.post(
        f"/api/auth/manager-applications/{application['id']}/approve",
        headers=auth_headers(admin_token),
    )
    assert approved.status_code == 204
    manager_token = await login_token(
        client,
        credentials["email"],
        credentials["password"],
        account_type="manager",
    )

    managed_event = await create_event(
        client, manager_token, event_payload(name="Managed concert")
    )
    other_event = await create_event(
        client, admin_token, event_payload(name="Admin concert")
    )
    managed_booking_response = await book_tickets(
        client, user_token, managed_event["id"], tickets=2
    )
    other_booking_response = await book_tickets(
        client, user_token, other_event["id"], tickets=1
    )
    assert managed_booking_response.status_code == 201
    assert other_booking_response.status_code == 201

    response = await client.get(
        "/api/bookings/manage", headers=auth_headers(manager_token)
    )

    assert response.status_code == 200
    assert [booking["id"] for booking in response.json()] == [
        managed_booking_response.json()["id"]
    ]
    assert response.json()[0]["customer_email"]


async def test_customer_cannot_access_manager_bookings(client, user_token):
    response = await client.get(
        "/api/bookings/manage", headers=auth_headers(user_token)
    )

    assert response.status_code == 403
