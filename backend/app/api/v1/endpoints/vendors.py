"""Vendor Management API

Per-client vendor CRUD, contract/due-diligence sub-resources, and
incident tracking for third-party vendor oversight & compliance.
"""
from __future__ import annotations

import logging
import uuid as _uuid
from datetime import date, datetime
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel, Field

from app.core.validators import UUID_PATTERN
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_team
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/clients/{client_id}/vendors",
    tags=["vendors"],
)

# ─────────────────────────────────────────────────────────────────────────────
# Column lists  (explicit — no SELECT *)
# ─────────────────────────────────────────────────────────────────────────────

_VENDOR_COLS = """
    id,
    "clientId"                    AS client_id,
    name,
    category,
    "riskTier"                    AS risk_tier,
    description,
    "accessPII"                   AS access_pii,
    "systemAccess"                AS system_access,
    "ownerId"                     AS owner_id,
    "ownerName"                   AS owner_name,
    status,
    "nextReviewDate"              AS next_review_date,
    notes,
    -- 033 additions
    website,
    primary_contact_name,
    primary_contact_email,
    primary_contact_phone,
    address,
    ein_fein,
    business_type,
    data_types_shared,
    sub_processors,
    regulatory_licenses,
    date_onboarded,
    inherent_risk_score,
    residual_risk_score,
    risk_score_rationale,
    annual_review_due_date,
    annual_review_completed_date,
    board_reported,
    board_report_period,
    deleted_at,
    "createdAt"                   AS created_at,
    "updatedAt"                   AS updated_at
""".strip()

_CONTRACT_COLS = """
    id,
    "vendorId"                    AS vendor_id,
    "effectiveDate"               AS effective_date,
    "renewalDate"                 AS renewal_date,
    "expirationDate"              AS expiration_date,
    "autoRenew"                   AS auto_renew,
    value,
    "slaMetrics"                  AS sla_metrics,
    "fileUrl"                     AS file_url,
    "fileName"                    AS file_name,
    "fileSizeBytes"               AS file_size_bytes,
    alerts,
    notes,
    -- 033 additions
    contract_type,
    compliance_provisions,
    right_to_audit,
    breach_notification_required,
    governing_law_state,
    data_return_terms,
    termination_notice_days,
    "createdAt"                   AS created_at,
    "updatedAt"                   AS updated_at
""".strip()

_DD_COLS = """
    id,
    "vendorId"                    AS vendor_id,
    type,
    status,
    "fileUrl"                     AS file_url,
    "fileName"                    AS file_name,
    "fileSizeBytes"               AS file_size_bytes,
    "completedDate"               AS completed_date,
    notes,
    -- 033 additions
    expiry_date,
    requested_date,
    reviewer,
    "createdAt"                   AS created_at,
    "updatedAt"                   AS updated_at
""".strip()

_MONITORING_COLS = """
    id,
    "vendorId"                    AS vendor_id,
    date,
    type,
    summary,
    "riskImpact"                  AS risk_impact,
    status,
    "fileUrl"                     AS file_url,
    "fileName"                    AS file_name,
    "fileSizeBytes"               AS file_size_bytes,
    notes,
    "createdById"                 AS created_by_id,
    "createdByName"               AS created_by_name,
    "createdAt"                   AS created_at,
    "updatedAt"                   AS updated_at
""".strip()

_INCIDENT_COLS = """
    id,
    "vendorId"                    AS vendor_id,
    date_reported,
    incident_type,
    description,
    consumer_impact,
    consumers_affected_count,
    notified_regulators,
    regulator_notified,
    notification_date,
    resolution_date,
    root_cause,
    corrective_action,
    status,
    severity,
    created_by_id,
    created_at,
    updated_at
""".strip()


# ─────────────────────────────────────────────────────────────────────────────
# Pydantic schemas
# ─────────────────────────────────────────────────────────────────────────────

class VendorCreate(BaseModel):
    # Only `name` is meaningfully required at the UX level. `category` and
    # `risk_tier` are DB NOT NULL but get sensible defaults in the handler so
    # users can add a vendor with a name alone and categorize it later.
    name: str = Field(..., max_length=200, min_length=1)
    category: Optional[str] = Field(None, max_length=100)
    risk_tier: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = Field(None, max_length=5000)
    access_pii: bool = False
    system_access: list[str] = Field(default_factory=list)
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    status: str = "Active"
    next_review_date: Optional[datetime] = None
    notes: Optional[str] = None
    # 033 additions
    website: Optional[str] = None
    primary_contact_name: Optional[str] = None
    primary_contact_email: Optional[str] = None
    primary_contact_phone: Optional[str] = None
    address: Optional[str] = None
    ein_fein: Optional[str] = None
    business_type: Optional[str] = None
    data_types_shared: list[str] = Field(default_factory=list)
    sub_processors: Optional[str] = None
    regulatory_licenses: Optional[str] = None
    date_onboarded: Optional[date] = None
    inherent_risk_score: Optional[int] = Field(None, ge=1, le=10)
    residual_risk_score: Optional[int] = Field(None, ge=1, le=10)
    risk_score_rationale: Optional[str] = None
    annual_review_due_date: Optional[date] = None
    annual_review_completed_date: Optional[date] = None
    board_reported: bool = False
    board_report_period: Optional[str] = None


class VendorUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    risk_tier: Optional[str] = None
    description: Optional[str] = None
    access_pii: Optional[bool] = None
    system_access: Optional[list[str]] = None
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    status: Optional[str] = None
    next_review_date: Optional[datetime] = None
    notes: Optional[str] = None
    # 033 additions
    website: Optional[str] = None
    primary_contact_name: Optional[str] = None
    primary_contact_email: Optional[str] = None
    primary_contact_phone: Optional[str] = None
    address: Optional[str] = None
    ein_fein: Optional[str] = None
    business_type: Optional[str] = None
    data_types_shared: Optional[list[str]] = None
    sub_processors: Optional[str] = None
    regulatory_licenses: Optional[str] = None
    date_onboarded: Optional[date] = None
    inherent_risk_score: Optional[int] = Field(None, ge=1, le=10)
    residual_risk_score: Optional[int] = Field(None, ge=1, le=10)
    risk_score_rationale: Optional[str] = None
    annual_review_due_date: Optional[date] = None
    annual_review_completed_date: Optional[date] = None
    board_reported: Optional[bool] = None
    board_report_period: Optional[str] = None


class IncidentCreate(BaseModel):
    incident_type: str = Field(..., max_length=100)
    description: str = Field(..., max_length=5000)
    date_reported: Optional[datetime] = None
    consumer_impact: bool = False
    consumers_affected_count: Optional[int] = None
    notified_regulators: bool = False
    regulator_notified: Optional[str] = None
    notification_date: Optional[datetime] = None
    resolution_date: Optional[datetime] = None
    root_cause: Optional[str] = None
    corrective_action: Optional[str] = None
    status: str = "open"
    severity: str = "Medium"


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _rows(result) -> list[dict[str, Any]]:
    """Convert SQLAlchemy CursorResult rows to plain dicts."""
    keys = list(result.keys())
    return [dict(zip(keys, row)) for row in result.fetchall()]


def _row(result) -> Optional[dict[str, Any]]:
    row = result.fetchone()
    if row is None:
        return None
    return dict(zip(result.keys(), row))


def _new_id() -> str:
    return str(_uuid.uuid4())


async def _assert_vendor(
    db: AsyncSession, client_id: str, vendor_id: str
) -> None:
    """Raise 404 if vendor doesn't belong to client or is soft-deleted."""
    r = await db.execute(
        text(
            'SELECT id FROM "Vendor" '
            'WHERE id = :vid AND "clientId" = :cid AND deleted_at IS NULL'
        ),
        {"vid": vendor_id, "cid": client_id},
    )
    if r.fetchone() is None:
        raise HTTPException(status_code=404, detail="Vendor not found")


# ─────────────────────────────────────────────────────────────────────────────
# GET /clients/{client_id}/vendors
# ─────────────────────────────────────────────────────────────────────────────

@router.get("", summary="List vendors for a client")
async def list_vendors(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    status: Optional[str] = Query(None, max_length=50),
    risk_tier: Optional[str] = Query(None, max_length=50, alias="riskTier"),
    category: Optional[str] = Query(None, max_length=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    filters = ['"clientId" = :cid', "deleted_at IS NULL"]
    params: dict[str, Any] = {"cid": client_id}

    if status:
        filters.append("status = :status")
        params["status"] = status
    if risk_tier:
        filters.append('"riskTier" = :risk_tier')
        params["risk_tier"] = risk_tier
    if category:
        filters.append("category = :category")
        params["category"] = category

    where = " AND ".join(filters)
    result = await db.execute(
        text(f'SELECT {_VENDOR_COLS} FROM "Vendor" WHERE {where} ORDER BY name'),
        params,
    )
    return {"vendors": _rows(result)}


# ─────────────────────────────────────────────────────────────────────────────
# GET /clients/{client_id}/vendors/{vendor_id}
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{vendor_id}", summary="Get a single vendor with all sub-resources")
async def get_vendor(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    vendor_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    # Vendor
    r = await db.execute(
        text(
            f'SELECT {_VENDOR_COLS} FROM "Vendor" '
            'WHERE id = :vid AND "clientId" = :cid AND deleted_at IS NULL'
        ),
        {"vid": vendor_id, "cid": client_id},
    )
    vendor = _row(r)
    if vendor is None:
        raise HTTPException(status_code=404, detail="Vendor not found")

    # Contracts
    rc = await db.execute(
        text(
            f'SELECT {_CONTRACT_COLS} FROM "VendorContract" '
            'WHERE "vendorId" = :vid ORDER BY "effectiveDate" DESC'
        ),
        {"vid": vendor_id},
    )
    vendor["contracts"] = _rows(rc)

    # Due diligence
    rd = await db.execute(
        text(
            f'SELECT {_DD_COLS} FROM "VendorDueDiligence" '
            'WHERE "vendorId" = :vid ORDER BY "createdAt" DESC'
        ),
        {"vid": vendor_id},
    )
    vendor["due_diligence"] = _rows(rd)

    # Monitoring
    rm = await db.execute(
        text(
            f'SELECT {_MONITORING_COLS} FROM "VendorMonitoring" '
            'WHERE "vendorId" = :vid ORDER BY date DESC'
        ),
        {"vid": vendor_id},
    )
    vendor["monitoring"] = _rows(rm)

    # Incidents
    ri = await db.execute(
        text(
            f'SELECT {_INCIDENT_COLS} FROM "VendorIncident" '
            'WHERE "vendorId" = :vid ORDER BY date_reported DESC'
        ),
        {"vid": vendor_id},
    )
    vendor["incidents"] = _rows(ri)

    return vendor


# ─────────────────────────────────────────────────────────────────────────────
# POST /clients/{client_id}/vendors
# ─────────────────────────────────────────────────────────────────────────────

@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a vendor")
async def create_vendor(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    payload: VendorCreate = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    vid = _new_id()
    now = datetime.utcnow()

    await db.execute(
        text("""
            INSERT INTO "Vendor" (
                id, "clientId", name, category, "riskTier", description,
                "accessPII", "systemAccess", "ownerId", "ownerName", status,
                "nextReviewDate", notes,
                website, primary_contact_name, primary_contact_email,
                primary_contact_phone, address, ein_fein, business_type,
                data_types_shared, sub_processors, regulatory_licenses,
                date_onboarded, inherent_risk_score, residual_risk_score,
                risk_score_rationale, annual_review_due_date,
                annual_review_completed_date, board_reported, board_report_period,
                "createdAt", "updatedAt"
            ) VALUES (
                :id, :client_id, :name, :category, :risk_tier, :description,
                :access_pii, :system_access, :owner_id, :owner_name, :status,
                :next_review_date, :notes,
                :website, :primary_contact_name, :primary_contact_email,
                :primary_contact_phone, :address, :ein_fein, :business_type,
                :data_types_shared, :sub_processors, :regulatory_licenses,
                :date_onboarded, :inherent_risk_score, :residual_risk_score,
                :risk_score_rationale, :annual_review_due_date,
                :annual_review_completed_date, :board_reported, :board_report_period,
                :now, :now
            )
        """),
        {
            "id": vid,
            "client_id": client_id,
            "name": payload.name,
            # DB-side NOT NULL — default to sensible placeholders if the
            # UI submitted them blank. User can fill in later.
            "category": payload.category or "Uncategorized",
            "risk_tier": payload.risk_tier or "Moderate",
            "description": payload.description,
            "access_pii": payload.access_pii,
            "system_access": payload.system_access,
            "owner_id": payload.owner_id,
            "owner_name": payload.owner_name,
            "status": payload.status,
            "next_review_date": payload.next_review_date,
            "notes": payload.notes,
            "website": payload.website,
            "primary_contact_name": payload.primary_contact_name,
            "primary_contact_email": payload.primary_contact_email,
            "primary_contact_phone": payload.primary_contact_phone,
            "address": payload.address,
            "ein_fein": payload.ein_fein,
            "business_type": payload.business_type,
            "data_types_shared": payload.data_types_shared,
            "sub_processors": payload.sub_processors,
            "regulatory_licenses": payload.regulatory_licenses,
            "date_onboarded": payload.date_onboarded,
            "inherent_risk_score": payload.inherent_risk_score,
            "residual_risk_score": payload.residual_risk_score,
            "risk_score_rationale": payload.risk_score_rationale,
            "annual_review_due_date": payload.annual_review_due_date,
            "annual_review_completed_date": payload.annual_review_completed_date,
            "board_reported": payload.board_reported,
            "board_report_period": payload.board_report_period,
            "now": now,
        },
    )
    await db.commit()

    await audit_service.log_activity(
        db,
        action="create",
        entity_type="vendors",
        entity_id=vid,
        user_id=current_user.sub,
        client_id=client_id,
        details={"name": payload.name, "category": payload.category, "risk_tier": payload.risk_tier},
    )

    result = await db.execute(
        text(f'SELECT {_VENDOR_COLS} FROM "Vendor" WHERE id = :id'),
        {"id": vid},
    )
    return _row(result)


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /clients/{client_id}/vendors/{vendor_id}
# ─────────────────────────────────────────────────────────────────────────────

# Allowlist: maps Python field name → DB column name
_VENDOR_PATCH_FIELDS: dict[str, str] = {
    "name": "name",
    "category": "category",
    "risk_tier": '"riskTier"',
    "description": "description",
    "access_pii": '"accessPII"',
    "system_access": '"systemAccess"',
    "owner_id": '"ownerId"',
    "owner_name": '"ownerName"',
    "status": "status",
    "next_review_date": '"nextReviewDate"',
    "notes": "notes",
    "website": "website",
    "primary_contact_name": "primary_contact_name",
    "primary_contact_email": "primary_contact_email",
    "primary_contact_phone": "primary_contact_phone",
    "address": "address",
    "ein_fein": "ein_fein",
    "business_type": "business_type",
    "data_types_shared": "data_types_shared",
    "sub_processors": "sub_processors",
    "regulatory_licenses": "regulatory_licenses",
    "date_onboarded": "date_onboarded",
    "inherent_risk_score": "inherent_risk_score",
    "residual_risk_score": "residual_risk_score",
    "risk_score_rationale": "risk_score_rationale",
    "annual_review_due_date": "annual_review_due_date",
    "annual_review_completed_date": "annual_review_completed_date",
    "board_reported": "board_reported",
    "board_report_period": "board_report_period",
}


@router.patch("/{vendor_id}", summary="Update a vendor (partial)")
async def update_vendor(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    vendor_id: str = Path(..., pattern=UUID_PATTERN),
    payload: VendorUpdate = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    await _assert_vendor(db, client_id, vendor_id)

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clauses: list[str] = []
    params: dict[str, Any] = {"vid": vendor_id, "now": datetime.utcnow()}

    for field, value in updates.items():
        col = _VENDOR_PATCH_FIELDS.get(field)
        if col is None:
            continue  # silently skip unknown fields
        set_clauses.append(f"{col} = :{field}")
        params[field] = value

    if not set_clauses:
        raise HTTPException(status_code=400, detail="No patchable fields provided")

    set_clauses.append('"updatedAt" = :now')
    sql = f'UPDATE "Vendor" SET {", ".join(set_clauses)} WHERE id = :vid'
    await db.execute(text(sql), params)
    await db.commit()

    await audit_service.log_activity(
        db,
        action="update",
        entity_type="vendors",
        entity_id=vendor_id,
        user_id=current_user.sub,
        client_id=client_id,
        details={"fields": list(updates.keys())},
    )

    result = await db.execute(
        text(f'SELECT {_VENDOR_COLS} FROM "Vendor" WHERE id = :id'),
        {"id": vendor_id},
    )
    return _row(result)


# ─────────────────────────────────────────────────────────────────────────────
# DELETE /clients/{client_id}/vendors/{vendor_id}  — soft delete
# ─────────────────────────────────────────────────────────────────────────────

@router.delete(
    "/{vendor_id}",
    status_code=status.HTTP_200_OK,
    summary="Soft-delete a vendor",
)
async def delete_vendor(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    vendor_id: str = Path(..., pattern=UUID_PATTERN),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    await _assert_vendor(db, client_id, vendor_id)

    await db.execute(
        text(
            'UPDATE "Vendor" SET deleted_at = now(), "updatedAt" = now() '
            'WHERE id = :vid AND "clientId" = :cid'
        ),
        {"vid": vendor_id, "cid": client_id},
    )
    await db.commit()

    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="vendors",
        entity_id=vendor_id,
        user_id=current_user.sub,
        client_id=client_id,
        details={},
    )

    return {"deleted": True, "id": vendor_id}


# ─────────────────────────────────────────────────────────────────────────────
# GET /clients/{client_id}/vendors/{vendor_id}/incidents
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/{vendor_id}/incidents", summary="List incidents for a vendor")
async def list_incidents(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    vendor_id: str = Path(..., pattern=UUID_PATTERN),
    status: Optional[str] = Query(None, max_length=50),
    severity: Optional[str] = Query(None, max_length=50),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    await _assert_vendor(db, client_id, vendor_id)

    filters = ['"vendorId" = :vid']
    params: dict[str, Any] = {"vid": vendor_id}

    if status:
        filters.append("status = :status")
        params["status"] = status
    if severity:
        filters.append("severity = :severity")
        params["severity"] = severity

    where = " AND ".join(filters)
    result = await db.execute(
        text(
            f'SELECT {_INCIDENT_COLS} FROM "VendorIncident" '
            f'WHERE {where} ORDER BY date_reported DESC'
        ),
        params,
    )
    return {"incidents": _rows(result)}


# ─────────────────────────────────────────────────────────────────────────────
# POST /clients/{client_id}/vendors/{vendor_id}/incidents
# ─────────────────────────────────────────────────────────────────────────────

@router.post(
    "/{vendor_id}/incidents",
    status_code=status.HTTP_201_CREATED,
    summary="Create an incident for a vendor",
)
async def create_incident(
    client_id: str = Path(..., pattern=UUID_PATTERN),
    vendor_id: str = Path(..., pattern=UUID_PATTERN),
    payload: IncidentCreate = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    await _assert_vendor(db, client_id, vendor_id)

    iid = _new_id()
    now = datetime.utcnow()

    await db.execute(
        text("""
            INSERT INTO "VendorIncident" (
                id, "vendorId", date_reported, incident_type, description,
                consumer_impact, consumers_affected_count,
                notified_regulators, regulator_notified, notification_date,
                resolution_date, root_cause, corrective_action,
                status, severity, created_by_id, created_at, updated_at
            ) VALUES (
                :id, :vendor_id, :date_reported, :incident_type, :description,
                :consumer_impact, :consumers_affected_count,
                :notified_regulators, :regulator_notified, :notification_date,
                :resolution_date, :root_cause, :corrective_action,
                :status, :severity, :created_by_id, :now, :now
            )
        """),
        {
            "id": iid,
            "vendor_id": vendor_id,
            "date_reported": payload.date_reported or now,
            "incident_type": payload.incident_type,
            "description": payload.description,
            "consumer_impact": payload.consumer_impact,
            "consumers_affected_count": payload.consumers_affected_count,
            "notified_regulators": payload.notified_regulators,
            "regulator_notified": payload.regulator_notified,
            "notification_date": payload.notification_date,
            "resolution_date": payload.resolution_date,
            "root_cause": payload.root_cause,
            "corrective_action": payload.corrective_action,
            "status": payload.status,
            "severity": payload.severity,
            "created_by_id": await resolve_internal_user_id(db, current_user),
            "now": now,
        },
    )
    await db.commit()

    await audit_service.log_activity(
        db,
        action="create",
        entity_type="vendor_incidents",
        entity_id=iid,
        user_id=current_user.sub,
        client_id=client_id,
        details={"vendor_id": vendor_id, "incident_type": payload.incident_type, "severity": payload.severity},
    )

    result = await db.execute(
        text(f'SELECT {_INCIDENT_COLS} FROM "VendorIncident" WHERE id = :id'),
        {"id": iid},
    )
    return _row(result)
