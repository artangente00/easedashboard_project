"""Global cross-client licenses endpoint for License Manager."""
from __future__ import annotations
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.core.database import get_db
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/licenses", tags=["licenses"])


@router.get("")
async def list_all_licenses(
    per_page: int = Query(500, ge=1, le=1000),
    page: int = Query(1, ge=1),
    state: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    cross_client: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Cross-client license list for the global License Manager.

    NOTE: This returns real license data from the company_licenses table.
    If "demo" company names appear, they are actual DB rows from test imports.
    To clean: DELETE FROM company_licenses WHERE client_id IN
      (SELECT id FROM clients WHERE company_name ILIKE '%test%' OR company_name ILIKE '%sample%')
    """
    conditions = ["cl.deleted_at IS NULL", "c.deleted_at IS NULL"]
    params: dict = {"limit": per_page, "offset": (page - 1) * per_page}
    if state:
        conditions.append("cl.state = :state")
        params["state"] = state
    if status:
        conditions.append("cl.status = :status")
        params["status"] = status.upper()
    if client_id:
        conditions.append("cl.client_id = :client_id")
        params["client_id"] = client_id

    where = " AND ".join(conditions)

    # Probe for optional columns (added in various migrations)
    col_check = await db.execute(text("""
        SELECT column_name FROM information_schema.columns
        WHERE table_name = 'company_licenses'
        AND column_name IN (
            'registered_agent_name','surety_bond_amount','surety_bond_expiry',
            'notes','assigned_to',
            'nmls_company_id','branch_id_nmls','company_name',
            'street','city','address_state','country','postal_code',
            'company_contact_name','company_contact_phone','company_contact_email',
            'complaint_contact_name','complaint_contact_phone','complaint_contact_email',
            'industry_type','license_status_date','original_license_date',
            'renewed_through_year','report_as_of_date','report_generated_at',
            'import_log_id','last_import_at'
        )
    """))
    extra_cols = {r[0] for r in col_check}

    def _col(name: str, cast: str = "text") -> str:
        return f"cl.{name}" if name in extra_cols else f"NULL::{cast} as {name}"

    ra_col    = _col("registered_agent_name")
    bond_col  = _col("surety_bond_amount", "numeric")
    bonx_col  = _col("surety_bond_expiry", "date")
    notes_col = _col("notes")
    asgn_sel  = "cl.assigned_to::text" if "assigned_to" in extra_cols else "NULL::text as assigned_to"
    asgn_join = "LEFT JOIN public_users u ON u.id = cl.assigned_to" if "assigned_to" in extra_cols else ""
    asgn_name = "COALESCE(u.first_name || ' ' || u.last_name, u.email) as assigned_name" if "assigned_to" in extra_cols else "NULL::text as assigned_name"

    # NMLS-enriched columns (migration 048)
    nmls_cols = ", ".join([
        _col("nmls_company_id"), _col("branch_id_nmls"), _col("company_name"),
        _col("street"), _col("city"), _col("address_state"), _col("country"), _col("postal_code"),
        _col("company_contact_name"), _col("company_contact_phone"), _col("company_contact_email"),
        _col("complaint_contact_name"), _col("complaint_contact_phone"), _col("complaint_contact_email"),
        _col("industry_type"),
        _col("license_status_date", "date"), _col("original_license_date", "date"),
        _col("renewed_through_year", "integer"),
        _col("last_import_at", "timestamptz"),
    ])

    select_cols = (
        "cl.id::text, cl.client_id::text, c.name as client_name, "
        "cl.state, cl.license_name_type, cl.license_name_type as license_type, "
        "cl.license_number, cl.nmls_license_id as nmls_number, cl.status, "
        "cl.effective_date, cl.expires_date as expiry_date, cl.expires_date as renewal_date, "
        + ra_col + ", " + bond_col + ", " + bonx_col + ", " + notes_col + ", "
        + asgn_sel + ", " + asgn_name + ", " + nmls_cols
    )
    rows = await db.execute(text(
        "SELECT " + select_cols + " "
        "FROM company_licenses cl "
        "JOIN clients c ON c.id = cl.client_id " + asgn_join + " "
        "WHERE " + where + " "
        "ORDER BY c.name, cl.state, cl.status "
        "LIMIT :limit OFFSET :offset"
    ), params)

    items = []
    date_fields = [
        "effective_date", "expiry_date", "renewal_date", "surety_bond_expiry",
        "license_status_date", "original_license_date", "last_import_at",
    ]
    for r in rows:
        d = dict(r._mapping)
        for k in date_fields:
            d[k] = str(d[k]) if d.get(k) else None
        items.append(d)

    total_row = await db.execute(
        text("SELECT COUNT(*) FROM company_licenses cl JOIN clients c ON c.id = cl.client_id WHERE " + where),
        {k: v for k, v in params.items() if k not in ("limit", "offset")}
    )
    return {"items": items, "total": total_row.scalar_one(), "page": page, "per_page": per_page}


@router.post("/backfill-obligations")
async def backfill_obligations(
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """One-time backfill: generate obligations for all existing licenses
    from obligation_templates. Status-aware workflow assignment:
      - Active/Approved → Renewal,Ongoing Maintenance
      - Pending → New Application
      - Other statuses → skip (no obligations seeded)
    Safe to re-run (uses ON CONFLICT DO NOTHING).
    """
    from app.services.obligation_engine import generate_obligations_for_license

    # Bypass RLS to iterate all clients
    await db.execute(text("SET app.is_ease_team = 'true'"))

    rows = await db.execute(text("""
        SELECT cl.id, cl.client_id, cl.state, cl.license_name_type, cl.status
        FROM company_licenses cl
        WHERE cl.deleted_at IS NULL AND cl.status IS NOT NULL
        ORDER BY cl.client_id, cl.state
    """))
    licenses = list(rows.mappings())

    # Map license status to appropriate workflow(s)
    STATUS_WORKFLOW_MAP = {
        "active": "Renewal,Ongoing Maintenance",
        "approved": "Renewal,Ongoing Maintenance",
        "pending": "New Application",
    }

    total_generated = 0
    processed = 0
    skipped = 0
    errors = []

    for lic in licenses:
        if not lic["state"] or not lic["license_name_type"]:
            continue

        status_lower = (lic["status"] or "").strip().lower()
        workflow = STATUS_WORKFLOW_MAP.get(status_lower)
        if not workflow:
            skipped += 1
            continue

        try:
            count = await generate_obligations_for_license(
                db=db,
                client_id=lic["client_id"],
                license_id=lic["id"],
                state=lic["state"],
                license_type=lic["license_name_type"],
                workflow=workflow,
            )
            total_generated += count
            processed += 1
        except Exception as exc:
            errors.append({"license_id": str(lic["id"]), "error": str(exc)})

    await db.commit()

    return {
        "licenses_processed": processed,
        "obligations_generated": total_generated,
        "skipped_non_active_pending": skipped,
        "errors": errors[:10],
    }


@router.post("/cleanup-obligations")
async def cleanup_obligations(
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Remove incorrectly-seeded New Application obligations from active licenses.
    Only deletes obligations generated by CascadeEngine (backfill) whose name
    contains '(New Application)' and belong to licenses with active/approved status.
    """
    await db.execute(text("SET app.is_ease_team = 'true'"))

    result = await db.execute(text("""
        UPDATE obligations SET deleted_at = now()
        WHERE id IN (
            SELECT o.id FROM obligations o
            JOIN company_licenses cl ON cl.id::text = o.license_id
            WHERE o.obligation_name LIKE '%%(New Application)%%'
              AND o.source = 'CascadeEngine'
              AND o.deleted_at IS NULL
              AND LOWER(cl.status) IN ('active', 'approved')
        )
    """))
    deleted = result.rowcount
    await db.commit()

    return {"deleted_new_app_obligations": deleted}
