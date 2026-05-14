"""Nightly Scheduler — runs via ECS scheduled task at 02:00 UTC daily.

Jobs:
  1. fire_expiry_triggers — finds licenses/CE records expiring in
     90/60/30/14/7/2/1 days and fires date_threshold cascade rules
  2. recompute_health_scores — refreshes Redis cache for all active clients
  3. check_billing_overdue — flags billing cycles 60+ days unpaid as material breach
  4. generate_pov_reports — auto-creates draft Proof of Value reports for the prior month

Run with:
  python3 -m app.services.nightly_scheduler

Or as ECS scheduled task overriding the command.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import text

from app.core.database import async_session_factory
from app.services.cascade_engine import fire_date_threshold_triggers
from app.services.cache import set_cached_health_score, invalidate_health_score

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
log = logging.getLogger("nightly_scheduler")

# Days before expiry to fire threshold triggers
EXPIRY_THRESHOLDS = [90, 60, 30, 14, 7, 2, 1]


async def run_all_jobs():
    log.info("=== Nightly Scheduler Starting ===")
    async with async_session_factory() as db:
        await db.execute(text("SET app.is_ease_team = 'true'"))

        results = await asyncio.gather(
            fire_expiry_triggers(db),
            check_billing_overdue(db),
            generate_draft_pov_reports(db),
            sync_calendar(db),
            generate_notifications(db),
            return_exceptions=True,
        )

        for i, result in enumerate(results):
            if isinstance(result, Exception):
                log.error("Job %d failed: %s", i, result)

        await db.commit()
    log.info("=== Nightly Scheduler Complete ===")


# ── JOB 1: Fire expiry triggers ──────────────────────────────────────

async def fire_expiry_triggers(db):
    """Find licenses/CE records expiring at threshold distances and fire cascade rules."""
    fired = 0

    for days in EXPIRY_THRESHOLDS:
        target_date = date.today() + timedelta(days=days)

        # Company licenses
        rows = await db.execute(text("""
            SELECT id, client_id, state, license_name_type AS license_type, expires_date AS expiry_date
            FROM company_licenses
            WHERE expires_date = :target
              AND deleted_at IS NULL
              AND UPPER(status) NOT IN ('EXPIRED','REVOKED','SURRENDERED')
        """), {"target": target_date})
        licenses = list(rows.mappings())

        for lic in licenses:
            outcomes = await fire_date_threshold_triggers(
                db=db,
                entity_type="company_license",
                entity_id=lic["id"],
                client_id=lic["client_id"],
                field_name="expires_date",
                field_date=lic["expiry_date"],
                triggered_by="cron:nightly_scheduler",
                extra_context={"state_code": lic.get("state"), "license_type": lic.get("license_type")},
            )
            fired += len([o for o in outcomes if o["outcome"] == "success"])

        # MLO CE records
        rows = await db.execute(text("""
            SELECT id, client_id, mlo_id, ce_deadline
            FROM mlo_training_records
            WHERE ce_deadline = :target
              AND ce_status NOT IN ('Complete', 'Exempt')
              AND deleted_at IS NULL
        """), {"target": target_date})
        ce_records = list(rows.mappings())

        for rec in ce_records:
            outcomes = await fire_date_threshold_triggers(
                db=db,
                entity_type="mlo_training_record",
                entity_id=rec["id"],
                client_id=rec["client_id"],
                field_name="ce_deadline",
                field_date=rec["ce_deadline"],
                triggered_by="cron:nightly_scheduler",
            )
            fired += len([o for o in outcomes if o["outcome"] == "success"])

        # Surety bond expiry
        rows = await db.execute(text("""
            SELECT id, client_id, state, expiration_date
            FROM surety_bonds
            WHERE expiration_date = :target
              AND deleted_at IS NULL
              AND UPPER(status) NOT IN ('EXPIRED', 'CANCELLED', 'INACTIVE')
        """), {"target": target_date})
        bonds = list(rows.mappings())

        for bond in bonds:
            outcomes = await fire_date_threshold_triggers(
                db=db,
                entity_type="surety_bond",
                entity_id=bond["id"],
                client_id=bond["client_id"],
                field_name="expiration_date",
                field_date=bond["expiration_date"],
                triggered_by="cron:nightly_scheduler",
                extra_context={"state_code": bond.get("state")},
            )
            fired += len([o for o in outcomes if o["outcome"] == "success"])

    log.info("fire_expiry_triggers: %d triggers fired across %d threshold days", fired, len(EXPIRY_THRESHOLDS))
    return fired


# ── JOB 2: Billing overdue check ─────────────────────────────────────

async def check_billing_overdue(db):
    """Flag billing cycles 60+ days past due as material breach."""
    sixty_days_ago = date.today() - timedelta(days=60)

    rows = await db.execute(text("""
        SELECT bc.id, bc.client_id, bc.cycle_period, bc.total_due, bc.due_date
        FROM billing_cycles bc
        WHERE bc.status = 'Overdue'
          AND bc.due_date <= :cutoff
          AND NOT EXISTS (
              SELECT 1 FROM triage_items ti
              WHERE ti.related_entity_id = bc.id
                AND ti.category = 'Material Breach'
                AND ti.status NOT IN ('Resolved','Closed')
          )
    """), {"cutoff": sixty_days_ago})
    overdue = list(rows.mappings())

    for cycle in overdue:
        await db.execute(text("""
            INSERT INTO triage_items (
                client_id, priority, category, description, status,
                related_entity_type, related_entity_id, created_by_cascade
            ) VALUES (
                :client_id, 'P1', 'Material Breach',
                :description,
                'Open', 'billing_cycle', :entity_id, true
            )
        """), {
            "client_id": str(cycle["client_id"]),
            "description": f"MATERIAL BREACH: Invoice for {cycle['cycle_period']} (${cycle['total_due']:,.2f}) is 60+ days past due. Full balance due immediately per MSA Section 4.3.",
            "entity_id": str(cycle["id"]),
        })

    if overdue:
        log.warning("check_billing_overdue: %d material breach items created", len(overdue))
    return len(overdue)


# ── JOB 3: Generate draft PoV reports ────────────────────────────────

async def generate_draft_pov_reports(db):
    """Auto-create draft Proof of Value reports for prior month if not exists."""
    today = date.today()
    prior_month_start = date(today.year, today.month, 1) - timedelta(days=1)
    period_start = date(prior_month_start.year, prior_month_start.month, 1)
    period_end = prior_month_start
    period_str = period_start.strftime("%Y-%m")

    # Get all active clients
    rows = await db.execute(text("""
        SELECT id FROM clients WHERE status = 'active' AND deleted_at IS NULL
    """))
    client_ids = [row[0] for row in rows]
    created = 0

    for client_id in client_ids:
        # Skip if already exists
        existing = await db.execute(text("""
            SELECT 1 FROM proof_of_value_reports
            WHERE client_id = :cid AND report_period = :period
        """), {"cid": str(client_id), "period": period_str})
        if existing.scalar_one_or_none():
            continue

        # Compute metrics for the period
        metrics = await _compute_pov_metrics(db, client_id, period_start, period_end)

        await db.execute(text("""
            INSERT INTO proof_of_value_reports (
                client_id, report_period, period_start, period_end, status,
                licenses_obtained, licenses_renewed, filings_submitted,
                tasks_completed, tickets_resolved, obligations_fulfilled
            ) VALUES (
                :client_id, :period, :start, :end, 'Draft',
                :licenses_obtained, :licenses_renewed, :filings_submitted,
                :tasks_completed, :tickets_resolved, :obligations_fulfilled
            )
            ON CONFLICT (client_id, report_period) DO NOTHING
        """), {"client_id": str(client_id), "period": period_str,
               "start": period_start, "end": period_end, **metrics})
        created += 1

    log.info("generate_draft_pov_reports: %d draft reports created for %s", created, period_str)
    return created


async def _compute_pov_metrics(db, client_id: UUID, period_start: date, period_end: date) -> dict:
    """Pull activity counts for the PoV report period."""
    cid = str(client_id)

    tasks = await db.execute(text("""
        SELECT COUNT(*) FROM tasks
        WHERE client_id = :cid AND UPPER(status) IN ('COMPLETED','DONE')
          AND updated_at BETWEEN :start AND :end AND deleted_at IS NULL
    """), {"cid": cid, "start": period_start, "end": period_end})

    tickets = await db.execute(text("""
        SELECT COUNT(*) FROM tickets
        WHERE client_id = :cid AND UPPER(status) IN ('RESOLVED','CLOSED')
          AND updated_at BETWEEN :start AND :end AND deleted_at IS NULL
    """), {"cid": cid, "start": period_start, "end": period_end})

    licenses_new = await db.execute(text("""
        SELECT COUNT(*) FROM company_licenses
        WHERE client_id = :cid AND UPPER(status) = 'ACTIVE'
          AND created_at BETWEEN :start AND :end AND deleted_at IS NULL
    """), {"cid": cid, "start": period_start, "end": period_end})

    obligations = await db.execute(text("""
        SELECT COUNT(*) FROM obligations
        WHERE client_id = :cid AND UPPER(status) = 'FULFILLED'
          AND updated_at BETWEEN :start AND :end
    """), {"cid": cid, "start": period_start, "end": period_end})

    return {
        "tasks_completed":      tasks.scalar_one() or 0,
        "tickets_resolved":     tickets.scalar_one() or 0,
        "licenses_obtained":    licenses_new.scalar_one() or 0,
        "licenses_renewed":     0,   # TODO: detect renewals vs new
        "filings_submitted":    0,   # TODO: query state_filings
        "obligations_fulfilled": obligations.scalar_one() or 0,
    }


# ── JOB 4: Sync calendar events ──────────────────────────────────────

async def sync_calendar(db):
    """Populate calendar_events from compliance data sources."""
    from app.services.calendar_sync import sync_all_calendar_events
    result = await sync_all_calendar_events(db)
    log.info("sync_calendar: %s", result)
    return result


# ── JOB 5: Generate compliance notifications ─────────────────────────

async def generate_notifications(db):
    """Create in-app notifications for upcoming deadlines and events."""
    from app.services.notification_generator import generate_all_notifications
    result = await generate_all_notifications(db)
    log.info("generate_notifications: %s", result)
    return result


if __name__ == "__main__":
    asyncio.run(run_all_jobs())
