"""Notifications API — in-app alerts, preferences, and lead follow-up reminders."""
from __future__ import annotations

import logging
import uuid as _uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.services.notification_service import ALL_EVENT_TYPES

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/notifications", tags=["notifications"])


# ── Helpers ────────────────────────────────────────────────────────────


async def _get_tenant_id(db: AsyncSession) -> str:
    """Get the current tenant_id from the PostgreSQL session variable.

    The session var is set from the JWT `custom:organization_id` claim. For
    client-portal users this is a UUID; for EASE-team users it can be the
    sentinel string 'ease-hq'. The `notifications.tenant_id` column is UUID,
    so any non-UUID sentinel must be treated as 'no tenant scope' to avoid
    the `invalid UUID 'ease-hq'` cast error we used to get.
    """
    result = await db.execute(
        text("SELECT current_setting('app.current_tenant_ids', true)")
    )
    raw = (result.scalar() or "").strip()
    if not raw:
        return ""
    # Accept only well-formed UUIDs; anything else (e.g. 'ease-hq' sentinel)
    # means "internal team — show all tenants", which for EASE staff is the
    # correct behavior.
    try:
        _uuid.UUID(raw)
        return raw
    except (ValueError, AttributeError):
        return ""


@router.get("")
async def list_notifications(
    limit: int = 30,
    offset: int = 0,
    unread_only: bool = False,
    event_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List notifications for the current user, newest first."""
    tenant_id = await _get_tenant_id(db)
    conditions = ["dismissed = FALSE"]
    params: dict = {"limit": limit, "offset": offset}

    # Tenant isolation
    if tenant_id:
        conditions.append("tenant_id = :tenant_id")
        params["tenant_id"] = tenant_id

    if unread_only:
        conditions.append("read = FALSE")
    if event_type:
        conditions.append("type = :event_type")
        params["event_type"] = event_type

    # Scope to current user if user_id is set on notifications
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    if user_id:
        conditions.append("(user_id = :user_id OR user_id IS NULL)")
        params["user_id"] = user_id

    where = "WHERE " + " AND ".join(conditions)

    # Dedup: when multiple notifications exist for the same entity (e.g.
    # repeated lead follow-up reminders), keep only the most recent one.
    # DISTINCT ON (entity_type, entity_id) with a fallback to id for
    # notifications that have no entity_id.
    dedup_order = "ORDER BY COALESCE(entity_id, id::text), entity_type, created_at DESC"
    dedup_distinct = "DISTINCT ON (COALESCE(entity_id, id::text), entity_type)"

    try:
        result = await db.execute(
            text(f"""
                SELECT * FROM (
                    SELECT {dedup_distinct}
                           id, type, title, body, link, read, data,
                           entity_type, entity_id, created_at
                    FROM notifications
                    {where}
                    {dedup_order}
                ) deduped
                ORDER BY created_at DESC
                LIMIT :limit OFFSET :offset
            """),
            params,
        )
        items = [dict(r._mapping) for r in result.fetchall()]
    except Exception:
        logger.exception("list_notifications: falling back without `data` column")
        result = await db.execute(
            text(f"""
                SELECT * FROM (
                    SELECT {dedup_distinct}
                           id, type, title, body, link, read,
                           entity_type, entity_id, created_at
                    FROM notifications
                    {where}
                    {dedup_order}
                ) deduped
                ORDER BY created_at DESC
                LIMIT :limit OFFSET :offset
            """),
            params,
        )
        items = [dict(r._mapping) for r in result.fetchall()]
        for item in items:
            item["data"] = {}

    # Unread count (same tenant + user scope)
    count_conditions = ["read = FALSE", "dismissed = FALSE"]
    count_params: dict = {}
    if tenant_id:
        count_conditions.append("tenant_id = :tenant_id")
        count_params["tenant_id"] = tenant_id
    if user_id:
        count_conditions.append("(user_id = :user_id OR user_id IS NULL)")
        count_params["user_id"] = user_id

    count_where = "WHERE " + " AND ".join(count_conditions)
    count_result = await db.execute(
        text(f"""
            SELECT COUNT(*) AS cnt FROM (
                SELECT DISTINCT ON (COALESCE(entity_id, id::text), entity_type) id
                FROM notifications
                {count_where}
                ORDER BY COALESCE(entity_id, id::text), entity_type, created_at DESC
            ) deduped
        """),
        count_params,
    )
    unread = count_result.scalar() or 0

    return {"items": items, "total": len(items), "unread": unread}


@router.post("/{notification_id}/read")
async def mark_read(
    notification_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    tenant_id = await _get_tenant_id(db)
    query = "UPDATE notifications SET read = TRUE WHERE id = :id"
    params: dict = {"id": notification_id}
    if tenant_id:
        query += " AND tenant_id = :tenant_id"
        params["tenant_id"] = tenant_id
    await db.execute(text(query), params)
    await db.commit()
    return {"ok": True}


@router.post("/{notification_id}/dismiss")
async def dismiss_notification(
    notification_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    tenant_id = await _get_tenant_id(db)
    query = "UPDATE notifications SET dismissed = TRUE WHERE id = :id"
    params: dict = {"id": notification_id}
    if tenant_id:
        query += " AND tenant_id = :tenant_id"
        params["tenant_id"] = tenant_id
    await db.execute(text(query), params)
    await db.commit()
    return {"ok": True}


@router.put("/read-all")
async def mark_all_read(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Mark all unread notifications as read for the current user."""
    tenant_id = await _get_tenant_id(db)
    user_id = str(current_user.id) if hasattr(current_user, "id") else None

    conditions = ["read = FALSE"]
    params: dict = {}
    if tenant_id:
        conditions.append("tenant_id = :tenant_id")
        params["tenant_id"] = tenant_id
    if user_id:
        conditions.append("(user_id = :user_id OR user_id IS NULL)")
        params["user_id"] = user_id

    where = " AND ".join(conditions)
    await db.execute(
        text(f"UPDATE notifications SET read = TRUE WHERE {where}"),
        params,
    )
    await db.commit()
    return {"ok": True}


# ── Notification Preferences ────────────────────────────────────────────────


class PreferenceUpdate(BaseModel):
    event_type: str
    email_enabled: bool = True
    in_app_enabled: bool = True


@router.get("/preferences")
async def get_preferences(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get notification preferences for the current user.

    Returns all event types with defaults for any not yet configured.
    """
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    if not user_id:
        return {"preferences": []}

    tenant_id = await _get_tenant_id(db)
    pref_query = (
        "SELECT event_type, email_enabled, in_app_enabled "
        "FROM user_notification_preferences "
        "WHERE user_id = :user_id"
    )
    pref_params: dict = {"user_id": user_id}
    if tenant_id:
        pref_query += " AND tenant_id = :tenant_id"
        pref_params["tenant_id"] = tenant_id

    try:
        result = await db.execute(text(pref_query), pref_params)
        saved = {r["event_type"]: dict(r._mapping) for r in result.fetchall()}
    except Exception:
        # Migration 095 creates user_notification_preferences; if the table
        # is not yet present, fall through to defaults instead of 500ing.
        logger.exception("get_preferences: preferences table unavailable")
        await db.rollback()
        saved = {}

    # Return all event types, defaulting to enabled
    preferences = []
    for et in ALL_EVENT_TYPES:
        if et in saved:
            preferences.append(saved[et])
        else:
            preferences.append({
                "event_type": et,
                "email_enabled": True,
                "in_app_enabled": True,
            })

    return {"preferences": preferences}


@router.put("/preferences")
async def update_preferences(
    body: list[PreferenceUpdate],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Update notification preferences for the current user (upsert)."""
    user_id = str(current_user.id) if hasattr(current_user, "id") else None
    if not user_id:
        return {"ok": False, "error": "No user context"}

    tenant_id = await _get_tenant_id(db)

    for pref in body:
        if pref.event_type not in ALL_EVENT_TYPES:
            continue
        await db.execute(
            text("""
                INSERT INTO user_notification_preferences
                    (id, tenant_id, user_id, event_type, email_enabled, in_app_enabled)
                VALUES
                    (:id, :tenant_id, :user_id, :event_type, :email_enabled, :in_app_enabled)
                ON CONFLICT (tenant_id, user_id, event_type)
                DO UPDATE SET
                    email_enabled = EXCLUDED.email_enabled,
                    in_app_enabled = EXCLUDED.in_app_enabled,
                    updated_at = now()
            """),
            {
                "id": str(_uuid.uuid4()),
                "tenant_id": tenant_id or None,
                "user_id": user_id,
                "event_type": pref.event_type,
                "email_enabled": pref.email_enabled,
                "in_app_enabled": pref.in_app_enabled,
            },
        )

    await db.commit()
    return {"ok": True}


@router.post("/check-follow-ups")
async def check_follow_up_reminders(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Check for leads with overdue or upcoming follow-ups and create notifications.

    This can be called manually or by a scheduled job. It avoids creating
    duplicate notifications by checking entity_type + entity_id uniqueness
    within the last 24 hours.
    """
    tenant_id = await _get_tenant_id(db)

    # Find leads with follow-ups that are due today or overdue
    lead_query = """
        SELECT id, full_name, company_name, next_follow_up_at
        FROM leads
        WHERE archived = FALSE
          AND next_follow_up_at IS NOT NULL
          AND next_follow_up_at <= now() + interval '1 day'
          AND status NOT IN ('CONVERTED', 'NOT_INTERESTED')
    """
    lead_params: dict = {}
    if tenant_id:
        lead_query += " AND tenant_id = :tenant_id"
        lead_params["tenant_id"] = tenant_id
    lead_query += " ORDER BY next_follow_up_at ASC"

    result = await db.execute(text(lead_query), lead_params)
    leads = [dict(r._mapping) for r in result.fetchall()]

    created = 0
    for lead in leads:
        # Check if a notification was already created for this lead in the last 24h
        dedup_query = """
            SELECT id FROM notifications
            WHERE entity_type = 'lead_follow_up'
              AND entity_id = :lead_id
              AND created_at > now() - interval '24 hours'
        """
        dedup_params: dict = {"lead_id": str(lead["id"])}
        if tenant_id:
            dedup_query += " AND tenant_id = :tenant_id"
            dedup_params["tenant_id"] = tenant_id
        dedup_query += " LIMIT 1"

        existing = await db.execute(text(dedup_query), dedup_params)
        if existing.fetchone():
            continue

        is_overdue = lead["next_follow_up_at"].timestamp() < __import__('time').time()
        name = lead["full_name"] or lead["company_name"] or "Unknown"
        title = f"{'Overdue' if is_overdue else 'Upcoming'} follow-up: {name}"
        body = f"Follow-up {'was due' if is_overdue else 'due'} {lead['next_follow_up_at'].strftime('%b %d, %Y at %I:%M %p')}"

        await db.execute(
            text("""
                INSERT INTO notifications (id, tenant_id, type, title, body, link, entity_type, entity_id)
                VALUES (:id, :tenant_id, 'FOLLOW_UP_REMINDER', :title, :body, :link, 'lead_follow_up', :entity_id)
            """),
            {
                "id": str(_uuid.uuid4()),
                "tenant_id": tenant_id or None,
                "title": title,
                "body": body,
                "link": f"/leads/{lead['id']}",
                "entity_id": str(lead["id"]),
            },
        )
        created += 1

    await db.commit()
    return {"checked": len(leads), "notifications_created": created}
