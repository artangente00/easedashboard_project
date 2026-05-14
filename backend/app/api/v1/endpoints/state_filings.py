from fastapi import APIRouter, Depends
from typing import Optional
from uuid import UUID
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/state-filings", tags=["state-filings"])


@router.get("")
async def list_state_filings(
    client_id: Optional[UUID] = None,
    year: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    try:
        conditions = ["1=1"]
        params = {}
        if client_id:
            conditions.append("client_id = :client_id")
            params["client_id"] = str(client_id)
        if year:
            conditions.append("year = :year")
            params["year"] = year
        where = " AND ".join(conditions)
        rows = await db.execute(
            text(
                f"SELECT id, period_id, client_id, license_name, license_order_id, report_name, report_due_date, status, filed_date, is_late, confirmation_number, owner_user_id, client_email_sent_at, notes, created_at, updated_at FROM state_filings WHERE {where} ORDER BY created_at DESC"
            ),
            params,
        )
        items = [dict(r._mapping) for r in rows]
        return {"items": items, "total": len(items)}
    except Exception:
        return {"items": [], "total": 0}
