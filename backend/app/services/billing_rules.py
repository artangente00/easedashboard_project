"""ERA-304: Billing Rules Engine — auto-applies discounts, comps, and volume pricing.

Called inside POST /api/service-orders before the order is saved.
Deterministic, read-only (modifies draft dict only, no DB writes), audit-logged.

Rules:
  AUTO-APPROVED: COMP-ERROR, COMP-REFERRAL, COMP-BUNDLE-COA, COMP-BUNDLE-COGS,
                 COMP-BUNDLE-AR, STD-ZEROFEE, COMP-VOLUME
  REQUIRES APPROVAL: COMP-GOODWILL, COMP-PROMO, COMP-DISPUTE
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import ACTIVE_RA_STATUSES, DEFAULT_ELITE_FEE

logger = logging.getLogger(__name__)

# ── Types ─────────────────────────────────────────────────────────────

AppliedRule = dict[str, Any]
"""
{
    "billing_code": "COMP-BUNDLE-COA",
    "description": "Change of Agent bundled with RA signup",
    "discount_amount": 150.00,
    "waiver_type": "elite_fee",       # elite_fee | state_fee | both | partial
    "requires_approval": false,
    "approver_role": null,
}
"""


# ── Internal helpers (DB lookups, no side-effects) ────────────────────


async def _check_active_ra_in_jurisdiction(
    db: AsyncSession, client_id: str, jurisdiction_code: str,
) -> bool:
    """Client has active RA service or an RA order in active-ish status."""
    status_list = ", ".join(f"'{s}'" for s in ACTIVE_RA_STATUSES)
    result = await db.execute(
        text(
            f"SELECT 1 FROM service_orders "
            f"WHERE client_id = :cid AND jurisdiction_code = :jc "
            f"AND filing_type = 'registered_agent' "
            f"AND status IN ({status_list}) "
            f"AND deleted_at IS NULL "
            f"AND (tenant_id = current_setting('app.current_user_sub', true) "
            f"     OR current_setting('app.is_ease_team', true) = 'true') "
            f"LIMIT 1"
        ),
        {"cid": client_id, "jc": jurisdiction_code.upper()},
    )
    if result.first() is not None:
        return True

    # Also check ra_services table if it exists
    try:
        ra_result = await db.execute(
            text(
                "SELECT 1 FROM ra_services "
                "WHERE client_id = :cid AND jurisdiction_code = :jc "
                "AND status = 'active' AND deleted_at IS NULL LIMIT 1"
            ),
            {"cid": client_id, "jc": jurisdiction_code.upper()},
        )
        return ra_result.first() is not None
    except Exception:
        return False


async def _check_fq_in_batch(
    db: AsyncSession, client_id: str, batch_id: Optional[str] = None,
) -> bool:
    """Client has a foreign_qualification order created in the last hour or same batch."""
    _tf = (
        "AND (tenant_id = current_setting('app.current_user_sub', true) "
        "     OR current_setting('app.is_ease_team', true) = 'true') "
    )
    if batch_id:
        result = await db.execute(
            text(
                "SELECT 1 FROM service_orders "
                "WHERE client_id = :cid AND filing_type = 'foreign_qualification' "
                "AND deleted_at IS NULL "
                + _tf +
                "AND notes LIKE :batch_pattern LIMIT 1"
            ),
            {"cid": client_id, "batch_pattern": f"%batch:{batch_id}%"},
        )
        if result.first() is not None:
            return True

    # Fallback: created in the last hour
    one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    result = await db.execute(
        text(
            "SELECT 1 FROM service_orders "
            "WHERE client_id = :cid AND filing_type = 'foreign_qualification' "
            "AND deleted_at IS NULL "
            + _tf +
            "AND created_at >= :since LIMIT 1"
        ),
        {"cid": client_id, "since": one_hour_ago},
    )
    return result.first() is not None


async def _check_recent_ra_signup(
    db: AsyncSession, client_id: str, jurisdiction_code: str,
) -> bool:
    """Client's RA service in this state was created within the last 30 days."""
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    result = await db.execute(
        text(
            "SELECT 1 FROM service_orders "
            "WHERE client_id = :cid AND jurisdiction_code = :jc "
            "AND filing_type = 'registered_agent' "
            "AND deleted_at IS NULL "
            "AND (tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true') "
            "AND created_at >= :since LIMIT 1"
        ),
        {"cid": client_id, "jc": jurisdiction_code.upper(), "since": thirty_days_ago},
    )
    return result.first() is not None


async def _count_client_active_entities(db: AsyncSession, client_id: str) -> int:
    """Count client's distinct active entities (entity records, not just RA)."""
    # First try the entities table
    try:
        result = await db.execute(
            text(
                "SELECT COUNT(*) FROM entities "
                "WHERE client_id = :cid AND deleted_at IS NULL "
                "AND status = 'active'"
            ),
            {"cid": client_id},
        )
        count = result.scalar_one_or_none() or 0
        if count > 0:
            return count
    except Exception:
        pass

    # Fallback: count distinct jurisdiction+entity_type combos from service_orders
    result = await db.execute(
        text(
            "SELECT COUNT(DISTINCT jurisdiction_code) as cnt "
            "FROM service_orders "
            "WHERE client_id = :cid AND deleted_at IS NULL "
            "AND status NOT IN ('completed', 'on_hold') "
            "AND (tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true')"
        ),
        {"cid": client_id},
    )
    return result.scalar_one() or 0


async def _get_volume_tier(
    db: AsyncSession, entity_count: int,
) -> Optional[dict]:
    """Return volume discount tier info for entity count, or None."""
    result = await db.execute(
        text(
            "SELECT min_entities, max_entities, discount_percent "
            "FROM volume_discount_tiers "
            "WHERE is_active = true AND deleted_at IS NULL "
            "AND min_entities <= :count "
            "AND (max_entities IS NULL OR max_entities >= :count) "
            "ORDER BY min_entities DESC LIMIT 1"
        ),
        {"count": entity_count},
    )
    row = result.mappings().first()
    if not row:
        return None
    row = dict(row)
    max_ent = row["max_entities"]
    label = f"{row['min_entities']}-{max_ent}" if max_ent else f"{row['min_entities']}+"
    return {
        "min_entities": row["min_entities"],
        "max_entities": max_ent,
        "discount_percent": Decimal(str(row["discount_percent"])),
        "label": label,
    }


async def _check_goodwill_eligibility(
    db: AsyncSession, client_id: str,
) -> dict:
    """Check if client qualifies for goodwill comp (3+ year client, 1x/year)."""
    # Check client tenure
    result = await db.execute(
        text(
            "SELECT created_at FROM clients "
            "WHERE id = :cid AND deleted_at IS NULL"
        ),
        {"cid": client_id},
    )
    row = result.mappings().first()
    if not row:
        return {"eligible": False, "reason": "Client not found"}

    created_at = row["created_at"]
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at)

    three_years_ago = datetime.now(timezone.utc) - timedelta(days=365 * 3)
    if created_at > three_years_ago:
        return {"eligible": False, "reason": "Client tenure less than 3 years"}

    # Check if already used this year
    year_start = datetime(datetime.now(timezone.utc).year, 1, 1, tzinfo=timezone.utc).isoformat()
    result = await db.execute(
        text(
            "SELECT 1 FROM service_orders "
            "WHERE client_id = :cid AND discount_billing_code = 'COMP-GOODWILL' "
            "AND deleted_at IS NULL "
            "AND (tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true') "
            "AND created_at >= :year_start LIMIT 1"
        ),
        {"cid": client_id, "year_start": year_start},
    )
    if result.first() is not None:
        return {"eligible": False, "reason": "Already used goodwill comp this year"}

    return {"eligible": True}


# ── Core engine ───────────────────────────────────────────────────────


async def apply_billing_rules(
    db: AsyncSession,
    draft: dict[str, Any],
) -> dict[str, Any]:
    """Apply all applicable billing rules to a service order draft.

    Args:
        db: async database session (read-only usage)
        draft: mutable service order dict with at least:
            client_id, filing_type, jurisdiction_code, state_fee, elite_fee,
            discount_amount, discount_type, discount_billing_code,
            total_amount, requires_approval, status, notes

    Returns:
        The modified draft with discounts applied and an `applied_rules` list
        appended for audit logging.

    Rules are applied in priority order. Admin overrides (pre-set discount)
    skip auto-detection. Manual rules (COMP-ERROR, COMP-REFERRAL) pass through
    as-is. Auto-detect rules fire based on order context.
    """

    client_id = str(draft["client_id"])
    filing_type = draft["filing_type"]
    jurisdiction_code = draft["jurisdiction_code"]
    state_fee = Decimal(str(draft.get("state_fee") or 0))
    elite_fee = Decimal(str(draft.get("elite_fee") or 0))
    batch_id = draft.get("batch_id")

    applied_rules: list[AppliedRule] = []

    # ── Respect admin override ────────────────────────────────────────
    # If admin explicitly set a discount_billing_code, don't auto-override
    admin_code = draft.get("discount_billing_code")
    admin_amount = Decimal(str(draft.get("discount_amount") or 0))

    KNOWN_BILLING_CODES = {
        "COMP-ERROR", "COMP-REFERRAL", "COMP-BUNDLE-COA", "COMP-BUNDLE-COGS",
        "COMP-BUNDLE-AR", "STD-ZEROFEE", "COMP-VOLUME",
        "COMP-GOODWILL", "COMP-PROMO", "COMP-DISPUTE",
    }

    if admin_code and admin_amount > 0 and admin_code not in KNOWN_BILLING_CODES:
        applied_rules.append({
            "billing_code": admin_code,
            "description": f"Admin-set discount: {admin_code}",
            "discount_amount": float(admin_amount),
            "waiver_type": draft.get("discount_type", "fixed"),
            "requires_approval": False,
            "approver_role": None,
            "source": "admin_override",
        })
        draft["applied_rules"] = applied_rules
        _recalculate_total(draft)
        logger.info(
            "Billing rules: admin override %s ($%.2f) for order client=%s",
            admin_code, admin_amount, client_id,
        )
        return draft

    # ── Manual comps (set by admin at creation, no auto-detect) ───────

    if admin_code == "COMP-ERROR":
        # Waive both fees
        draft["discount_amount"] = float(state_fee + elite_fee)
        draft["discount_type"] = "waiver"
        draft["discount_billing_code"] = "COMP-ERROR"
        applied_rules.append({
            "billing_code": "COMP-ERROR",
            "description": "Elite RA filing error or state rejection comp",
            "discount_amount": float(state_fee + elite_fee),
            "waiver_type": "both",
            "requires_approval": False,
            "approver_role": None,
            "source": "manual",
        })
        draft["applied_rules"] = applied_rules
        _recalculate_total(draft)
        return draft

    if admin_code == "COMP-REFERRAL":
        # Up to $100 credit — admin sets the amount
        cap = Decimal("100")
        referral_amount = min(admin_amount if admin_amount > 0 else cap, cap)
        draft["discount_amount"] = float(referral_amount)
        draft["discount_type"] = "fixed"
        draft["discount_billing_code"] = "COMP-REFERRAL"
        applied_rules.append({
            "billing_code": "COMP-REFERRAL",
            "description": "Customer referral credit (max $100)",
            "discount_amount": float(referral_amount),
            "waiver_type": "partial",
            "requires_approval": False,
            "approver_role": None,
            "source": "manual",
        })
        draft["applied_rules"] = applied_rules
        _recalculate_total(draft)
        return draft

    # ── Approval-required manual rules ────────────────────────────────

    if admin_code == "COMP-GOODWILL":
        eligibility = await _check_goodwill_eligibility(db, client_id)
        if not eligibility.get("eligible"):
            applied_rules.append({
                "billing_code": "COMP-GOODWILL",
                "description": f"Goodwill comp denied: {eligibility.get('reason', 'Not eligible')}",
                "discount_amount": 0,
                "waiver_type": "none",
                "requires_approval": True,
                "approver_role": "manager",
                "source": "eligibility_check",
            })
            draft["applied_rules"] = applied_rules
            _recalculate_total(draft)
            return draft
        cap = Decimal("150")
        goodwill_amount = min(admin_amount if admin_amount > 0 else cap, cap)
        draft["discount_amount"] = float(goodwill_amount)
        draft["discount_type"] = "fixed"
        draft["discount_billing_code"] = "COMP-GOODWILL"
        draft["requires_approval"] = True
        draft["status"] = "pending_approval"
        applied_rules.append({
            "billing_code": "COMP-GOODWILL",
            "description": "Goodwill comp for 3+ year client (max $150, 1x/year)",
            "discount_amount": float(goodwill_amount),
            "waiver_type": "partial",
            "requires_approval": True,
            "approver_role": "manager",
            "source": "manual",
        })
        draft["applied_rules"] = applied_rules
        _recalculate_total(draft)
        return draft

    if admin_code == "COMP-PROMO":
        draft["discount_amount"] = float(admin_amount) if admin_amount > 0 else 0
        draft["discount_type"] = draft.get("discount_type", "fixed")
        draft["discount_billing_code"] = "COMP-PROMO"
        draft["requires_approval"] = True
        draft["status"] = "pending_approval"
        applied_rules.append({
            "billing_code": "COMP-PROMO",
            "description": "Promotional pricing (requires approved campaign)",
            "discount_amount": float(admin_amount),
            "waiver_type": "partial",
            "requires_approval": True,
            "approver_role": "director",
            "source": "manual",
        })
        draft["applied_rules"] = applied_rules
        _recalculate_total(draft)
        return draft

    if admin_code == "COMP-DISPUTE":
        draft["discount_amount"] = float(admin_amount) if admin_amount > 0 else 0
        draft["discount_type"] = draft.get("discount_type", "fixed")
        draft["discount_billing_code"] = "COMP-DISPUTE"
        draft["requires_approval"] = True
        draft["status"] = "pending_approval"
        applied_rules.append({
            "billing_code": "COMP-DISPUTE",
            "description": "Dispute resolution credit",
            "discount_amount": float(admin_amount),
            "waiver_type": "partial",
            "requires_approval": True,
            "approver_role": "manager",
            "source": "manual",
        })
        draft["applied_rules"] = applied_rules
        _recalculate_total(draft)
        return draft

    # ── Auto-detect rules (no admin code set) ─────────────────────────

    discount_amount = Decimal("0")
    discount_type: Optional[str] = None
    discount_billing_code: Optional[str] = None

    # Rule 3: COMP-BUNDLE-COA
    if filing_type == "change_of_agent":
        has_ra = await _check_active_ra_in_jurisdiction(db, client_id, jurisdiction_code)
        if has_ra:
            discount_amount = elite_fee
            discount_type = "waiver"
            discount_billing_code = "COMP-BUNDLE-COA"
            applied_rules.append({
                "billing_code": "COMP-BUNDLE-COA",
                "description": "Change of Agent bundled with RA signup — elite fee waived",
                "discount_amount": float(elite_fee),
                "waiver_type": "elite_fee",
                "requires_approval": False,
                "approver_role": None,
                "source": "auto_detect",
            })

    # Rule 4: COMP-BUNDLE-COGS
    if filing_type == "certificate_of_good_standing" and not discount_billing_code:
        has_fq = await _check_fq_in_batch(db, client_id, batch_id)
        if has_fq:
            discount_amount = elite_fee
            discount_type = "waiver"
            discount_billing_code = "COMP-BUNDLE-COGS"
            applied_rules.append({
                "billing_code": "COMP-BUNDLE-COGS",
                "description": "Certificate of Good Standing bundled with Foreign Qualification — elite fee waived",
                "discount_amount": float(elite_fee),
                "waiver_type": "elite_fee",
                "requires_approval": False,
                "approver_role": None,
                "source": "auto_detect",
            })

    # Rule 5: COMP-BUNDLE-AR
    if filing_type in ("corp_annual_report", "llc_annual_report") and not discount_billing_code:
        recent_ra = await _check_recent_ra_signup(db, client_id, jurisdiction_code)
        if recent_ra:
            discount_amount = elite_fee
            discount_type = "waiver"
            discount_billing_code = "COMP-BUNDLE-AR"
            applied_rules.append({
                "billing_code": "COMP-BUNDLE-AR",
                "description": "First-year Annual Report bundled with new RA signup — elite fee waived",
                "discount_amount": float(elite_fee),
                "waiver_type": "elite_fee",
                "requires_approval": False,
                "approver_role": None,
                "source": "auto_detect",
            })

    # Rule 6: STD-ZEROFEE
    if state_fee == Decimal("0") and not discount_billing_code:
        applied_rules.append({
            "billing_code": "STD-ZEROFEE",
            "description": "State fee is $0.00 — displayed on invoice as $0.00",
            "discount_amount": 0,
            "waiver_type": "none",
            "requires_approval": False,
            "approver_role": None,
            "source": "auto_detect",
        })
        # No discount — just annotate. Don't set discount_billing_code so volume
        # discount can still apply below.
        # But DO tag it for the invoice display logic
        draft["zero_state_fee"] = True

    # Rule 7: COMP-VOLUME (only if no bundle discount already applied)
    if not discount_billing_code:
        entity_count = await _count_client_active_entities(db, client_id)
        if entity_count >= 5:
            tier = await _get_volume_tier(db, entity_count)
            if tier:
                pct = tier["discount_percent"]
                vol_discount = (elite_fee * pct / Decimal("100")).quantize(Decimal("0.01"))
                discount_amount = vol_discount
                discount_type = "percent"
                discount_billing_code = "COMP-VOLUME"
                tier_label = f"{int(pct)}% volume discount ({tier['label']} entities)"
                applied_rules.append({
                    "billing_code": "COMP-VOLUME",
                    "description": tier_label,
                    "discount_amount": float(vol_discount),
                    "waiver_type": "partial",
                    "requires_approval": False,
                    "approver_role": None,
                    "source": "auto_detect",
                    "volume_tier": {
                        "entity_count": entity_count,
                        "min_entities": tier["min_entities"],
                        "max_entities": tier["max_entities"],
                        "discount_percent": float(pct),
                    },
                })
                # Append tier info to notes
                existing_notes = draft.get("notes") or ""
                if existing_notes:
                    draft["notes"] = f"{existing_notes} | {tier_label}"
                else:
                    draft["notes"] = tier_label

    # ── Apply the winning auto-detect discount ────────────────────────

    if discount_billing_code:
        draft["discount_amount"] = float(discount_amount)
        draft["discount_type"] = discount_type
        draft["discount_billing_code"] = discount_billing_code

    draft["applied_rules"] = applied_rules
    _recalculate_total(draft)

    if applied_rules:
        codes = [r["billing_code"] for r in applied_rules]
        logger.info(
            "Billing rules applied: %s for client=%s filing=%s jurisdiction=%s",
            codes, client_id, filing_type, jurisdiction_code,
        )
    else:
        logger.debug(
            "Billing rules: no rules matched for client=%s filing=%s jurisdiction=%s",
            client_id, filing_type, jurisdiction_code,
        )

    return draft


def _recalculate_total(draft: dict[str, Any]) -> None:
    """Recompute total_amount from state_fee + elite_fee - discount_amount."""
    state_fee = Decimal(str(draft.get("state_fee") or 0))
    elite_fee = Decimal(str(draft.get("elite_fee") or 0))
    discount = Decimal(str(draft.get("discount_amount") or 0))
    total = state_fee + elite_fee - discount
    if total < 0:
        total = Decimal("0")
    draft["total_amount"] = float(total)


# ── Preview helper (for /billing-rules/check) ────────────────────────


async def preview_billing_rules(
    db: AsyncSession,
    client_id: str,
    filing_type: str,
    jurisdiction_code: str,
) -> dict[str, Any]:
    """Preview which billing rules would apply without creating an order.

    Returns applicable_rules list, volume_tier info, and estimated_discount.
    """
    applicable_rules: list[dict] = []
    estimated_discount = Decimal("0")
    volume_tier_info = None

    # Rule 3: COMP-BUNDLE-COA
    if filing_type == "change_of_agent":
        has_ra = await _check_active_ra_in_jurisdiction(db, client_id, jurisdiction_code)
        if has_ra:
            applicable_rules.append({
                "billing_code": "COMP-BUNDLE-COA",
                "description": "Change of Agent bundled with RA signup — elite fee waived",
                "waiver_type": "elite_fee",
                "requires_approval": False,
            })

    # Rule 4: COMP-BUNDLE-COGS
    if filing_type == "certificate_of_good_standing":
        has_fq = await _check_fq_in_batch(db, client_id)
        if has_fq:
            applicable_rules.append({
                "billing_code": "COMP-BUNDLE-COGS",
                "description": "Certificate of Good Standing bundled with Foreign Qualification — elite fee waived",
                "waiver_type": "elite_fee",
                "requires_approval": False,
            })

    # Rule 5: COMP-BUNDLE-AR
    if filing_type in ("corp_annual_report", "llc_annual_report"):
        recent_ra = await _check_recent_ra_signup(db, client_id, jurisdiction_code)
        if recent_ra:
            applicable_rules.append({
                "billing_code": "COMP-BUNDLE-AR",
                "description": "First-year Annual Report bundled with new RA signup — elite fee waived",
                "waiver_type": "elite_fee",
                "requires_approval": False,
            })

    # Rule 7: COMP-VOLUME
    entity_count = await _count_client_active_entities(db, client_id)
    if entity_count >= 5:
        tier = await _get_volume_tier(db, entity_count)
        if tier:
            volume_tier_info = {
                "entity_count": entity_count,
                "min_entities": tier["min_entities"],
                "max_entities": tier["max_entities"],
                "discount_percent": float(tier["discount_percent"]),
                "label": tier["label"],
            }
            applicable_rules.append({
                "billing_code": "COMP-VOLUME",
                "description": f"{int(tier['discount_percent'])}% volume discount ({tier['label']} entities)",
                "waiver_type": "partial",
                "requires_approval": False,
            })

    # Estimate discount (look up elite_fee for the filing type)
    elite_fee_result = await db.execute(
        text(
            "SELECT fee_amount FROM elite_pricing "
            "WHERE service_type = :ft AND is_active = true "
            "AND deleted_at IS NULL LIMIT 1"
        ),
        {"ft": filing_type.lower()},
    )
    elite_row = elite_fee_result.mappings().first()
    elite_fee = Decimal(str(elite_row["fee_amount"])) if elite_row else DEFAULT_ELITE_FEE

    # Pick highest-priority discount for estimate
    for rule in applicable_rules:
        if rule["waiver_type"] == "elite_fee":
            estimated_discount = elite_fee
            break
        if rule["billing_code"] == "COMP-VOLUME" and volume_tier_info:
            estimated_discount = (
                elite_fee * Decimal(str(volume_tier_info["discount_percent"])) / Decimal("100")
            ).quantize(Decimal("0.01"))

    # Compute discounted total for the wizard
    volume_discount_amount = Decimal("0")
    if volume_tier_info:
        volume_discount_amount = (
            elite_fee * Decimal(str(volume_tier_info["discount_percent"])) / Decimal("100")
        ).quantize(Decimal("0.01"))

    discounted_total = float(elite_fee - estimated_discount)
    if discounted_total < 0:
        discounted_total = 0.0

    return {
        "applicable_rules": applicable_rules,
        "volume_tier": volume_tier_info,
        "estimated_discount": float(estimated_discount),
        "volume_discount_amount": float(volume_discount_amount),
        "discounted_total": discounted_total,
        "elite_fee": float(elite_fee),
    }


# ── Report helper (for /billing-rules/report) ────────────────────────


async def get_comp_report(
    db: AsyncSession,
    start_date: str,
    end_date: str,
) -> dict[str, Any]:
    """Generate comp/waiver report grouped by billing_code for finance review."""
    result = await db.execute(
        text(
            "SELECT "
            "  discount_billing_code, "
            "  COUNT(*) as order_count, "
            "  SUM(discount_amount) as total_discount, "
            "  AVG(discount_amount) as avg_discount, "
            "  MIN(discount_amount) as min_discount, "
            "  MAX(discount_amount) as max_discount "
            "FROM service_orders "
            "WHERE deleted_at IS NULL "
            "AND (tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true') "
            "AND discount_billing_code IS NOT NULL "
            "AND discount_amount > 0 "
            "AND created_at >= :start_date "
            "AND created_at < :end_date "
            "GROUP BY discount_billing_code "
            "ORDER BY total_discount DESC"
        ),
        {"start_date": start_date, "end_date": end_date},
    )
    rows = result.mappings().all()

    categories = []
    grand_total = Decimal("0")
    grand_count = 0

    for r in rows:
        r = dict(r)
        total_disc = Decimal(str(r["total_discount"] or 0))
        count = r["order_count"] or 0
        grand_total += total_disc
        grand_count += count
        categories.append({
            "billing_code": r["discount_billing_code"],
            "order_count": count,
            "total_discount": float(total_disc),
            "avg_discount": float(Decimal(str(r["avg_discount"] or 0)).quantize(Decimal("0.01"))),
            "min_discount": float(Decimal(str(r["min_discount"] or 0))),
            "max_discount": float(Decimal(str(r["max_discount"] or 0))),
        })

    return {
        "start_date": start_date,
        "end_date": end_date,
        "grand_total_discount": float(grand_total),
        "grand_total_orders": grand_count,
        "categories": categories,
    }
