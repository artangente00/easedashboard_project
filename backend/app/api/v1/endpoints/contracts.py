"""
Contracts & Service Levels API
Per-client contract editing, LO-band pricing, à la carte pricing, and
per-service contracted/performing tracking.
"""
from __future__ import annotations

import logging
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import audit_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/clients", tags=["contracts"])

# ---------------------------------------------------------------------------
# Allowed editable contract columns (all live on the clients table)
# ---------------------------------------------------------------------------
_CONTRACT_FIELDS = frozenset({
    "service_tier",
    "billing_type",
    "monthly_subscription",
    "monthly_alacarte",
    "contract_start_date",
    "contract_end_date",
    "auto_renew",
    "discount_pct",
    "discount_status",
    "discount_expires",
    "relationship_owner",
    "tier_status",
    "internal_notes",
    "stripe_customer_id",
    "stripe_subscription_id",
    "billing_status",
    "num_los",
    "num_states_licensed",
    "lo_band",
    "lo_band_fee",
    "preferred_partner_credit",
    "is_legacy_contract",
    # Plan-step (SOS) fields — editable post-onboarding so legacy clients
    # and contract changes don't require re-running the wizard.
    "tier",
    "engagement_type",
    "alacarte_band",
    "pipeline_mgmt_model",
    "pipeline_mgmt_level",
})

# Map service_tier label → tier enum so the two columns stay in sync.
_SERVICE_TIER_TO_ENUM: dict[str, str | None] = {
    "Launch": "LAUNCH",
    "Grow": "GROW",
    "Scale": "SCALE",
    "Thrive": "THRIVE",
    "Enterprise": "ENTERPRISE",
    "Enterprise Plus": "ENTERPRISE_PLUS",
    "Legacy": None,
    "A La Carte Only": None,
}


# ---------------------------------------------------------------------------
# GET /api/v1/clients/{client_id}/contract-detail
# Returns contract fields + service-level rows + pricing catalogs
# ---------------------------------------------------------------------------
@router.get("/{client_id}/contract-detail")
async def get_contract(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    """Full contract snapshot: client fields, service rows, band + tier catalogs."""

    # -- Contract fields from clients table ----------------------------------
    r = await db.execute(
        text("""
            SELECT
                id,
                name                     AS company_name,
                nmls_number,
                status::text             AS status,
                service_tier,
                billing_type,
                monthly_subscription,
                monthly_alacarte,
                total_monthly_revenue,
                annual_value,
                contract_start_date,
                contract_end_date,
                auto_renew,
                discount_pct,
                discount_status,
                discount_expires,
                relationship_owner,
                tier_status,
                internal_notes,
                stripe_customer_id,
                stripe_subscription_id,
                billing_status,
                num_los,
                num_states_licensed,
                num_svc_contracted,
                num_svc_performing,
                lo_band,
                lo_band_fee,
                preferred_partner_credit,
                is_legacy_contract,
                tier::text               AS tier,
                engagement_type,
                alacarte_band,
                pipeline_mgmt_model,
                pipeline_mgmt_level
            FROM clients
            WHERE id = :client_id
              AND deleted_at IS NULL
        """),
        {"client_id": str(client_id)},
    )
    row = r.first()
    if not row:
        raise HTTPException(status_code=404, detail="Client not found")

    contract = dict(row._mapping)

    # -- Service-level rows --------------------------------------------------
    sr = await db.execute(
        text("""
            SELECT
                csl.id,
                csl.client_id,
                csl.service_name,
                csl.service_category,
                csl.is_contracted,
                csl.is_performing,
                csl.contracted_date,
                csl.billing_frequency,
                csl.pricing_tier_group,
                csl.unit_price,
                csl.quantity,
                csl.line_total,
                csl.notes,
                csl.updated_at,
                -- Catalog pricing for this service
                ap.price_launch_grow,
                ap.price_scale,
                ap.price_thrive_ent,
                ap.price_flat,
                ap.billing_frequency  AS catalog_billing_frequency,
                -- Is this service included in the client's current tier?
                EXISTS (
                    SELECT 1 FROM tier_included_services tis
                    WHERE tis.tier         = :tier
                      AND tis.service_name = csl.service_name
                ) AS is_tier_included
            FROM client_service_levels csl
            LEFT JOIN alacarte_pricing ap ON ap.service_name = csl.service_name
            WHERE csl.client_id = :client_id
            ORDER BY csl.service_category, csl.service_name
            LIMIT 500
        """),
        {"client_id": str(client_id), "tier": contract.get("service_tier") or ""},
    )
    contract["services"] = [dict(s._mapping) for s in sr.fetchall()]

    # -- LO band catalog -----------------------------------------------------
    bands_r = await db.execute(
        text("""
            SELECT band, label, lo_min, lo_max, monthly_fee
            FROM lo_band_pricing
            ORDER BY band
            LIMIT 500
        """)
    )
    contract["lo_bands"] = [dict(b._mapping) for b in bands_r.fetchall()]

    # -- Tier subscription pricing -------------------------------------------
    contract["tier_subscription_prices"] = {
        "Launch":         999,
        "Grow":          1499,
        "Scale":         2599,
        "Thrive":        4999,
        "Enterprise":    5999,
        "Enterprise Plus": 7999,
        "Legacy":           0,
        "A La Carte Only":  0,
    }

    return contract


# ---------------------------------------------------------------------------
# PUT /api/v1/clients/{client_id}/contract-detail
# ---------------------------------------------------------------------------
@router.put("/{client_id}/contract-detail")
async def upsert_contract(
    client_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    """Upsert contract fields on clients row. Auto-syncs lo_band_fee and aggregates."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update contracts")

    updates = {k: v for k, v in body.items() if k in _CONTRACT_FIELDS}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid contract fields provided")

    # Verify client exists
    exists = await db.execute(
        text("SELECT 1 FROM clients WHERE id = :cid AND deleted_at IS NULL"),
        {"cid": str(client_id)},
    )
    if not exists.first():
        raise HTTPException(status_code=404, detail="Client not found")

    # Auto-resolve lo_band_fee from band table if lo_band provided
    if "lo_band" in updates and updates["lo_band"] is not None:
        band_r = await db.execute(
            text("SELECT monthly_fee FROM lo_band_pricing WHERE band = :band"),
            {"band": updates["lo_band"]},
        )
        band_row = band_r.first()
        if band_row:
            updates["lo_band_fee"] = float(band_row.monthly_fee)

    # Keep tier (enum) and service_tier (label) in sync. Frontend usually
    # sends service_tier; auto-derive the matching tier enum unless the caller
    # explicitly provided one.
    if "service_tier" in updates and "tier" not in updates:
        updates["tier"] = _SERVICE_TIER_TO_ENUM.get(updates["service_tier"] or "")

    set_clause = ", ".join(f"{col} = :{col}" for col in updates)
    updates["cid"] = str(client_id)

    await db.execute(
        text(f"UPDATE clients SET {set_clause}, updated_at = NOW() WHERE id = :cid"),
        updates,
    )

    # Recalculate service aggregate counts
    await db.execute(
        text("""
            UPDATE clients
            SET
                num_svc_contracted = (
                    SELECT COUNT(*) FROM client_service_levels
                    WHERE client_id = :cid AND is_contracted = TRUE
                ),
                num_svc_performing = (
                    SELECT COUNT(*) FROM client_service_levels
                    WHERE client_id = :cid AND is_performing = TRUE
                )
            WHERE id = :cid
        """),
        {"cid": str(client_id)},
    )

    # Update pricing_tier_group on all service rows when tier changes
    if "service_tier" in updates:
        tier = updates["service_tier"]
        if tier in ("Launch", "Grow"):
            tg = "launch_grow"
        elif tier == "Scale":
            tg = "scale"
        else:
            tg = "thrive_enterprise"
        await db.execute(
            text("""
                UPDATE client_service_levels
                SET pricing_tier_group = :tg, updated_at = NOW()
                WHERE client_id = :cid
            """),
            {"tg": tg, "cid": str(client_id)},
        )

    await db.commit()

    # Audit log
    try:
        await audit_service.log_activity(
            db,
            action="update",
            entity_type="contract",
            entity_id=client_id,
            user_id=UUID(current_user.sub),
            organization_id=current_user.organization_uuid,
            details={k: v for k, v in body.items() if k != "cid"},
        )
        await db.commit()
    except Exception:
        logger.warning("Audit log failed for contract update %s", client_id, exc_info=True)

    return {"ok": True}


# ---------------------------------------------------------------------------
# GET /api/v1/clients/{client_id}/service-levels
# ---------------------------------------------------------------------------
@router.get("/{client_id}/service-levels")
async def list_service_levels(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return all service-level rows for a client with catalog pricing."""

    # Get client's current tier for inclusion check
    tier_r = await db.execute(
        text("SELECT service_tier FROM clients WHERE id = :cid AND deleted_at IS NULL"),
        {"cid": str(client_id)},
    )
    tier_row = tier_r.first()
    if not tier_row:
        raise HTTPException(status_code=404, detail="Client not found")
    tier = tier_row.service_tier or ""

    count_result = await db.execute(
        text("SELECT COUNT(*) FROM client_service_levels csl WHERE csl.client_id = :cid"),
        {"cid": str(client_id)},
    )
    total = count_result.scalar() or 0

    r = await db.execute(
        text("""
            SELECT
                csl.id, csl.client_id, csl.service_name, csl.service_category,
                csl.is_contracted, csl.is_performing, csl.contracted_date,
                csl.billing_frequency, csl.pricing_tier_group,
                csl.unit_price, csl.quantity, csl.line_total, csl.notes,
                csl.updated_at,
                ap.price_launch_grow, ap.price_scale, ap.price_thrive_ent, ap.price_flat,
                ap.billing_frequency AS catalog_billing_frequency,
                EXISTS (
                    SELECT 1 FROM tier_included_services tis
                    WHERE tis.tier = :tier AND tis.service_name = csl.service_name
                ) AS is_tier_included
            FROM client_service_levels csl
            LEFT JOIN alacarte_pricing ap ON ap.service_name = csl.service_name
            WHERE csl.client_id = :cid
            ORDER BY csl.service_category, csl.service_name
            LIMIT :limit OFFSET :offset
        """),
        {"cid": str(client_id), "tier": tier, "limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(row._mapping) for row in r.fetchall()]
    return paginated_response(items, total, page, per_page)


# ---------------------------------------------------------------------------
# PATCH /api/v1/clients/{client_id}/service-levels/{service_id}
# ---------------------------------------------------------------------------
@router.patch("/{client_id}/service-levels/{service_id}")
async def patch_service_level(
    client_id: UUID,
    service_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    """Toggle contracted/performing, set unit_price, quantity, notes."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update service levels")
    allowed = {
        "is_contracted", "is_performing", "contracted_date",
        "unit_price", "quantity", "billing_frequency",
        "pricing_tier_group", "notes",
    }
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid service fields provided")

    exists = await db.execute(
        text("""
            SELECT 1 FROM client_service_levels
            WHERE id = :sid AND client_id = :cid
        """),
        {"sid": str(service_id), "cid": str(client_id)},
    )
    if not exists.first():
        raise HTTPException(status_code=404, detail="Service level row not found")

    set_clause = ", ".join(f"{col} = :{col}" for col in updates)
    updates["sid"] = str(service_id)
    updates["cid"] = str(client_id)

    await db.execute(
        text(
            f"UPDATE client_service_levels "
            f"SET {set_clause}, updated_at = NOW() "
            f"WHERE id = :sid AND client_id = :cid"
        ),
        updates,
    )

    # Sync aggregates on clients row
    await db.execute(
        text("""
            UPDATE clients
            SET
                num_svc_contracted = (
                    SELECT COUNT(*) FROM client_service_levels
                    WHERE client_id = :cid AND is_contracted = TRUE
                ),
                num_svc_performing = (
                    SELECT COUNT(*) FROM client_service_levels
                    WHERE client_id = :cid AND is_performing = TRUE
                ),
                updated_at = NOW()
            WHERE id = :cid
        """),
        {"cid": str(client_id)},
    )

    await db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# GET /api/v1/pricing/lo-bands  (utility — no client_id)
# ---------------------------------------------------------------------------
@router.get("/pricing/lo-bands")
async def get_lo_bands(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(text("SELECT COUNT(*) FROM lo_band_pricing"))
    total = count_result.scalar() or 0

    r = await db.execute(
        text(
            "SELECT band, label, lo_min, lo_max, monthly_fee FROM lo_band_pricing "
            "ORDER BY band LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(row._mapping) for row in r.fetchall()]
    return paginated_response(items, total, page, per_page)
