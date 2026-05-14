"""Company Profile endpoints — client details + control persons (MU2)."""
from __future__ import annotations

import logging
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["company-profile"])


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class CompanyProfileUpdate(BaseModel):
    company_name: Optional[str] = None
    entity_type: Optional[str] = None
    client_type: Optional[str] = None
    state_of_formation: Optional[str] = None
    ein: Optional[str] = None
    dba_name: Optional[str] = None
    website: Optional[str] = None
    primary_contact_name: Optional[str] = None
    primary_contact_email: Optional[str] = None
    primary_contact_phone: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    watchlist: Optional[bool] = None
    # Wizard-captured fields previously not editable post-onboarding
    nmls_id: Optional[str] = None
    nmls_status: Optional[str] = None  # 'active' | 'pending' | 'not_filed'
    county: Optional[str] = None
    formation_date: Optional[str] = None  # ISO date string
    fiscal_year_end_month: Optional[int] = None
    fiscal_year_end_day: Optional[int] = None


class ControlPersonCreate(BaseModel):
    person_name: str
    nmls_id: Optional[str] = None
    title: Optional[str] = None
    ownership_pct: Optional[float] = None
    role_type: str = "officer"
    background_check_status: str = "pending"
    credit_report_date: Optional[str] = None


class ControlPersonUpdate(BaseModel):
    person_name: Optional[str] = None
    nmls_id: Optional[str] = None
    title: Optional[str] = None
    ownership_pct: Optional[float] = None
    role_type: Optional[str] = None
    background_check_status: Optional[str] = None
    credit_report_date: Optional[str] = None
    status: Optional[str] = None


# ---------------------------------------------------------------------------
# Company profile endpoints
# ---------------------------------------------------------------------------

@router.get("/clients/{client_id}/company-profile")
async def get_company_profile(
    client_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    # The clients table has both `company_name` and `name` (historical) and both
    # `nmls_id` and `nmls_number`. We SELECT both and let the caller pick whichever
    # is populated. `primary_contact` is the real column name (not `primary_contact_name`).
    row = await db.execute(
        text("""
            SELECT
                c.id,
                COALESCE(c.company_name, c.name)         AS company_name,
                c.name,
                COALESCE(c.nmls_id, c.nmls_number)       AS nmls_number,
                COALESCE(c.nmls_id, c.nmls_number)       AS nmls_id,
                c.nmls_status,
                c.entity_type, c.client_type,
                c.state_of_formation, c.ein, c.dba_name, c.watchlist, c.last_nmls_check,
                c.website,
                c.primary_contact                        AS primary_contact_name,
                c.primary_contact_email,
                c.primary_contact_phone,
                c.address_line1, c.address_line2,
                c.city, c.state, c.zip_code, c.county,
                c.formation_date,
                c.fiscal_year_end_month,
                c.fiscal_year_end_day,
                c.service_tier, c.monthly_subscription, c.contract_start_date,
                c.stripe_customer_id, c.billing_status,
                c.relationship_owner_id,
                c.status::text                           AS status,
                c.created_at
            FROM clients c
            WHERE c.id = :client_id
              AND c.deleted_at IS NULL
        """),
        {"client_id": client_id},
    )
    client = row.mappings().first()
    if not client:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")

    cp_rows = await db.execute(
        text("""
            SELECT
                id, client_id, person_name, nmls_id, title, ownership_pct,
                role_type, background_check_status, credit_report_date,
                status, created_at, updated_at
            FROM control_persons
            WHERE client_id = :client_id
              AND deleted_at IS NULL
            ORDER BY person_name
            LIMIT 100
        """),
        {"client_id": client_id},
    )
    control_persons = [dict(r) for r in cp_rows.mappings().all()]

    result = dict(client)
    result["control_persons"] = control_persons
    return result


@router.patch("/clients/{client_id}/company-profile")
async def update_company_profile(
    client_id: UUID,
    payload: CompanyProfileUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update company profile")
    raw = payload.model_dump(exclude_none=True)
    if not raw:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")

    # Map schema field → actual DB column where the names diverge.
    column_map = {"primary_contact_name": "primary_contact"}
    updates: dict[str, Any] = {}
    for k, v in raw.items():
        col = column_map.get(k, k)
        if k == "formation_date" and isinstance(v, str) and v:
            try:
                from datetime import date as _date
                v = _date.fromisoformat(v)
            except (ValueError, TypeError):
                continue
        updates[col] = v
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")

    set_clauses = ", ".join(k + " = :" + k for k in updates)
    updates["client_id"] = client_id

    await db.execute(
        text("UPDATE clients SET " + set_clauses + ", updated_at = NOW() WHERE id = :client_id"),
        updates,
    )

    # Audit log is best-effort — service-key auth (_DemoUser) doesn't have .id
    # and not all callers carry organization_id. Don't 500 on audit failure.
    try:
        uid_str = getattr(current_user, "id", None) or getattr(current_user, "sub", None)
        uid = UUID(uid_str) if uid_str else None
        await audit_service.log_activity(
            db,
            action="update_company_profile",
            entity_type="client",
            entity_id=client_id,
            user_id=uid,
            organization_id=getattr(current_user, "organization_id", None),
            details={"fields": list(updates.keys())},
        )
    except Exception:
        logger.warning("Audit log failed for company-profile update %s", client_id, exc_info=True)

    await db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Control persons endpoints
# ---------------------------------------------------------------------------

@router.get("/clients/{client_id}/control-persons")
async def list_control_persons(
    client_id: UUID,
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM control_persons WHERE client_id = :client_id AND deleted_at IS NULL"),
        {"client_id": client_id},
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text("""
            SELECT
                id, client_id, person_name, nmls_id, title, ownership_pct,
                role_type, background_check_status, credit_report_date,
                status, created_at, updated_at
            FROM control_persons
            WHERE client_id = :client_id
              AND deleted_at IS NULL
            ORDER BY person_name
            LIMIT :limit OFFSET :offset
        """),
        {"client_id": client_id, "limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in rows.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.post("/clients/{client_id}/control-persons", status_code=status.HTTP_201_CREATED)
async def create_control_person(
    client_id: UUID,
    payload: ControlPersonCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create control persons")
    row = await db.execute(
        text("""
            INSERT INTO control_persons (
                client_id, person_name, nmls_id, title, ownership_pct,
                role_type, background_check_status, credit_report_date
            ) VALUES (
                :client_id, :person_name, :nmls_id, :title, :ownership_pct,
                :role_type, :background_check_status, :credit_report_date
            )
            RETURNING id, client_id, person_name, nmls_id, title, ownership_pct,
                      role_type, background_check_status, credit_report_date,
                      status, created_at, updated_at
        """),
        {
            "client_id": client_id,
            "person_name": payload.person_name,
            "nmls_id": payload.nmls_id,
            "title": payload.title,
            "ownership_pct": payload.ownership_pct,
            "role_type": payload.role_type,
            "background_check_status": payload.background_check_status,
            "credit_report_date": payload.credit_report_date,
        },
    )
    result = dict(row.mappings().first())
    await db.commit()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="control_persons",
        entity_id=str(result["id"]),
        user_id=getattr(current_user, "id", None),
        client_id=str(client_id),
        details={"person_name": payload.person_name, "role_type": payload.role_type},
    )
    return result


@router.patch("/clients/{client_id}/control-persons/{person_id}")
async def update_control_person(
    client_id: UUID,
    person_id: UUID,
    payload: ControlPersonUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update control persons")
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")

    set_clauses = ", ".join(k + " = :" + k for k in updates)
    updates["client_id"] = client_id
    updates["person_id"] = person_id

    result = await db.execute(
        text(
            "UPDATE control_persons SET " + set_clauses + ", updated_at = NOW() "
            "WHERE id = :person_id AND client_id = :client_id AND deleted_at IS NULL "
            "RETURNING id, person_name, nmls_id, title, ownership_pct, "
            "role_type, background_check_status, status, updated_at"
        ),
        updates,
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Control person not found")
    await db.commit()
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="control_persons",
        entity_id=str(person_id),
        user_id=getattr(current_user, "id", None),
        client_id=str(client_id),
        details={"fields": list(payload.model_dump(exclude_none=True).keys())},
    )
    return dict(row)


@router.delete("/clients/{client_id}/control-persons/{person_id}", status_code=200)
async def delete_control_person(
    client_id: UUID,
    person_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> None:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete control persons")
    result = await db.execute(
        text("""
            UPDATE control_persons
            SET deleted_at = NOW(), updated_at = NOW()
            WHERE id = :person_id AND client_id = :client_id AND deleted_at IS NULL
        """),
        {"person_id": person_id, "client_id": client_id},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Control person not found")
    await db.commit()
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="control_persons",
        entity_id=str(person_id),
        user_id=getattr(current_user, "id", None),
        client_id=str(client_id),
        details={},
    )
