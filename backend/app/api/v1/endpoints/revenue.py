"""
Client Revenue & Contracts API
Provides live revenue data tied to client profiles.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from typing import Optional
from app.core.database import get_db
from app.core.tenant import set_tenant_context_team, set_tenant_context_internal
from app.services import audit_service
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/summary")
async def get_revenue_summary(
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_internal)
):
    """KPI summary: MRR, ARR, client count, tier breakdown, ARR progress.

    Revenue is derived from clients.tier using Stripe TIER_AMOUNTS mapping.
    """
    result = await db.execute(text("""
        SELECT
            COUNT(*) AS total_clients,
            COUNT(*) FILTER (WHERE UPPER(c.status::text) = 'ACTIVE') AS active_clients,
            COALESCE(SUM(
                CASE LOWER(c.tier::text)
                    WHEN 'launch'          THEN 999.00
                    WHEN 'grow'            THEN 1499.00
                    WHEN 'scale'           THEN 2599.00
                    WHEN 'thrive'          THEN 4999.00
                    WHEN 'enterprise'      THEN 5999.00
                    WHEN 'enterprise_plus' THEN 7999.00
                    ELSE 0
                END
            ) FILTER (WHERE UPPER(c.status::text) = 'ACTIVE'), 0) AS mrr,
            1750000 AS arr_goal
        FROM clients c
        WHERE c.deleted_at IS NULL
    """))
    row = result.fetchone()
    if not row:
        return {}

    mrr = float(row.mrr or 0)
    arr = mrr * 12
    arr_goal = float(row.arr_goal or 1750000)
    return {
        "total_clients": row.total_clients,
        "active_clients": row.active_clients,
        "mrr": round(mrr, 2),
        "arr": round(arr, 2),
        "arr_goal": arr_goal,
        "arr_progress_pct": round((arr / arr_goal * 100) if arr_goal else 0, 1),
    }


@router.get("/clients")
async def get_revenue_clients(
    tier: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(100),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_team)
):
    """Full client revenue table — revenue derived from Stripe tier mapping."""
    # SQL CASE for tier → display name (Title Case)
    tier_name_case = """
        CASE LOWER(c.tier::text)
            WHEN 'launch'          THEN 'Launch'
            WHEN 'grow'            THEN 'Grow'
            WHEN 'scale'           THEN 'Scale'
            WHEN 'thrive'          THEN 'Thrive'
            WHEN 'enterprise'      THEN 'Enterprise'
            WHEN 'enterprise_plus' THEN 'Enterprise Plus'
            ELSE NULL
        END
    """
    # SQL CASE for tier → monthly revenue (dollars)
    tier_rev_case = """
        CASE LOWER(c.tier::text)
            WHEN 'launch'          THEN 999.00
            WHEN 'grow'            THEN 1499.00
            WHEN 'scale'           THEN 2599.00
            WHEN 'thrive'          THEN 4999.00
            WHEN 'enterprise'      THEN 5999.00
            WHEN 'enterprise_plus' THEN 7999.00
            ELSE 0
        END
    """

    filters = ["c.deleted_at IS NULL"]
    params: dict = {}

    if tier:
        filters.append(f"({tier_name_case}) = :tier")
        params['tier'] = tier
    if search:
        filters.append("(LOWER(c.name) LIKE :search OR c.nmls_id LIKE :search OR c.nmls_number LIKE :search)")
        params['search'] = f"%{search.lower()}%"

    where = " AND ".join(filters)

    select_sql = f"""
        SELECT
            c.id,
            c.name                          AS company_name,
            COALESCE(c.nmls_number, c.nmls_id) AS nmls_number,
            INITCAP(c.status::text)         AS status,
            ({tier_name_case})              AS service_tier,
            ({tier_rev_case})               AS total_monthly_revenue,
            ({tier_rev_case}) * 12          AS annual_value,
            NULLIF(TRIM(COALESCE(ro.first_name, '') || ' ' || COALESCE(ro.last_name, '')), '')
                                            AS relationship_owner,
            c.talentlms_branch_id,
            COALESCE(NULLIF(lo_counts.cnt, 0), c.num_los, co.num_los, 0)
                                            AS num_los,
            COALESCE(NULLIF(state_counts.cnt, 0), c.num_states_licensed, co.num_states, 0)
                                            AS num_states_licensed,
            co.services_contracted          AS num_svc_contracted,
            (
                (CASE WHEN EXISTS (SELECT 1 FROM company_licenses cl2 WHERE cl2.client_id = c.id AND cl2.deleted_at IS NULL) THEN 1 ELSE 0 END)
              + (CASE WHEN EXISTS (SELECT 1 FROM obligations ob WHERE ob.client_id = c.id AND ob.deleted_at IS NULL) THEN 1 ELSE 0 END)
              + (CASE WHEN EXISTS (SELECT 1 FROM tickets t2 WHERE t2.client_id = c.id AND t2.deleted_at IS NULL) THEN 1 ELSE 0 END)
              + (CASE WHEN EXISTS (SELECT 1 FROM people p2 WHERE p2.client_id = c.id) THEN 1 ELSE 0 END)
              + (CASE WHEN EXISTS (SELECT 1 FROM lms_training_progress tp WHERE tp.client_id = c.id) THEN 1 ELSE 0 END)
            )                               AS num_svc_performing,
            co.billing_type,
            co.discount_percent             AS discount_pct,
            co.contract_end                 AS contract_renewal_date
        FROM clients c
        LEFT JOIN contracts co ON co.client_id = c.id
        LEFT JOIN public_users ro ON ro.id = c.relationship_owner_id
        LEFT JOIN LATERAL (
            SELECT COUNT(DISTINCT cl.state) AS cnt
            FROM company_licenses cl
            WHERE cl.client_id = c.id AND cl.deleted_at IS NULL
        ) state_counts ON TRUE
        LEFT JOIN LATERAL (
            SELECT COUNT(DISTINCT p.id) AS cnt
            FROM people p
            WHERE p.client_id = c.id AND p.nmls_id IS NOT NULL
        ) lo_counts ON TRUE
        WHERE {where}
        ORDER BY ({tier_rev_case}) DESC NULLS LAST, c.name
        LIMIT :limit OFFSET :offset
    """

    result = await db.execute(text(select_sql), {**params, 'limit': limit, 'offset': offset})
    rows = result.fetchall()

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM clients c WHERE {where}"), params
    )
    total = count_result.scalar()

    return {
        "items": [dict(r._mapping) for r in rows],
        "total": total,
        "offset": offset,
        "limit": limit,
    }


@router.post("/backfill-tiers")
async def backfill_tiers(
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_internal)
):
    """One-time backfill: look up Stripe subscriptions for clients missing tier data.

    For each client with stripe_customer_id but no tier, queries Stripe for their
    active subscription, maps the price to a tier, and updates clients.tier.
    """
    from app.services.stripe_service import stripe, PRICE_TO_TIER

    # Find clients with Stripe customer but no tier
    result = await db.execute(text("""
        SELECT id, stripe_customer_id, name
        FROM clients
        WHERE stripe_customer_id IS NOT NULL
          AND tier IS NULL
          AND deleted_at IS NULL
    """))
    rows = result.mappings().all()

    updated = 0
    skipped = 0
    errors = []

    for row in rows:
        cust_id = row["stripe_customer_id"]
        client_id = str(row["id"])
        try:
            subs = stripe.Subscription.list(
                customer=cust_id, status="all", limit=5
            )
            tier_found = None
            for sub in subs.auto_paging_iter():
                if sub.status not in ("active", "trialing", "past_due"):
                    continue
                for item in sub.get("items", {}).get("data", []):
                    price_id = item.get("price", {}).get("id", "")
                    if price_id in PRICE_TO_TIER:
                        tier_found = PRICE_TO_TIER[price_id].upper()
                        break
                if tier_found:
                    break

            if tier_found:
                await db.execute(
                    text("UPDATE clients SET tier = :tier WHERE id = :cid"),
                    {"tier": tier_found, "cid": client_id},
                )
                updated += 1
                logger.info("Backfilled tier %s for client %s (%s)", tier_found, row["name"], client_id)
            else:
                skipped += 1
        except Exception as exc:
            errors.append({"client": row["name"], "error": str(exc)})
            logger.warning("Backfill error for %s: %s", row["name"], exc)

    await db.commit()
    return {
        "updated": updated,
        "skipped": skipped,
        "errors": errors,
        "total_checked": len(rows),
    }


@router.get("/clients/{client_id}")
async def get_client_contract(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_team)
):
    """Single client contract details — used on client profile."""
    result = await db.execute(text("""
        SELECT c.id, c.name, c.nmls_id, c.state,
               co.*,
               (co.total_monthly_revenue * 12) AS calculated_arr
        FROM clients c
        LEFT JOIN contracts co ON co.client_id = c.id
        WHERE c.id = :client_id AND c.deleted_at IS NULL
    """), {"client_id": client_id})
    row = result.fetchone()
    if not row:
        return {"error": "not found"}
    return dict(row._mapping)


@router.patch("/clients/{client_id}")
async def update_client_contract(
    client_id: str,
    data: dict,
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_team)
):
    """Update contract fields — called from client profile or revenue table inline edit."""
    allowed = {
        'monthly_subscription', 'a_la_carte_monthly', 'one_time_fees', 'hourly_rate',
        'service_tier', 'billing_type', 'pricing_model', 'relationship_owner',
        'num_states', 'num_los', 'contract_start', 'contract_end', 'notes',
        'client_status', 'discount_percent', 'services',
    }
    updates = {k: v for k, v in data.items() if k in allowed}
    if not updates:
        return {"error": "no valid fields"}

    # Auto-evaluate tier mismatch when states/tier changes
    if 'num_states' in updates or 'service_tier' in updates:
        existing = await db.execute(text(
            "SELECT num_states, num_los, service_tier FROM contracts WHERE client_id = :id"),
            {"id": client_id})
        ex = existing.fetchone()
        if ex:
            states = updates.get('num_states', ex.num_states or 0)
            los = ex.num_los or 0
            tier = updates.get('service_tier', ex.service_tier)
            def rec_tier(s, l):
                if not s: return 'Launch'
                if s <= 5: return 'Grow'
                if s <= 12: return 'Scale'
                if s <= 34: return 'Thrive'
                if l and l > 100: return 'Enterprise Plus'
                return 'Enterprise'
            rt = rec_tier(states, los)
            updates['recommended_tier'] = rt
            updates['tier_mismatch'] = (tier not in ('Legacy',) and tier != rt)

    set_clause = ", ".join(k + " = :" + k for k in updates)
    await db.execute(text(
        "INSERT INTO contracts (client_id) VALUES (:client_id) "
        "ON CONFLICT (client_id) DO UPDATE SET " + set_clause + ", updated_at = NOW()"
    ), {"client_id": client_id, **updates})

    await db.commit()
    try:
        await audit_service.log_activity(db, action="update", entity_type="contracts", entity_id=str(client_id), user_id=None, details={})
    except Exception:
        pass
    return {"ok": True}


@router.post("/backfill-client-fields")
async def backfill_client_fields(
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_internal)
):
    """Sync contracts.num_states and contracts.num_los from clients table and live data.

    Priority: dynamic count from company_licenses/people → clients table value → 0.
    Also copies clients.nmls_number → clients.nmls_id where nmls_id is missing.
    """
    # 1. Sync contracts.num_states from dynamic company_licenses count, fallback to clients
    states_result = await db.execute(text("""
        UPDATE contracts co SET
            num_states = COALESCE(
                NULLIF((
                    SELECT COUNT(DISTINCT cl.state)
                    FROM company_licenses cl
                    WHERE cl.client_id = co.client_id AND cl.deleted_at IS NULL
                ), 0),
                (SELECT c.num_states_licensed FROM clients c WHERE c.id = co.client_id),
                0
            ),
            num_los = COALESCE(
                NULLIF((
                    SELECT COUNT(DISTINCT p.id)
                    FROM people p
                    WHERE p.client_id = co.client_id AND p.nmls_id IS NOT NULL
                ), 0),
                (SELECT c.num_los FROM clients c WHERE c.id = co.client_id),
                0
            ),
            updated_at = NOW()
        WHERE co.deleted_at IS NULL
    """))

    # 2. Copy nmls_number → nmls_id where nmls_id is empty
    nmls_result = await db.execute(text("""
        UPDATE clients SET nmls_id = nmls_number
        WHERE nmls_number IS NOT NULL
          AND (nmls_id IS NULL OR nmls_id = '')
          AND deleted_at IS NULL
    """))

    await db.commit()
    return {
        "contracts_updated": states_result.rowcount,
        "nmls_synced": nmls_result.rowcount,
    }


@router.get("/trend")
async def get_revenue_trend(
    db: AsyncSession = Depends(get_db),
    _=Depends(set_tenant_context_team)
):
    """Monthly ARR trend data for chart."""
    # Static seed from Excel Chart Data tab — will be replaced by real tracking table in Phase 2
    trend = [
        {"month": "Mar 2025", "clients": 22, "mrr": 58965},
        {"month": "Apr 2025", "clients": 23, "mrr": 60515},
        {"month": "May 2025", "clients": 26, "mrr": 67538},
        {"month": "Jun 2025", "clients": 30, "mrr": 79345},
        {"month": "Jul 2025", "clients": 30, "mrr": 79345},
        {"month": "Aug 2025", "clients": 32, "mrr": 83445},
        {"month": "Sep 2025", "clients": 35, "mrr": 89200},
        {"month": "Oct 2025", "clients": 38, "mrr": 96000},
        {"month": "Nov 2025", "clients": 43, "mrr": 103500},
        {"month": "Dec 2025", "clients": 47, "mrr": 109000},
        {"month": "Jan 2026", "clients": 50, "mrr": 111500},
        {"month": "Feb 2026", "clients": 52, "mrr": 113934},
    ]
    return {"trend": trend}
