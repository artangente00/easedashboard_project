from __future__ import annotations

import logging
import math
from datetime import date
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.schemas.license import LicenseCreate, LicenseResponse, LicenseUpdate
from app.services import audit_service
from app.services.cascade_engine import fire_triggers

logger = logging.getLogger(__name__)

# ── License status state machine ─────────────────────────────────────
LICENSE_TRANSITIONS = {
    "pending": ["active", "cancelled"],
    "active": ["expired", "surrendered", "revoked", "inactive"],
    "expired": ["active"],  # reinstatement
    "surrendered": [],  # terminal
    "revoked": [],  # terminal
    "cancelled": [],  # terminal
    "inactive": ["active", "cancelled"],
}


def validate_license_transition(current: str, new: str):
    allowed = LICENSE_TRANSITIONS.get(current, [])
    if new not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid status transition: {current} → {new}. Allowed: {allowed}",
        )


router = APIRouter(prefix="/clients/{client_id}/licenses", tags=["licenses"])


@router.get("")
async def list_licenses(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    state: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if state:
        conditions.append("state = :state")
        params["state"] = state
    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM company_licenses WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            "SELECT id, client_id, state, license_name_type, license_number, status, "
            "effective_date, expires_date, ease_ra, renewal_status, ra_owner, "
            "ra_status, ra_due, dbas, risk, created_at, "
            "nmls_company_id, branch_id_nmls, company_name, "
            "street, city, address_state, country, postal_code, "
            "company_contact_name, company_contact_phone, company_contact_email, "
            "complaint_contact_name, complaint_contact_phone, complaint_contact_email, "
            "industry_type, license_status_date, original_license_date, "
            "renewed_through_year, report_as_of_date, report_generated_at, "
            "import_log_id, last_import_at, registered_agent_name "
            "FROM company_licenses WHERE " + where +
            " ORDER BY state ASC, license_name_type ASC LIMIT :limit OFFSET :offset"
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


@router.get("/{license_id}")
async def get_license(
    client_id: UUID,
    license_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "SELECT id, client_id, state, license_name_type, license_number, status, "
            "effective_date, expires_date, ease_ra, renewal_status, ra_owner, "
            "ra_status, ra_due, dbas, risk, created_at "
            "FROM company_licenses "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(license_id), "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="License not found")
    return dict(row._mapping)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_license(
    client_id: UUID,
    data: LicenseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    values["client_id"] = str(client_id)
    # Build explicit column list from allowlisted Pydantic schema fields — not user-controlled
    _allowed_cols = {
        "client_id", "state", "license_name_type", "license_number", "status",
        "effective_date", "expires_date", "ease_ra", "renewal_status", "ra_owner",
        "ra_status", "ra_due", "dbas", "risk", "notes", "registered_agent_name",
        "registered_agent_state", "surety_bond_amount", "surety_bond_expiry",
        "surety_bond_company", "assigned_to", "renewal_fee", "application_date",
        "approved_date",
    }
    values = {k: v for k, v in values.items() if k in _allowed_cols}
    columns = ", ".join(values.keys())
    placeholders = ", ".join(":" + k for k in values.keys())

    result = await db.execute(
        text(
            "INSERT INTO company_licenses (id, " + columns + ", created_at, updated_at) "
            "VALUES (gen_random_uuid(), " + placeholders + ", now(), now()) RETURNING *"
        ),
        values,
    )
    row = result.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="license",
        entity_id=row._mapping["id"],
        user_id=UUID(current_user.sub),
    )
    # Fire cascade: new license starts in pending state
    try:
        await fire_triggers(
            db=db,
            entity_type="company_license",
            entity_id=row._mapping["id"],
            client_id=client_id,
            old_state=None,
            new_state=values.get("status", "pending"),
            triggered_by=f"user:{current_user.sub}",
            extra_context={
                "state_code": values.get("state"),
                "license_type": values.get("license_name_type", ""),
            },
        )
    except Exception:
        logger.exception("Cascade trigger failed on license create %s", row._mapping["id"])
    return dict(row._mapping)


@router.patch("/{license_id}")
async def update_license(
    client_id: UUID,
    license_id: UUID,
    data: LicenseUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_license(client_id, license_id, db, current_user)

    # Capture old status before update for cascade evaluation
    old_row = await db.execute(
        text(
            "SELECT status, state FROM company_licenses "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(license_id), "client_id": str(client_id)},
    )
    old = old_row.mappings().first()
    old_status = old.get("status") if old else None
    state_code = old.get("state") if old else None

    # Enforce status state machine
    new_status = values.get("status")
    if new_status and old_status and new_status != old_status:
        validate_license_transition(old_status, new_status)

    _update_allowed = {
        "state", "license_name_type", "license_number", "status",
        "effective_date", "expires_date", "ease_ra", "renewal_status", "ra_owner",
        "ra_status", "ra_due", "dbas", "risk", "notes", "registered_agent_name",
        "registered_agent_state", "surety_bond_amount", "surety_bond_expiry",
        "surety_bond_company", "assigned_to", "renewal_fee", "application_date",
        "approved_date",
    }
    values = {k: v for k, v in values.items() if k in _update_allowed}
    set_clause = ", ".join(k + " = :" + k for k in values.keys())
    values["id"] = str(license_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            "UPDATE company_licenses SET " + set_clause + ", updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="License not found")
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="license",
        entity_id=license_id,
        user_id=UUID(current_user.sub),
    )

    # Fire cascade triggers on status change
    new_status = values.get("status")
    if new_status and old_status and new_status != old_status:
        try:
            await fire_triggers(
                db=db,
                entity_type="company_license",
                entity_id=license_id,
                client_id=client_id,
                old_state=old_status,
                new_state=new_status,
                triggered_by=f"user:{current_user.sub}",
                extra_context={"state_code": state_code},
            )
        except Exception:
            logger.exception("Cascade trigger failed for license %s", license_id)

    return dict(row._mapping)


@router.get("/{license_id}/requirements")
async def get_license_requirements(
    client_id: UUID,
    license_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return obligations + NMLS license items for a license, merged into a requirements view."""
    # 1. Get the license to find license_number and state
    lic_row = await db.execute(
        text(
            "SELECT id, license_number, state, license_name_type, status "
            "FROM company_licenses "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(license_id), "client_id": str(client_id)},
    )
    lic = lic_row.mappings().first()
    if not lic:
        raise HTTPException(status_code=404, detail="License not found")

    # 2. Fetch obligations for this license
    oblig_rows = await db.execute(
        text(
            "SELECT id, obligation_type, obligation_name, description, frequency, "
            "due_date, compliance_status, cost, responsible_party, "
            "advance_warning_days, source, trigger_type, "
            "created_at, updated_at "
            "FROM obligations "
            "WHERE client_id = :client_id "
            "  AND (license_id = :license_id_str OR license_id = :license_number) "
            "  AND deleted_at IS NULL "
            "ORDER BY due_date ASC NULLS LAST, obligation_name ASC"
        ),
        {
            "client_id": str(client_id),
            "license_id_str": str(license_id),
            "license_number": lic["license_number"] or "",
        },
    )
    obligations = [dict(r) for r in oblig_rows.mappings()]

    # 3. Fetch NMLS license items by license_id (FK), falling back to license_number
    company_items: list[dict] = []
    individual_items: list[dict] = []
    item_where = "client_id = :client_id AND license_id = :license_id"
    item_params: dict[str, str] = {"client_id": str(client_id), "license_id": str(lic["id"])}
    if not lic["license_number"]:
        # Manually-created license with no NMLS number — skip item fetch
        pass
    else:
        ci_rows = await db.execute(
            text(
                "SELECT id, license_number, license_item_type AS item_type, "
                "license_item_title AS item_title, license_item_category AS item_category, "
                "ease_priority, item_created_date, first_seen_in_report_at, "
                "resolved_at, active_in_last_report "
                "FROM nmls_company_license_items "
                f"WHERE {item_where} "
                "ORDER BY ease_priority ASC, item_created_date DESC"
            ),
            item_params,
        )
        company_items = [dict(r) for r in ci_rows.mappings()]

        ii_rows = await db.execute(
            text(
                "SELECT id, license_number, license_item_type AS item_type, "
                "license_item_title AS item_title, license_item_category AS item_category, "
                "ease_priority, item_created_date, first_seen_in_report_at, "
                "resolved_at, active_in_last_report, "
                "individual_nmls_id, first_name, last_name "
                "FROM nmls_individual_license_items "
                f"WHERE {item_where} "
                "ORDER BY ease_priority ASC, item_created_date DESC"
            ),
            item_params,
        )
        individual_items = [dict(r) for r in ii_rows.mappings()]

    # 4. Compute summary stats
    total_obligations = len(obligations)
    completed = sum(
        1 for o in obligations
        if o["compliance_status"] in ("Completed", "Accepted", "Submitted", "Filed")
    )
    in_progress = sum(
        1 for o in obligations if o["compliance_status"] == "In Progress"
    )
    overdue = sum(
        1 for o in obligations
        if o["due_date"] and o["compliance_status"] not in ("Completed", "Accepted", "Submitted", "Filed")
        and o["due_date"] < date.today()
    )
    open_deficiencies = sum(1 for i in company_items + individual_items if not i.get("resolved_at"))

    return {
        "license": {
            "id": str(lic["id"]),
            "license_number": lic["license_number"],
            "state": lic["state"],
            "license_name_type": lic["license_name_type"],
            "status": lic["status"],
        },
        "obligations": obligations,
        "company_items": company_items,
        "individual_items": individual_items,
        "summary": {
            "total_obligations": total_obligations,
            "completed": completed,
            "in_progress": in_progress,
            "not_started": total_obligations - completed - in_progress,
            "overdue": overdue,
            "completion_pct": round(completed / total_obligations * 100) if total_obligations else 0,
            "open_deficiencies": open_deficiencies,
            "total_items": len(company_items) + len(individual_items),
        },
    }


@router.delete("/{license_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_license(
    client_id: UUID,
    license_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "UPDATE company_licenses SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(license_id), "client_id": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="License not found")
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="license",
        entity_id=license_id,
        user_id=UUID(current_user.sub),
    )
