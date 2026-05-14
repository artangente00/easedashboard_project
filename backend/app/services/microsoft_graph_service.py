"""Microsoft Graph API service — OAuth + Calendar/Teams integration.

Uses MSAL for OAuth2 authorization code flow and httpx for Graph API calls.
Tokens stored encrypted in microsoft_oauth_tokens table using existing Fernet pattern.
"""
from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Optional

import httpx
from cryptography.fernet import Fernet
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings

logger = logging.getLogger(__name__)

GRAPH_BASE = "https://graph.microsoft.com/v1.0"
SCOPES = ["Calendars.ReadWrite", "OnlineMeetings.ReadWrite", "User.Read"]


def _get_fernet() -> Fernet:
    return Fernet(settings.CREDENTIAL_ENCRYPTION_KEY.encode())


def _encrypt(value: str) -> str:
    return _get_fernet().encrypt(value.encode()).decode()


def _decrypt(value: str) -> str:
    return _get_fernet().decrypt(value.encode()).decode()


# ── OAuth ────────────────────────────────────────────────────────────────────

def get_auth_url(state: str = "") -> str:
    """Generate the Microsoft OAuth authorization URL."""
    import msal

    app = msal.ConfidentialClientApplication(
        settings.MICROSOFT_CLIENT_ID,
        authority=f"https://login.microsoftonline.com/{settings.MICROSOFT_TENANT_ID}",
        client_credential=settings.MICROSOFT_CLIENT_SECRET,
    )
    return app.get_authorization_request_url(
        scopes=SCOPES,
        redirect_uri=settings.MICROSOFT_REDIRECT_URI,
        state=state,
    )


async def exchange_code(
    db: AsyncSession,
    *,
    code: str,
    user_id: str,
    tenant_id: str,
) -> dict:
    """Exchange authorization code for tokens and store them encrypted."""
    import msal

    app = msal.ConfidentialClientApplication(
        settings.MICROSOFT_CLIENT_ID,
        authority=f"https://login.microsoftonline.com/{settings.MICROSOFT_TENANT_ID}",
        client_credential=settings.MICROSOFT_CLIENT_SECRET,
    )
    result = app.acquire_token_by_authorization_code(
        code,
        scopes=SCOPES,
        redirect_uri=settings.MICROSOFT_REDIRECT_URI,
    )

    if "error" in result:
        raise ValueError(f"OAuth error: {result.get('error_description', result['error'])}")

    access_token = result["access_token"]
    refresh_token = result.get("refresh_token", "")
    expires_in = result.get("expires_in", 3600)
    expires_at = datetime.now(timezone.utc).__add__(__import__("datetime").timedelta(seconds=expires_in))

    # Get Microsoft user ID
    ms_user_id = None
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{GRAPH_BASE}/me",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if resp.status_code == 200:
                ms_user_id = resp.json().get("id")
    except Exception as e:
        logger.warning("Could not fetch Microsoft user profile: %s", e)

    # Upsert token
    await db.execute(
        text("""
            INSERT INTO microsoft_oauth_tokens (
                id, tenant_id, user_id, access_token, refresh_token,
                expires_at, scope, microsoft_user_id
            ) VALUES (
                gen_random_uuid(), :tenant_id, :user_id, :access_token, :refresh_token,
                :expires_at, :scope, :ms_user_id
            )
            ON CONFLICT (tenant_id, user_id) DO UPDATE SET
                access_token = EXCLUDED.access_token,
                refresh_token = EXCLUDED.refresh_token,
                expires_at = EXCLUDED.expires_at,
                scope = EXCLUDED.scope,
                microsoft_user_id = EXCLUDED.microsoft_user_id,
                updated_at = now()
        """),
        {
            "tenant_id": tenant_id,
            "user_id": user_id,
            "access_token": _encrypt(access_token),
            "refresh_token": _encrypt(refresh_token),
            "expires_at": expires_at,
            "scope": " ".join(SCOPES),
            "ms_user_id": ms_user_id,
        },
    )
    await db.commit()

    return {"ok": True, "microsoft_user_id": ms_user_id}


async def _get_valid_token(db: AsyncSession, user_id: str) -> Optional[str]:
    """Get a valid access token, refreshing if expired."""
    result = await db.execute(
        text("""
            SELECT access_token, refresh_token, expires_at
            FROM microsoft_oauth_tokens
            WHERE user_id = :user_id
            LIMIT 1
        """),
        {"user_id": user_id},
    )
    row = result.mappings().fetchone()
    if not row:
        return None

    access_token = _decrypt(row["access_token"])
    expires_at = row["expires_at"]

    # If token still valid (with 5 min buffer), use it
    if expires_at and expires_at > datetime.now(timezone.utc).__add__(__import__("datetime").timedelta(minutes=5)):
        return access_token

    # Refresh the token
    refresh_token = _decrypt(row["refresh_token"])
    if not refresh_token:
        return None

    try:
        import msal
        app = msal.ConfidentialClientApplication(
            settings.MICROSOFT_CLIENT_ID,
            authority=f"https://login.microsoftonline.com/{settings.MICROSOFT_TENANT_ID}",
            client_credential=settings.MICROSOFT_CLIENT_SECRET,
        )
        result = app.acquire_token_by_refresh_token(refresh_token, scopes=SCOPES)

        if "error" in result:
            logger.warning("Token refresh failed: %s", result.get("error_description"))
            return None

        new_access = result["access_token"]
        new_refresh = result.get("refresh_token", refresh_token)
        new_expires = datetime.now(timezone.utc).__add__(
            __import__("datetime").timedelta(seconds=result.get("expires_in", 3600))
        )

        await db.execute(
            text("""
                UPDATE microsoft_oauth_tokens
                SET access_token = :access_token,
                    refresh_token = :refresh_token,
                    expires_at = :expires_at,
                    updated_at = now()
                WHERE user_id = :user_id
            """),
            {
                "access_token": _encrypt(new_access),
                "refresh_token": _encrypt(new_refresh),
                "expires_at": new_expires,
                "user_id": user_id,
            },
        )
        await db.commit()
        return new_access
    except Exception as e:
        logger.error("Failed to refresh Microsoft token: %s", e)
        return None


# ── Graph API Calls ──────────────────────────────────────────────────────────

async def create_teams_meeting(
    db: AsyncSession,
    *,
    user_id: str,
    subject: str,
    start_date: str,
    start_time: str = "09:00",
    end_date: str = "",
    end_time: str = "10:00",
    attendees: list = None,
) -> Optional[dict]:
    """Create a calendar event with Teams meeting in Outlook via Graph API."""
    token = await _get_valid_token(db, user_id)
    if not token:
        logger.warning("No valid Microsoft token for user %s", user_id)
        return None

    end_date = end_date or start_date
    event_body = {
        "subject": subject,
        "start": {
            "dateTime": f"{start_date}T{start_time}:00",
            "timeZone": "America/New_York",
        },
        "end": {
            "dateTime": f"{end_date}T{end_time}:00",
            "timeZone": "America/New_York",
        },
        "isOnlineMeeting": True,
        "onlineMeetingProvider": "teamsForBusiness",
    }

    if attendees:
        event_body["attendees"] = [
            {
                "emailAddress": {"address": a.get("email", a) if isinstance(a, dict) else a},
                "type": "required",
            }
            for a in attendees
        ]

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{GRAPH_BASE}/me/events",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                },
                json=event_body,
            )
            if resp.status_code in (200, 201):
                data = resp.json()
                return {
                    "id": data.get("id"),
                    "join_url": data.get("onlineMeeting", {}).get("joinUrl"),
                    "web_link": data.get("webLink"),
                }
            else:
                logger.error("Graph API create event failed: %s %s", resp.status_code, resp.text)
                return None
    except Exception as e:
        logger.error("Failed to create Teams meeting: %s", e)
        return None


async def list_calendar_events(
    db: AsyncSession,
    *,
    user_id: str,
    start_date: str,
    end_date: str,
) -> list:
    """Fetch calendar events from Outlook via Graph API."""
    token = await _get_valid_token(db, user_id)
    if not token:
        return []

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{GRAPH_BASE}/me/calendarview",
                headers={"Authorization": f"Bearer {token}", "Prefer": 'outlook.timezone="America/New_York"'},
                params={
                    "startDateTime": f"{start_date}T00:00:00",
                    "endDateTime": f"{end_date}T23:59:59",
                    "$top": 100,
                    "$select": "id,subject,start,end,isOnlineMeeting,onlineMeeting,location,attendees",
                },
            )
            if resp.status_code == 200:
                return resp.json().get("value", [])
            logger.warning("Graph calendarview failed: %s", resp.status_code)
            return []
    except Exception as e:
        logger.error("Failed to list Outlook events: %s", e)
        return []


async def get_connection_status(db: AsyncSession, user_id: str) -> dict:
    """Check if user has a connected Microsoft account."""
    result = await db.execute(
        text("""
            SELECT microsoft_user_id, expires_at, updated_at
            FROM microsoft_oauth_tokens
            WHERE user_id = :user_id
            LIMIT 1
        """),
        {"user_id": user_id},
    )
    row = result.mappings().fetchone()
    if not row:
        return {"connected": False}

    return {
        "connected": True,
        "microsoft_user_id": row.get("microsoft_user_id"),
        "token_expires_at": str(row.get("expires_at")),
    }


async def disconnect(db: AsyncSession, user_id: str) -> dict:
    """Remove stored Microsoft tokens for a user."""
    await db.execute(
        text("DELETE FROM microsoft_oauth_tokens WHERE user_id = :user_id"),
        {"user_id": user_id},
    )
    await db.commit()
    return {"ok": True}
