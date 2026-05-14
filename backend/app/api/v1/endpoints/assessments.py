from __future__ import annotations

import logging
import math
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.services import audit_service
from app.services.cascade_engine import fire_triggers

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clients/{client_id}/assessments", tags=["assessments"])


# ── Schemas ───────────────────────────────────────────────────────────

class AssessmentCreate(BaseModel):
    assessment_type: Optional[str] = None
    status: Optional[str] = "In Progress"
    score: Optional[float] = None
    notes: Optional[str] = None


class AssessmentUpdate(BaseModel):
    assessment_type: Optional[str] = None
    status: Optional[str] = None
    score: Optional[float] = None
    notes: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────────

@router.get("")
async def list_assessments(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM assessments WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT * FROM assessments WHERE {where} "  # noqa: S608
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return PaginatedResponse(
        items=[dict(r._mapping) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


@router.patch("/{assessment_id}")
async def update_assessment(
    client_id: UUID,
    assessment_id: UUID,
    data: AssessmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Capture old status before update for cascade evaluation
    old_row = await db.execute(
        text(
            "SELECT status FROM assessments "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(assessment_id), "client_id": str(client_id)},
    )
    old = old_row.mappings().first()
    old_status = old.get("status") if old else None

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(assessment_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE assessments SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Assessment not found")
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="assessment",
        entity_id=assessment_id,
        user_id=UUID(current_user.sub),
    )

    # Fire cascade triggers on status change
    new_status = values.get("status")
    if new_status and old_status and new_status != old_status:
        try:
            await fire_triggers(
                db=db,
                entity_type="assessment",
                entity_id=assessment_id,
                client_id=client_id,
                old_state=old_status,
                new_state=new_status,
                triggered_by=f"user:{current_user.sub}",
            )
        except Exception:
            logger.exception("Cascade trigger failed for assessment %s", assessment_id)

    return dict(row._mapping)
