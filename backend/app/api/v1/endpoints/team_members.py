from __future__ import annotations

import math
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, require_admin
from app.schemas.common import PaginatedResponse
from app.schemas.team_member import TeamMemberCreate, TeamMemberResponse, TeamMemberUpdate
from app.services import audit_service

router = APIRouter(prefix="/team-members", tags=["team-members"])


@router.get("", response_model=PaginatedResponse[TeamMemberResponse])
async def list_team_members(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    search: Optional[str] = None,
    department: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if search:
        conditions.append(
            "(first_name ILIKE :search OR last_name ILIKE :search OR email ILIKE :search)"
        )
        params["search"] = f"%{search}%"
    if department:
        conditions.append("department = :department")
        params["department"] = department
    if is_active is not None:
        conditions.append("is_active = :is_active")
        params["is_active"] = is_active

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM employees WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT id, user_id, employee_id, first_name, last_name, email, phone, position, department, is_active, employment_type, employment_status, worker_classification, hire_date, termination_date, manager_id, created_at, updated_at, deleted_at FROM employees WHERE {where} "  # noqa: S608
            "ORDER BY last_name, first_name LIMIT :limit OFFSET :offset"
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


@router.get("/{member_id}", response_model=TeamMemberResponse)
async def get_team_member(
    member_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text("SELECT id, user_id, employee_id, first_name, last_name, email, phone, position, department, is_active, employment_type, employment_status, worker_classification, hire_date, termination_date, manager_id, created_at, updated_at, deleted_at FROM employees WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(member_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Team member not found")
    return dict(row._mapping)


@router.post("", response_model=TeamMemberResponse, status_code=status.HTTP_201_CREATED)
async def create_team_member(
    data: TeamMemberCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    values = data.model_dump(exclude_unset=True)
    if "organization_id" not in values and current_user.organization_id:
        values["organization_id"] = current_user.organization_id
    if "organization_id" in values and values["organization_id"]:
        values["organization_id"] = str(values["organization_id"])

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO employees (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) RETURNING *"
        ),
        values,
    )
    row = result.first()
    try:
        await audit_service.log_activity(db, action="create", entity_type="employees", entity_id=str(row._mapping["id"]), user_id=None, details={})
    except Exception:
        pass
    return dict(row._mapping)


@router.patch("/{member_id}", response_model=TeamMemberResponse)
async def update_team_member(
    member_id: UUID,
    data: TeamMemberUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_team_member(member_id, db, current_user)

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(member_id)

    result = await db.execute(
        text(
            f"UPDATE employees SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Team member not found")
    try:
        await audit_service.log_activity(db, action="update", entity_type="employees", entity_id=str(member_id), user_id=None, details={})
    except Exception:
        pass
    return dict(row._mapping)


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_team_member(
    member_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    result = await db.execute(
        text(
            "UPDATE employees SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(member_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Team member not found")
    try:
        await audit_service.log_activity(db, action="delete", entity_type="employees", entity_id=str(member_id), user_id=None, details={})
    except Exception:
        pass
