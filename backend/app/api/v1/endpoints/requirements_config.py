"""Requirements Configuration API — CRUD for Licensing Engine config tables.

Phase 1 (deployed): Read-only GET endpoints for bond_config, filing_config, agency_directory.
Phase 4 (this update): Full CRUD with audit trail, impact preview, and bulk import.
"""
from __future__ import annotations

import json
import logging
from enum import Enum
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.requirements_config import (
    AgencyDirectoryCreate, AgencyDirectoryUpdate,
    BondConfigCreate, BondConfigUpdate,
    FilingConfigCreate, FilingConfigUpdate,
    ObligationTemplateCreate, ObligationTemplateUpdate,
    SosAnnualFilingCreate, SosAnnualFilingUpdate,
)
from app.core.sql_safety import validate_column_names, validate_identifier
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/requirements", tags=["requirements-config"])


class BulkImportTable(str, Enum):
    bond_config = "bond_config"
    filing_config = "filing_config"
    agency_directory = "agency_directory"
    obligation_templates = "obligation_templates"
    sos_annual_filings = "sos_annual_filings"


class BulkImportMode(str, Enum):
    upsert = "upsert"
    replace = "replace"


# ══════════════════════════════════════════════════════════════════════
# BOND REQUIREMENTS CONFIG
# ══════════════════════════════════════════════════════════════════════

@router.get("/bond-config")
async def list_bond_requirements(
    state: Optional[str] = Query(None, max_length=100, description="Filter by state name"),
    license_name: Optional[str] = Query(None, max_length=200, description="Filter by license name"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List bond requirements config. Supports filtering by state and/or license name."""
    clauses = ["deleted_at IS NULL"]
    params: dict = {}
    if state:
        clauses.append("LOWER(state_name) = LOWER(:state)")
        params["state"] = state
    if license_name:
        clauses.append("LOWER(license_name) LIKE LOWER(:license_name)")
        params["license_name"] = f"%{license_name}%"

    where = "WHERE " + " AND ".join(clauses)
    result = await db.execute(text(f"""
        SELECT id, state_name, license_name, applies_to, requirement_type,
               required_bond_amount, tier_metric_name, tier_metric_definition,
               tier_metric_period, tier_condition, filing_method, renewal_cycle,
               statute_citation, notes
        FROM bond_requirements_config
        {where}
        ORDER BY state_name, license_name, required_bond_amount
    """), params)
    rows = [dict(r) for r in result.mappings().all()]
    return {"items": rows, "total": len(rows)}


@router.post("/bond-config", status_code=201)
async def create_bond_config(
    body: BondConfigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new bond requirements config entry."""
    values = body.model_dump(exclude_unset=True)
    # Keys from Pydantic model (not user input) -- validate as defense-in-depth
    columns = ", ".join(validate_identifier(k) for k in values.keys())
    placeholders = ", ".join(":" + k for k in values.keys())

    result = await db.execute(text(f"""
        INSERT INTO bond_requirements_config (id, {columns}, updated_at, updated_by)
        VALUES (gen_random_uuid(), {placeholders}, now(), :user_id)
        RETURNING *
    """), {**values, "user_id": current_user.sub})
    row = dict(result.mappings().first())

    await audit_service.log_activity(
        db, action="create", entity_type="bond_requirements_config",
        entity_id=row["id"], user_id=UUID(current_user.sub),
        details={"after": {k: str(v) for k, v in values.items()}},
    )
    return row


@router.put("/bond-config/{config_id}")
async def update_bond_config(
    config_id: UUID,
    body: BondConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update a bond requirements config entry."""
    # Capture before state
    old = await db.execute(text(
        "SELECT * FROM bond_requirements_config WHERE id = :id AND deleted_at IS NULL"
    ), {"id": str(config_id)})
    old_row = old.mappings().first()
    if not old_row:
        raise HTTPException(status_code=404, detail="Bond config not found")
    old_dict = dict(old_row)

    values = body.model_dump(exclude_unset=True)
    if not values:
        return old_dict

    set_clause = ", ".join(f"{validate_identifier(k)} = :{k}" for k in values.keys())
    result = await db.execute(text(f"""
        UPDATE bond_requirements_config SET {set_clause}, updated_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL RETURNING *
    """), {**values, "id": str(config_id), "user_id": current_user.sub})
    new_row = result.mappings().first()
    if not new_row:
        raise HTTPException(status_code=404, detail="Bond config not found")

    await audit_service.log_activity(
        db, action="update", entity_type="bond_requirements_config",
        entity_id=config_id, user_id=UUID(current_user.sub),
        details={
            "before": {k: str(v) for k, v in old_dict.items() if k in values},
            "after": {k: str(v) for k, v in values.items()},
        },
    )
    return dict(new_row)


@router.delete("/bond-config/{config_id}", status_code=204)
async def delete_bond_config(
    config_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft-delete a bond requirements config entry."""
    result = await db.execute(text("""
        UPDATE bond_requirements_config SET deleted_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL
    """), {"id": str(config_id), "user_id": current_user.sub})
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Bond config not found")
    await audit_service.log_activity(
        db, action="delete", entity_type="bond_requirements_config",
        entity_id=config_id, user_id=UUID(current_user.sub),
    )


@router.post("/bond-config/impact-preview")
async def preview_bond_config_impact(
    state_name: str = Query(..., max_length=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Show which active clients have licenses in this state (affected by bond config changes)."""
    rows = await db.execute(text("""
        SELECT DISTINCT c.id, c.company_name, cl.state, cl.license_name_type
        FROM company_licenses cl
        JOIN clients c ON cl.client_id = c.id
        WHERE LOWER(cl.state) = LOWER(:state_code) AND cl.deleted_at IS NULL
          AND UPPER(cl.status) IN ('ACTIVE', 'PENDING')
          AND c.deleted_at IS NULL
    """), {"state_code": state_name})
    affected = [dict(r) for r in rows.mappings()]
    return {"affected_clients": affected, "count": len(affected)}


# ══════════════════════════════════════════════════════════════════════
# MCR / STATE FILING CONFIG
# ══════════════════════════════════════════════════════════════════════

@router.get("/filing-config")
async def list_filing_config(
    state: Optional[str] = Query(None, max_length=2, description="Filter by state code (2-letter)"),
    filing_type: Optional[str] = Query(None, max_length=50, description="Filter by filing type: MCR or State_Specific"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List MCR and state-specific filing requirements config."""
    clauses = ["deleted_at IS NULL"]
    params: dict = {}
    if state:
        clauses.append("state_code = :state")
        params["state"] = state.upper()
    if filing_type:
        clauses.append("filing_type = :filing_type")
        params["filing_type"] = filing_type

    where = "WHERE " + " AND ".join(clauses)
    result = await db.execute(text(f"""
        SELECT id, state_code, state_name, license_name, filing_type,
               filing_name, frequency, due_dates, filing_method, filing_url, notes
        FROM mcr_state_filing_config
        {where}
        ORDER BY state_code, filing_type, license_name
    """), params)
    rows = [dict(r) for r in result.mappings().all()]
    return {"items": rows, "total": len(rows)}


@router.post("/filing-config", status_code=201)
async def create_filing_config(
    body: FilingConfigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = body.model_dump(exclude_unset=True)
    columns = ", ".join(validate_identifier(k) for k in values.keys())
    placeholders = ", ".join(":" + k for k in values.keys())
    result = await db.execute(text(f"""
        INSERT INTO mcr_state_filing_config (id, {columns}, updated_at, updated_by)
        VALUES (gen_random_uuid(), {placeholders}, now(), :user_id) RETURNING *
    """), {**values, "user_id": current_user.sub})
    row = dict(result.mappings().first())
    await audit_service.log_activity(
        db, action="create", entity_type="mcr_state_filing_config",
        entity_id=row["id"], user_id=UUID(current_user.sub),
        details={"after": {k: str(v) for k, v in values.items()}},
    )
    return row


@router.put("/filing-config/{config_id}")
async def update_filing_config(
    config_id: UUID,
    body: FilingConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    old = await db.execute(text(
        "SELECT * FROM mcr_state_filing_config WHERE id = :id AND deleted_at IS NULL"
    ), {"id": str(config_id)})
    old_row = old.mappings().first()
    if not old_row:
        raise HTTPException(status_code=404, detail="Filing config not found")
    old_dict = dict(old_row)

    values = body.model_dump(exclude_unset=True)
    if not values:
        return old_dict
    set_clause = ", ".join(f"{validate_identifier(k)} = :{k}" for k in values.keys())
    result = await db.execute(text(f"""
        UPDATE mcr_state_filing_config SET {set_clause}, updated_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL RETURNING *
    """), {**values, "id": str(config_id), "user_id": current_user.sub})
    new_row = result.mappings().first()
    if not new_row:
        raise HTTPException(status_code=404, detail="Filing config not found")
    await audit_service.log_activity(
        db, action="update", entity_type="mcr_state_filing_config",
        entity_id=config_id, user_id=UUID(current_user.sub),
        details={"before": {k: str(v) for k, v in old_dict.items() if k in values},
                 "after": {k: str(v) for k, v in values.items()}},
    )
    return dict(new_row)


@router.delete("/filing-config/{config_id}", status_code=204)
async def delete_filing_config(
    config_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(text("""
        UPDATE mcr_state_filing_config SET deleted_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL
    """), {"id": str(config_id), "user_id": current_user.sub})
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Filing config not found")
    await audit_service.log_activity(
        db, action="delete", entity_type="mcr_state_filing_config",
        entity_id=config_id, user_id=UUID(current_user.sub),
    )


# ══════════════════════════════════════════════════════════════════════
# STATE AGENCY DIRECTORY
# ══════════════════════════════════════════════════════════════════════

@router.get("/agency-directory")
async def list_agency_directory(
    state: Optional[str] = Query(None, max_length=2, description="Filter by state code (2-letter)"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List state agency directory (regulatory contacts, filing URLs)."""
    clauses = ["deleted_at IS NULL"]
    params: dict = {}
    if state:
        clauses.append("state_code = :state")
        params["state"] = state.upper()

    where = "WHERE " + " AND ".join(clauses)
    result = await db.execute(text(f"""
        SELECT id, state_code, primary_regulatory_agency, agency_division,
               agency_phone, agency_email, agency_website, nmls_state_page_url,
               online_filing_url, secretary_of_state_website, sos_business_filing_url,
               registered_agent_filing_office, dba_trade_name_filing_office, notes
        FROM state_agency_directory
        {where}
        ORDER BY state_code
    """), params)
    rows = [dict(r) for r in result.mappings().all()]
    return {"items": rows, "total": len(rows)}


@router.post("/agency-directory", status_code=201)
async def create_agency_directory(
    body: AgencyDirectoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = body.model_dump(exclude_unset=True)
    columns = ", ".join(validate_identifier(k) for k in values.keys())
    placeholders = ", ".join(":" + k for k in values.keys())
    result = await db.execute(text(f"""
        INSERT INTO state_agency_directory (id, {columns}, updated_at, updated_by)
        VALUES (gen_random_uuid(), {placeholders}, now(), :user_id) RETURNING *
    """), {**values, "user_id": current_user.sub})
    row = dict(result.mappings().first())
    await audit_service.log_activity(
        db, action="create", entity_type="state_agency_directory",
        entity_id=row["id"], user_id=UUID(current_user.sub),
        details={"after": {k: str(v) for k, v in values.items()}},
    )
    return row


@router.put("/agency-directory/{config_id}")
async def update_agency_directory(
    config_id: UUID,
    body: AgencyDirectoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    old = await db.execute(text(
        "SELECT * FROM state_agency_directory WHERE id = :id AND deleted_at IS NULL"
    ), {"id": str(config_id)})
    old_row = old.mappings().first()
    if not old_row:
        raise HTTPException(status_code=404, detail="Agency directory entry not found")
    old_dict = dict(old_row)

    values = body.model_dump(exclude_unset=True)
    if not values:
        return old_dict
    set_clause = ", ".join(f"{validate_identifier(k)} = :{k}" for k in values.keys())
    result = await db.execute(text(f"""
        UPDATE state_agency_directory SET {set_clause}, updated_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL RETURNING *
    """), {**values, "id": str(config_id), "user_id": current_user.sub})
    new_row = result.mappings().first()
    if not new_row:
        raise HTTPException(status_code=404, detail="Agency directory entry not found")
    await audit_service.log_activity(
        db, action="update", entity_type="state_agency_directory",
        entity_id=config_id, user_id=UUID(current_user.sub),
        details={"before": {k: str(v) for k, v in old_dict.items() if k in values},
                 "after": {k: str(v) for k, v in values.items()}},
    )
    return dict(new_row)


@router.delete("/agency-directory/{config_id}", status_code=204)
async def delete_agency_directory(
    config_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(text("""
        UPDATE state_agency_directory SET deleted_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL
    """), {"id": str(config_id), "user_id": current_user.sub})
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Agency directory entry not found")
    await audit_service.log_activity(
        db, action="delete", entity_type="state_agency_directory",
        entity_id=config_id, user_id=UUID(current_user.sub),
    )


# ══════════════════════════════════════════════════════════════════════
# OBLIGATION TEMPLATES
# ══════════════════════════════════════════════════════════════════════

@router.get("/obligation-templates")
async def list_obligation_templates(
    state: Optional[str] = Query(None, max_length=100),
    license_type: Optional[str] = Query(None, max_length=200),
    workflow: Optional[str] = Query(None, max_length=100),
    page: int = Query(1, ge=1, le=10000),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List obligation templates with pagination."""
    clauses = ["deleted_at IS NULL"]
    params: dict = {}
    if state:
        clauses.append("state = :state")
        params["state"] = state
    if license_type:
        clauses.append("license_type = :license_type")
        params["license_type"] = license_type
    if workflow:
        clauses.append("workflow = :workflow")
        params["workflow"] = workflow

    where = "WHERE " + " AND ".join(clauses)

    count_result = await db.execute(text(
        f"SELECT COUNT(*) FROM obligation_templates {where}"
    ), params)
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    result = await db.execute(text(f"""
        SELECT id, state, license_type, workflow, obligation_name, obligation_type,
               frequency, due_month, due_day, days_before_due_reminder, filing_fee,
               required_documents, description, priority, depends_on, active
        FROM obligation_templates
        {where}
        ORDER BY state, license_type, workflow, priority, obligation_name
        LIMIT :limit OFFSET :offset
    """), params)
    rows = [dict(r) for r in result.mappings().all()]
    return {"items": rows, "total": total, "page": page, "per_page": per_page}


@router.post("/obligation-templates", status_code=201)
async def create_obligation_template(
    body: ObligationTemplateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = body.model_dump(exclude_unset=True)
    columns = ", ".join(validate_identifier(k) for k in values.keys())
    placeholders = ", ".join(":" + k for k in values.keys())
    result = await db.execute(text(f"""
        INSERT INTO obligation_templates (id, {columns}, updated_at, updated_by)
        VALUES (gen_random_uuid(), {placeholders}, now(), :user_id) RETURNING *
    """), {**values, "user_id": current_user.sub})
    row = dict(result.mappings().first())
    await audit_service.log_activity(
        db, action="create", entity_type="obligation_templates",
        entity_id=row["id"], user_id=UUID(current_user.sub),
        details={"after": {k: str(v) for k, v in values.items()}},
    )
    return row


@router.put("/obligation-templates/{template_id}")
async def update_obligation_template(
    template_id: UUID,
    body: ObligationTemplateUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    old = await db.execute(text(
        "SELECT * FROM obligation_templates WHERE id = :id AND deleted_at IS NULL"
    ), {"id": str(template_id)})
    old_row = old.mappings().first()
    if not old_row:
        raise HTTPException(status_code=404, detail="Obligation template not found")
    old_dict = dict(old_row)

    values = body.model_dump(exclude_unset=True)
    if not values:
        return old_dict
    set_clause = ", ".join(f"{validate_identifier(k)} = :{k}" for k in values.keys())
    result = await db.execute(text(f"""
        UPDATE obligation_templates SET {set_clause}, updated_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL RETURNING *
    """), {**values, "id": str(template_id), "user_id": current_user.sub})
    new_row = result.mappings().first()
    if not new_row:
        raise HTTPException(status_code=404, detail="Obligation template not found")
    await audit_service.log_activity(
        db, action="update", entity_type="obligation_templates",
        entity_id=template_id, user_id=UUID(current_user.sub),
        details={"before": {k: str(v) for k, v in old_dict.items() if k in values},
                 "after": {k: str(v) for k, v in values.items()}},
    )
    return dict(new_row)


@router.delete("/obligation-templates/{template_id}", status_code=204)
async def delete_obligation_template(
    template_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete obligation templates")
    result = await db.execute(text("""
        UPDATE obligation_templates SET deleted_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL
    """), {"id": str(template_id), "user_id": current_user.sub})
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Obligation template not found")
    await audit_service.log_activity(
        db, action="delete", entity_type="obligation_templates",
        entity_id=template_id, user_id=UUID(current_user.sub),
    )


# ══════════════════════════════════════════════════════════════════════
# SOS ANNUAL FILINGS (state_rules table)
# ══════════════════════════════════════════════════════════════════════

SOS_FILINGS_SELECT_COLS = """id, state_code, state_name, county_or_locality,
    filing_type, entity_type_applicability, domestic_foreign, display_name,
    fee_standard, fee_expedited, fee_same_day, fee_online, fee_notes,
    processing_days_standard, processing_days_expedited, processing_days_same_day,
    same_day_available, filing_method_online, filing_method_paper, filing_method_fax,
    filing_frequency, filing_pattern, fixed_month, fixed_day, biennial_parity,
    grace_period_days, no_filing_required, required_forms, filing_agency, agency_url,
    notes, publication_required, is_active, fee_last_verified, verification_source"""

# Legacy column list for backward-compat reads against state_rules
SOS_SELECT_COLS = """id, state, state_abbrev,
    llc_no_report, llc_due_date_pattern, llc_frequency,
    llc_fixed_month, llc_fixed_day, llc_biennial_parity,
    llc_dom_fee, llc_for_fee,
    corp_no_report, corp_due_date_pattern, corp_frequency,
    corp_fixed_month, corp_fixed_day, corp_biennial_parity,
    corp_dom_fee, corp_for_fee,
    deadline_notes, grace_period_days, revenue_based_fee"""


@router.get("/sos-annual-filings")
async def list_sos_annual_filings(
    state: Optional[str] = Query(None, max_length=2, description="Filter by state abbreviation"),
    filing_type: Optional[str] = Query(None, description="Filter by filing type"),
    source: str = Query("new", description="'new' for sos_filings, 'legacy' for state_rules"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List SoS filing requirements. Reads from sos_filings by default (new unified table).
    Pass source=legacy to read from the deprecated state_rules table."""
    if source == "legacy":
        clauses = ["deleted_at IS NULL"]
        params: dict = {}
        if state:
            clauses.append("UPPER(state_abbrev) = UPPER(:state)")
            params["state"] = state
        where = "WHERE " + " AND ".join(clauses)
        result = await db.execute(text(f"""
            SELECT {SOS_SELECT_COLS}
            FROM state_rules
            {where}
            ORDER BY state_abbrev
        """), params)
        rows = [dict(r) for r in result.mappings().all()]
        return {"items": rows, "total": len(rows)}

    # Default: read from sos_filings
    clauses = ["is_active = TRUE"]
    params = {}
    if state:
        clauses.append("UPPER(state_code) = UPPER(:state)")
        params["state"] = state
    if filing_type:
        clauses.append("filing_type = :filing_type")
        params["filing_type"] = filing_type

    where = "WHERE " + " AND ".join(clauses)
    result = await db.execute(text(f"""
        SELECT {SOS_FILINGS_SELECT_COLS}
        FROM sos_filings
        {where}
        ORDER BY state_code, filing_type
    """), params)
    rows = [dict(r) for r in result.mappings().all()]
    return {"items": rows, "total": len(rows)}


@router.post("/sos-annual-filings", status_code=201)
async def create_sos_annual_filing(
    body: SosAnnualFilingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new SoS annual filing requirement entry."""
    values = body.model_dump(exclude_unset=True)
    columns = ", ".join(validate_identifier(k) for k in values.keys())
    placeholders = ", ".join(":" + k for k in values.keys())
    result = await db.execute(text(f"""
        INSERT INTO state_rules (id, {columns}, updated_at, updated_by)
        VALUES (gen_random_uuid(), {placeholders}, now(), :user_id) RETURNING *
    """), {**values, "user_id": current_user.sub})
    row = dict(result.mappings().first())
    await audit_service.log_activity(
        db, action="create", entity_type="state_rules",
        entity_id=row["id"], user_id=UUID(current_user.sub),
        details={"after": {k: str(v) for k, v in values.items()}},
    )
    return row


@router.put("/sos-annual-filings/{config_id}")
async def update_sos_annual_filing(
    config_id: UUID,
    body: SosAnnualFilingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update a SoS annual filing requirement entry."""
    old = await db.execute(text(
        "SELECT * FROM state_rules WHERE id = :id AND deleted_at IS NULL"
    ), {"id": str(config_id)})
    old_row = old.mappings().first()
    if not old_row:
        raise HTTPException(status_code=404, detail="SoS annual filing not found")
    old_dict = dict(old_row)

    values = body.model_dump(exclude_unset=True)
    if not values:
        return old_dict
    set_clause = ", ".join(f"{validate_identifier(k)} = :{k}" for k in values.keys())
    result = await db.execute(text(f"""
        UPDATE state_rules SET {set_clause}, updated_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL RETURNING *
    """), {**values, "id": str(config_id), "user_id": current_user.sub})
    new_row = result.mappings().first()
    if not new_row:
        raise HTTPException(status_code=404, detail="SoS annual filing not found")
    await audit_service.log_activity(
        db, action="update", entity_type="state_rules",
        entity_id=config_id, user_id=UUID(current_user.sub),
        details={"before": {k: str(v) for k, v in old_dict.items() if k in values},
                 "after": {k: str(v) for k, v in values.items()}},
    )
    return dict(new_row)


@router.delete("/sos-annual-filings/{config_id}", status_code=204)
async def delete_sos_annual_filing(
    config_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft-delete a SoS annual filing requirement entry."""
    result = await db.execute(text("""
        UPDATE state_rules SET deleted_at = now(), updated_by = :user_id
        WHERE id = :id AND deleted_at IS NULL
    """), {"id": str(config_id), "user_id": current_user.sub})
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="SoS annual filing not found")
    await audit_service.log_activity(
        db, action="delete", entity_type="state_rules",
        entity_id=config_id, user_id=UUID(current_user.sub),
    )


# ══════════════════════════════════════════════════════════════════════
# BULK IMPORT
# ══════════════════════════════════════════════════════════════════════

@router.post("/bulk-import/preview")
async def preview_bulk_import(
    file: UploadFile = File(...),
    table: BulkImportTable = Query(..., description="bond_config|filing_config|agency_directory|obligation_templates|sos_annual_filings"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Parse XLSX file and return a diff preview against current data. No changes are applied."""
    ALLOWED_PREVIEW_TABLES = {"bond_config", "filing_config", "agency_directory", "obligation_templates", "sos_annual_filings", "sos_filings"}
    if table not in ALLOWED_PREVIEW_TABLES:
        raise HTTPException(status_code=400, detail=f"Unknown table: {table}")

    try:
        import openpyxl
    except ImportError:
        raise HTTPException(status_code=500, detail="openpyxl not installed")

    contents = await file.read()
    import io
    wb = openpyxl.load_workbook(io.BytesIO(contents), read_only=True)
    ws = wb.active
    if not ws:
        raise HTTPException(status_code=400, detail="Workbook has no active sheet")

    # Read headers from first row
    headers = [cell.value for cell in next(ws.iter_rows(min_row=1, max_row=1))]
    if not headers or not any(headers):
        raise HTTPException(status_code=400, detail="No headers found in first row")

    # Read data rows
    import_rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        row_dict = {h: v for h, v in zip(headers, row) if h}
        if any(row_dict.values()):
            import_rows.append(row_dict)

    wb.close()

    return {
        "table": table,
        "file_name": file.filename,
        "headers": [h for h in headers if h],
        "row_count": len(import_rows),
        "sample_rows": import_rows[:5],
        "message": f"Found {len(import_rows)} rows. Use /bulk-import/apply to execute.",
    }


@router.post("/bulk-import/apply")
async def apply_bulk_import(
    file: UploadFile = File(...),
    table: BulkImportTable = Query(..., description="bond_config|filing_config|agency_directory|obligation_templates"),
    mode: BulkImportMode = Query("upsert", description="upsert or replace"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Apply bulk import from XLSX. Mode 'upsert' inserts new rows, 'replace' soft-deletes all then inserts."""
    try:
        import openpyxl
    except ImportError:
        raise HTTPException(status_code=500, detail="openpyxl not installed")

    TABLE_MAP = {
        "bond_config": "bond_requirements_config",
        "filing_config": "mcr_state_filing_config",
        "agency_directory": "state_agency_directory",
        "obligation_templates": "obligation_templates",
        "sos_annual_filings": "state_rules",
        "sos_filings": "sos_filings",
    }
    db_table = TABLE_MAP.get(table.value)
    if not db_table:
        raise HTTPException(status_code=400, detail=f"Unknown table: {table}")

    contents = await file.read()
    import io
    wb = openpyxl.load_workbook(io.BytesIO(contents), read_only=True)
    ws = wb.active
    headers = [cell.value for cell in next(ws.iter_rows(min_row=1, max_row=1))]

    import_rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        row_dict = {h: v for h, v in zip(headers, row) if h}
        if any(row_dict.values()):
            import_rows.append(row_dict)
    wb.close()

    if mode == BulkImportMode.replace:
        await db.execute(text(f"UPDATE {db_table} SET deleted_at = now() WHERE deleted_at IS NULL"))

    inserted = 0
    errors = []
    for i, row_data in enumerate(import_rows):
        try:
            cols = [k for k in row_data.keys() if row_data[k] is not None]
            cols = validate_column_names(cols, db_table)
            col_str = ", ".join(cols)
            placeholders = ", ".join(f":{c}" for c in cols)
            await db.execute(text(f"""
                INSERT INTO {db_table} (id, {col_str}, updated_at, updated_by)
                VALUES (gen_random_uuid(), {placeholders}, now(), :user_id)
            """), {**{c: row_data[c] for c in cols}, "user_id": current_user.sub})
            inserted += 1
        except Exception as exc:
            errors.append({"row": i + 2, "error": str(exc)})

    await audit_service.log_activity(
        db, action="bulk_import", entity_type=db_table,
        user_id=UUID(current_user.sub),
        details={"table": db_table, "mode": mode, "inserted": inserted,
                 "errors": len(errors), "file": file.filename},
    )

    return {
        "table": db_table,
        "mode": mode,
        "inserted": inserted,
        "errors": errors[:10],
        "total_errors": len(errors),
    }
