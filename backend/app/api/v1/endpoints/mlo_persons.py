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
from app.services.cascade_engine import fire_triggers
from app.services import audit_service

logger = logging.getLogger(__name__)

# ── Schemas ──────────────────────────────────────────────────────────────────

class MLOPersonCreate(BaseModel):
    branch_id: Optional[UUID] = None
    dba_team_id: Optional[UUID] = None
    first_name: str
    last_name: str
    nmls_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    employment_type: str = "w2"
    employment_status: str = "active"
    employment_start_date: Optional[str] = None
    licensed_states: list[str] = []


class MLOPersonUpdate(BaseModel):
    branch_id: Optional[UUID] = None
    dba_team_id: Optional[UUID] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    nmls_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    employment_type: Optional[str] = None
    employment_status: Optional[str] = None
    employment_start_date: Optional[str] = None
    employment_end_date: Optional[str] = None
    termination_reason: Optional[str] = None
    licensed_states: Optional[list[str]] = None
    ce_status: Optional[str] = None
    ce_hours_completed: Optional[int] = None
    version: int  # required for optimistic locking


# ── Router ───────────────────────────────────────────────────────────────────

router = APIRouter(prefix="/clients/{client_id}/mlo-persons", tags=["mlo-persons"])

MLO_COLUMNS = (
    "id, client_id, branch_id, dba_team_id, first_name, last_name, "
    "nmls_id, email, phone, employment_type, employment_status, "
    "employment_start_date, employment_end_date, termination_reason, "
    "licensed_states, total_licenses, open_alerts, ce_status, "
    "ce_hours_completed, last_nmls_check, version, created_at, updated_at"
)


@router.get("")
async def list_mlo_persons(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    branch_id: Optional[UUID] = None,
    dba_team_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        conditions.append("employment_status = :status")
        params["status"] = status_filter
    if branch_id:
        conditions.append("branch_id = :branch_id")
        params["branch_id"] = str(branch_id)
    if dba_team_id:
        conditions.append("dba_team_id = :dba_team_id")
        params["dba_team_id"] = str(dba_team_id)

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM mlo_persons WHERE " + where), params
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {MLO_COLUMNS} FROM mlo_persons WHERE {where} "
            "ORDER BY last_name, first_name LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return {
        "items": [dict(r._mapping) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_mlo_person(
    client_id: UUID,
    data: MLOPersonCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "INSERT INTO mlo_persons "
            "(client_id, branch_id, dba_team_id, first_name, last_name, "
            "nmls_id, email, phone, employment_type, employment_status, "
            "employment_start_date, licensed_states) "
            "VALUES (:client_id, :branch_id, :dba_team_id, :first_name, :last_name, "
            ":nmls_id, :email, :phone, :employment_type, :employment_status, "
            ":start_date, :licensed_states) "
            f"RETURNING {MLO_COLUMNS}"
        ),
        {
            "client_id": str(client_id),
            "branch_id": str(data.branch_id) if data.branch_id else None,
            "dba_team_id": str(data.dba_team_id) if data.dba_team_id else None,
            "first_name": data.first_name,
            "last_name": data.last_name,
            "nmls_id": data.nmls_id,
            "email": data.email,
            "phone": data.phone,
            "employment_type": data.employment_type,
            "employment_status": data.employment_status,
            "start_date": data.employment_start_date,
            "licensed_states": data.licensed_states,
        },
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create MLO person")
    try:
        await audit_service.log_activity(db, action="create", entity_type="mlo_persons", entity_id=str(row["id"]), user_id=None, details={})
    except Exception:
        pass
    return dict(row)


@router.get("/{mlo_id}")
async def get_mlo_person(
    client_id: UUID,
    mlo_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            f"SELECT {MLO_COLUMNS} FROM mlo_persons "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(mlo_id), "client_id": str(client_id)},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="MLO person not found")
    return dict(row)


@router.patch("/{mlo_id}")
async def update_mlo_person(
    client_id: UUID,
    mlo_id: UUID,
    data: MLOPersonUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    updates = data.model_dump(exclude_unset=True)
    expected_version = updates.pop("version")

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Fetch current row for optimistic lock check and old status
    current = await db.execute(
        text(
            "SELECT version, employment_status FROM mlo_persons "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(mlo_id), "client_id": str(client_id)},
    )
    current_row = current.mappings().first()
    if not current_row:
        raise HTTPException(status_code=404, detail="MLO person not found")

    if current_row["version"] != expected_version:
        raise HTTPException(
            status_code=409,
            detail={
                "error": "conflict",
                "message": "Record was modified by another user. Refresh and retry.",
                "current_version": current_row["version"],
            },
        )

    old_status = current_row["employment_status"]

    set_clauses = ["updated_at = NOW()", "version = version + 1"]
    params: dict[str, Any] = {"id": str(mlo_id), "client_id": str(client_id)}

    simple_fields = [
        "first_name", "last_name", "nmls_id", "email", "phone",
        "employment_type", "employment_status", "employment_start_date",
        "employment_end_date", "termination_reason", "ce_status",
        "ce_hours_completed",
    ]
    for field in simple_fields:
        if field in updates:
            set_clauses.append(f"{field} = :{field}")
            params[field] = updates[field]

    uuid_fields = ["branch_id", "dba_team_id"]
    for field in uuid_fields:
        if field in updates:
            set_clauses.append(f"{field} = :{field}")
            params[field] = str(updates[field]) if updates[field] else None

    if "licensed_states" in updates:
        set_clauses.append("licensed_states = :licensed_states")
        params["licensed_states"] = updates["licensed_states"]

    result = await db.execute(
        text(
            f"UPDATE mlo_persons SET {', '.join(set_clauses)} "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            f"RETURNING {MLO_COLUMNS}"
        ),
        params,
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="MLO person not found")

    try:
        await audit_service.log_activity(db, action="update", entity_type="mlo_persons", entity_id=str(mlo_id), user_id=None, details={})
    except Exception:
        pass

    # Fire cascade triggers on status → terminated
    new_status = updates.get("employment_status")
    if new_status and new_status == "terminated" and old_status != "terminated":
        try:
            await fire_triggers(
                db=db,
                entity_type="mlo",
                entity_id=mlo_id,
                client_id=client_id,
                old_state=old_status,
                new_state="terminated",
                triggered_by=f"user:{current_user.sub}",
            )
        except Exception:
            logger.warning("Cascade trigger failed for MLO %s", mlo_id, exc_info=True)

    return dict(row)


@router.delete("/{mlo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_mlo_person(
    client_id: UUID,
    mlo_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "UPDATE mlo_persons SET "
            "employment_status = 'terminated', "
            "deleted_at = NOW(), "
            "updated_at = NOW(), "
            "version = version + 1 "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            "RETURNING id"
        ),
        {"id": str(mlo_id), "client_id": str(client_id)},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="MLO person not found")
    try:
        await audit_service.log_activity(db, action="delete", entity_type="mlo_persons", entity_id=str(mlo_id), user_id=None, details={})
    except Exception:
        pass


@router.get("/{mlo_id}/licenses")
async def list_mlo_licenses(
    client_id: UUID,
    mlo_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text(
            "SELECT id, client_id, mlo_person_id, state, license_type, "
            "license_number, nmls_id, status, effective_date, expiry_date, "
            "created_at, updated_at "
            "FROM mlo_state_licenses "
            "WHERE mlo_person_id = :mlo_id AND client_id = :client_id "
            "ORDER BY state"
        ),
        {"mlo_id": str(mlo_id), "client_id": str(client_id)},
    )
    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": len(items)}


# ── MLO Roster (Compliance Command Center Tab) ──────────────────────────────

@router.get("/mlo-roster")
async def list_mlo_roster(
    client_id: UUID,
    state: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """MLO Roster for the Compliance Command Center.
    Joins mlo_state_licenses + people to return the spec columns:
    MLO Name, NMLS ID, State, License Name, License #, Status,
    Status Date, Sponsorship Status, Renewed Through, CE Status.
    """
    clauses = ["m.client_id = :client_id"]
    params: dict[str, Any] = {"client_id": str(client_id)}
    if state:
        clauses.append("m.state_code = :state")
        params["state"] = state.upper()
    if status_filter:
        clauses.append("LOWER(m.status) = LOWER(:status)")
        params["status"] = status_filter

    where = " AND ".join(clauses)
    result = await db.execute(text(f"""
        SELECT
            m.id,
            m.client_id,
            m.person_id,
            p.full_name AS mlo_name,
            p.nmls_id AS nmls_id,
            m.state_code AS state,
            COALESCE(m.license_name, m.license_type) AS license_name,
            m.nmls_license_id AS license_number,
            m.status,
            m.license_status_date AS status_date,
            m.sponsorship_status,
            m.renewed_through_year AS renewed_through,
            COALESCE(p.ce_status, 'Not Started') AS ce_status,
            p.ce_hours_completed,
            p.ce_hours_required,
            p.ce_due_date,
            p.email AS mlo_email,
            p.phone AS mlo_phone,
            p.worker_classification,
            p.is_remote_worker AS remote_classification,
            m.original_license_date,
            m.effective_on AS effective_date,
            m.expires_on AS expires_date,
            m.created_at,
            m.updated_at
        FROM mlo_state_licenses m
        JOIN people p ON p.id = m.person_id
        WHERE {where}
        ORDER BY p.full_name, m.state_code
    """), params)
    rows = [dict(r) for r in result.mappings().all()]
    return {"items": rows, "total": len(rows)}
