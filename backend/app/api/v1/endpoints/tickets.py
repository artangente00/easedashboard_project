from __future__ import annotations

import logging
import math
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.schemas.ticket import TicketCreate, TicketResponse, TicketUpdate
from app.services import audit_service

logger = logging.getLogger(__name__)

TABLE = "support_tickets"

SELECT_COLS = (
    "id, client_id, title, title AS subject, description, status, priority, category, "
    "assigned_to, assigned_to AS owner_user_id, source, sender_email, inbox_address, "
    "sla_hours, sla_due_at, created_at, updated_at"
)

TICKET_TRANSITIONS = {
    "open": ["in_progress", "closed"],
    "in_progress": ["waiting_on_client", "submitted", "closed"],
    "waiting_on_client": ["in_progress", "closed"],
    "submitted": ["closed"],
    "closed": [],
}


def validate_ticket_transition(current: str, new: str):
    allowed = TICKET_TRANSITIONS.get(current, [])
    if new not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid status transition: {current} → {new}. Allowed: {allowed}",
        )


router = APIRouter(prefix="/clients/{client_id}/tickets", tags=["tickets"])


@router.get("", response_model=PaginatedResponse[TicketResponse])
async def list_tickets(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = None,
    source: Optional[str] = None,
    inbox_address: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        statuses = [s.strip() for s in status_filter.split(",") if s.strip()]
        if len(statuses) == 1:
            conditions.append("status = :status")
            params["status"] = statuses[0]
        elif len(statuses) > 1:
            placeholders = ", ".join(f":status_{i}" for i in range(len(statuses)))
            conditions.append(f"status IN ({placeholders})")
            for i, s in enumerate(statuses):
                params[f"status_{i}"] = s

    if priority:
        conditions.append("priority = :priority")
        params["priority"] = priority

    if source:
        conditions.append("source = :source")
        params["source"] = source

    if inbox_address:
        conditions.append("inbox_address = :inbox_address")
        params["inbox_address"] = inbox_address

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM {TABLE} WHERE {where}"),  # noqa: S608
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {SELECT_COLS} FROM {TABLE} WHERE {where} "  # noqa: S608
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


@router.get("/{ticket_id}", response_model=TicketResponse)
async def get_ticket(
    client_id: UUID,
    ticket_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            f"SELECT {SELECT_COLS} FROM {TABLE} "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(ticket_id), "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return dict(row._mapping)


@router.post("", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
async def create_ticket(
    client_id: UUID,
    data: TicketCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    values["client_id"] = str(client_id)
    values.setdefault("source", "portal")
    # Map schema field names → DB column names
    if "subject" in values:
        values["title"] = values.pop("subject")
    if "assigned_to_id" in values:
        aid = values.pop("assigned_to_id")
        if aid:
            values["assigned_to"] = str(aid)

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO {TABLE} (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) "
            f"RETURNING {SELECT_COLS}"
        ),
        values,
    )
    await db.commit()
    row = result.first()
    try:
        await audit_service.log_activity(
            db,
            action="create",
            entity_type="ticket",
            entity_id=row._mapping["id"],
            user_id=UUID(current_user.sub),
            details=data.model_dump(exclude_unset=True),
        )
    except Exception:
        logger.warning("Audit log failed for ticket create", exc_info=True)
    return dict(row._mapping)


@router.patch("/{ticket_id}", response_model=TicketResponse)
async def update_ticket(
    client_id: UUID,
    ticket_id: UUID,
    data: TicketUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_ticket(client_id, ticket_id, db, current_user)

    new_status = values.get("status")
    if new_status:
        old_row = await db.execute(
            text(f"SELECT status FROM {TABLE} WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"),  # noqa: S608
            {"id": str(ticket_id), "client_id": str(client_id)},
        )
        old = old_row.mappings().first()
        if old and str(old["status"]) != new_status:
            validate_ticket_transition(str(old["status"]), new_status)

    # Map schema field names → DB column names
    if "subject" in values:
        values["title"] = values.pop("subject")
    if "assigned_to_id" in values:
        aid = values.pop("assigned_to_id")
        if aid:
            values["assigned_to"] = str(aid)

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(ticket_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE {TABLE} SET {set_clause}, updated_at = now() "  # noqa: S608
            f"WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING {SELECT_COLS}"
        ),
        values,
    )
    await db.commit()
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")
    try:
        await audit_service.log_activity(
            db,
            action="update",
            entity_type="ticket",
            entity_id=ticket_id,
            user_id=UUID(current_user.sub),
            details=data.model_dump(exclude_unset=True),
        )
    except Exception:
        logger.warning("Audit log failed for ticket update", exc_info=True)
    return dict(row._mapping)


@router.delete("/{ticket_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_ticket(
    client_id: UUID,
    ticket_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            f"UPDATE {TABLE} SET deleted_at = now(), updated_at = now() "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(ticket_id), "client_id": str(client_id)},
    )
    await db.commit()
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    try:
        await audit_service.log_activity(
            db,
            action="delete",
            entity_type="ticket",
            entity_id=ticket_id,
            user_id=UUID(current_user.sub),
        )
    except Exception:
        logger.warning("Audit log failed for ticket delete", exc_info=True)
