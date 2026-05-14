"""Notification generator — creates in-app notifications for compliance events.

Generates notifications for:
  - License expiration warnings (30, 14, 7, 1 days)
  - Filing/obligation deadline reminders (14, 7, 3 days)
  - Calendar event reminders (7, 1 day)
  - Consumer complaint ack + resolution deadlines (10, 5, 1 days)
  - SAR filing deadlines (10, 5, 1 days)
  - MCR quarterly filings + state filings (14, 7, 3 days)
  - Policy review due dates (14, 7, 3 days)
  - Training overdue (14, 7, 1 days approaching + overdue)
  - Loan audit due dates (10, 5, 1 days)

Notifications are tenant-scoped (broadcast to all users in the tenant via
user_id = NULL). Deduplication: no duplicate within 24 hours for the same entity.
"""
from __future__ import annotations

import logging
import uuid as _uuid
from datetime import date, timedelta

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

log = logging.getLogger(__name__)

# Thresholds in days before due date to create notifications
LICENSE_THRESHOLDS = [30, 14, 7, 1]
FILING_THRESHOLDS = [14, 7, 3]
CALENDAR_THRESHOLDS = [7, 1]
COMPLAINT_THRESHOLDS = [10, 5, 1]
SAR_THRESHOLDS = [10, 5, 1]
POLICY_THRESHOLDS = [14, 7, 3]
TRAINING_THRESHOLDS = [14, 7, 1]
LOAN_AUDIT_THRESHOLDS = [10, 5, 1]


async def generate_all_notifications(db: AsyncSession) -> dict:
    """Run all notification generators and return counts.

    Each generator is wrapped in try/except so one failure doesn't abort the batch
    (e.g., if a table is missing in an environment where a migration hasn't run).
    """
    counts: dict[str, int] = {}
    for name, fn in [
        ("license_expiration", _notify_license_expirations),
        ("obligation_due", _notify_obligation_deadlines),
        ("calendar_event", _notify_calendar_events),
        ("complaint_ack", _notify_complaint_ack_deadlines),
        ("complaint_resolution", _notify_complaint_resolution_deadlines),
        ("sar_filing", _notify_sar_filing_deadlines),
        ("mcr_filing", _notify_mcr_filing_deadlines),
        ("state_filing", _notify_state_filing_deadlines),
        ("policy_review", _notify_policy_reviews),
        ("training", _notify_training_due),
        ("loan_audit", _notify_loan_audits),
    ]:
        try:
            counts[name] = await fn(db)
        except Exception:
            log.exception("notification_generator: %s failed", name)
            await db.rollback()
            counts[name] = 0
    total = sum(counts.values())
    log.info("notification_generator: created %d notifications — %s", total, counts)
    return {"total_created": total, "by_type": counts}


async def _create_notification_if_new(
    db: AsyncSession,
    *,
    notification_type: str,
    title: str,
    body: str,
    link: str,
    entity_type: str,
    entity_id: str,
    tenant_id: str | None = None,
) -> bool:
    """Create a notification if no duplicate exists within the last 24 hours."""
    existing = await db.execute(
        text("""
            SELECT id FROM notifications
            WHERE entity_type = :entity_type
              AND entity_id = :entity_id
              AND type = :type
              AND created_at > now() - interval '24 hours'
            LIMIT 1
        """),
        {"entity_type": entity_type, "entity_id": entity_id, "type": notification_type},
    )
    if existing.fetchone():
        return False

    await db.execute(
        text("""
            INSERT INTO notifications (id, tenant_id, type, title, body, link, entity_type, entity_id)
            VALUES (:id, :tenant_id, :type, :title, :body, :link, :entity_type, :entity_id)
        """),
        {
            "id": str(_uuid.uuid4()),
            "tenant_id": tenant_id,
            "type": notification_type,
            "title": title,
            "body": body,
            "link": link,
            "entity_type": entity_type,
            "entity_id": entity_id,
        },
    )
    return True


async def _notify_license_expirations(db: AsyncSession) -> int:
    """Create notifications for licenses expiring at threshold distances."""
    created = 0
    today = date.today()

    for days in LICENSE_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT cl.id, cl.client_id, cl.license_name_type, cl.state,
                       cl.expires_date, c.tenant_id, c.name AS client_name
                FROM company_licenses cl
                JOIN clients c ON c.id = cl.client_id
                WHERE cl.expires_date = :target
                  AND cl.deleted_at IS NULL
                  AND UPPER(cl.status) NOT IN ('EXPIRED', 'REVOKED', 'SURRENDERED', 'CANCELLED')
            """),
            {"target": target},
        )
        rows = list(result.mappings())

        for row in rows:
            was_created = await _create_notification_if_new(
                db,
                notification_type="LICENSE_EXPIRATION",
                title=f"License expires in {days} day{'s' if days != 1 else ''}: {row['license_name_type']}",
                body=f"{row.get('client_name', '')} - {row.get('state', '')} - Expires {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=licensing",
                entity_type="license_expiration",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1

    return created


async def _notify_obligation_deadlines(db: AsyncSession) -> int:
    """Create notifications for obligations due at threshold distances."""
    created = 0
    today = date.today()

    for days in FILING_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT o.id, o.client_id, o.obligation_name, o.state,
                       o.due_date, o.obligation_type, c.tenant_id, c.name AS client_name
                FROM obligations o
                JOIN clients c ON c.id = o.client_id
                WHERE o.due_date = :target
                  AND o.deleted_at IS NULL
                  AND UPPER(o.compliance_status) NOT IN ('FULFILLED', 'NOT_APPLICABLE')
            """),
            {"target": target},
        )
        rows = list(result.mappings())

        for row in rows:
            was_created = await _create_notification_if_new(
                db,
                notification_type="OBLIGATION_DUE",
                title=f"{row['obligation_type']} due in {days} day{'s' if days != 1 else ''}: {row['obligation_name']}",
                body=f"{row.get('client_name', '')} - {row.get('state', '')} - Due {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=ccc",
                entity_type="obligation_due",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1

    return created


async def _notify_calendar_events(db: AsyncSession) -> int:
    """Create notifications for upcoming calendar events at threshold distances."""
    created = 0
    today = date.today()

    for days in CALENDAR_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT ce.id, ce.client_id, ce.title, ce.event_type,
                       ce.start_date, ce.state,
                       c.tenant_id, c.name AS client_name
                FROM calendar_events ce
                LEFT JOIN clients c ON c.id = ce.client_id
                WHERE ce.start_date = :target
                  AND ce.deleted_at IS NULL
                  AND ce.source = 'manual'
            """),
            {"target": target},
        )
        rows = list(result.mappings())

        for row in rows:
            was_created = await _create_notification_if_new(
                db,
                notification_type="CALENDAR_REMINDER",
                title=f"{'Tomorrow' if days == 1 else f'In {days} days'}: {row['title']}",
                body=f"{row.get('client_name', 'Global')} - {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=calendar" if row["client_id"] else "/dashboard",
                entity_type="calendar_event",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1

    return created


# ── Compliance SLA triggers ───────────────────────────────────────────────


def _days_phrase(days: int) -> str:
    if days == 1:
        return "tomorrow"
    return f"in {days} days"


async def _notify_complaint_ack_deadlines(db: AsyncSession) -> int:
    """Consumer complaint acknowledgment deadline approaching (not yet acknowledged)."""
    created = 0
    today = date.today()
    for days in COMPLAINT_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT cc.id, cc.client_id, cc.regulator, cc.issue_category,
                       cc.ack_deadline, c.tenant_id, c.name AS client_name
                FROM consumer_complaints cc
                JOIN clients c ON c.id = cc.client_id
                WHERE cc.ack_deadline::date = :target
                  AND cc.date_acknowledged IS NULL
                  AND cc.deleted_at IS NULL
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="COMPLAINT_ACK_DEADLINE",
                title=f"Complaint acknowledgment due {_days_phrase(days)}",
                body=f"{row.get('client_name', '')} — {row.get('regulator') or row.get('issue_category') or 'Complaint'}",
                link=f"/clients/{row['client_id']}?tab=complaints",
                entity_type="consumer_complaint_ack",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created


async def _notify_complaint_resolution_deadlines(db: AsyncSession) -> int:
    """Consumer complaint resolution deadline approaching (not yet resolved)."""
    created = 0
    today = date.today()
    for days in COMPLAINT_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT cc.id, cc.client_id, cc.regulator, cc.issue_category,
                       cc.resolution_deadline, c.tenant_id, c.name AS client_name
                FROM consumer_complaints cc
                JOIN clients c ON c.id = cc.client_id
                WHERE cc.resolution_deadline::date = :target
                  AND cc.date_resolved IS NULL
                  AND cc.deleted_at IS NULL
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="COMPLAINT_RESOLUTION_DEADLINE",
                title=f"Complaint resolution due {_days_phrase(days)}",
                body=f"{row.get('client_name', '')} — {row.get('regulator') or row.get('issue_category') or 'Complaint'}",
                link=f"/clients/{row['client_id']}?tab=complaints",
                entity_type="consumer_complaint_resolution",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created


async def _notify_sar_filing_deadlines(db: AsyncSession) -> int:
    """SAR filing deadline approaching (required, not yet filed)."""
    created = 0
    today = date.today()
    for days in SAR_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT sar.id, sar.client_id, sar.sar_category, sar.sar_deadline,
                       c.tenant_id, c.name AS client_name
                FROM suspicious_activity_reports sar
                JOIN clients c ON c.id = sar.client_id
                WHERE sar.sar_deadline::date = :target
                  AND sar.sar_required = TRUE
                  AND sar.sar_filed = FALSE
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="SAR_FILING_DEADLINE",
                title=f"SAR filing due {_days_phrase(days)}",
                body=f"{row.get('client_name', '')} — {row.get('sar_category') or 'Suspicious Activity Report'}",
                link=f"/clients/{row['client_id']}?tab=sar",
                entity_type="sar_filing",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created


async def _notify_mcr_filing_deadlines(db: AsyncSession) -> int:
    """Mortgage Call Report quarterly filing due dates."""
    created = 0
    today = date.today()
    for days in FILING_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT f.id, f.client_id, f.state_code, f.due_date, f.status,
                       c.tenant_id, c.name AS client_name
                FROM mcr_filings f
                JOIN clients c ON c.id = f.client_id
                WHERE f.due_date = :target
                  AND f.filed_date IS NULL
                  AND UPPER(CAST(f.status AS TEXT)) NOT IN ('SUBMITTED', 'FILED')
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="MCR_FILING_DUE",
                title=f"MCR filing due {_days_phrase(days)}: {row.get('state_code', '')}",
                body=f"{row.get('client_name', '')} — Due {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=mcr",
                entity_type="mcr_filing",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created


async def _notify_state_filing_deadlines(db: AsyncSession) -> int:
    """Annual state filings due."""
    created = 0
    today = date.today()
    for days in FILING_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT sf.id, sf.client_id, sf.report_name, sf.report_due_date, sf.status,
                       c.tenant_id, c.name AS client_name
                FROM state_filings sf
                JOIN clients c ON c.id = sf.client_id
                WHERE sf.report_due_date = :target
                  AND sf.filed_date IS NULL
                  AND UPPER(CAST(sf.status AS TEXT)) NOT IN ('SUBMITTED', 'FILED')
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="STATE_FILING_DUE",
                title=f"State filing due {_days_phrase(days)}: {row.get('report_name', '')}",
                body=f"{row.get('client_name', '')} — Due {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=state-filings",
                entity_type="state_filing",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created


async def _notify_policy_reviews(db: AsyncSession) -> int:
    """Policy annual review due dates."""
    created = 0
    today = date.today()
    for days in POLICY_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT cp.id, cp.client_id, cp.next_review_date,
                       COALESCE(pt.name, 'Policy') AS policy_name,
                       c.tenant_id, c.name AS client_name
                FROM company_policies cp
                JOIN clients c ON c.id = cp.client_id
                LEFT JOIN policy_templates pt ON pt.id = cp.template_id
                WHERE cp.next_review_date = :target
                  AND UPPER(COALESCE(cp.status, '')) NOT IN ('ARCHIVED', 'RETIRED')
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="POLICY_REVIEW_DUE",
                title=f"Policy review due {_days_phrase(days)}: {row['policy_name']}",
                body=f"{row.get('client_name', '')} — Review by {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=policies",
                entity_type="policy_review",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created


async def _notify_training_due(db: AsyncSession) -> int:
    """Training approaching due date + overdue training."""
    created = 0
    today = date.today()

    # Approaching
    for days in TRAINING_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT tar.id, tar.training_name, tar.due_date, tar.participant_id,
                       ta.client_id, c.tenant_id, c.name AS client_name
                FROM training_audit_records tar
                JOIN training_audits ta ON ta.id = tar.audit_id
                JOIN clients c ON c.id = ta.client_id
                WHERE tar.due_date = :target
                  AND UPPER(CAST(tar.status AS TEXT)) NOT IN ('COMPLETE', 'COMPLETED')
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="TRAINING_DUE",
                title=f"Training due {_days_phrase(days)}: {row.get('training_name', '')}",
                body=f"{row.get('client_name', '')} — Due {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=training",
                entity_type="training_record",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1

    # Overdue — fire once on day the training first becomes overdue (due_date = today - 1).
    # Avoids flooding the bell daily for long-overdue records.
    overdue_target = today - timedelta(days=1)
    result = await db.execute(
        text("""
            SELECT tar.id, tar.training_name, tar.due_date,
                   ta.client_id, c.tenant_id, c.name AS client_name
            FROM training_audit_records tar
            JOIN training_audits ta ON ta.id = tar.audit_id
            JOIN clients c ON c.id = ta.client_id
            WHERE tar.due_date = :target
              AND UPPER(CAST(tar.status AS TEXT)) NOT IN ('COMPLETE', 'COMPLETED')
        """),
        {"target": overdue_target},
    )
    for row in result.mappings():
        was_created = await _create_notification_if_new(
            db,
            notification_type="TRAINING_OVERDUE",
            title=f"Training overdue: {row.get('training_name', '')}",
            body=f"{row.get('client_name', '')} — Was due {row['due_date'].strftime('%b %d, %Y')}",
            link=f"/clients/{row['client_id']}?tab=training",
            entity_type="training_record_overdue",
            entity_id=str(row["id"]),
            tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
        )
        if was_created:
            created += 1

    return created


async def _notify_loan_audits(db: AsyncSession) -> int:
    """Loan audit due dates (post-close 120-day window driven by loan_audits.due_date)."""
    created = 0
    today = date.today()
    for days in LOAN_AUDIT_THRESHOLDS:
        target = today + timedelta(days=days)
        result = await db.execute(
            text("""
                SELECT la.id, la.loan_number, la.due_date, la.cycle_id,
                       lac.client_id, c.tenant_id, c.name AS client_name
                FROM loan_audits la
                JOIN loan_audit_cycles lac ON lac.id = la.cycle_id
                JOIN clients c ON c.id = lac.client_id
                WHERE la.due_date = :target
                  AND UPPER(CAST(la.status AS TEXT)) NOT IN ('COMPLETED', 'COMPLETE')
            """),
            {"target": target},
        )
        for row in result.mappings():
            was_created = await _create_notification_if_new(
                db,
                notification_type="LOAN_AUDIT_DUE",
                title=f"Loan audit due {_days_phrase(days)}: {row.get('loan_number', '')}",
                body=f"{row.get('client_name', '')} — Due {target.strftime('%b %d, %Y')}",
                link=f"/clients/{row['client_id']}?tab=loan-audits",
                entity_type="loan_audit",
                entity_id=f"{row['id']}:{days}",
                tenant_id=str(row["tenant_id"]) if row.get("tenant_id") else None,
            )
            if was_created:
                created += 1
    return created
