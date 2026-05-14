"""Filing Queue API — cross-client queue for filings with assignment and status."""
from __future__ import annotations

from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/filing-queue", tags=["filing-queue"])


class AssignBody(BaseModel):
    assigned_to: Optional[str] = None


class StatusBody(BaseModel):
    status: str


@router.get("")
async def list_filing_queue(
    status: Optional[str] = None,
    filing_type: Optional[str] = None,
    jurisdiction: Optional[str] = None,
    assigned_to: Optional[str] = None,
    due_before: Optional[date] = None,
    due_after: Optional[date] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Cross-client filing queue with filters.

    Joins filing_requests + registered_agent_services for full context.
    """
    conditions = ["1=1"]
    params: dict = {}

    if status:
        conditions.append("fq.status = :status")
        params["status"] = status.upper()
    if filing_type:
        conditions.append("fq.filing_type = :filing_type")
        params["filing_type"] = filing_type
    if jurisdiction:
        conditions.append("fq.jurisdiction = :jurisdiction")
        params["jurisdiction"] = jurisdiction.upper()
    if assigned_to:
        conditions.append("fr.assigned_to = :assigned_to")
        params["assigned_to"] = assigned_to
    if due_before:
        conditions.append("fq.due_date <= :due_before")
        params["due_before"] = due_before
    if due_after:
        conditions.append("fq.due_date >= :due_after")
        params["due_after"] = due_after

    where = " AND ".join(conditions)
    offset = (page - 1) * per_page
    params["limit"] = per_page
    params["offset"] = offset

    count_result = await db.execute(text(f"""
        SELECT COUNT(*)
        FROM filing_queue fq
        LEFT JOIN filing_requests fr ON fr.filing_request_id = fq.filing_request_id
        LEFT JOIN registered_agent_services ras ON ras.ra_service_id = fq.ra_service_id
        WHERE {where}
    """), params)
    total = count_result.scalar() or 0

    result = await db.execute(text(f"""
        SELECT
            fq.queue_item_id,
            fq.filing_type AS service_type,
            fq.jurisdiction AS state,
            fq.entity_name,
            fq.entity_type,
            fq.due_date,
            fq.earliest_filing_date,
            fq.status,
            fq.ra_service_id,
            fq.filing_request_id,
            c.name AS client_name,
            c.id AS client_id,
            fr.assigned_to,
            fr.status AS filing_request_status,
            (fq.due_date - CURRENT_DATE) AS days_until_deadline,
            u.first_name || ' ' || u.last_name AS assigned_to_name
        FROM filing_queue fq
        JOIN registered_agent_services ras ON ras.ra_service_id = fq.ra_service_id
        JOIN clients c ON c.id = ras.client_id
        LEFT JOIN filing_requests fr ON fr.filing_request_id = fq.filing_request_id
        LEFT JOIN public_users u ON u.id::text = fr.assigned_to::text
        WHERE {where}
        ORDER BY fq.due_date ASC
        LIMIT :limit OFFSET :offset
    """), params)
    rows = result.mappings().all()

    return {
        "data": [dict(r) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.patch("/{queue_item_id}/assign")
async def assign_queue_item(
    queue_item_id: UUID,
    body: AssignBody,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Assign a filing queue item to a team member."""
    # Get the filing_request_id from the queue item
    fq = await db.execute(
        text("SELECT filing_request_id FROM filing_queue WHERE queue_item_id = :id"),
        {"id": str(queue_item_id)},
    )
    row = fq.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Queue item not found")

    if row["filing_request_id"]:
        await db.execute(text("""
            UPDATE filing_requests
            SET assigned_to = :assigned_to, updated_at = NOW()
            WHERE filing_request_id = :fr_id
        """), {"assigned_to": body.assigned_to, "fr_id": str(row["filing_request_id"])})

    return {"assigned": True, "queue_item_id": str(queue_item_id)}


@router.patch("/{queue_item_id}/status")
async def update_queue_status(
    queue_item_id: UUID,
    body: StatusBody,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Update the status of a filing queue item."""
    result = await db.execute(text("""
        UPDATE filing_queue
        SET status = :status::\"FilingQueueStatus\", updated_at = NOW()
        WHERE queue_item_id = :id
        RETURNING *
    """), {"status": body.status.upper(), "id": str(queue_item_id)})
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Queue item not found")
    return dict(row)
