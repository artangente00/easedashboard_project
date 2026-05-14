"""Leads CRM API

Full CRUD for leads with notes, activities, attachments, and lead→client
conversion.  All queries use explicit column lists and bound parameters.
"""
from __future__ import annotations

import json
import logging
import uuid as _uuid
from datetime import datetime, timedelta, timezone
from typing import Any, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel, Field

from app.core.validators import UUID_PATTERN
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/leads", tags=["leads"])

# ─────────────────────────────────────────────────────────────────────────────
# Explicit column lists
# ─────────────────────────────────────────────────────────────────────────────

_LEAD_COLS = """
    id, status, priority,
    lead_owner_id, lead_owner_name,
    first_name, last_name, full_name,
    email, cell_phone, business_phone,
    company_name, company_website, company_nmls_id,
    relationship_type, lead_source, lead_source_detail,
    interested_in, priority_tags, lead_score,
    company_size_lo_count, states_licensed, annual_loan_volume_range,
    subscribe_compliance_digest, how_can_ease_help, details_internal,
    next_follow_up_at, last_activity_at,
    converted_client_id, converted_at,
    watchers, archived,
    proposed_mrr,
    conversion_reason, loss_reason,
    created_at, updated_at
"""

_NOTE_COLS = """
    id, lead_id, author_id, author_name,
    content, is_pinned, created_at, updated_at
"""

_ACTIVITY_COLS = """
    id, lead_id, actor_id, actor_name,
    type, summary, details, timestamp
"""

_ATTACHMENT_COLS = """
    id, lead_id, file_name, file_url,
    file_type, file_size, uploaded_by_id, uploaded_by_name, created_at
"""

_MEETING_COLS = """
    id, lead_id, fireflies_meeting_id,
    title, meeting_date, duration_minutes,
    summary_overview, summary_action_items, attendees,
    fireflies_meeting_url, created_at
"""

# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _row(row: Any) -> dict:
    """Convert a SQLAlchemy Row to a plain dict."""
    return dict(row._mapping)


def _rows(result: Any) -> list[dict]:
    return [_row(r) for r in result]


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


async def _get_lead_or_404(lead_id: str, db: AsyncSession) -> dict:
    result = await db.execute(
        text(f"SELECT {_LEAD_COLS} FROM leads WHERE id = :id"),
        {"id": lead_id},
    )
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Lead not found")
    return _row(row)


async def _insert_activity(
    db: AsyncSession,
    lead_id: str,
    actor_id: Optional[str],
    actor_name: Optional[str],
    activity_type: str,
    summary: str,
    details: Optional[str] = None,
) -> None:
    await db.execute(
        text("""
            INSERT INTO lead_activities
                (id, lead_id, actor_id, actor_name, type, summary, details, timestamp)
            VALUES
                (:id, :lead_id, :actor_id, :actor_name, :type, :summary, :details, now())
        """),
        {
            "id": str(_uuid.uuid4()),
            "lead_id": lead_id,
            "actor_id": actor_id,
            "actor_name": actor_name,
            "type": activity_type,
            "summary": summary,
            "details": details,
        },
    )


async def _touch_lead(db: AsyncSession, lead_id: str) -> None:
    await db.execute(
        text("UPDATE leads SET last_activity_at = now() WHERE id = :id"),
        {"id": lead_id},
    )


# ─────────────────────────────────────────────────────────────────────────────
# Pydantic models
# ─────────────────────────────────────────────────────────────────────────────

class LeadCreate(BaseModel):
    priority: str = Field("MEDIUM", max_length=50)
    lead_owner_id: Optional[str] = Field(None, max_length=100)
    lead_owner_name: Optional[str] = Field(None, max_length=200)
    first_name: Optional[str] = Field(None, max_length=200)
    last_name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=320)
    cell_phone: Optional[str] = Field(None, max_length=30)
    business_phone: Optional[str] = Field(None, max_length=30)
    company_name: Optional[str] = Field(None, max_length=300)
    company_website: Optional[str] = Field(None, max_length=500)
    company_nmls_id: Optional[str] = Field(None, max_length=50)
    relationship_type: str = Field("PROSPECT", max_length=50)
    lead_source: str = Field("OTHER", max_length=50)
    lead_source_detail: Optional[str] = Field(None, max_length=500)
    interested_in: List[str] = Field(default_factory=list)
    priority_tags: List[str] = Field(default_factory=list)
    lead_score: int = 0
    company_size_lo_count: Optional[int] = None
    states_licensed: List[str] = Field(default_factory=list)
    annual_loan_volume_range: str = "UNKNOWN"
    subscribe_compliance_digest: bool = True
    how_can_ease_help: Optional[str] = None
    details_internal: Optional[str] = None
    proposed_mrr: Optional[float] = None
    watchers: List[str] = Field(default_factory=list)


PATCHABLE_FIELDS = {
    "status", "priority", "lead_owner_id", "lead_owner_name",
    "first_name", "last_name", "full_name", "email",
    "cell_phone", "business_phone", "company_name", "company_website",
    "company_nmls_id", "relationship_type", "lead_source", "lead_source_detail",
    "interested_in", "priority_tags", "lead_score", "company_size_lo_count",
    "states_licensed", "annual_loan_volume_range", "subscribe_compliance_digest",
    "how_can_ease_help", "details_internal", "next_follow_up_at",
    "watchers", "archived", "converted_client_id", "proposed_mrr",
    "conversion_reason", "loss_reason",
}


class LeadPatch(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    lead_owner_id: Optional[str] = None
    lead_owner_name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    email: Optional[str] = None
    cell_phone: Optional[str] = None
    business_phone: Optional[str] = None
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    company_nmls_id: Optional[str] = None
    relationship_type: Optional[str] = None
    lead_source: Optional[str] = None
    lead_source_detail: Optional[str] = None
    interested_in: Optional[List[str]] = None
    priority_tags: Optional[List[str]] = None
    lead_score: Optional[int] = None
    company_size_lo_count: Optional[int] = None
    states_licensed: Optional[List[str]] = None
    annual_loan_volume_range: Optional[str] = None
    subscribe_compliance_digest: Optional[bool] = None
    how_can_ease_help: Optional[str] = None
    details_internal: Optional[str] = None
    next_follow_up_at: Optional[datetime] = None
    watchers: Optional[List[str]] = None
    archived: Optional[bool] = None
    converted_client_id: Optional[str] = None
    proposed_mrr: Optional[float] = None
    # Conversion helpers (not persisted directly)
    auto_create_client: Optional[bool] = None
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None


class NoteCreate(BaseModel):
    content: str = Field(..., max_length=10000)
    author_id: Optional[str] = Field(None, max_length=100)
    author_name: Optional[str] = Field(None, max_length=200)
    is_pinned: bool = False


class ActivityCreate(BaseModel):
    type: str = Field(..., max_length=100)
    summary: str = Field(..., max_length=500)
    details: Optional[str] = Field(None, max_length=5000)
    actor_id: Optional[str] = Field(None, max_length=100)
    actor_name: Optional[str] = Field(None, max_length=200)


# ─────────────────────────────────────────────────────────────────────────────
# Auto lead-score computation
# ─────────────────────────────────────────────────────────────────────────────

_VOLUME_SCORE = {
    "UNDER_50M": 5, "FIFTY_TO_100M": 10, "ONEHUNDRED_TO_250M": 15,
    "TWO50_TO_500M": 20, "FIVEHUNDRED_TO_1B": 23, "OVER_1B": 25,
}

def compute_lead_score(lead: dict) -> int:
    """Auto-compute lead score 0-100 from lead attributes."""
    score = 0

    # Company size (0-20): more LOs = higher score
    lo = lead.get("company_size_lo_count") or 0
    if lo >= 100:
        score += 20
    elif lo >= 50:
        score += 16
    elif lo >= 20:
        score += 12
    elif lo >= 5:
        score += 8
    elif lo >= 1:
        score += 4

    # Volume range (0-25)
    vol = lead.get("annual_loan_volume_range") or ""
    score += _VOLUME_SCORE.get(vol, 0)

    # Interested in breadth (0-15): more categories = more engaged
    interested = lead.get("interested_in") or []
    if isinstance(interested, list):
        score += min(len(interested) * 3, 15)

    # Follow-up set (0-10)
    if lead.get("next_follow_up_at"):
        score += 10

    # Activity recency (0-15)
    last_activity = lead.get("last_activity_at")
    if last_activity:
        from datetime import datetime, timezone
        try:
            la = datetime.fromisoformat(str(last_activity).replace("Z", "+00:00"))
            now = datetime.now(timezone.utc)
            days_since = (now - la).days
            if days_since <= 3:
                score += 15
            elif days_since <= 7:
                score += 12
            elif days_since <= 14:
                score += 8
            elif days_since <= 30:
                score += 4
        except (ValueError, TypeError):
            pass

    # Proposed MRR (0-15)
    mrr = lead.get("proposed_mrr") or 0
    if mrr >= 5000:
        score += 15
    elif mrr >= 2500:
        score += 12
    elif mrr >= 1000:
        score += 8
    elif mrr >= 500:
        score += 5
    elif mrr > 0:
        score += 2

    return min(score, 100)


# ─────────────────────────────────────────────────────────────────────────────
# GET /leads
# ─────────────────────────────────────────────────────────────────────────────

@router.get("")
async def list_leads(
    status: Optional[str] = Query(None, max_length=200, description="Comma-separated status values"),
    priority: Optional[str] = Query(None, max_length=50),
    lead_owner_id: Optional[str] = Query(None, max_length=100),
    search: Optional[str] = Query(None, max_length=200),
    follow_up_due_today: bool = Query(False),
    archived: bool = Query(False),
    page: int = Query(1, ge=1, le=10000),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    where_clauses = ["archived = :archived"]
    params: dict[str, Any] = {"archived": archived}

    if status:
        statuses = [s.strip() for s in status.split(",") if s.strip()]
        if statuses:
            placeholders = ", ".join(f":status_{i}" for i in range(len(statuses)))
            where_clauses.append(f"status IN ({placeholders})")
            for i, s in enumerate(statuses):
                params[f"status_{i}"] = s

    if priority:
        where_clauses.append("priority = :priority")
        params["priority"] = priority

    if lead_owner_id:
        where_clauses.append("lead_owner_id = :lead_owner_id")
        params["lead_owner_id"] = lead_owner_id

    if search:
        where_clauses.append(
            "(full_name ILIKE :search OR company_name ILIKE :search"
            " OR email ILIKE :search OR company_nmls_id ILIKE :search)"
        )
        params["search"] = f"%{search}%"

    if follow_up_due_today:
        where_clauses.append(
            "next_follow_up_at <= now()"
            " AND status NOT IN ('CONVERTED', 'NOT_INTERESTED')"
        )

    where_sql = " AND ".join(where_clauses)
    offset = (page - 1) * per_page

    leads_result = await db.execute(
        text(f"""
            SELECT {_LEAD_COLS}
            FROM leads
            WHERE {where_sql}
            ORDER BY updated_at DESC
            LIMIT :limit OFFSET :offset
        """),
        {**params, "limit": per_page, "offset": offset},
    )
    leads = _rows(leads_result)

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM leads WHERE {where_sql}"),
        params,
    )
    total = count_result.scalar() or 0

    # Aggregate stats (always unfiltered except archived=false)
    stats_result = await db.execute(
        text("""
            SELECT
                COUNT(*)                                                          AS total,
                COUNT(*) FILTER (WHERE status NOT IN ('CONVERTED','NOT_INTERESTED')) AS active,
                COUNT(*) FILTER (
                    WHERE next_follow_up_at <= now()
                    AND status NOT IN ('CONVERTED','NOT_INTERESTED')
                )                                                                 AS follow_ups_due_today,
                COUNT(*) FILTER (WHERE status IN ('PROPOSAL_SENT','NEGOTIATION')) AS proposals_sent
            FROM leads
            WHERE archived = FALSE
        """),
    )
    stats_row = stats_result.fetchone()
    stats = {
        "total": stats_row.total if stats_row else 0,
        "active": stats_row.active if stats_row else 0,
        "follow_ups_due_today": stats_row.follow_ups_due_today if stats_row else 0,
        "proposals_sent": stats_row.proposals_sent if stats_row else 0,
    }

    return {
        "leads": leads,
        "stats": stats,
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": (total + per_page - 1) // per_page,
        },
    }


# ─────────────────────────────────────────────────────────────────────────────
# POST /leads
# ─────────────────────────────────────────────────────────────────────────────

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_lead(
    body: LeadCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    lead_id = str(_uuid.uuid4())
    full_name = f"{body.first_name or ''} {body.last_name or ''}".strip()
    now = _now_utc()
    follow_up = now + timedelta(days=2)

    # Auto-compute lead score from attributes
    auto_score = compute_lead_score({
        "company_size_lo_count": body.company_size_lo_count,
        "annual_loan_volume_range": body.annual_loan_volume_range,
        "interested_in": body.interested_in,
        "next_follow_up_at": follow_up.isoformat(),
        "last_activity_at": now.isoformat(),
        "proposed_mrr": body.proposed_mrr,
    })

    await db.execute(
        text("""
            INSERT INTO leads (
                id, status, priority,
                lead_owner_id, lead_owner_name,
                first_name, last_name, full_name,
                email, cell_phone, business_phone,
                company_name, company_website, company_nmls_id,
                relationship_type, lead_source, lead_source_detail,
                interested_in, priority_tags, lead_score,
                company_size_lo_count, states_licensed, annual_loan_volume_range,
                subscribe_compliance_digest, how_can_ease_help, details_internal,
                next_follow_up_at, last_activity_at,
                proposed_mrr, watchers, archived, created_at, updated_at
            ) VALUES (
                :id, 'LEAD_RECEIVED', :priority,
                :lead_owner_id, :lead_owner_name,
                :first_name, :last_name, :full_name,
                :email, :cell_phone, :business_phone,
                :company_name, :company_website, :company_nmls_id,
                :relationship_type, :lead_source, :lead_source_detail,
                :interested_in, :priority_tags, :lead_score,
                :company_size_lo_count, :states_licensed, :annual_loan_volume_range,
                :subscribe_compliance_digest, :how_can_ease_help, :details_internal,
                :next_follow_up_at, :last_activity_at,
                :proposed_mrr, :watchers, FALSE, now(), now()
            )
        """),
        {
            "id": lead_id,
            "priority": body.priority,
            "lead_owner_id": body.lead_owner_id,
            "lead_owner_name": body.lead_owner_name,
            "first_name": body.first_name,
            "last_name": body.last_name,
            "full_name": full_name or None,
            "email": body.email,
            "cell_phone": body.cell_phone,
            "business_phone": body.business_phone,
            "company_name": body.company_name,
            "company_website": body.company_website,
            "company_nmls_id": body.company_nmls_id,
            "relationship_type": body.relationship_type,
            "lead_source": body.lead_source,
            "lead_source_detail": body.lead_source_detail,
            "interested_in": body.interested_in,
            "priority_tags": body.priority_tags,
            "lead_score": auto_score,
            "company_size_lo_count": body.company_size_lo_count,
            "states_licensed": body.states_licensed,
            "annual_loan_volume_range": body.annual_loan_volume_range,
            "subscribe_compliance_digest": body.subscribe_compliance_digest,
            "how_can_ease_help": body.how_can_ease_help,
            "details_internal": body.details_internal,
            "next_follow_up_at": follow_up,
            "last_activity_at": now,
            "proposed_mrr": body.proposed_mrr,
            "watchers": body.watchers,
        },
    )

    await _insert_activity(
        db, lead_id,
        body.lead_owner_id, body.lead_owner_name,
        "STATUS_CHANGE", "Lead created",
        "Lead created with status: LEAD_RECEIVED",
    )

    await db.commit()
    return await _get_lead_or_404(lead_id, db)


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /leads/bulk — bulk status/priority/owner update
# (Must be before /{lead_id} routes so FastAPI doesn't match "bulk" as a lead_id)
# ─────────────────────────────────────────────────────────────────────────────

@router.patch("/bulk")
async def bulk_update_leads(
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Bulk update leads by IDs. Accepts lead_ids[] and fields to update."""
    lead_ids = body.get("lead_ids", [])
    if not lead_ids:
        raise HTTPException(status_code=400, detail="lead_ids required")

    allowed = {"status", "priority", "lead_owner_id", "lead_owner_name", "archived"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    set_clause = ", ".join(f"{col} = :{col}" for col in updates)
    updates["ids"] = tuple(lead_ids)

    result = await db.execute(
        text(f"UPDATE leads SET {set_clause}, updated_at = NOW() WHERE id = ANY(:ids) RETURNING id"),
        updates,
    )
    updated_ids = [str(r.id) for r in result.fetchall()]
    await db.commit()

    return {"updated": len(updated_ids), "lead_ids": updated_ids}


# ─────────────────────────────────────────────────────────────────────────────
# POST /leads/bulk-import — CSV import with duplicate detection
# ─────────────────────────────────────────────────────────────────────────────

class BulkImportRow(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    cell_phone: Optional[str] = None
    business_phone: Optional[str] = None
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    company_nmls_id: Optional[str] = None
    relationship_type: str = "PROSPECT"
    lead_source: str = "OTHER"
    lead_source_detail: Optional[str] = None
    interested_in: List[str] = Field(default_factory=list)
    states_licensed: List[str] = Field(default_factory=list)
    company_size_lo_count: Optional[int] = None
    annual_loan_volume_range: str = "UNKNOWN"
    how_can_ease_help: Optional[str] = None
    proposed_mrr: Optional[float] = None


class BulkImportRequest(BaseModel):
    rows: List[BulkImportRow]
    skip_duplicates: bool = True


@router.post("/bulk-import")
async def bulk_import_leads(
    body: BulkImportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Import multiple leads with duplicate detection on email and NMLS ID."""
    if not body.rows:
        raise HTTPException(status_code=400, detail="No rows to import")

    # Gather all emails and NMLS IDs for duplicate checking
    emails = [r.email.strip().lower() for r in body.rows if r.email and r.email.strip()]
    nmls_ids = [r.company_nmls_id.strip() for r in body.rows if r.company_nmls_id and r.company_nmls_id.strip()]

    existing_by_email: dict[str, str] = {}
    existing_by_nmls: dict[str, str] = {}

    if emails:
        result = await db.execute(
            text("SELECT id, LOWER(email) as email FROM leads WHERE LOWER(email) = ANY(:emails) AND archived = FALSE"),
            {"emails": emails},
        )
        for r in result.fetchall():
            existing_by_email[r.email] = str(r.id)

    if nmls_ids:
        result = await db.execute(
            text("SELECT id, company_nmls_id FROM leads WHERE company_nmls_id = ANY(:ids) AND archived = FALSE"),
            {"ids": nmls_ids},
        )
        for r in result.fetchall():
            if r.company_nmls_id:
                existing_by_nmls[r.company_nmls_id.strip()] = str(r.id)

    created: list[str] = []
    duplicates: list[dict] = []
    insert_params: list[dict] = []
    now = _now_utc()

    for idx, row in enumerate(body.rows):
        email_lower = row.email.strip().lower() if row.email and row.email.strip() else None
        nmls = row.company_nmls_id.strip() if row.company_nmls_id and row.company_nmls_id.strip() else None

        dup_match = None
        if email_lower and email_lower in existing_by_email:
            dup_match = {"field": "email", "value": email_lower, "existing_lead_id": existing_by_email[email_lower]}
        elif nmls and nmls in existing_by_nmls:
            dup_match = {"field": "company_nmls_id", "value": nmls, "existing_lead_id": existing_by_nmls[nmls]}

        if dup_match:
            duplicates.append({"row_index": idx, **dup_match, "row_data": row.model_dump()})
            if body.skip_duplicates:
                continue

        lead_id = str(_uuid.uuid4())
        full_name = f"{row.first_name or ''} {row.last_name or ''}".strip()
        follow_up = now + timedelta(days=2)

        auto_score = compute_lead_score({
            "company_size_lo_count": row.company_size_lo_count,
            "annual_loan_volume_range": row.annual_loan_volume_range,
            "interested_in": row.interested_in,
            "next_follow_up_at": follow_up.isoformat(),
            "last_activity_at": now.isoformat(),
            "proposed_mrr": row.proposed_mrr,
        })

        insert_params.append({
            "id": lead_id,
            "first_name": row.first_name,
            "last_name": row.last_name,
            "full_name": full_name or None,
            "email": row.email,
            "cell_phone": row.cell_phone,
            "business_phone": row.business_phone,
            "company_name": row.company_name,
            "company_website": row.company_website,
            "company_nmls_id": row.company_nmls_id,
            "relationship_type": row.relationship_type,
            "lead_source": row.lead_source,
            "lead_source_detail": row.lead_source_detail,
            "interested_in": row.interested_in,
            "lead_score": auto_score,
            "company_size_lo_count": row.company_size_lo_count,
            "states_licensed": row.states_licensed,
            "annual_loan_volume_range": row.annual_loan_volume_range,
            "how_can_ease_help": row.how_can_ease_help,
            "next_follow_up_at": follow_up,
            "last_activity_at": now,
            "proposed_mrr": row.proposed_mrr,
        })
        created.append(lead_id)

        # Track for intra-batch dedup so a later row in the same import
        # detects an earlier row in this same batch as a duplicate.
        if email_lower:
            existing_by_email[email_lower] = lead_id
        if nmls:
            existing_by_nmls[nmls] = lead_id

    # Single batched INSERT for the whole import (executemany).
    if insert_params:
        await db.execute(
            text("""
                INSERT INTO leads (
                    id, status, priority,
                    first_name, last_name, full_name,
                    email, cell_phone, business_phone,
                    company_name, company_website, company_nmls_id,
                    relationship_type, lead_source, lead_source_detail,
                    interested_in, priority_tags, lead_score,
                    company_size_lo_count, states_licensed, annual_loan_volume_range,
                    subscribe_compliance_digest, how_can_ease_help,
                    next_follow_up_at, last_activity_at,
                    proposed_mrr, watchers, archived, created_at, updated_at
                ) VALUES (
                    :id, 'LEAD_RECEIVED', 'MEDIUM',
                    :first_name, :last_name, :full_name,
                    :email, :cell_phone, :business_phone,
                    :company_name, :company_website, :company_nmls_id,
                    :relationship_type, :lead_source, :lead_source_detail,
                    :interested_in, '{}', :lead_score,
                    :company_size_lo_count, :states_licensed, :annual_loan_volume_range,
                    TRUE, :how_can_ease_help,
                    :next_follow_up_at, :last_activity_at,
                    :proposed_mrr, '{}', FALSE, now(), now()
                )
            """),
            insert_params,
        )

    await db.commit()
    return {
        "created": len(created),
        "duplicates": len(duplicates),
        "duplicate_details": duplicates,
        "created_lead_ids": created,
    }


# ─────────────────────────────────────────────────────────────────────────────
# GET /leads/{lead_id}
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{lead_id}")
async def get_lead(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    lead = await _get_lead_or_404(lead_id, db)

    notes_result = await db.execute(
        text(f"SELECT {_NOTE_COLS} FROM lead_notes WHERE lead_id = :id ORDER BY created_at DESC"),
        {"id": lead_id},
    )
    lead["notes"] = _rows(notes_result)

    activities_result = await db.execute(
        text(f"SELECT {_ACTIVITY_COLS} FROM lead_activities WHERE lead_id = :id ORDER BY timestamp DESC"),
        {"id": lead_id},
    )
    lead["activities"] = _rows(activities_result)

    attachments_result = await db.execute(
        text(f"SELECT {_ATTACHMENT_COLS} FROM lead_attachments WHERE lead_id = :id ORDER BY created_at DESC"),
        {"id": lead_id},
    )
    lead["attachments"] = _rows(attachments_result)

    meetings_result = await db.execute(
        text(f"SELECT {_MEETING_COLS} FROM lead_meetings WHERE lead_id = :id ORDER BY meeting_date DESC"),
        {"id": lead_id},
    )
    lead["meetings"] = _rows(meetings_result)

    return lead


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /leads/{lead_id}
# ─────────────────────────────────────────────────────────────────────────────

@router.patch("/{lead_id}")
async def update_lead(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    body: LeadPatch = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    existing = await _get_lead_or_404(lead_id, db)

    # Build SET clause from allowlisted, provided fields
    updates: dict[str, Any] = {}
    patch_data = body.model_dump(exclude_none=True, exclude={"auto_create_client", "actor_id", "actor_name"})
    for field, value in patch_data.items():
        if field in PATCHABLE_FIELDS:
            updates[field] = value

    # Auto-compute full_name when name parts change
    if "first_name" in updates or "last_name" in updates:
        fn = updates.get("first_name", existing.get("first_name") or "")
        ln = updates.get("last_name", existing.get("last_name") or "")
        computed = f"{fn} {ln}".strip()
        if computed:
            updates["full_name"] = computed

    # Conversion logic
    converting_to = updates.get("status") == "CONVERTED"
    if converting_to:
        updates["converted_at"] = _now_utc()

        if body.auto_create_client:
            client_id = str(_uuid.uuid4())
            lead_company = existing.get("company_name") or updates.get("company_name")
            lead_nmls = existing.get("company_nmls_id") or updates.get("company_nmls_id")
            lead_full_name = updates.get("full_name") or existing.get("full_name")
            lead_email = existing.get("email") or updates.get("email")
            lead_phone = (
                existing.get("cell_phone")
                or existing.get("business_phone")
                or updates.get("cell_phone")
                or updates.get("business_phone")
            )
            lead_website = existing.get("company_website") or updates.get("company_website")

            await db.execute(
                text("""
                    INSERT INTO clients (
                        id, name, nmls_id, status,
                        primary_contact, primary_contact_email, primary_contact_phone,
                        website, is_active, created_at, updated_at
                    ) VALUES (
                        :id, :name, :nmls_id, 'ONBOARDING',
                        :primary_contact, :primary_contact_email, :primary_contact_phone,
                        :website, TRUE, now(), now()
                    )
                """),
                {
                    "id": client_id,
                    "name": lead_company or "Unknown",
                    "nmls_id": lead_nmls,
                    "primary_contact": lead_full_name,
                    "primary_contact_email": lead_email,
                    "primary_contact_phone": lead_phone,
                    "website": lead_website,
                },
            )
            updates["converted_client_id"] = client_id
            logger.info("Auto-created client %s from lead %s", client_id, lead_id)

    if not updates:
        # Nothing to update — return current lead
        return await get_lead(lead_id, db, current_user)

    # Auto-recompute lead score from merged existing + updated data
    score_input = {**existing, **updates}
    updates["lead_score"] = compute_lead_score(score_input)

    set_parts = [f"{col} = :{col}" for col in updates]
    set_parts.append("updated_at = now()")
    set_sql = ", ".join(set_parts)

    await db.execute(
        text(f"UPDATE leads SET {set_sql} WHERE id = :_lead_id"),
        {**updates, "_lead_id": lead_id},
    )

    # Status-change activity
    old_status = existing.get("status")
    new_status = updates.get("status")
    if new_status and new_status != old_status:
        await _insert_activity(
            db, lead_id,
            body.actor_id, body.actor_name,
            "STATUS_CHANGE",
            f"Status changed from {old_status} to {new_status}",
        )

    await db.commit()
    return await get_lead(lead_id, db, current_user)


# ─────────────────────────────────────────────────────────────────────────────
# DELETE /leads/{lead_id}  (soft delete)
# ─────────────────────────────────────────────────────────────────────────────

@router.delete("/{lead_id}")
async def delete_lead(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete leads")
    await _get_lead_or_404(lead_id, db)
    await db.execute(
        text("UPDATE leads SET archived = TRUE, updated_at = now() WHERE id = :id"),
        {"id": lead_id},
    )
    await db.commit()
    return {"deleted": True, "id": lead_id}


# ─────────────────────────────────────────────────────────────────────────────
# GET /leads/{lead_id}/notes
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{lead_id}/notes")
async def list_notes(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> list:
    await _get_lead_or_404(lead_id, db)
    result = await db.execute(
        text(f"SELECT {_NOTE_COLS} FROM lead_notes WHERE lead_id = :id ORDER BY is_pinned DESC, created_at DESC"),
        {"id": lead_id},
    )
    return _rows(result)


# ─────────────────────────────────────────────────────────────────────────────
# POST /leads/{lead_id}/notes
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/{lead_id}/notes", status_code=status.HTTP_201_CREATED)
async def create_note(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    body: NoteCreate = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    await _get_lead_or_404(lead_id, db)
    note_id = str(_uuid.uuid4())

    await db.execute(
        text("""
            INSERT INTO lead_notes (id, lead_id, author_id, author_name, content, is_pinned, created_at, updated_at)
            VALUES (:id, :lead_id, :author_id, :author_name, :content, :is_pinned, now(), now())
        """),
        {
            "id": note_id,
            "lead_id": lead_id,
            "author_id": body.author_id,
            "author_name": body.author_name,
            "content": body.content,
            "is_pinned": body.is_pinned,
        },
    )
    await _touch_lead(db, lead_id)
    await db.commit()

    result = await db.execute(
        text(f"SELECT {_NOTE_COLS} FROM lead_notes WHERE id = :id"),
        {"id": note_id},
    )
    return _row(result.fetchone())


# ─────────────────────────────────────────────────────────────────────────────
# GET /leads/{lead_id}/activities
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{lead_id}/activities")
async def list_activities(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> list:
    await _get_lead_or_404(lead_id, db)
    result = await db.execute(
        text(f"SELECT {_ACTIVITY_COLS} FROM lead_activities WHERE lead_id = :id ORDER BY timestamp DESC"),
        {"id": lead_id},
    )
    return _rows(result)


# ─────────────────────────────────────────────────────────────────────────────
# POST /leads/{lead_id}/activities
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/{lead_id}/activities", status_code=status.HTTP_201_CREATED)
async def create_activity(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    body: ActivityCreate = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    await _get_lead_or_404(lead_id, db)
    activity_id = str(_uuid.uuid4())

    await db.execute(
        text("""
            INSERT INTO lead_activities (id, lead_id, actor_id, actor_name, type, summary, details, timestamp)
            VALUES (:id, :lead_id, :actor_id, :actor_name, :type, :summary, :details, now())
        """),
        {
            "id": activity_id,
            "lead_id": lead_id,
            "actor_id": body.actor_id,
            "actor_name": body.actor_name,
            "type": body.type,
            "summary": body.summary,
            "details": body.details,
        },
    )
    await _touch_lead(db, lead_id)
    await db.commit()

    result = await db.execute(
        text(f"SELECT {_ACTIVITY_COLS} FROM lead_activities WHERE id = :id"),
        {"id": activity_id},
    )
    return _row(result.fetchone())


# ─────────────────────────────────────────────────────────────────────────────
# GET /leads/{lead_id}/meetings
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{lead_id}/meetings")
async def list_lead_meetings(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """List Firefly meetings linked to this lead via email matching."""
    await _get_lead_or_404(lead_id, db)
    result = await db.execute(
        text(f"SELECT {_MEETING_COLS} FROM lead_meetings WHERE lead_id = :id ORDER BY meeting_date DESC"),
        {"id": lead_id},
    )
    return {"meetings": _rows(result)}


# ─────────────────────────────────────────────────────────────────────────────
# POST /leads/{lead_id}/research — trigger AI research
# GET  /leads/{lead_id}/research — retrieve cached research
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{lead_id}/research")
async def get_lead_research(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Retrieve cached AI research for a lead."""
    await _get_lead_or_404(lead_id, db)
    result = await db.execute(
        text("""
            SELECT id, lead_id, research_data, sources, generated_at, expires_at
            FROM lead_research_cache
            WHERE lead_id = :id AND expires_at > now()
            ORDER BY generated_at DESC LIMIT 1
        """),
        {"id": lead_id},
    )
    row = result.fetchone()
    if not row:
        return {"research": None}
    r = dict(row._mapping)
    r["generated_at"] = r["generated_at"].isoformat() if r.get("generated_at") else None
    r["expires_at"] = r["expires_at"].isoformat() if r.get("expires_at") else None
    return {"research": r}


@router.post("/{lead_id}/research")
async def trigger_lead_research(
    lead_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Trigger AI research for a lead. Returns research results."""
    lead = await _get_lead_or_404(lead_id, db)

    from app.services.lead_research_service import research_lead as _research_lead

    research_data = await _research_lead(lead)

    # Upsert into cache
    cache_id = str(_uuid.uuid4())
    await db.execute(
        text("""
            INSERT INTO lead_research_cache (id, lead_id, research_data, sources, generated_at, expires_at)
            VALUES (:id, :lead_id, :data, :sources, now(), now() + interval '7 days')
            ON CONFLICT (lead_id) DO UPDATE SET
                research_data = EXCLUDED.research_data,
                sources = EXCLUDED.sources,
                generated_at = EXCLUDED.generated_at,
                expires_at = EXCLUDED.expires_at
        """),
        {
            "id": cache_id,
            "lead_id": lead_id,
            "data": json.dumps(research_data),
            "sources": json.dumps(research_data.get("sources_notes")),
        },
    )
    await db.commit()

    return {
        "research": {
            "research_data": research_data,
            "sources": research_data.get("source_urls", []),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
    }
