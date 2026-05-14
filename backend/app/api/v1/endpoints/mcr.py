from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.services import audit_service


class MCRFilingUpdate(BaseModel):
    status: Optional[Literal[
        "not_started", "in_progress", "awaiting_client_confirmation",
        "filed_pending_acceptance", "accepted", "rejected",
    ]] = None
    notes: Optional[str] = None
    filing_date: Optional[str] = None


router = APIRouter(prefix="/mcr", tags=["mcr"])


@router.get("/filings")
async def list_mcr_filings(
    client_id: Optional[UUID] = None,
    year: Optional[int] = None,
    quarter: Optional[int] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    try:
        conditions = ["deleted_at IS NULL"]
        params = {}
        if client_id:
            conditions.append("client_id = :client_id")
            params["client_id"] = str(client_id)
        if year:
            conditions.append("year = :year")
            params["year"] = year
        if quarter:
            conditions.append("quarter = :quarter")
            params["quarter"] = quarter
        if status:
            conditions.append("status = :status")
            params["status"] = status
        where = " AND ".join(conditions)
        rows = await db.execute(
            text("SELECT id, period_id, client_id, state_code, license_id, license_type, filing_type, status, due_date, filed_date, is_late, confirmation_number, owner_user_id, client_email_sent_at, notes, created_at, updated_at FROM mcr_filings WHERE " + where + " ORDER BY created_at DESC"),
            params,
        )
        items = [dict(r._mapping) for r in rows]
        return {"items": items, "total": len(items)}
    except Exception:
        return {"items": [], "total": 0}


@router.patch("/filings/{filing_id}")
async def update_mcr_filing(
    filing_id: UUID,
    data: MCRFilingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["id"] = str(filing_id)

    try:
        result = await db.execute(
            text(
                f"UPDATE mcr_filings SET {set_clause}, updated_at = now() "
                f"WHERE id = :id AND deleted_at IS NULL "
                f"RETURNING id, status, notes, filing_date, updated_at"
            ),
            updates,
        )
        row = result.mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="Filing not found")
        await db.commit()
        try:
            await audit_service.log_activity(db, action="update", entity_type="mcr_filings", entity_id=str(filing_id), user_id=None, details={})
        except Exception:
            pass
        return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
