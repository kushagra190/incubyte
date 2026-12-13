def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


async def register_user(
    client, email: str, password: str, account_type: str = "candidate"
):
    return await client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": password,
            "account_type": account_type,
            "terms_accepted": True,
        },
    )


async def login_token(client, email: str, password: str, account_type: str = "candidate") -> str:
    response = await client.post(
        "/api/auth/login",
        json={"email": email, "password": password, "account_type": account_type},
    )
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


async def create_event(client, admin_token: str, payload: dict) -> dict:
    response = await client.post("/api/events", json=payload, headers=auth_headers(admin_token))
    assert response.status_code == 201, response.text
    return response.json()


async def book_tickets(client, token: str, event_id: int, tickets: int):
    return await client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=auth_headers(token),
    )


async def find_event(client, event_id: int) -> dict | None:
    response = await client.get("/api/events/search", params={"limit": 100})
    assert response.status_code == 200, response.text
    for event in response.json():
        if event["id"] == event_id:
            return event
    return None
