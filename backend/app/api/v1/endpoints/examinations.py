from __future__ import annotations

import logging
import math
from datetime import date
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, field_validator
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.services import audit_service
from app.services.cascade_engine import fire_triggers

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clients/{client_id}/examinations", tags=["examinations"])


# ── Schemas ───────────────────────────────────────────────────────────

class ExaminationCreate(BaseModel):
    # DB NOT NULL columns
    name: str
    states: list[str]
    regulator: str
    exam_type: str
    status: str = "upcoming"
    risk: str = "medium"
    # Optional
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    next_deadline: Optional[date] = None
    next_deadline_description: Optional[str] = None
    ease_owner_id: Optional[UUID] = None
    ease_owner_name: Optional[str] = None
    client_contact_name: Optional[str] = None
    client_contact_email: Optional[str] = None
    client_contact_phone: Optional[str] = None
    notes: Optional[str] = None

    @field_validator("start_date", "target_end_date", "next_deadline", mode="before")
    @classmethod
    def _empty_str_to_none(cls, v):
        return None if v in ("", None) else v


class ExaminationUpdate(BaseModel):
    name: Optional[str] = None
    states: Optional[list[str]] = None
    regulator: Optional[str] = None
    exam_type: Optional[str] = None
    status: Optional[str] = None
    risk: Optional[str] = None
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    next_deadline: Optional[date] = None
    next_deadline_description: Optional[str] = None
    ease_owner_id: Optional[UUID] = None

    @field_validator("start_date", "target_end_date", "next_deadline", mode="before")
    @classmethod
    def _empty_str_to_none(cls, v):
        return None if v in ("", None) else v
    ease_owner_name: Optional[str] = None
    client_contact_name: Optional[str] = None
    client_contact_email: Optional[str] = None
    client_contact_phone: Optional[str] = None
    notes: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────────

@router.get("")
async def list_examinations(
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
        text("SELECT count(*) FROM examinations WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT id, client_id, name, states, regulator, exam_type, status, risk, start_date, target_end_date, next_deadline, next_deadline_description, ease_owner_id, ease_owner_name, client_contact_name, client_contact_email, client_contact_phone, notes, findings_count, document_requests_count, document_uploads_count, created_at, updated_at FROM examinations WHERE {where} "  # noqa: S608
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


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_examination(
    client_id: UUID,
    data: ExaminationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    client_exists = await db.execute(
        text("SELECT 1 FROM clients WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(client_id)},
    )
    if client_exists.first() is None:
        raise HTTPException(status_code=404, detail="Client not found")

    values = data.model_dump(exclude_unset=True)
    # Stringify UUIDs for text() binding (date coercion handled by Pydantic schema).
    for k, v in list(values.items()):
        if isinstance(v, UUID):
            values[k] = str(v)
    values["client_id"] = str(client_id)
    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO examinations (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) RETURNING *"
        ),
        values,
    )
    row = result.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="examination",
        entity_id=row._mapping["id"],
        user_id=UUID(current_user.sub),
    )
    return dict(row._mapping)


@router.patch("/{exam_id}")
async def update_examination(
    client_id: UUID,
    exam_id: UUID,
    data: ExaminationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Capture old status before update for cascade evaluation
    old_row = await db.execute(
        text(
            "SELECT status FROM examinations "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(exam_id), "client_id": str(client_id)},
    )
    old = old_row.mappings().first()
    old_status = old.get("status") if old else None

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(exam_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE examinations SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Examination not found")
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="examination",
        entity_id=exam_id,
        user_id=UUID(current_user.sub),
    )

    # Fire cascade triggers on status change
    new_status = values.get("status")
    if new_status and old_status and new_status != old_status:
        try:
            await fire_triggers(
                db=db,
                entity_type="examination",
                entity_id=exam_id,
                client_id=client_id,
                old_state=old_status,
                new_state=new_status,
                triggered_by=f"user:{current_user.sub}",
            )
        except Exception:
            logger.exception("Cascade trigger failed for examination %s", exam_id)

    return dict(row._mapping)


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_examination(
    client_id: UUID,
    exam_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft delete an examination (sets deleted_at = now()). All SELECT and
    PATCH queries filter on deleted_at IS NULL so the row is hidden from
    subsequent reads and updates without losing the audit history."""
    result = await db.execute(
        text(
            "UPDATE examinations SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            "RETURNING id"
        ),
        {"id": str(exam_id), "client_id": str(client_id)},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="Examination not found")
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="examination",
        entity_id=exam_id,
        user_id=UUID(current_user.sub),
    )
    return None
