from datetime import datetime, timedelta, timezone

import jwt
import pytest
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.rate_limit import RateLimiter
from app.core.security import hash_password, verify_password
from app.main import app
from tests.helpers import auth_headers, create_event, register_user


async def test_security_headers_are_present(client):
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert response.headers["Cache-Control"] == "no-store"


async def test_cors_allows_configured_origin(client):
    response = await client.get(
        "/api/health", headers={"Origin": "http://localhost:5173"}
    )
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


async def test_cors_blocks_unlisted_origin(client):
    response = await client.get(
        "/api/health", headers={"Origin": "http://evil.example.com"}
    )
    assert "access-control-allow-origin" not in response.headers


def test_password_hashing_uses_argon2id():
    hashed = hash_password("Sup3rSecret!")
    assert hashed.startswith("$argon2id$")
    assert "Sup3rSecret!" not in hashed
    assert verify_password("Sup3rSecret!", hashed) is True
    assert verify_password("WrongPass1", hashed) is False


async def test_expired_token_is_rejected(client, user_credentials):
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": "1",
        "role": "user",
        "iat": now - timedelta(hours=2),
        "exp": now - timedelta(hours=1),
    }
    expired = jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)
    response = await client.get("/api/bookings/me", headers=auth_headers(expired))
    assert response.status_code == 401


async def test_tampered_token_is_rejected(client, user_token):
    replacement = "a" if not user_token.endswith("a") else "b"
    tampered = f"{user_token[:-1]}{replacement}"
    response = await client.get("/api/bookings/me", headers=auth_headers(tampered))
    assert response.status_code == 401


async def test_token_signed_with_wrong_secret_is_rejected(client, user_credentials):
    now = datetime.now(timezone.utc)
    payload = {"sub": "1", "role": "admin", "iat": now, "exp": now + timedelta(hours=1)}
    forged = jwt.encode(payload, "forged-secret-key-that-is-long-enough-0123456789", algorithm="HS256")
    response = await client.get("/api/bookings/me", headers=auth_headers(forged))
    assert response.status_code == 401


async def test_regular_user_cannot_access_admin_routes(client, user_token, event_payload):
    response = await client.post(
        "/api/events", json=event_payload(), headers=auth_headers(user_token)
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Admin privileges required"


def test_weak_secret_key_fails_fast(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "short")
    with pytest.raises(ValidationError):
        Settings()


async def test_sql_injection_attempt_in_search_is_inert(client, admin_token, event_payload):
    await create_event(client, admin_token, event_payload(name="Still Here"))
    response = await client.get(
        "/api/events/search", params={"name": "'; DROP TABLE events;--"}
    )
    assert response.status_code == 200
    assert response.json() == []
    follow_up = await client.get("/api/events/search", params={"name": "Still Here"})
    assert len(follow_up.json()) == 1


async def test_like_wildcards_in_search_are_escaped(client, admin_token, event_payload):
    await create_event(client, admin_token, event_payload(name="100% Real"))
    await create_event(client, admin_token, event_payload(name="Fake Percent"))
    response = await client.get("/api/events/search", params={"name": "%"})
    assert response.status_code == 200
    assert all(event["name"] == "100% Real" for event in response.json())


async def test_rate_limiting_returns_429(client, user_credentials):
    app.state.rate_limiter = RateLimiter(2, 60)
    try:
        first = await client.post(
            "/api/auth/login",
            json={"email": user_credentials["email"], "password": "WrongPass1"},
        )
        second = await client.post(
            "/api/auth/login",
            json={"email": user_credentials["email"], "password": "WrongPass1"},
        )
        third = await client.post(
            "/api/auth/login",
            json={"email": user_credentials["email"], "password": "WrongPass1"},
        )
        assert first.status_code == 401
        assert second.status_code == 401
        assert third.status_code == 429
        assert third.json()["detail"] == "Too many requests, please try again later"
    finally:
        app.state.rate_limiter = RateLimiter(100000, 60)


async def test_validation_error_shape_is_clean(client, admin_token):
    response = await client.post("/api/events", json={}, headers=auth_headers(admin_token))
    assert response.status_code == 422
    body = response.json()
    assert body["detail"] == "Invalid request data"
    assert isinstance(body["errors"], list) and len(body["errors"]) > 0
    assert all("field" in error and "message" in error for error in body["errors"])
    assert "traceback" not in response.text.lower()


async def test_missing_event_error_is_clean_json(client, user_token):
    response = await client.post(
        "/api/events/999999/book", json={"tickets": 1}, headers=auth_headers(user_token)
    )
    assert response.status_code == 404
    assert response.json() == {"detail": "Event not found"}


async def test_malformed_json_body_is_rejected_cleanly(client, admin_token):
    response = await client.post(
        "/api/events",
        content=b"{not valid json",
        headers={**auth_headers(admin_token), "Content-Type": "application/json"},
    )
    assert response.status_code == 422
    assert response.json()["detail"] == "Invalid request data"


async def test_register_response_never_contains_password_material(client):
    response = await register_user(client, "privacy@example.com", "Sup3rSecret!")
    assert response.status_code == 201
    body = response.json()
    assert "password" not in body
    assert "password_hash" not in body
    assert "$argon2" not in response.text
