from datetime import timezone

import jwt
import pytest
from sqlalchemy import select

from app.core.config import get_settings
from app.models.user import User
from app.services import auth_service
from tests.helpers import auth_headers, login_token, register_user


@pytest.mark.parametrize("terms_accepted", [None, False], ids=["missing", "false"])
async def test_register_requires_terms_acceptance(client, terms_accepted):
    payload = {"email": "terms-required@example.com", "password": "Sup3rSecret!"}
    if terms_accepted is not None:
        payload["terms_accepted"] = terms_accepted

    response = await client.post("/api/auth/register", json=payload)

    assert response.status_code == 422


async def test_register_records_server_terms_acceptance(client, session_factory):
    response = await client.post(
        "/api/auth/register",
        json={
            "email": "terms-accepted@example.com",
            "password": "Sup3rSecret!",
            "terms_accepted": True,
            "terms_version": "client-selected-version",
        },
    )

    assert response.status_code == 201
    async with session_factory() as session:
        user = await session.scalar(
            select(User).where(User.email == "terms-accepted@example.com")
        )

    assert user is not None
    assert user.terms_accepted_at is not None
    assert user.terms_accepted_at.tzinfo is not None
    assert user.terms_accepted_at.utcoffset() == timezone.utc.utcoffset(
        user.terms_accepted_at
    )
    assert user.terms_version == "1.0"


async def test_legacy_user_must_accept_terms_at_login_and_acceptance_is_stored(
    client, session_factory
):
    email = "legacy-terms@example.com"
    password = "Sup3rSecret!"
    registration = await register_user(client, email, password)
    assert registration.status_code == 201
    async with session_factory() as session:
        user = await session.scalar(select(User).where(User.email == email))
        user.terms_accepted_at = None
        user.terms_version = None
        await session.commit()

    for login_payload in (
        {"email": email, "password": password},
        {"email": email, "password": password, "terms_accepted": False},
    ):
        response = await client.post("/api/auth/login", json=login_payload)
        assert response.status_code == 400
        assert response.json()["detail"] == (
            "You must accept the Terms & Conditions to continue"
        )

    response = await client.post(
        "/api/auth/login",
        json={"email": email, "password": password, "terms_accepted": True},
    )

    assert response.status_code == 200
    async with session_factory() as session:
        user = await session.scalar(select(User).where(User.email == email))
    assert user.terms_accepted_at is not None
    assert user.terms_accepted_at.tzinfo is not None
    assert user.terms_version == "1.0"


async def test_accepted_user_logs_in_without_terms_field_and_acceptance_is_immutable(
    client, session_factory
):
    email = "terms-already-accepted@example.com"
    password = "Sup3rSecret!"
    registration = await register_user(client, email, password)
    assert registration.status_code == 201

    async with session_factory() as session:
        user = await session.scalar(select(User).where(User.email == email))
        accepted_at = user.terms_accepted_at
        terms_version = user.terms_version

    login_without_terms = await client.post(
        "/api/auth/login", json={"email": email, "password": password}
    )
    assert login_without_terms.status_code == 200

    login_declining_terms = await client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": password,
            "terms_accepted": False,
        },
    )
    assert login_declining_terms.status_code == 200

    async with session_factory() as session:
        user = await session.scalar(select(User).where(User.email == email))
    assert user.terms_accepted_at == accepted_at
    assert user.terms_version == terms_version == "1.0"


async def test_register_creates_user_without_leaking_password(client):
    response = await register_user(client, "newuser@example.com", "Sup3rSecret!")
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "newuser@example.com"
    assert body["role"] == "user"
    assert body["manager_pending"] is False
    assert "id" in body
    assert "created_at" in body
    assert "password" not in body
    assert "password_hash" not in body


async def test_register_normalizes_email_case_and_whitespace(client):
    response = await register_user(client, "  MixedCase@Example.COM ", "Sup3rSecret!")
    assert response.status_code == 201
    assert response.json()["email"] == "mixedcase@example.com"


async def test_register_rejects_duplicate_email(client):
    first = await register_user(client, "duplicate@example.com", "Sup3rSecret!")
    assert first.status_code == 201
    second = await register_user(client, "DUPLICATE@example.com", "Sup3rSecret!")
    assert second.status_code == 409
    assert second.json()["detail"] == "Email is already registered"


async def test_register_rejects_invalid_email(client):
    response = await register_user(client, "not-an-email", "Sup3rSecret!")
    assert response.status_code == 422


async def test_register_rejects_short_password(client):
    response = await register_user(client, "short@example.com", "Ab1")
    assert response.status_code == 422


async def test_register_rejects_password_without_digit(client):
    response = await register_user(client, "nodigit@example.com", "OnlyLetters!")
    assert response.status_code == 422


async def test_register_rejects_password_without_letter(client):
    response = await register_user(client, "noletter@example.com", "12345678")
    assert response.status_code == 422


async def test_login_returns_jwt_with_expected_claims(client, user_credentials):
    token = await login_token(client, user_credentials["email"], user_credentials["password"])
    claims = jwt.decode(token, options={"verify_signature": False})
    assert claims["role"] == "user"
    assert claims["sub"].isdigit()
    assert claims["exp"] > claims["iat"]


async def test_login_succeeds_with_differently_cased_email(client, user_credentials):
    token = await login_token(client, user_credentials["email"].upper(), user_credentials["password"])
    assert isinstance(token, str) and len(token) > 20


async def test_login_rejects_wrong_password(client, user_credentials):
    response = await client.post(
        "/api/auth/login",
        json={"email": user_credentials["email"], "password": "WrongPass1"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


async def test_login_rejects_unknown_email(client):
    response = await client.post(
        "/api/auth/login",
        json={"email": "ghost@example.com", "password": "Sup3rSecret!"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


async def test_candidate_cannot_sign_in_using_manager_account_type(client, user_credentials):
    response = await client.post(
        "/api/auth/login",
        json={
            "email": user_credentials["email"],
            "password": user_credentials["password"],
            "account_type": "manager",
        },
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "This account does not have approved manager access"


async def test_manager_signup_waits_for_approval_and_manager_login_is_blocked(client):
    email = "pending-manager@example.com"
    password = "Sup3rSecret!"
    response = await register_user(client, email, password, account_type="manager")
    assert response.status_code == 201
    assert response.json()["manager_pending"] is True

    login_response = await client.post(
        "/api/auth/login",
        json={"email": email, "password": password, "account_type": "manager"},
    )
    assert login_response.status_code == 401
    assert login_response.json()["detail"] == "Manager account is awaiting admin approval"


async def test_google_login_verifies_identity_and_creates_account(
    client, session_factory, monkeypatch
):
    settings = get_settings()
    monkeypatch.setattr(settings, "google_client_id", "test-google-client-id")
    monkeypatch.setattr(
        auth_service.id_token,
        "verify_oauth2_token",
        lambda credential, request, audience: {
            "email": "GoogleUser@example.com",
            "email_verified": True,
            "sub": "google-user-id",
        },
    )

    response = await client.post("/api/auth/google", json={"credential": "google-id-token"})

    assert response.status_code == 200
    claims = jwt.decode(response.json()["access_token"], options={"verify_signature": False})
    assert claims["role"] == "user"
    async with session_factory() as session:
        user = await session.scalar(
            select(User).where(User.email == "googleuser@example.com")
        )
    assert user.terms_accepted_at is not None
    assert user.terms_accepted_at.tzinfo is not None
    assert user.terms_version == "1.0"
    bookings = await client.get(
        "/api/bookings/me", headers=auth_headers(response.json()["access_token"])
    )
    assert bookings.status_code == 200


async def test_google_login_rejects_unverified_email(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "google_client_id", "test-google-client-id")
    monkeypatch.setattr(
        auth_service.id_token,
        "verify_oauth2_token",
        lambda credential, request, audience: {
            "email": "unverified@example.com",
            "email_verified": False,
        },
    )

    response = await client.post("/api/auth/google", json={"credential": "google-id-token"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Google account must have a verified email"


async def test_google_login_rejects_invalid_id_token(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "google_client_id", "test-google-client-id")

    def reject_token(credential, request, audience):
        raise ValueError("Invalid token")

    monkeypatch.setattr(auth_service.id_token, "verify_oauth2_token", reject_token)

    response = await client.post("/api/auth/google", json={"credential": "invalid"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid Google credential"


async def test_google_login_reports_missing_client_configuration(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "google_client_id", "")

    response = await client.post("/api/auth/google", json={"credential": "google-id-token"})

    assert response.status_code == 409
    assert response.json()["detail"] == "Google sign-in is not configured"


async def test_protected_route_requires_token(client):
    response = await client.get("/api/bookings/me")
    assert response.status_code == 401


async def test_protected_route_rejects_malformed_authorization_header(client):
    response = await client.get("/api/bookings/me", headers={"Authorization": "not-a-bearer"})
    assert response.status_code == 401


async def test_valid_token_grants_access(client, user_token):
    response = await client.get("/api/bookings/me", headers=auth_headers(user_token))
    assert response.status_code == 200
    assert response.json() == []
