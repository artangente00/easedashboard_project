"""Loan Audits — Upload model endpoints (039 fields).

Supports:
  GET  /loan-audits/client/{client_id}   — list audits for a client
  POST /loan-audits                       — create a new audit record
  PATCH /loan-audits/{audit_id}           — update an audit record
  GET  /loan-audits/all                   — global list (existing queue)
"""

from __future__ import annotations

import logging
import math
import uuid as _uuid
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/loan-audits", tags=["loan-audits"])

# ── Column list (core + 039 upload fields) ────────────────────────────

_AUDIT_COLS = """
    id,
    cycle_id,
    loan_number,
    status,
    assigned_user_id,
    audit_completion_date,
    due_date,
    overall_result,
    risk_score,
    compliance_score,
    application_date,
    closing_date,
    borrower_names,
    occupancy,
    broker_name,
    broker_nmls_id,
    lender,
    loan_officer_id,
    property_address,
    reviewed_by_am,
    internal_comments,
    reviewed_by_user_id,
    reviewed_at,
    review_notes,
    approved_at,
    revision_notes,
    created_at,
    updated_at,
    auditor_name,
    mlo_name,
    mlo_person_id,
    audit_compliance_date,
    report_file_url,
    report_file_name,
    upload_date,
    findings_summary
""".strip()


# ── Schemas ───────────────────────────────────────────────────────────

class LoanAuditCreate(BaseModel):
    cycle_id: Optional[str] = None
    loan_number: str
    auditor_name: Optional[str] = None
    mlo_name: Optional[str] = None
    mlo_person_id: Optional[UUID] = None
    audit_compliance_date: Optional[str] = None
    report_file_url: Optional[str] = None
    report_file_name: Optional[str] = None
    findings_summary: Optional[str] = None
    # Optional standard fields
    status: str = "DRAFT"
    due_date: Optional[str] = None
    borrower_names: Optional[str] = None
    property_address: Optional[str] = None
    lender: Optional[str] = None
    broker_name: Optional[str] = None


class LoanAuditUpdate(BaseModel):
    loan_number: Optional[str] = None
    auditor_name: Optional[str] = None
    mlo_name: Optional[str] = None
    mlo_person_id: Optional[UUID] = None
    audit_compliance_date: Optional[str] = None
    report_file_url: Optional[str] = None
    report_file_name: Optional[str] = None
    findings_summary: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[str] = None
    borrower_names: Optional[str] = None
    property_address: Optional[str] = None
    lender: Optional[str] = None
    broker_name: Optional[str] = None
    overall_result: Optional[str] = None
    risk_score: Optional[int] = None
    compliance_score: Optional[int] = None
    internal_comments: Optional[str] = None
    review_notes: Optional[str] = None


# ── GET /loan-audits/client/{client_id} ──────────────────────────────

@router.get("/client/{client_id}")
async def list_audits_for_client(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return all loan audits for a specific client, ordered by upload_date DESC."""
    params: dict[str, Any] = {"client_id": str(client_id)}

    # loan_audits links to clients through loan_audit_cycles.
    # Qualify every column with `la.` — otherwise `status` (which also exists
    # on loan_audit_cycles) triggers AmbiguousColumnError from Postgres.
    _qualified_cols = ", ".join(
        f"la.{c.strip()}" for c in _AUDIT_COLS.split(",") if c.strip()
    )
    base_query = f"""
        SELECT {_qualified_cols}
        FROM loan_audits la
        JOIN loan_audit_cycles lac ON lac.id = la.cycle_id
        WHERE lac.client_id = :client_id
    """

    count_result = await db.execute(
        text("""
            SELECT count(*)
            FROM loan_audits la
            JOIN loan_audit_cycles lac ON lac.id = la.cycle_id
            WHERE lac.client_id = :client_id
        """),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(base_query + " ORDER BY COALESCE(la.upload_date, la.created_at) DESC LIMIT :limit OFFSET :offset"),
        params,
    )

    items = [dict(r._mapping) for r in rows]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


# ── POST /loan-audits ─────────────────────────────────────────────────

def _normalize_date(value):
    """Coerce ISO string → datetime.date (asyncpg rejects strings for DATE cols)."""
    import datetime as _dt

    if value is None:
        return None
    if isinstance(value, str):
        s = value.strip()
        if not s:
            return None
        try:
            return _dt.date.fromisoformat(s.split("T")[0])
        except ValueError:
            return None
    if isinstance(value, _dt.datetime):
        return value.date()
    if isinstance(value, _dt.date):
        return value
    return None


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_loan_audit(
    payload: LoanAuditCreate,
    client_id: Optional[UUID] = Query(None, description="Client ID — required if no cycle_id"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new loan audit record. Requires client_id or cycle_id."""
    try:
        # Resolve or create a cycle_id
        cycle_id = payload.cycle_id

        if not cycle_id:
            if not client_id:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Either client_id or cycle_id must be provided.",
                )
            client_exists = await db.execute(
                text("SELECT 1 FROM clients WHERE id = :id AND deleted_at IS NULL"),
                {"id": str(client_id)},
            )
            if client_exists.first() is None:
                raise HTTPException(status_code=404, detail="Client not found")
            # Find or create a default "Upload Queue" cycle for this client.
            # Column is cycle_label (not name); status is the loanauditcyclestatus
            # enum (PLANNED | IN_PROGRESS | COMPLETE | REPORT_SENT); period dates
            # are NOT NULL so we pin the queue to the current calendar year.
            cycle_result = await db.execute(
                text("""
                    SELECT id FROM loan_audit_cycles
                    WHERE client_id = :client_id AND cycle_label = 'Upload Queue'
                    ORDER BY created_at DESC
                    LIMIT 1
                """),
                {"client_id": str(client_id)},
            )
            cycle_row = cycle_result.fetchone()
            if cycle_row:
                cycle_id = str(cycle_row.id)
            else:
                import datetime as _dt
                today = _dt.date.today()
                new_cycle_id = str(_uuid.uuid4())
                await db.execute(
                    text("""
                        INSERT INTO loan_audit_cycles
                            (id, client_id, cycle_label, cycle_period_start, cycle_period_end,
                             status, created_at, updated_at)
                        VALUES
                            (:id, :client_id, 'Upload Queue',
                             :period_start, :period_end,
                             'IN_PROGRESS', now(), now())
                    """),
                    {
                        "id": new_cycle_id,
                        "client_id": str(client_id),
                        "period_start": _dt.date(today.year, 1, 1),
                        "period_end": _dt.date(today.year, 12, 31),
                    },
                )
                cycle_id = new_cycle_id

        audit_id = str(_uuid.uuid4())

        await db.execute(
            text("""
                INSERT INTO loan_audits (
                    id, cycle_id, loan_number, status,
                    auditor_name, mlo_name, mlo_person_id,
                    audit_compliance_date, report_file_url, report_file_name,
                    upload_date, findings_summary,
                    due_date, borrower_names, property_address, lender, broker_name,
                    created_at, updated_at
                ) VALUES (
                    :id, :cycle_id, :loan_number, :status,
                    :auditor_name, :mlo_name, :mlo_person_id,
                    :audit_compliance_date, :report_file_url, :report_file_name,
                    now(), :findings_summary,
                    :due_date, :borrower_names, :property_address, :lender, :broker_name,
                    now(), now()
                )
            """),
            {
                "id": audit_id,
                "cycle_id": cycle_id,
                "loan_number": payload.loan_number,
                "status": payload.status,
                "auditor_name": payload.auditor_name,
                "mlo_name": payload.mlo_name,
                "mlo_person_id": str(payload.mlo_person_id) if payload.mlo_person_id else None,
                "audit_compliance_date": _normalize_date(payload.audit_compliance_date),
                "report_file_url": payload.report_file_url,
                "report_file_name": payload.report_file_name,
                "findings_summary": payload.findings_summary,
                "due_date": _normalize_date(payload.due_date),
                "borrower_names": payload.borrower_names,
                "property_address": payload.property_address,
                "lender": payload.lender,
                "broker_name": payload.broker_name,
            },
        )
        await db.commit()

        row = await db.execute(
            text(f"SELECT {_AUDIT_COLS} FROM loan_audits WHERE id = :id"),  # noqa: S608
            {"id": audit_id},
        )
        record = row.fetchone()
        return dict(record._mapping) if record else {"id": audit_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to create loan audit for client %s", client_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"{type(e).__name__}: {e}",
        )


# ── PATCH /loan-audits/{audit_id} ────────────────────────────────────

@router.patch("/{audit_id}")
async def update_loan_audit(
    audit_id: str,
    payload: LoanAuditUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update an existing loan audit record."""
    updates: dict[str, Any] = {}
    for field, value in payload.model_dump(exclude_unset=True).items():
        updates[field] = str(value) if isinstance(value, UUID) else value

    if not updates:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="No fields to update.")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["audit_id"] = audit_id

    await db.execute(
        text(f"UPDATE loan_audits SET {set_clause}, updated_at = now() WHERE id = :audit_id"),  # noqa: S608
        updates,
    )
    await db.commit()

    row = await db.execute(
        text(f"SELECT {_AUDIT_COLS} FROM loan_audits WHERE id = :id"),  # noqa: S608
        {"id": audit_id},
    )
    record = row.fetchone()
    if not record:
        raise HTTPException(status_code=404, detail="Audit not found.")
    return dict(record._mapping)


# ── DELETE /loan-audits/{audit_id} ───────────────────────────────────

@router.delete("/{audit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_loan_audit(
    audit_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Hard delete a loan audit row. Tenant isolation enforced via RLS on
    loan_audits (the row is scoped through cycle_id → loan_audit_cycles.client_id)."""
    result = await db.execute(
        text("DELETE FROM loan_audits WHERE id = :id RETURNING id"),
        {"id": audit_id},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="Audit not found.")
    await db.commit()
    return None


# ── GET /loan-audits/all ─────────────────────────────────────────────

@router.get("/all")
async def list_all_audits(
    status_filter: Optional[str] = Query(None, alias="status"),
    assigned_to: Optional[str] = Query(None, alias="assignedTo"),
    client_id_filter: Optional[str] = Query(None, alias="clientId"),
    cycle_id_filter: Optional[str] = Query(None, alias="cycleId"),
    search: Optional[str] = None,
    start_date: Optional[str] = Query(None, alias="startDate"),
    end_date: Optional[str] = Query(None, alias="endDate"),
    sort_by: Optional[str] = Query("created_at", alias="sortBy"),
    sort_order: Optional[str] = Query("desc", alias="sortOrder"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Global list of all loan audits across all clients (for the Queue page)."""
    conditions = ["1=1"]
    params: dict[str, Any] = {}

    if status_filter:
        conditions.append("la.status = :status")
        params["status"] = status_filter
    if client_id_filter:
        conditions.append("lac.client_id = :client_id")
        params["client_id"] = client_id_filter
    if cycle_id_filter:
        conditions.append("la.cycle_id = :cycle_id")
        params["cycle_id"] = cycle_id_filter
    if assigned_to:
        conditions.append("la.assigned_user_id = :assigned_to")
        params["assigned_to"] = assigned_to
    if search:
        conditions.append("(la.loan_number ILIKE :search OR la.borrower_names ILIKE :search OR la.auditor_name ILIKE :search)")
        params["search"] = f"%{search}%"
    if start_date:
        conditions.append("la.created_at >= :start_date")
        params["start_date"] = start_date
    if end_date:
        conditions.append("la.created_at <= :end_date")
        params["end_date"] = end_date

    where = " AND ".join(conditions)

    # Validate sort fields
    allowed_sort = {"created_at", "updated_at", "due_date", "loan_number", "upload_date"}
    sort_col = sort_by if sort_by in allowed_sort else "created_at"
    sort_dir = "DESC" if (sort_order or "desc").lower() == "desc" else "ASC"

    count_result = await db.execute(
        text(f"""
            SELECT count(*) FROM loan_audits la
            JOIN loan_audit_cycles lac ON lac.id = la.cycle_id
            WHERE {where}
        """),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = limit
    params["offset"] = (page - 1) * limit

    # Qualify every column with `la.` to avoid AmbiguousColumnError
    # (`status` also exists on loan_audit_cycles and clients).
    _qualified_all = ", ".join(
        f"la.{c.strip()}" for c in _AUDIT_COLS.split(",") if c.strip()
    )
    rows = await db.execute(
        text(f"""
            SELECT {_qualified_all}, lac.client_id,
                   c.name AS client_name, c.logo_url AS client_logo
            FROM loan_audits la
            JOIN loan_audit_cycles lac ON lac.id = la.cycle_id
            JOIN clients c ON c.id = lac.client_id
            WHERE {where}
            ORDER BY la.{sort_col} {sort_dir}
            LIMIT :limit OFFSET :offset
        """),
        params,
    )

    items = [dict(r._mapping) for r in rows]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": limit,
        "total_pages": math.ceil(total / limit) if limit else 0,
    }
