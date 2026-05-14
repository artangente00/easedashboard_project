"""Compliance Huddle + Fireflies integration endpoints."""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import uuid as _uuid
from datetime import datetime, timezone, timedelta
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import fireflies_service

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# Routers
# ─────────────────────────────────────────────────────────────────────────────

router = APIRouter(
    prefix="/clients/{client_id}/compliance-huddle",
    tags=["compliance-huddle"],
)

fireflies_router = APIRouter(
    prefix="/fireflies",
    tags=["fireflies"],
)

webhook_router = APIRouter(
    prefix="/webhooks",
    tags=["webhooks"],
)

# ─────────────────────────────────────────────────────────────────────────────
# Column list (explicit — no SELECT *)
# ─────────────────────────────────────────────────────────────────────────────

_MEETING_COLS = """
    id,
    client_id,
    title,
    meeting_date,
    duration_minutes,
    category,
    notes,
    source,
    attendees,
    summary_overview,
    summary_action_items,
    summary_bullets,
    fireflies_meeting_id,
    fireflies_meeting_url,
    participants_matched,
    created_at
""".strip()

_UNMATCHED_COLS = """
    id,
    fireflies_meeting_id,
    meeting_title   AS title,
    meeting_date,
    participant_emails  AS participants,
    fireflies_meeting_url,
    duration_minutes,
    summary_overview,
    created_at
""".strip()

# ─────────────────────────────────────────────────────────────────────────────
# Pydantic models
# ─────────────────────────────────────────────────────────────────────────────


class MeetingCreate(BaseModel):
    meeting_date: str
    category: str
    title: Optional[str] = None
    notes: Optional[str] = None
    attendees: Optional[list[dict]] = None
    source: Optional[str] = "manual"


class AssignBody(BaseModel):
    client_id: UUID


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────


def _row_to_dict(row: Any) -> dict:
    """Convert a SQLAlchemy Row to a plain dict."""
    return dict(row._mapping)


def _serialize(obj: Any) -> Any:
    """Recursively make an object JSON-serialisable."""
    if isinstance(obj, dict):
        return {k: _serialize(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_serialize(i) for i in obj]
    if isinstance(obj, (datetime,)):
        return obj.isoformat()
    if isinstance(obj, UUID):
        return str(obj)
    return obj


async def _process_transcript(
    transcript: dict,
    db: AsyncSession,
) -> dict:
    """
    Core matching logic shared by /sync and /webhooks/fireflies.

    Returns {"matched": bool, "client_ids": list[str]}
    """
    ff_id = transcript.get("id") or ""
    title = transcript.get("title") or ""
    raw_date = transcript.get("date")  # epoch ms or ISO string
    duration = transcript.get("duration")  # seconds
    meeting_link = transcript.get("meeting_link") or ""
    # Fireflies renamed `attendees` → `meeting_attendees` in a recent schema
    # change. Accept both so the code tolerates either version (and legacy
    # stored transcripts that were fetched under the old name).
    attendees_raw: list[dict] = (
        transcript.get("meeting_attendees")
        or transcript.get("attendees")
        or []
    )
    summary_raw: dict = transcript.get("summary") or {}

    # Parse date
    try:
        if isinstance(raw_date, (int, float)):
            # Fireflies returns epoch milliseconds
            meeting_dt = datetime.fromtimestamp(raw_date / 1000, tz=timezone.utc)
        else:
            meeting_dt = datetime.fromisoformat(str(raw_date).replace("Z", "+00:00"))
    except Exception:
        meeting_dt = datetime.now(tz=timezone.utc)

    duration_minutes: int | None = None
    if duration is not None:
        try:
            duration_minutes = int(duration) // 60
        except Exception:
            pass

    summary_overview = summary_raw.get("overview") or None
    action_items_raw = summary_raw.get("action_items") or []
    summary_bullets = summary_raw.get("shorthand_bullet") or None

    # Normalise action items to list[str]
    if isinstance(action_items_raw, str):
        action_items = [s.strip() for s in action_items_raw.split("\n") if s.strip()]
    elif isinstance(action_items_raw, list):
        action_items = [str(s) for s in action_items_raw]
    else:
        action_items = []

    attendees_json = json.dumps(
        [{"displayName": a.get("displayName", ""), "email": a.get("email", "")} for a in attendees_raw]
    )
    action_items_json = json.dumps(action_items)

    # Filter out EASE team emails
    external_emails = [
        (a.get("email") or "").lower()
        for a in attendees_raw
        if "@easeca.com" not in (a.get("email") or "").lower()
        and (a.get("email") or "").strip()
    ]

    # Match attendee emails → client_ids and lead_ids.
    #
    # Three sources for client matching: `team_members` (HR staff),
    # `client_contacts` (billing/compliance contacts), and `public_users`
    # with a client_id (client-portal users). A Fireflies call with e.g.
    # the client's "Primary Contact" should land under their Huddles tab —
    # the UNION covers all three. Both lookups batch all attendee emails
    # into a single IN-list query (asyncpg ANY) instead of per-email
    # round-trips. UNION already deduplicates client_id; the leads
    # SELECT DISTINCT does the same for id.
    matched_client_ids: list[str] = []
    matched_lead_ids: list[str] = []
    if external_emails:
        client_res = await db.execute(
            text(
                "SELECT client_id FROM ("
                "  SELECT client_id FROM team_members "
                "    WHERE LOWER(email) = ANY(:emails) AND deleted_at IS NULL"
                "  UNION"
                "  SELECT client_id FROM client_contacts "
                "    WHERE LOWER(email) = ANY(:emails)"
                "  UNION"
                "  SELECT client_id FROM public_users "
                "    WHERE LOWER(email) = ANY(:emails) AND client_id IS NOT NULL"
                ") m "
                "WHERE client_id IS NOT NULL"
            ),
            {"emails": external_emails},
        )
        matched_client_ids = [str(row.client_id) for row in client_res.fetchall()]

        lead_res = await db.execute(
            text(
                "SELECT DISTINCT id FROM leads "
                "WHERE LOWER(email) = ANY(:emails) "
                "AND archived = FALSE"
            ),
            {"emails": external_emails},
        )
        matched_lead_ids = [str(row.id) for row in lead_res.fetchall()]

    participants_matched_json = json.dumps(matched_client_ids)

    # Upsert into lead_meetings for matched leads (batched)
    if matched_lead_ids:
        await db.execute(
            text("""
                INSERT INTO lead_meetings (
                    id, lead_id, fireflies_meeting_id,
                    title, meeting_date, duration_minutes,
                    summary_overview, summary_action_items, attendees,
                    fireflies_meeting_url, created_at
                ) VALUES (
                    :id, :lead_id, :fireflies_meeting_id,
                    :title, :meeting_date, :duration_minutes,
                    :summary_overview, :summary_action_items::jsonb, :attendees::jsonb,
                    :fireflies_meeting_url, now()
                )
                ON CONFLICT (lead_id, fireflies_meeting_id) DO UPDATE SET
                    title = EXCLUDED.title,
                    summary_overview = EXCLUDED.summary_overview,
                    summary_action_items = EXCLUDED.summary_action_items,
                    attendees = EXCLUDED.attendees,
                    duration_minutes = EXCLUDED.duration_minutes
            """),
            [
                {
                    "id": str(_uuid.uuid4()),
                    "lead_id": lead_id_str,
                    "fireflies_meeting_id": ff_id,
                    "title": title,
                    "meeting_date": meeting_dt,
                    "duration_minutes": duration_minutes,
                    "summary_overview": summary_overview,
                    "summary_action_items": action_items_json,
                    "attendees": attendees_json,
                    "fireflies_meeting_url": meeting_link or None,
                }
                for lead_id_str in matched_lead_ids
            ],
        )

    if matched_client_ids:
        # Upsert into compliance_huddle_meetings for matched clients (batched)
        await db.execute(
            text("""
                INSERT INTO compliance_huddle_meetings (
                    id, client_id, title, meeting_date, duration_minutes,
                    category, source, attendees, summary_overview,
                    summary_action_items, summary_bullets, participants_matched,
                    fireflies_meeting_id, fireflies_meeting_url,
                    created_at, updated_at
                ) VALUES (
                    :id, :client_id, :title, :meeting_date, :duration_minutes,
                    'ad_hoc', 'fireflies', :attendees::jsonb, :summary_overview,
                    :summary_action_items::jsonb, :summary_bullets, :participants_matched::jsonb,
                    :fireflies_meeting_id, :fireflies_meeting_url,
                    now(), now()
                )
                ON CONFLICT (fireflies_meeting_id) DO UPDATE SET
                    title = EXCLUDED.title,
                    duration_minutes = EXCLUDED.duration_minutes,
                    attendees = EXCLUDED.attendees,
                    summary_overview = EXCLUDED.summary_overview,
                    summary_action_items = EXCLUDED.summary_action_items,
                    summary_bullets = EXCLUDED.summary_bullets,
                    participants_matched = EXCLUDED.participants_matched,
                    updated_at = now()
            """),
            [
                {
                    "id": str(_uuid.uuid4()),
                    "client_id": client_id_str,
                    "title": title,
                    "meeting_date": meeting_dt,
                    "duration_minutes": duration_minutes,
                    "attendees": attendees_json,
                    "summary_overview": summary_overview,
                    "summary_action_items": action_items_json,
                    "summary_bullets": summary_bullets,
                    "participants_matched": participants_matched_json,
                    "fireflies_meeting_id": ff_id,
                    "fireflies_meeting_url": meeting_link or None,
                }
                for client_id_str in matched_client_ids
            ],
        )
        await db.commit()
        return {"matched": True, "client_ids": matched_client_ids}
    else:
        # Upsert into fireflies_unmatched_meetings
        unmatched_id = str(_uuid.uuid4())
        participant_emails_json = json.dumps(external_emails)
        await db.execute(
            text("""
                INSERT INTO fireflies_unmatched_meetings (
                    id, fireflies_meeting_id, meeting_title, meeting_date,
                    transcript_summary, participant_emails, fireflies_meeting_url,
                    raw_webhook_data, duration_minutes, summary_overview,
                    summary_action_items, created_at
                ) VALUES (
                    :id, :fireflies_meeting_id, :meeting_title, :meeting_date,
                    :transcript_summary, :participant_emails::text[], :fireflies_meeting_url,
                    :raw_webhook_data::json, :duration_minutes, :summary_overview,
                    :summary_action_items::jsonb, now()
                )
                ON CONFLICT (fireflies_meeting_id) DO UPDATE SET
                    meeting_title = EXCLUDED.meeting_title,
                    duration_minutes = EXCLUDED.duration_minutes,
                    summary_overview = EXCLUDED.summary_overview,
                    summary_action_items = EXCLUDED.summary_action_items,
                    participant_emails = EXCLUDED.participant_emails
            """),
            {
                "id": unmatched_id,
                "fireflies_meeting_id": ff_id,
                "meeting_title": title,
                "meeting_date": meeting_dt,
                "transcript_summary": summary_overview or "",
                "participant_emails": "{" + ",".join(external_emails) + "}",
                "fireflies_meeting_url": meeting_link or None,
                "raw_webhook_data": json.dumps(transcript),
                "duration_minutes": duration_minutes,
                "summary_overview": summary_overview,
                "summary_action_items": action_items_json,
            },
        )
        await db.commit()
        return {"matched": False, "client_ids": []}


# ─────────────────────────────────────────────────────────────────────────────
# Client-scoped meeting endpoints
# ─────────────────────────────────────────────────────────────────────────────


@router.get("/meetings")
async def list_meetings(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    source: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    offset = (page - 1) * per_page

    filters = [
        "deleted_at IS NULL",
        "client_id = :client_id",
    ]
    params: dict = {"client_id": str(client_id), "limit": per_page, "offset": offset}

    if source in ("fireflies", "manual"):
        filters.append("source = :source")
        params["source"] = source

    if search:
        filters.append("title ILIKE :search")
        params["search"] = f"%{search}%"

    where = " AND ".join(filters)

    count_res = await db.execute(
        text(f"SELECT COUNT(*) FROM compliance_huddle_meetings WHERE {where}"),
        params,
    )
    total = count_res.scalar() or 0

    res = await db.execute(
        text(f"""
            SELECT {_MEETING_COLS}
            FROM compliance_huddle_meetings
            WHERE {where}
            ORDER BY meeting_date DESC
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    rows = [_serialize(_row_to_dict(r)) for r in res.fetchall()]

    return {"items": rows, "total": total, "page": page, "per_page": per_page}


@router.post("/meetings", status_code=status.HTTP_201_CREATED)
async def create_meeting(
    client_id: UUID,
    body: MeetingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create huddle meetings")
    meeting_id = str(_uuid.uuid4())
    attendees_json = json.dumps(body.attendees or [])

    res = await db.execute(
        text(f"""
            INSERT INTO compliance_huddle_meetings (
                id, client_id, title, meeting_date, category, notes,
                attendees, source, created_at, updated_at
            ) VALUES (
                :id, :client_id, :title, :meeting_date, :category, :notes,
                :attendees::jsonb, :source, now(), now()
            )
            RETURNING {_MEETING_COLS}
        """),
        {
            "id": meeting_id,
            "client_id": str(client_id),
            "title": body.title,
            "meeting_date": body.meeting_date,
            "category": body.category,
            "notes": body.notes,
            "attendees": attendees_json,
            "source": body.source or "manual",
        },
    )
    row = res.fetchone()
    await db.commit()
    return _serialize(_row_to_dict(row))


@router.get("/meetings/{meeting_id}")
async def get_meeting(
    client_id: UUID,
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    _user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text(f"""
            SELECT {_MEETING_COLS}
            FROM compliance_huddle_meetings
            WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL
        """),
        {"id": meeting_id, "client_id": str(client_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return _serialize(_row_to_dict(row))


@router.delete("/meetings/{meeting_id}", status_code=status.HTTP_200_OK)
async def delete_meeting(
    client_id: UUID,
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete huddle meetings")
    res = await db.execute(
        text("""
            UPDATE compliance_huddle_meetings
            SET deleted_at = now()
            WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL
            RETURNING id
        """),
        {"id": meeting_id, "client_id": str(client_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Meeting not found")
    await db.commit()
    return {"deleted": True, "id": str(row.id)}


# ─────────────────────────────────────────────────────────────────────────────
# Fireflies sync / unmatched endpoints
# ─────────────────────────────────────────────────────────────────────────────


@fireflies_router.post("/sync")
async def sync_fireflies(
    db: AsyncSession = Depends(get_db),
    _user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Pull last 90 days of Fireflies transcripts and match to clients."""
    from_date = (datetime.now(tz=timezone.utc) - timedelta(days=90)).strftime("%Y-%m-%d")
    transcripts = await fireflies_service.fetch_transcripts(from_date=from_date)

    synced = 0
    matched = 0
    unmatched = 0

    for transcript in transcripts:
        try:
            result = await _process_transcript(transcript, db)
            synced += 1
            if result["matched"]:
                matched += 1
            else:
                unmatched += 1
        except Exception as e:
            logger.error("Error processing transcript %s: %s", transcript.get("id"), e)
            continue

    return {"synced": synced, "matched": matched, "unmatched": unmatched}


@fireflies_router.get("/unmatched")
async def list_unmatched(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM fireflies_unmatched_meetings WHERE processed_at IS NULL")
    )
    total = count_result.scalar() or 0

    res = await db.execute(
        text(f"""
            SELECT {_UNMATCHED_COLS}
            FROM fireflies_unmatched_meetings
            WHERE processed_at IS NULL
            ORDER BY meeting_date DESC
            LIMIT :limit OFFSET :offset
        """),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [_serialize(_row_to_dict(r)) for r in res.fetchall()]
    return paginated_response(items, total, page, per_page)


@fireflies_router.post("/unmatched/{unmatched_id}/assign")
async def assign_unmatched(
    unmatched_id: str,
    body: AssignBody,
    db: AsyncSession = Depends(get_db),
    _user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    # Fetch the unmatched record
    res = await db.execute(
        text("""
            SELECT id, fireflies_meeting_id, meeting_title, meeting_date,
                   fireflies_meeting_url, duration_minutes, summary_overview,
                   summary_action_items, participant_emails
            FROM fireflies_unmatched_meetings
            WHERE id = :id AND processed_at IS NULL
        """),
        {"id": unmatched_id},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Unmatched meeting not found")

    d = _row_to_dict(row)
    meeting_id = str(_uuid.uuid4())
    client_id_str = str(body.client_id)

    action_items = d.get("summary_action_items") or []
    if isinstance(action_items, str):
        action_items = json.loads(action_items)
    action_items_json = json.dumps(action_items)

    attendees_raw = d.get("participant_emails") or []
    attendees = [{"displayName": e, "email": e} for e in attendees_raw]
    attendees_json = json.dumps(attendees)
    participants_matched_json = json.dumps([client_id_str])

    # Insert into compliance_huddle_meetings
    await db.execute(
        text(f"""
            INSERT INTO compliance_huddle_meetings (
                id, client_id, title, meeting_date, duration_minutes,
                category, source, attendees, summary_overview,
                summary_action_items, participants_matched,
                fireflies_meeting_id, fireflies_meeting_url,
                created_at, updated_at
            ) VALUES (
                :id, :client_id, :title, :meeting_date, :duration_minutes,
                'ad_hoc', 'fireflies', :attendees::jsonb, :summary_overview,
                :summary_action_items::jsonb, :participants_matched::jsonb,
                :fireflies_meeting_id, :fireflies_meeting_url,
                now(), now()
            )
            ON CONFLICT (fireflies_meeting_id) DO UPDATE SET
                title = EXCLUDED.title,
                updated_at = now()
        """),
        {
            "id": meeting_id,
            "client_id": client_id_str,
            "title": d.get("meeting_title") or d.get("title"),
            "meeting_date": d["meeting_date"],
            "duration_minutes": d.get("duration_minutes"),
            "attendees": attendees_json,
            "summary_overview": d.get("summary_overview"),
            "summary_action_items": action_items_json,
            "participants_matched": participants_matched_json,
            "fireflies_meeting_id": d["fireflies_meeting_id"],
            "fireflies_meeting_url": d.get("fireflies_meeting_url"),
        },
    )

    # Mark unmatched as processed
    await db.execute(
        text("""
            UPDATE fireflies_unmatched_meetings
            SET processed_at = now()
            WHERE id = :id
        """),
        {"id": unmatched_id},
    )
    await db.commit()
    return {"assigned": True, "meeting_id": meeting_id, "client_id": client_id_str}


# ─────────────────────────────────────────────────────────────────────────────
# Public webhook (HMAC-verified, no auth dependency)
# ─────────────────────────────────────────────────────────────────────────────


@webhook_router.post("/fireflies")
async def fireflies_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Real-time Fireflies transcript webhook. Verifies HMAC-SHA256 signature."""
    raw_body = await request.body()

    # Verify signature
    try:
        webhook_secret = await fireflies_service.get_webhook_secret()
        sig_header = request.headers.get("x-hub-signature-256", "")
        expected_sig = "sha256=" + hmac.new(
            webhook_secret.encode(), raw_body, hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected_sig, sig_header):
            logger.warning("Fireflies webhook signature mismatch — rejected")
            raise HTTPException(status_code=401, detail="Invalid webhook signature")
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Webhook signature verification failed: %s", e)
        raise HTTPException(status_code=401, detail="Webhook verification failed")

    # Parse payload
    try:
        payload = json.loads(raw_body)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    # Fireflies sends: {"meetingId": "...", "transcript": {...}}
    # or the transcript object directly
    transcript = payload.get("transcript") or payload
    if not transcript.get("id"):
        # Some webhook payloads wrap differently
        transcript = payload

    try:
        # Set minimal tenant context for DB RLS
        await db.execute(
            text(
                "SELECT set_config('app.is_ease_team', 'true', true), "
                "set_config('app.current_user_sub', 'webhook-fireflies', true), "
                "set_config('app.current_client_id', '', true)"
            )
        )
        await _process_transcript(transcript, db)
    except Exception as e:
        logger.error("Webhook processing error: %s", e)
        # Return 200 so Fireflies doesn't retry — log internally
        return {"status": "error", "detail": str(e)}

    return {"status": "ok"}
