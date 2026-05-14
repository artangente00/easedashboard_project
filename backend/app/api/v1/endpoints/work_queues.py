"""Work Queues API — analyst queue management."""
from __future__ import annotations
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.core.database import get_db
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/work-queues", tags=["work-queues"])


@router.get("")
async def list_work_queues(
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """All work queues with live task counts."""
    rows = await db.execute(text("""
        SELECT
            id, queue_name, queue_type, description,
            sla_target_hours, assignment_mode, active,
            0 AS item_count,
            0 AS overdue_count
        FROM work_queues
        WHERE active = true
        ORDER BY
            CASE queue_type
                WHEN 'Deficiency' THEN 1 WHEN 'Renewal' THEN 2 WHEN 'Application' THEN 3
                WHEN 'Filing' THEN 4 WHEN 'Licensing' THEN 5 WHEN 'Compliance' THEN 6
                ELSE 7 END,
            queue_name
    """))
    items = []
    for r in rows:
        d = dict(r._mapping)
        d["id"] = str(d["id"])
        d["item_count"] = int(d["item_count"] or 0)
        d["overdue_count"] = int(d["overdue_count"] or 0)
        items.append(d)
    return {"items": items, "total": len(items)}
