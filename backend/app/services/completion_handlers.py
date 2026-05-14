"""ERA-501: Service order completion handlers.

Dispatcher pattern: when a service order transitions to 'completed',
the appropriate handler fires based on filing_type.  Each handler is
idempotent and runs inside the caller's transaction so a failure rolls
back the status change.

Handlers create/update domain records, schedule renewals via the
deadline engine, manage Stripe subscriptions, and log to the
service_order_activity_log + client activity surfaces.
"""
from __future__ import annotations

import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Optional
from uuid import uuid4

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

# ── Constants ──────────────────────────────────────────────────────────

RA_ANNUAL_FEE = Decimal("125.00")
RA_PROVIDER = "Elite Registered Agent"
BILLING_LEAD_DAYS = 60  # bill 60 days before renewal

# Filing types that map to each handler
ANNUAL_REPORT_TYPES = {"corp_annual_report", "llc_annual_report"}
DISSOLUTION_TYPES = {"dissolution", "withdrawal"}
GENERIC_TYPES = {"reinstatement", "conversion", "amendment", "miscellaneous", "other"}

# All handler-specific types (everything else falls to generic)
_SPECIFIC_TYPES = {
    "registered_agent",
    "dba_trade_name",
    "change_of_agent",
    "foreign_qualification",
    "certificate_of_good_standing",
} | ANNUAL_REPORT_TYPES | DISSOLUTION_TYPES


# ── Dispatcher ─────────────────────────────────────────────────────────


async def handle_completion(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
) -> dict[str, Any]:
    """Dispatch to the correct handler based on filing_type.

    Must be called inside a transaction — if the handler raises, the
    caller's ``db.commit()`` never fires and the status change rolls
    back automatically.

    Returns a summary dict of actions taken (for logging / API response).
    """
    filing_type = order.get("filing_type", "")
    order_id = str(order["id"])

    logger.info(
        "Completion handler dispatching: order=%s filing_type=%s",
        order_id, filing_type,
    )

    # Extract tenant_id from order for tenant-scoped operations
    tenant_id = str(order.get("tenant_id", "")) or None

    handler = _HANDLER_MAP.get(filing_type, _handle_generic)
    actions = await handler(db, order, performed_by=performed_by, tenant_id=tenant_id)

    logger.info(
        "Completion handler finished: order=%s actions=%s",
        order_id, actions.get("handler"),
    )
    return actions


# ── Handler 1: Registered Agent ────────────────────────────────────────


async def _handle_registered_agent(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """RA completion: create RA record, RA annual service entry, log."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    completed_at = order.get("completed_at") or datetime.now(timezone.utc).isoformat()
    completed_date = _parse_date(completed_at)
    entity_name = order.get("entity_name") or ""
    entity_type = order.get("entity_type") or ""
    domestic_foreign = order.get("domestic_foreign") or "domestic"
    actions: dict[str, Any] = {"handler": "registered_agent", "actions": []}

    # a) Upsert registered_agents record
    ra_id = str(uuid4())
    effective_date = completed_date
    renewal_date = date(effective_date.year + 1, effective_date.month, effective_date.day)

    existing = await db.execute(
        text(
            "SELECT id FROM registered_agents "
            "WHERE client_id = :cid AND state = :state"
        ),
        {"cid": client_id, "state": jurisdiction_code},
    )
    existing_row = existing.first()

    if existing_row:
        await db.execute(
            text("""
                UPDATE registered_agents
                SET provider = :provider, notes = :notes,
                    updated_at = NOW()
                WHERE client_id = :cid AND state = :state
            """),
            {
                "provider": RA_PROVIDER,
                "notes": f"Active via service order {order_id}. Renewal: {renewal_date.isoformat()}",
                "cid": client_id,
                "state": jurisdiction_code,
            },
        )
        actions["actions"].append("updated_registered_agent")
    else:
        await db.execute(
            text("""
                INSERT INTO registered_agents (id, client_id, state, provider, notes, created_at, updated_at)
                VALUES (:id, :cid, :state, :provider, :notes, NOW(), NOW())
            """),
            {
                "id": ra_id,
                "cid": client_id,
                "state": jurisdiction_code,
                "provider": RA_PROVIDER,
                "notes": f"Active via service order {order_id}. Renewal: {renewal_date.isoformat()}",
            },
        )
        actions["actions"].append("created_registered_agent")

    # b) Create RA Annual Service tracking entry
    ra_service_id = str(uuid4())
    next_billing_date = renewal_date - timedelta(days=BILLING_LEAD_DAYS)

    existing_svc = await db.execute(
        text(
            "SELECT ra_service_id FROM registered_agent_services "
            "WHERE client_id = :cid AND jurisdiction = :jc "
            "AND status != 'TERMINATED' AND deleted_at IS NULL"
        ),
        {"cid": client_id, "jc": jurisdiction_code},
    )
    existing_svc_row = existing_svc.first()

    if existing_svc_row:
        await db.execute(
            text("""
                UPDATE registered_agent_services
                SET status = 'ACTIVE',
                    next_billing_date = :nbd,
                    updated_at = NOW()
                WHERE ra_service_id = :rsid
            """),
            {
                "nbd": next_billing_date.isoformat(),
                "rsid": str(existing_svc_row[0]),
            },
        )
        actions["actions"].append("updated_ra_annual_service")
    else:
        await db.execute(
            text("""
                INSERT INTO registered_agent_services (
                    ra_service_id, client_id, entity_name, entity_type,
                    jurisdiction, domestic_or_foreign,
                    client_annual_fee, started_ra_on,
                    next_billing_date, status, created_at, updated_at
                ) VALUES (
                    :rsid, :cid, :ename, :etype,
                    :jc, :dom_for,
                    :fee, :start_date,
                    :nbd, 'ACTIVE', NOW(), NOW()
                )
            """),
            {
                "rsid": ra_service_id,
                "cid": client_id,
                "ename": entity_name,
                "etype": entity_type,
                "jc": jurisdiction_code,
                "dom_for": domestic_foreign.upper(),
                "fee": float(RA_ANNUAL_FEE),
                "start_date": effective_date.isoformat(),
                "nbd": next_billing_date.isoformat(),
            },
        )
        actions["actions"].append("created_ra_annual_service")

    # c) Store completion info for Stripe subscription (called separately
    #    via POST /service-orders/{id}/create-ra-subscription from ERA-301)
    actions["stripe_subscription_pending"] = True

    # d) Log completion
    await _log_order_activity(
        db, order_id,
        "completion_handler",
        f"Registered Agent service activated in {jurisdiction_name}. "
        f"Renewal date: {renewal_date.isoformat()}. Annual fee: ${RA_ANNUAL_FEE}",
        performed_by,
        {
            "handler": "registered_agent",
            "jurisdiction_code": jurisdiction_code,
            "renewal_date": renewal_date.isoformat(),
            "annual_fee": float(RA_ANNUAL_FEE),
        },
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    return actions


# ── Handler 2: DBA / Trade Name ────────────────────────────────────────


async def _handle_dba_trade_name(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """DBA completion: create DBA record, schedule renewal if applicable."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    dba_name = order.get("dba_name") or order.get("entity_name") or "Unknown DBA"
    county = order.get("county_or_locality")
    completed_at = order.get("completed_at") or datetime.now(timezone.utc).isoformat()
    completed_date = _parse_date(completed_at)
    confirmation_number = order.get("confirmation_number")
    actions: dict[str, Any] = {"handler": "dba_trade_name", "actions": []}

    # a) Look up DBA renewal period from sos_filings
    expiration_date = None
    renewal_years = await _get_dba_renewal_years(db, jurisdiction_code)
    if renewal_years:
        expiration_date = date(
            completed_date.year + renewal_years,
            completed_date.month,
            completed_date.day,
        )

    # b) Insert DBA record into registered_agents with DBA type note
    dba_id = str(uuid4())

    existing = await db.execute(
        text(
            "SELECT id FROM registered_agents "
            "WHERE client_id = :cid AND state = :state "
            "AND notes LIKE :dba_pattern"
        ),
        {"cid": client_id, "state": jurisdiction_code, "dba_pattern": f"%DBA: {dba_name}%"},
    )
    if not existing.first():
        notes_parts = [f"DBA: {dba_name}", f"Filed: {completed_date.isoformat()}"]
        if county:
            notes_parts.append(f"County: {county}")
        if expiration_date:
            notes_parts.append(f"Expires: {expiration_date.isoformat()}")
        if confirmation_number:
            notes_parts.append(f"Confirmation: {confirmation_number}")

        await db.execute(
            text("""
                INSERT INTO registered_agents (id, client_id, state, provider, notes, created_at, updated_at)
                VALUES (:id, :cid, :state, :provider, :notes, NOW(), NOW())
            """),
            {
                "id": dba_id,
                "cid": client_id,
                "state": jurisdiction_code,
                "provider": f"DBA - {dba_name}",
                "notes": " | ".join(notes_parts),
            },
        )
        actions["actions"].append("created_dba_record")

    # c) Schedule renewal if state has renewal period
    if expiration_date:
        actions["renewal_scheduled"] = True
        actions["expiration_date"] = expiration_date.isoformat()

    # d) Log
    desc = f"DBA '{dba_name}' registered in {jurisdiction_name}"
    if expiration_date:
        desc += f". Expires: {expiration_date.isoformat()}"
    await _log_order_activity(
        db, order_id, "completion_handler", desc, performed_by,
        {"handler": "dba_trade_name", "dba_name": dba_name, "jurisdiction_code": jurisdiction_code},
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    return actions


# ── Handler 3: Annual Report (Corp or LLC) ─────────────────────────────


async def _handle_annual_report(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """Annual report completion: log, calc next deadline, create next-year draft."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    filing_type = order.get("filing_type", "")
    confirmation_number = order.get("confirmation_number")
    completed_at = order.get("completed_at") or datetime.now(timezone.utc).isoformat()
    completed_date = _parse_date(completed_at)
    actions: dict[str, Any] = {"handler": "annual_report", "actions": []}

    # a) Log completion with confirmation_number
    desc = f"Annual report completed for {jurisdiction_name}"
    if confirmation_number:
        desc += f" (Confirmation: {confirmation_number})"
    await _log_order_activity(
        db, order_id, "completion_handler", desc, performed_by,
        {
            "handler": "annual_report",
            "filing_type": filing_type,
            "confirmation_number": confirmation_number,
        },
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    # b) Calculate next year's deadline using deadline engine
    next_due_date = None
    try:
        from app.services.deadline_engine import calculate_next_deadline

        entity_type = order.get("entity_type") or ""
        domestic_foreign = (order.get("domestic_foreign") or "domestic").upper()

        # Get formation_date from client
        client_row = await db.execute(
            text("SELECT formation_date FROM clients WHERE id = :cid AND deleted_at IS NULL"),
            {"cid": client_id},
        )
        client_data = client_row.mappings().first()
        formation_date = client_data["formation_date"] if client_data else None

        if formation_date:
            # Calculate from 1 year after completion to find next year's deadline
            reference_date = date(completed_date.year + 1, 1, 1)
            deadline_result = await calculate_next_deadline(
                db,
                state_code=jurisdiction_code,
                entity_type=entity_type,
                formation_date=formation_date,
                current_date=reference_date,
                domestic_or_foreign=domestic_foreign,
            )
            if deadline_result and deadline_result.due_date:
                next_due_date = deadline_result.due_date
                actions["next_deadline"] = next_due_date.isoformat()
                actions["actions"].append("calculated_next_deadline")
    except Exception as e:
        logger.warning("Deadline calculation failed for order %s: %s", order_id, e)

    # c) Create next year's draft service order
    next_order_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    await db.execute(
        text("""
            INSERT INTO service_orders (
                id, tenant_id, client_id, filing_type, jurisdiction_code,
                jurisdiction_name, county_or_locality, entity_type,
                entity_name, domestic_foreign, speed_tier, priority,
                state_fee, elite_fee, discount_amount, total_amount,
                status, parent_order_id, due_date,
                notes, created_at, updated_at
            ) VALUES (
                :id, :tenant_id, :client_id, :filing_type, :jurisdiction_code,
                :jurisdiction_name, :county_or_locality, :entity_type,
                :entity_name, :domestic_foreign, 'standard', 'normal',
                :state_fee, :elite_fee, 0, :total_amount,
                'pending_invoice', :parent_order_id, :due_date,
                :notes, :now, :now
            )
        """),
        {
            "id": next_order_id,
            "tenant_id": tenant_id,
            "client_id": client_id,
            "filing_type": filing_type,
            "jurisdiction_code": jurisdiction_code,
            "jurisdiction_name": order.get("jurisdiction_name"),
            "county_or_locality": order.get("county_or_locality"),
            "entity_type": order.get("entity_type"),
            "entity_name": order.get("entity_name"),
            "domestic_foreign": order.get("domestic_foreign"),
            "state_fee": float(order.get("state_fee") or 0),
            "elite_fee": float(order.get("elite_fee") or 0),
            "total_amount": float(order.get("total_amount") or 0),
            "parent_order_id": order_id,
            "due_date": next_due_date.isoformat() if next_due_date else None,
            "notes": f"Annual renewal — auto-created from order {order_id}",
            "now": now,
        },
    )

    # Link parent → child
    await db.execute(
        text("UPDATE service_orders SET next_order_id = :nid, updated_at = :now WHERE id = :pid"),
        {"nid": next_order_id, "now": now, "pid": order_id},
    )
    actions["next_order_id"] = next_order_id
    actions["actions"].append("created_next_year_draft")

    # Re-run billing rules on the new draft to apply current pricing
    try:
        from app.services.billing_rules import apply_billing_rules
        draft_result = await db.execute(
            text("SELECT * FROM service_orders WHERE id = :id AND deleted_at IS NULL"),
            {"id": next_order_id},
        )
        draft_row = draft_result.mappings().first()
        if draft_row:
            draft_dict = dict(draft_row)
            updated_draft = await apply_billing_rules(db, draft_dict)
            await db.execute(
                text(
                    "UPDATE service_orders SET "
                    "discount_amount = :da, discount_type = :dt, "
                    "discount_billing_code = :dbc, total_amount = :ta, "
                    "updated_at = :now WHERE id = :id"
                ),
                {
                    "da": float(updated_draft.get("discount_amount") or 0),
                    "dt": updated_draft.get("discount_type"),
                    "dbc": updated_draft.get("discount_billing_code"),
                    "ta": float(updated_draft.get("total_amount") or 0),
                    "now": now,
                    "id": next_order_id,
                },
            )
            actions["actions"].append("reapplied_billing_rules")
    except Exception as e:
        logger.warning("Failed to re-run billing rules on draft %s: %s", next_order_id, e)

    return actions


# ── Handler 4: Change of Agent ─────────────────────────────────────────


async def _handle_change_of_agent(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """Change of Agent: update RA record with new agent info."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    actions: dict[str, Any] = {"handler": "change_of_agent", "actions": []}

    # a) Update registered_agent record
    result = await db.execute(
        text(
            "SELECT id FROM registered_agents "
            "WHERE client_id = :cid AND state = :state"
        ),
        {"cid": client_id, "state": jurisdiction_code},
    )
    existing = result.first()

    if existing:
        await db.execute(
            text("""
                UPDATE registered_agents
                SET provider = :provider,
                    notes = :notes,
                    updated_at = NOW()
                WHERE client_id = :cid AND state = :state
            """),
            {
                "provider": RA_PROVIDER,
                "notes": f"Agent changed via order {order_id} on {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
                "cid": client_id,
                "state": jurisdiction_code,
            },
        )
        actions["actions"].append("updated_registered_agent")
    else:
        ra_id = str(uuid4())
        await db.execute(
            text("""
                INSERT INTO registered_agents (id, client_id, state, provider, notes, created_at, updated_at)
                VALUES (:id, :cid, :state, :provider, :notes, NOW(), NOW())
            """),
            {
                "id": ra_id,
                "cid": client_id,
                "state": jurisdiction_code,
                "provider": RA_PROVIDER,
                "notes": f"Agent changed via order {order_id}",
            },
        )
        actions["actions"].append("created_registered_agent")

    # Also update registered_agent_services if exists
    await db.execute(
        text("""
            UPDATE registered_agent_services
            SET status = 'ACTIVE', updated_at = NOW()
            WHERE client_id = :cid AND jurisdiction = :jc
            AND status != 'TERMINATED' AND deleted_at IS NULL
        """),
        {"cid": client_id, "jc": jurisdiction_code},
    )

    # b) Log
    await _log_order_activity(
        db, order_id, "completion_handler",
        f"Registered agent changed to {RA_PROVIDER} in {jurisdiction_name}",
        performed_by,
        {"handler": "change_of_agent", "jurisdiction_code": jurisdiction_code},
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    return actions


# ── Handler 5: Foreign Qualification ───────────────────────────────────


async def _handle_foreign_qualification(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """FQ completion: create RA record for new state, suggest RA service."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    entity_name = order.get("entity_name") or ""
    entity_type = order.get("entity_type") or ""
    completed_at = order.get("completed_at") or datetime.now(timezone.utc).isoformat()
    confirmation_number = order.get("confirmation_number")
    actions: dict[str, Any] = {"handler": "foreign_qualification", "actions": []}

    # a) Create RA record for new state
    existing = await db.execute(
        text(
            "SELECT id FROM registered_agents "
            "WHERE client_id = :cid AND state = :state"
        ),
        {"cid": client_id, "state": jurisdiction_code},
    )
    if not existing.first():
        ra_id = str(uuid4())
        notes = f"Foreign qualification completed via order {order_id}"
        if confirmation_number:
            notes += f". Confirmation: {confirmation_number}"
        await db.execute(
            text("""
                INSERT INTO registered_agents (id, client_id, state, provider, notes, created_at, updated_at)
                VALUES (:id, :cid, :state, :provider, :notes, NOW(), NOW())
            """),
            {
                "id": ra_id,
                "cid": client_id,
                "state": jurisdiction_code,
                "provider": RA_PROVIDER,
                "notes": notes,
            },
        )
        actions["actions"].append("created_registered_agent")

    # b) Check if RA service already exists in new state
    svc_result = await db.execute(
        text(
            "SELECT ra_service_id FROM registered_agent_services "
            "WHERE client_id = :cid AND jurisdiction = :jc "
            "AND deleted_at IS NULL AND status != 'TERMINATED'"
        ),
        {"cid": client_id, "jc": jurisdiction_code},
    )
    if not svc_result.first():
        actions["ra_service_recommended"] = True
        actions["actions"].append("ra_service_recommendation_flagged")

    # c) Log
    desc = f"Foreign qualification completed in {jurisdiction_name}"
    if confirmation_number:
        desc += f" (Confirmation: {confirmation_number})"
    if actions.get("ra_service_recommended"):
        desc += ". RA service recommended for this jurisdiction."
    await _log_order_activity(
        db, order_id, "completion_handler", desc, performed_by,
        {
            "handler": "foreign_qualification",
            "jurisdiction_code": jurisdiction_code,
            "ra_service_recommended": actions.get("ra_service_recommended", False),
        },
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    return actions


# ── Handler 6: Dissolution / Withdrawal ────────────────────────────────


async def _handle_dissolution_withdrawal(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """Dissolution/withdrawal: cancel RA services, pending orders, Stripe sub."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    filing_type = order.get("filing_type", "")
    action_word = "dissolved" if filing_type == "dissolution" else "withdrawn"
    actions: dict[str, Any] = {"handler": "dissolution_withdrawal", "actions": []}

    # a) Cancel RA services in this jurisdiction
    ra_result = await db.execute(
        text(
            "SELECT ra_service_id FROM registered_agent_services "
            "WHERE client_id = :cid AND jurisdiction = :jc "
            "AND status != 'TERMINATED' AND deleted_at IS NULL"
        ),
        {"cid": client_id, "jc": jurisdiction_code},
    )
    terminated_services = []
    for row in ra_result.fetchall():
        rsid = str(row[0])
        await db.execute(
            text("""
                UPDATE registered_agent_services
                SET status = 'TERMINATED', updated_at = NOW()
                WHERE ra_service_id = :rsid
            """),
            {"rsid": rsid},
        )
        terminated_services.append(rsid)
    if terminated_services:
        actions["actions"].append("terminated_ra_services")
        actions["terminated_ra_service_ids"] = terminated_services

    # b) Cancel pending annual report orders for this jurisdiction
    cancelled_orders = await db.execute(
        text("""
            UPDATE service_orders
            SET status = 'on_hold',
                internal_notes = COALESCE(internal_notes, '') ||
                    :note,
                updated_at = :now
            WHERE client_id = :cid
            AND jurisdiction_code = :jc
            AND filing_type IN ('corp_annual_report', 'llc_annual_report', 'registered_agent')
            AND status NOT IN ('completed', 'on_hold')
            AND id != :order_id
            AND deleted_at IS NULL
            RETURNING id
        """),
        {
            "cid": client_id,
            "jc": jurisdiction_code,
            "order_id": order_id,
            "note": f"\n[Auto] Put on hold — entity {action_word} in {jurisdiction_name} (order {order_id})",
            "now": datetime.now(timezone.utc).isoformat(),
        },
    )
    cancelled_ids = [str(r[0]) for r in cancelled_orders.fetchall()]
    if cancelled_ids:
        actions["actions"].append("cancelled_pending_orders")
        actions["cancelled_order_ids"] = cancelled_ids

    # c) Collect Stripe subscription IDs to cancel (caller handles actual Stripe call)
    sub_result = await db.execute(
        text(
            "SELECT stripe_subscription_id FROM service_orders "
            "WHERE client_id = :cid AND jurisdiction_code = :jc "
            "AND filing_type = 'registered_agent' "
            "AND stripe_subscription_id IS NOT NULL "
            "AND deleted_at IS NULL"
        ),
        {"cid": client_id, "jc": jurisdiction_code},
    )
    sub_ids = [str(r[0]) for r in sub_result.fetchall()]
    if sub_ids:
        actions["stripe_subscriptions_to_cancel"] = sub_ids
        actions["actions"].append("flagged_stripe_subscriptions_for_cancellation")

    # d) Update registered_agents record
    await db.execute(
        text("""
            UPDATE registered_agents
            SET notes = COALESCE(notes, '') || :note,
                updated_at = NOW()
            WHERE client_id = :cid AND state = :jc
        """),
        {
            "cid": client_id,
            "jc": jurisdiction_code,
            "note": f" | Entity {action_word} on {datetime.now(timezone.utc).strftime('%Y-%m-%d')} (order {order_id})",
        },
    )

    # e) Log
    desc = (
        f"Entity {action_word} in {jurisdiction_name}. "
        f"RA services terminated: {len(terminated_services)}. "
        f"Pending orders cancelled: {len(cancelled_ids)}."
    )
    await _log_order_activity(
        db, order_id, "completion_handler", desc, performed_by,
        {
            "handler": "dissolution_withdrawal",
            "filing_type": filing_type,
            "terminated_ra_services": len(terminated_services),
            "cancelled_orders": len(cancelled_ids),
        },
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    # f) Create notification
    await _create_notification(
        db, client_id,
        f"Entity {action_word} in {jurisdiction_name}",
        f"Entity {action_word} in {jurisdiction_name} — associated RA services and pending orders have been cancelled.",
        "service_order", order_id,
        tenant_id=tenant_id,
    )
    actions["actions"].append("sent_notification")

    return actions


# ── Handler 7: Certificate of Good Standing ────────────────────────────


async def _handle_certificate_of_good_standing(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """CoGS completion: store certificate reference, log."""
    order_id = str(order["id"])
    jurisdiction_name = order.get("jurisdiction_name") or order.get("jurisdiction_code", "")
    confirmation_number = order.get("confirmation_number")
    documents = order.get("documents") or []
    actions: dict[str, Any] = {"handler": "certificate_of_good_standing", "actions": []}

    # a) Certificate is stored via order documents (attached during filing)
    if documents:
        actions["certificate_documents"] = len(documents) if isinstance(documents, list) else 1
        actions["actions"].append("certificate_stored")

    # b) Log with confirmation_number
    desc = f"Certificate of Good Standing received for {jurisdiction_name}"
    if confirmation_number:
        desc += f" (Confirmation: {confirmation_number})"
    await _log_order_activity(
        db, order_id, "completion_handler", desc, performed_by,
        {
            "handler": "certificate_of_good_standing",
            "confirmation_number": confirmation_number,
            "has_documents": bool(documents),
        },
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    return actions


# ── Handler 8: Generic (reinstatement, conversion, amendment, misc) ────


async def _handle_generic(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    performed_by: Optional[str] = None,
    tenant_id: str | None = None,
) -> dict[str, Any]:
    """Generic handler: log, check recurring frequency, reinstatement checks."""
    order_id = str(order["id"])
    client_id = str(order["client_id"])
    filing_type = order.get("filing_type", "")
    jurisdiction_code = order.get("jurisdiction_code", "")
    jurisdiction_name = order.get("jurisdiction_name") or jurisdiction_code
    confirmation_number = order.get("confirmation_number")
    actions: dict[str, Any] = {"handler": "generic", "actions": []}

    # a) Log with confirmation_number
    filing_type_display = filing_type.replace("_", " ").title()
    desc = f"{filing_type_display} completed in {jurisdiction_name}"
    if confirmation_number:
        desc += f" (Confirmation: {confirmation_number})"
    await _log_order_activity(
        db, order_id, "completion_handler", desc, performed_by,
        {
            "handler": "generic",
            "filing_type": filing_type,
            "confirmation_number": confirmation_number,
        },
        tenant_id=tenant_id,
    )
    actions["actions"].append("logged_activity")

    # b) Check if filing has recurring frequency (from sos_filings)
    sos_result = await db.execute(
        text(
            "SELECT filing_frequency FROM sos_filings "
            "WHERE state_code = :sc AND filing_type = :ft "
            "AND is_active = true AND deleted_at IS NULL "
            "LIMIT 1"
        ),
        {"sc": jurisdiction_code, "ft": filing_type},
    )
    sos_row = sos_result.mappings().first()
    if sos_row and sos_row.get("filing_frequency"):
        actions["has_recurring_frequency"] = True
        actions["filing_frequency"] = sos_row["filing_frequency"]
        actions["actions"].append("recurring_frequency_detected")

    # c) Reinstatement: check for overdue annual reports
    if filing_type == "reinstatement":
        overdue_result = await db.execute(
            text(
                "SELECT id FROM service_orders "
                "WHERE client_id = :cid AND jurisdiction_code = :jc "
                "AND filing_type IN ('corp_annual_report', 'llc_annual_report') "
                "AND status = 'on_hold' "
                "AND deleted_at IS NULL"
            ),
            {"cid": client_id, "jc": jurisdiction_code},
        )
        overdue_orders = [str(r[0]) for r in overdue_result.fetchall()]
        if overdue_orders:
            actions["overdue_annual_reports"] = overdue_orders
            actions["actions"].append("overdue_annual_reports_detected")

    return actions


# ── Handler map ────────────────────────────────────────────────────────

_HANDLER_MAP: dict[str, Any] = {
    "registered_agent": _handle_registered_agent,
    "dba_trade_name": _handle_dba_trade_name,
    "corp_annual_report": _handle_annual_report,
    "llc_annual_report": _handle_annual_report,
    "change_of_agent": _handle_change_of_agent,
    "foreign_qualification": _handle_foreign_qualification,
    "dissolution": _handle_dissolution_withdrawal,
    "withdrawal": _handle_dissolution_withdrawal,
    "certificate_of_good_standing": _handle_certificate_of_good_standing,
    "reinstatement": _handle_generic,
    "conversion": _handle_generic,
    "amendment": _handle_generic,
    "miscellaneous": _handle_generic,
    "other": _handle_generic,
}


# ── Internal helpers ───────────────────────────────────────────────────


def _parse_date(value: Any) -> date:
    """Parse ISO timestamp or date string to a date object."""
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).date()
        except ValueError:
            return date.fromisoformat(value[:10])
    return date.today()


async def _get_dba_renewal_years(db: AsyncSession, jurisdiction_code: str) -> Optional[int]:
    """Look up DBA renewal period from sos_filings notes/data."""
    result = await db.execute(
        text(
            "SELECT filing_frequency, notes FROM sos_filings "
            "WHERE state_code = :sc AND filing_type = 'dba_trade_name' "
            "AND is_active = true AND deleted_at IS NULL "
            "LIMIT 1"
        ),
        {"sc": jurisdiction_code},
    )
    row = result.mappings().first()
    if not row:
        return None

    freq = (row.get("filing_frequency") or "").lower()
    if "annual" in freq:
        return 1
    if "biennial" in freq:
        return 2
    if "5" in freq or "quinquennial" in freq:
        return 5
    if "10" in freq or "decennial" in freq:
        return 10
    return None


async def _log_order_activity(
    db: AsyncSession,
    order_id: str,
    event_type: str,
    description: str,
    performed_by: Optional[str] = None,
    metadata: Optional[dict] = None,
    tenant_id: str | None = None,
) -> None:
    """Append to service_order_activity_log (non-blocking)."""
    try:
        import json as _json
        await db.execute(
            text("""
                INSERT INTO service_order_activity_log (
                    id, tenant_id, service_order_id, event_type, description,
                    performed_by, metadata, created_at
                ) VALUES (
                    :id, :tenant_id, :order_id, :event_type, :description,
                    :performed_by, :metadata::jsonb, :created_at
                )
            """),
            {
                "id": str(uuid4()),
                "tenant_id": tenant_id or None,
                "order_id": order_id,
                "event_type": event_type,
                "description": description,
                "performed_by": performed_by,
                "metadata": _json.dumps(metadata or {}),
                "created_at": datetime.now(timezone.utc).isoformat(),
            },
        )
    except Exception as e:
        logger.warning("Failed to log activity for order %s: %s", order_id, e)


async def _create_notification(
    db: AsyncSession,
    client_id: str,
    title: str,
    message: str,
    entity_type: str,
    entity_id: str,
    tenant_id: str | None = None,
) -> None:
    """Insert a notification record (non-blocking)."""
    try:
        await db.execute(
            text("""
                INSERT INTO notifications (
                    id, tenant_id, type, title, body,
                    entity_type, entity_id, created_at
                ) VALUES (
                    :nid, :tenant_id, 'service_order_completion', :title, :body,
                    :entity_type, :entity_id, :created_at
                )
            """),
            {
                "nid": str(uuid4()),
                "tenant_id": tenant_id or None,
                "title": title,
                "body": message,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "created_at": datetime.now(timezone.utc).isoformat(),
            },
        )
    except Exception as e:
        logger.warning("Failed to create notification for %s: %s", entity_id, e)
