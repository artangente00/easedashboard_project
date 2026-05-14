"""Calendar API — unified compliance calendar with manual events + auto-sync."""
from __future__ import annotations

import logging
import uuid as _uuid
from datetime import date, time as _time

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/calendar", tags=["calendar"])


# ── Schemas ──────────────────────────────────────────────────────────────

class CalendarEventCreate(BaseModel):
    client_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    event_type: str = "custom"
    start_date: str  # YYYY-MM-DD
    end_date: Optional[str] = None
    start_time: Optional[str] = None  # HH:MM
    end_time: Optional[str] = None
    all_day: bool = True
    state: Optional[str] = None
    color: Optional[str] = None
    location: Optional[str] = None
    attendees: Optional[list] = None
    online_meeting_url: Optional[str] = None
    create_teams_meeting: bool = False


class CalendarEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_type: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    all_day: Optional[bool] = None
    state: Optional[str] = None
    color: Optional[str] = None
    location: Optional[str] = None
    attendees: Optional[list] = None
    online_meeting_url: Optional[str] = None


# ── GET /calendar/events ─────────────────────────────────────────────────

@router.get("/events")
async def list_calendar_events(
    client_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    event_type: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List calendar events with optional filters."""
    conditions = ["ce.deleted_at IS NULL"]
    params: dict = {}

    if client_id:
        conditions.append("ce.client_id = :client_id")
        params["client_id"] = client_id

    if start_date:
        conditions.append("(ce.end_date >= :start_date OR (ce.end_date IS NULL AND ce.start_date >= :start_date))")
        params["start_date"] = date.fromisoformat(start_date)

    if end_date:
        conditions.append("ce.start_date <= :end_date")
        params["end_date"] = date.fromisoformat(end_date)

    if event_type:
        conditions.append("ce.event_type = :event_type")
        params["event_type"] = event_type

    if state:
        conditions.append("ce.state = :state")
        params["state"] = state

    where = " AND ".join(conditions)

    result = await db.execute(
        text(f"""
            SELECT ce.*,
                   c.name AS client_name
            FROM calendar_events ce
            LEFT JOIN clients c ON c.id = ce.client_id
            WHERE {where}
            ORDER BY ce.start_date ASC, ce.start_time ASC NULLS LAST
            LIMIT 500
        """),
        params,
    )
    items = [dict(r._mapping) for r in result.fetchall()]

    return {"items": items, "total": len(items)}


# ── POST /calendar/events ────────────────────────────────────────────────

@router.post("/events")
async def create_calendar_event(
    body: CalendarEventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a manual calendar event."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create calendar events")
    event_id = str(_uuid.uuid4())

    # If Teams meeting requested and user has Microsoft connected, create it
    online_meeting_url = body.online_meeting_url
    microsoft_event_id = None

    if body.create_teams_meeting:
        try:
            from app.services.microsoft_graph_service import create_teams_meeting
            ms_result = await create_teams_meeting(
                db=db,
                user_id=current_user.sub,
                subject=body.title,
                start_date=body.start_date,
                start_time=body.start_time or "09:00",
                end_date=body.end_date or body.start_date,
                end_time=body.end_time or "10:00",
                attendees=body.attendees or [],
            )
            if ms_result:
                online_meeting_url = ms_result.get("join_url")
                microsoft_event_id = ms_result.get("id")
        except Exception as e:
            logger.warning("Could not create Teams meeting: %s", e)

    # Convert string dates/times to Python objects for asyncpg
    def _parse_date(s: str | None) -> date | None:
        if not s: return None
        return date.fromisoformat(s)

    def _parse_time(s: str | None) -> _time | None:
        if not s: return None
        parts = s.split(":")
        return _time(int(parts[0]), int(parts[1]))

    await db.execute(
        text("""
            INSERT INTO calendar_events (
                id, tenant_id, client_id, title, description, event_type,
                start_date, end_date, start_time, end_time, all_day,
                source, state, color, location, attendees,
                online_meeting_url, microsoft_event_id, created_by
            ) VALUES (
                :id, :tenant_id, :client_id, :title, :description, :event_type,
                :start_date, :end_date, :start_time, :end_time, :all_day,
                'manual', :state, :color, :location, CAST(:attendees AS jsonb),
                :online_meeting_url, :microsoft_event_id, :created_by
            )
        """),
        {
            "id": event_id,
            "tenant_id": current_user.sub,
            "client_id": body.client_id,
            "title": body.title,
            "description": body.description,
            "event_type": body.event_type,
            "start_date": _parse_date(body.start_date),
            "end_date": _parse_date(body.end_date),
            "start_time": _parse_time(body.start_time),
            "end_time": _parse_time(body.end_time),
            "all_day": body.all_day,
            "state": body.state,
            "color": body.color,
            "location": body.location,
            "attendees": __import__("json").dumps(body.attendees) if body.attendees else None,
            "online_meeting_url": online_meeting_url,
            "microsoft_event_id": microsoft_event_id,
            "created_by": await resolve_internal_user_id(db, current_user),
        },
    )
    await db.commit()
    return {"id": event_id, "ok": True}


# ── PATCH /calendar/events/{id} ─────────────────────────────────────────

@router.patch("/events/{event_id}")
async def update_calendar_event(
    event_id: str,
    body: CalendarEventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update a calendar event."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update calendar events")
    updates = []
    params: dict = {"id": event_id}

    for field in [
        "title", "description", "event_type", "start_date", "end_date",
        "start_time", "end_time", "all_day", "state", "color",
        "location", "online_meeting_url",
    ]:
        val = getattr(body, field, None)
        if val is not None:
            updates.append(f"{field} = :{field}")
            params[field] = val

    if body.attendees is not None:
        updates.append("attendees = CAST(:attendees AS jsonb)")
        params["attendees"] = __import__("json").dumps(body.attendees)

    if not updates:
        return {"ok": True, "message": "Nothing to update"}

    updates.append("updated_at = now()")
    set_clause = ", ".join(updates)

    await db.execute(
        text(f"UPDATE calendar_events SET {set_clause} WHERE id = :id AND deleted_at IS NULL"),
        params,
    )
    await db.commit()
    return {"ok": True}


# ── DELETE /calendar/events/{id} ─────────────────────────────────────────

@router.delete("/events/{event_id}")
async def delete_calendar_event(
    event_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft-delete a calendar event."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete calendar events")
    await db.execute(
        text("UPDATE calendar_events SET deleted_at = now() WHERE id = :id AND deleted_at IS NULL"),
        {"id": event_id},
    )
    await db.commit()
    return {"ok": True}


# ── POST /calendar/events/sync ──────────────────────────────────────────

@router.post("/events/sync")
async def sync_calendar_events(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to sync calendar events")
    """Sync auto-generated compliance events from config tables and obligations."""
    from app.services.calendar_sync import sync_all_calendar_events
    result = await sync_all_calendar_events(db)
    await db.commit()
    return result
