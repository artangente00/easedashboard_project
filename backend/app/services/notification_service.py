"""Notification service for Elite RA events.

Creates in-app notifications and sends email for 7 event types:
  1. ASSIGNMENT        — service order assigned to team member
  2. PAYMENT_RECEIVED  — Stripe invoice.paid webhook
  3. FILING_COMPLETED  — service order status → completed
  4. RA_RENEWAL        — renewal within 60 days detected by billing automation
  5. OVERDUE_INVOICE   — billing automation detects overdue
  6. APPROVAL_NEEDED   — service order requires approval
  7. UPCOMING_DEADLINE — daily check finds deadlines within 30 days

All functions are non-blocking: if notification fails, the caller's
action (status change, payment, etc.) still succeeds.
"""
from __future__ import annotations

import json
import logging
import uuid as _uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

log = logging.getLogger(__name__)

# ── Event type constants ────────────────────────────────────────────────────

EVENT_ASSIGNMENT = "ASSIGNMENT"
EVENT_PAYMENT_RECEIVED = "PAYMENT_RECEIVED"
EVENT_FILING_COMPLETED = "FILING_COMPLETED"
EVENT_RA_RENEWAL = "RA_RENEWAL"
EVENT_OVERDUE_INVOICE = "OVERDUE_INVOICE"
EVENT_APPROVAL_NEEDED = "APPROVAL_NEEDED"
EVENT_UPCOMING_DEADLINE = "UPCOMING_DEADLINE"
EVENT_TASK_ASSIGNED = "TASK_ASSIGNED"
EVENT_TASK_COMMENT = "TASK_COMMENT"
EVENT_TASK_MENTION = "TASK_MENTION"
EVENT_PROJECT_COMMENT = "PROJECT_COMMENT"
EVENT_PROJECT_MENTION = "PROJECT_MENTION"
EVENT_TICKET_SLA_BREACH = "TICKET_SLA_BREACH"
EVENT_TICKET_ESCALATED = "TICKET_ESCALATED"

ALL_EVENT_TYPES = [
    EVENT_ASSIGNMENT,
    EVENT_PAYMENT_RECEIVED,
    EVENT_FILING_COMPLETED,
    EVENT_RA_RENEWAL,
    EVENT_OVERDUE_INVOICE,
    EVENT_APPROVAL_NEEDED,
    EVENT_UPCOMING_DEADLINE,
    EVENT_TASK_ASSIGNED,
    EVENT_TASK_COMMENT,
    EVENT_TASK_MENTION,
    EVENT_PROJECT_COMMENT,
    EVENT_PROJECT_MENTION,
    EVENT_TICKET_SLA_BREACH,
    EVENT_TICKET_ESCALATED,
]

DEADLINE_THRESHOLDS = [30, 14, 7, 3, 1]

FROM_ADDRESS = "EASE Compliance <notifications@mail.easecompliance.ai>"


# ── Helpers ─────────────────────────────────────────────────────────────────

def _json_serial(obj: Any) -> str:
    """JSON serializer for types not serializable by default."""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, Decimal):
        return str(obj)
    if isinstance(obj, _uuid.UUID):
        return str(obj)
    raise TypeError(f"Type {type(obj)} not serializable")


async def _check_preference(
    db: AsyncSession, *, user_id: str, event_type: str, channel: str,
    tenant_id: str | None = None,
) -> bool:
    """Check if a user has a specific channel enabled for an event type.

    Defaults to True if no preference row exists (opt-out model).
    """
    col = "email_enabled" if channel == "email" else "in_app_enabled"
    query = f"SELECT {col} FROM user_notification_preferences WHERE user_id = :user_id AND event_type = :event_type"
    params: dict = {"user_id": user_id, "event_type": event_type}
    if tenant_id:
        query += " AND tenant_id = :tenant_id"
        params["tenant_id"] = tenant_id
    query += " LIMIT 1"
    result = await db.execute(text(query), params)
    row = result.fetchone()
    if row is None:
        return True  # opt-out model: enabled by default
    return bool(row[0])


async def _get_tenant_id(db: AsyncSession) -> str:
    """Get the current tenant_id from the PostgreSQL session variable."""
    result = await db.execute(
        text("SELECT current_setting('app.current_tenant_ids', true)")
    )
    return result.scalar() or ""


async def _create_notification(
    db: AsyncSession,
    *,
    user_id: str | None,
    notification_type: str,
    title: str,
    message: str,
    link: str | None = None,
    data: dict | None = None,
    entity_type: str | None = None,
    entity_id: str | None = None,
    dedup_hours: int = 24,
    tenant_id: str | None = None,
) -> str | None:
    """Insert a notification row. Returns notification ID or None if deduplicated."""
    if not tenant_id:
        tenant_id = await _get_tenant_id(db)

    # Deduplication: skip if identical notification exists within window
    if entity_type and entity_id:
        dedup_query = """
            SELECT id FROM notifications
            WHERE entity_type = :entity_type
              AND entity_id = :entity_id
              AND type = :type
              AND created_at > now() - make_interval(hours => :hours)
        """
        dedup_params: dict = {
            "entity_type": entity_type,
            "entity_id": entity_id,
            "type": notification_type,
            "hours": dedup_hours,
        }
        if tenant_id:
            dedup_query += " AND tenant_id = :tenant_id"
            dedup_params["tenant_id"] = tenant_id
        dedup_query += " LIMIT 1"

        existing = await db.execute(text(dedup_query), dedup_params)
        if existing.fetchone():
            return None

    notification_id = str(_uuid.uuid4())
    await db.execute(
        text("""
            INSERT INTO notifications
                (id, tenant_id, user_id, type, title, body, link, data,
                 entity_type, entity_id)
            VALUES
                (:id, :tenant_id, :user_id, :type, :title, :body, :link,
                 CAST(:data AS jsonb), :entity_type, :entity_id)
        """),
        {
            "id": notification_id,
            "tenant_id": tenant_id or None,
            "user_id": user_id,
            "type": notification_type,
            "title": title,
            "body": message,
            "link": link,
            "data": json.dumps(data or {}, default=_json_serial),
            "entity_type": entity_type,
            "entity_id": entity_id,
        },
    )
    return notification_id


async def _send_email_safe(
    to_email: str, subject: str, body_html: str,
) -> None:
    """Send email via Mailgun, swallowing errors so callers aren't blocked."""
    try:
        from app.services.mailgun_service import send_single
        await send_single(
            from_address=FROM_ADDRESS,
            to_email=to_email,
            subject=subject,
            body=body_html,
        )
        log.info("notification_email_sent to=%s subject=%s", to_email, subject)
    except Exception:
        log.exception("notification_email_failed to=%s subject=%s", to_email, subject)


async def _get_admin_user_ids(db: AsyncSession) -> list[dict]:
    """Return list of {id, email} for admin/manager users (is_ease_team=true).

    NOTE: public_users does not have a deleted_at column in prod despite
    what some code assumed — filtering on it here crashed every
    admin-wide notification (payment received, approval needed, SLA
    breach, escalation). Left off intentionally.
    """
    result = await db.execute(
        text("""
            SELECT id::text, email FROM public_users
            WHERE is_ease_team = TRUE
        """),
    )
    return [dict(r._mapping) for r in result.fetchall()]


async def _get_user_email(db: AsyncSession, user_id: str) -> str | None:
    """Fetch email for a single user by ID."""
    result = await db.execute(
        text("SELECT email FROM public_users WHERE id::text = :uid LIMIT 1"),
        {"uid": user_id},
    )
    row = result.fetchone()
    return row[0] if row else None


# ── 1. ASSIGNMENT NOTIFICATION ──────────────────────────────────────────────

async def notify_assignment(
    db: AsyncSession,
    *,
    service_order_id: str,
    assigned_to_user_id: str,
    filing_type: str,
    jurisdiction: str,
    client_name: str,
    due_date: str | None = None,
    priority: str = "normal",
) -> None:
    """Notify a team member they've been assigned a service order."""
    try:
        title = f"New assignment: {filing_type} — {jurisdiction}"
        message = (
            f"You've been assigned: {filing_type} — {jurisdiction} for {client_name}."
        )
        if due_date:
            message += f" Due: {due_date}."
        message += f" Priority: {priority}."

        data = {
            "service_order_id": service_order_id,
            "filing_type": filing_type,
            "jurisdiction": jurisdiction,
            "client_name": client_name,
            "due_date": due_date,
            "priority": priority,
        }

        # In-app notification
        if await _check_preference(db, user_id=assigned_to_user_id,
                                   event_type=EVENT_ASSIGNMENT, channel="in_app"):
            await _create_notification(
                db,
                user_id=assigned_to_user_id,
                notification_type=EVENT_ASSIGNMENT,
                title=title,
                message=message,
                link=f"/elite-ra/orders/{service_order_id}",
                data=data,
                entity_type="service_order_assignment",
                entity_id=service_order_id,
            )

        # Email
        if await _check_preference(db, user_id=assigned_to_user_id,
                                   event_type=EVENT_ASSIGNMENT, channel="email"):
            email = await _get_user_email(db, assigned_to_user_id)
            if email:
                await _send_email_safe(
                    to_email=email,
                    subject=f"[EASE] Assignment: {filing_type} — {jurisdiction} for {client_name}",
                    body_html=_build_assignment_email(
                        filing_type=filing_type,
                        jurisdiction=jurisdiction,
                        client_name=client_name,
                        due_date=due_date,
                        priority=priority,
                    ),
                )

        log.info("notify_assignment order=%s user=%s", service_order_id, assigned_to_user_id)
    except Exception:
        log.exception("notify_assignment failed order=%s", service_order_id)


def _build_assignment_email(
    *, filing_type: str, jurisdiction: str, client_name: str,
    due_date: str | None, priority: str,
) -> str:
    due_line = f"<p><strong>Due:</strong> {due_date}</p>" if due_date else ""
    return f"""
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
        <h2 style="color: #035F9E;">New Assignment</h2>
        <p>You've been assigned a new filing:</p>
        <table style="border-collapse: collapse; width: 100%;">
            <tr><td style="padding: 8px; font-weight: bold;">Filing Type</td>
                <td style="padding: 8px;">{filing_type}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Jurisdiction</td>
                <td style="padding: 8px;">{jurisdiction}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Client</td>
                <td style="padding: 8px;">{client_name}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Priority</td>
                <td style="padding: 8px;">{priority}</td></tr>
        </table>
        {due_line}
        <p style="margin-top: 16px;">
            <a href="https://easecompliance.ai/elite-ra" style="background: #035F9E; color: white;
               padding: 10px 20px; text-decoration: none; border-radius: 4px;">View Assignment</a>
        </p>
    </div>
    """


# ── 2. PAYMENT RECEIVED ────────────────────────────────────────────────────

async def notify_payment_received(
    db: AsyncSession,
    *,
    service_order_id: str,
    client_name: str,
    amount: str,
    filing_type: str,
    jurisdiction: str,
    order_creator_user_id: str | None = None,
) -> None:
    """Notify admins + order creator when Stripe payment is received."""
    try:
        title = f"Payment received: {client_name}"
        message = (
            f"Payment received: {client_name} paid ${amount} for "
            f"{filing_type} — {jurisdiction}. Order moved to Filing Services Queue."
        )
        data = {
            "service_order_id": service_order_id,
            "client_name": client_name,
            "amount": amount,
            "filing_type": filing_type,
            "jurisdiction": jurisdiction,
        }

        # Notify all admins
        admins = await _get_admin_user_ids(db)
        notified_ids: set[str] = set()
        for admin in admins:
            uid = admin["id"]
            if await _check_preference(db, user_id=uid,
                                       event_type=EVENT_PAYMENT_RECEIVED, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=uid,
                    notification_type=EVENT_PAYMENT_RECEIVED,
                    title=title,
                    message=message,
                    link=f"/elite-ra/orders/{service_order_id}",
                    data=data,
                    entity_type="service_order_payment",
                    entity_id=f"{service_order_id}:{uid}",
                )
            notified_ids.add(uid)

        # Notify order creator if not already an admin
        if order_creator_user_id and order_creator_user_id not in notified_ids:
            if await _check_preference(db, user_id=order_creator_user_id,
                                       event_type=EVENT_PAYMENT_RECEIVED, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=order_creator_user_id,
                    notification_type=EVENT_PAYMENT_RECEIVED,
                    title=title,
                    message=message,
                    link=f"/elite-ra/orders/{service_order_id}",
                    data=data,
                    entity_type="service_order_payment",
                    entity_id=f"{service_order_id}:{order_creator_user_id}",
                )

        log.info("notify_payment_received order=%s amount=%s", service_order_id, amount)
    except Exception:
        log.exception("notify_payment_received failed order=%s", service_order_id)


# ── 3. FILING COMPLETED ────────────────────────────────────────────────────

async def notify_filing_completed(
    db: AsyncSession,
    *,
    service_order_id: str,
    filing_type: str,
    jurisdiction: str,
    client_name: str,
    client_id: str | None = None,
    confirmation_number: str | None = None,
    notify_client_email: str | None = None,
) -> None:
    """Notify admins and optionally the client when a filing is completed."""
    try:
        # Admin notification
        admin_title = f"Filing completed: {filing_type} — {jurisdiction}"
        admin_message = f"{filing_type} completed for {client_name} in {jurisdiction}."
        if confirmation_number:
            admin_message += f" Confirmation #: {confirmation_number}."

        data = {
            "service_order_id": service_order_id,
            "filing_type": filing_type,
            "jurisdiction": jurisdiction,
            "client_name": client_name,
            "confirmation_number": confirmation_number,
        }

        admins = await _get_admin_user_ids(db)
        for admin in admins:
            uid = admin["id"]
            if await _check_preference(db, user_id=uid,
                                       event_type=EVENT_FILING_COMPLETED, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=uid,
                    notification_type=EVENT_FILING_COMPLETED,
                    title=admin_title,
                    message=admin_message,
                    link=f"/elite-ra/orders/{service_order_id}",
                    data=data,
                    entity_type="service_order_completed",
                    entity_id=f"{service_order_id}:{uid}",
                )

        # Client email notification
        if notify_client_email:
            conf_line = f" Confirmation #: {confirmation_number}." if confirmation_number else ""
            client_subject = f"[EASE] Filing Completed: {filing_type} in {jurisdiction}"
            client_body = f"""
            <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
                <h2 style="color: #035F9E;">Filing Completed</h2>
                <p>Your {filing_type} in {jurisdiction} has been completed.{conf_line}</p>
                <p>If you have questions, please contact your EASE compliance advisor.</p>
            </div>
            """
            await _send_email_safe(
                to_email=notify_client_email,
                subject=client_subject,
                body_html=client_body,
            )

        log.info("notify_filing_completed order=%s", service_order_id)
    except Exception:
        log.exception("notify_filing_completed failed order=%s", service_order_id)


# ── 4. RA RENEWAL APPROACHING ──────────────────────────────────────────────

async def notify_ra_renewal_approaching(
    db: AsyncSession,
    *,
    client_name: str,
    jurisdiction: str,
    renewal_date: str,
    client_id: str | None = None,
    service_order_id: str | None = None,
) -> None:
    """Notify admins when an RA renewal is within 60 days."""
    try:
        title = f"RA renewal approaching: {client_name} — {jurisdiction}"
        message = (
            f"RA renewal approaching: {client_name} in {jurisdiction}. "
            f"Renewal date: {renewal_date}. Auto-billing scheduled."
        )
        data = {
            "client_name": client_name,
            "jurisdiction": jurisdiction,
            "renewal_date": renewal_date,
            "client_id": client_id,
        }

        entity_id = f"{client_id or client_name}:{jurisdiction}"
        admins = await _get_admin_user_ids(db)
        for admin in admins:
            uid = admin["id"]
            if await _check_preference(db, user_id=uid,
                                       event_type=EVENT_RA_RENEWAL, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=uid,
                    notification_type=EVENT_RA_RENEWAL,
                    title=title,
                    message=message,
                    link=f"/clients/{client_id}?tab=ra" if client_id else "/elite-ra",
                    data=data,
                    entity_type="ra_renewal",
                    entity_id=f"{entity_id}:{uid}",
                )

        log.info("notify_ra_renewal client=%s jurisdiction=%s", client_name, jurisdiction)
    except Exception:
        log.exception("notify_ra_renewal failed client=%s", client_name)


# ── 5. OVERDUE INVOICE ─────────────────────────────────────────────────────

async def notify_overdue_invoice(
    db: AsyncSession,
    *,
    service_order_id: str,
    client_name: str,
    filing_type: str,
    jurisdiction: str,
    total: str,
    invoice_sent_date: str,
) -> None:
    """Notify admins about an overdue invoice (in-app + email)."""
    try:
        title = f"Overdue invoice: {client_name} — {filing_type}"
        message = (
            f"Overdue invoice: {client_name} — {filing_type} in {jurisdiction}. "
            f"Amount: ${total}. Invoice sent: {invoice_sent_date}."
        )
        data = {
            "service_order_id": service_order_id,
            "client_name": client_name,
            "filing_type": filing_type,
            "jurisdiction": jurisdiction,
            "total": total,
            "invoice_sent_date": invoice_sent_date,
        }

        admins = await _get_admin_user_ids(db)
        for admin in admins:
            uid = admin["id"]
            # In-app
            if await _check_preference(db, user_id=uid,
                                       event_type=EVENT_OVERDUE_INVOICE, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=uid,
                    notification_type=EVENT_OVERDUE_INVOICE,
                    title=title,
                    message=message,
                    link=f"/elite-ra/orders/{service_order_id}",
                    data=data,
                    entity_type="overdue_invoice",
                    entity_id=f"{service_order_id}:{uid}",
                )
            # Email
            if await _check_preference(db, user_id=uid,
                                       event_type=EVENT_OVERDUE_INVOICE, channel="email"):
                email = admin.get("email")
                if email:
                    await _send_email_safe(
                        to_email=email,
                        subject=f"[EASE] Overdue Invoice: {client_name} — {filing_type}",
                        body_html=f"""
                        <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
                            <h2 style="color: #c0392b;">Overdue Invoice</h2>
                            <p><strong>Client:</strong> {client_name}</p>
                            <p><strong>Filing:</strong> {filing_type} — {jurisdiction}</p>
                            <p><strong>Amount:</strong> ${total}</p>
                            <p><strong>Invoice sent:</strong> {invoice_sent_date}</p>
                            <p style="margin-top: 16px;">
                                <a href="https://easecompliance.ai/elite-ra"
                                   style="background: #035F9E; color: white;
                                   padding: 10px 20px; text-decoration: none;
                                   border-radius: 4px;">View in Dashboard</a>
                            </p>
                        </div>
                        """,
                    )

        log.info("notify_overdue_invoice order=%s", service_order_id)
    except Exception:
        log.exception("notify_overdue_invoice failed order=%s", service_order_id)


# ── 6. APPROVAL NEEDED ─────────────────────────────────────────────────────

async def notify_approval_needed(
    db: AsyncSession,
    *,
    service_order_id: str,
    filing_type: str,
    client_name: str,
    reason: str,
    total: str,
    jurisdiction: str | None = None,
) -> None:
    """Notify managers/directors when a service order requires approval."""
    try:
        title = f"Approval needed: {filing_type} for {client_name}"
        message = (
            f"Approval needed: {filing_type} for {client_name}. "
            f"Reason: {reason}. Amount: ${total}."
        )
        data = {
            "service_order_id": service_order_id,
            "filing_type": filing_type,
            "client_name": client_name,
            "reason": reason,
            "total": total,
            "jurisdiction": jurisdiction,
        }

        # Get users with manager/director roles
        result = await db.execute(
            text("""
                SELECT id::text, email FROM public_users
                WHERE role IN ('manager', 'director', 'admin')
                  AND is_ease_team = TRUE
                  AND deleted_at IS NULL
            """),
        )
        approvers = [dict(r._mapping) for r in result.fetchall()]

        for approver in approvers:
            uid = approver["id"]
            if await _check_preference(db, user_id=uid,
                                       event_type=EVENT_APPROVAL_NEEDED, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=uid,
                    notification_type=EVENT_APPROVAL_NEEDED,
                    title=title,
                    message=message,
                    link=f"/elite-ra/orders/{service_order_id}",
                    data=data,
                    entity_type="service_order_approval",
                    entity_id=f"{service_order_id}:{uid}",
                )

        log.info("notify_approval_needed order=%s approvers=%d", service_order_id, len(approvers))
    except Exception:
        log.exception("notify_approval_needed failed order=%s", service_order_id)


# ── 7. UPCOMING DEADLINE ───────────────────────────────────────────────────

async def notify_upcoming_deadlines(db: AsyncSession) -> int:
    """Daily check: find service orders with deadlines within 30 days.

    Called by the nightly scheduler. Returns count of notifications created.
    """
    created = 0
    today = date.today()

    try:
        for days in DEADLINE_THRESHOLDS:
            target = today + timedelta(days=days)
            result = await db.execute(
                text("""
                    SELECT so.id::text AS order_id,
                           so.filing_type,
                           COALESCE(so.jurisdiction_name, so.jurisdiction_code) AS jurisdiction,
                           so.due_date,
                           so.assigned_to::text AS assigned_to,
                           so.priority,
                           c.name AS client_name
                    FROM service_orders so
                    LEFT JOIN clients c ON c.id = so.client_id
                    WHERE so.due_date = :target
                      AND so.status NOT IN ('completed', 'cancelled')
                      AND so.deleted_at IS NULL
                """),
                {"target": target},
            )
            rows = list(result.mappings())

            for row in rows:
                user_id = row.get("assigned_to")
                # If unassigned, notify admins
                if not user_id:
                    admins = await _get_admin_user_ids(db)
                    for admin in admins:
                        uid = admin["id"]
                        if await _check_preference(
                            db, user_id=uid,
                            event_type=EVENT_UPCOMING_DEADLINE, channel="in_app",
                        ):
                            notif_id = await _create_notification(
                                db,
                                user_id=uid,
                                notification_type=EVENT_UPCOMING_DEADLINE,
                                title=f"Deadline in {days} day{'s' if days != 1 else ''}: {row['filing_type']} — {row['jurisdiction']}",
                                message=(
                                    f"Deadline approaching: {row['filing_type']} — {row['jurisdiction']} "
                                    f"for {row.get('client_name', 'Unknown')}. "
                                    f"Due: {target.strftime('%b %d, %Y')} ({days} days). Unassigned."
                                ),
                                link=f"/elite-ra/orders/{row['order_id']}",
                                data={
                                    "service_order_id": row["order_id"],
                                    "filing_type": row["filing_type"],
                                    "jurisdiction": row["jurisdiction"],
                                    "client_name": row.get("client_name"),
                                    "due_date": str(target),
                                    "days_until_due": days,
                                },
                                entity_type="upcoming_deadline",
                                entity_id=f"{row['order_id']}:{days}:{uid}",
                            )
                            if notif_id:
                                created += 1
                else:
                    if await _check_preference(
                        db, user_id=user_id,
                        event_type=EVENT_UPCOMING_DEADLINE, channel="in_app",
                    ):
                        notif_id = await _create_notification(
                            db,
                            user_id=user_id,
                            notification_type=EVENT_UPCOMING_DEADLINE,
                            title=f"Deadline in {days} day{'s' if days != 1 else ''}: {row['filing_type']} — {row['jurisdiction']}",
                            message=(
                                f"Deadline approaching: {row['filing_type']} — {row['jurisdiction']} "
                                f"for {row.get('client_name', 'Unknown')}. "
                                f"Due: {target.strftime('%b %d, %Y')} ({days} days)."
                            ),
                            link=f"/elite-ra/orders/{row['order_id']}",
                            data={
                                "service_order_id": row["order_id"],
                                "filing_type": row["filing_type"],
                                "jurisdiction": row["jurisdiction"],
                                "client_name": row.get("client_name"),
                                "due_date": str(target),
                                "days_until_due": days,
                            },
                            entity_type="upcoming_deadline",
                            entity_id=f"{row['order_id']}:{days}",
                        )
                        if notif_id:
                            created += 1

        log.info("notify_upcoming_deadlines: created %d notifications", created)
    except Exception:
        log.exception("notify_upcoming_deadlines failed")

    return created


# ── 8. TASK ASSIGNED ────────────────────────────────────────────────────────

async def notify_task_assigned(
    db: AsyncSession,
    *,
    task_id: str,
    task_title: str,
    assignee_user_id: str,
    assigning_user_id: str | None,
    client_name: str | None = None,
    due_date: str | None = None,
) -> None:
    """Notify a user they've been assigned a task. In-app + email."""
    try:
        if not assignee_user_id:
            return
        if assigning_user_id and assigning_user_id == assignee_user_id:
            return  # Don't notify self-assignment

        title = f"Task assigned: {task_title}"
        message_parts = [f"You've been assigned: {task_title}"]
        if client_name:
            message_parts.append(f"Client: {client_name}")
        if due_date:
            message_parts.append(f"Due: {due_date}")
        message = ". ".join(message_parts) + "."

        link = f"/tasks/{task_id}"
        data = {
            "task_id": task_id,
            "task_title": task_title,
            "client_name": client_name,
            "due_date": due_date,
        }

        if await _check_preference(db, user_id=assignee_user_id,
                                   event_type=EVENT_TASK_ASSIGNED, channel="in_app"):
            await _create_notification(
                db,
                user_id=assignee_user_id,
                notification_type=EVENT_TASK_ASSIGNED,
                title=title,
                message=message,
                link=link,
                data=data,
                entity_type="task_assignment",
                entity_id=task_id,
            )

        if await _check_preference(db, user_id=assignee_user_id,
                                   event_type=EVENT_TASK_ASSIGNED, channel="email"):
            email = await _get_user_email(db, assignee_user_id)
            if email:
                due_line = f"<p><strong>Due:</strong> {due_date}</p>" if due_date else ""
                client_line = f"<p><strong>Client:</strong> {client_name}</p>" if client_name else ""
                body_html = f"""
                <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
                    <h2 style="color: #035F9E;">New Task Assignment</h2>
                    <p>You've been assigned a new task:</p>
                    <p style="font-size: 16px; font-weight: 600;">{task_title}</p>
                    {client_line}
                    {due_line}
                    <p style="margin-top: 16px;">
                        <a href="https://easecompliance.ai/tasks/{task_id}" style="background: #035F9E; color: white;
                           padding: 10px 20px; text-decoration: none; border-radius: 4px;">View Task</a>
                    </p>
                </div>
                """
                await _send_email_safe(
                    to_email=email,
                    subject=f"[EASE] Task assigned: {task_title}",
                    body_html=body_html,
                )

        log.info("notify_task_assigned task=%s user=%s", task_id, assignee_user_id)
    except Exception:
        log.exception("notify_task_assigned failed task=%s", task_id)


# ── 9. TASK COMMENT + MENTIONS ──────────────────────────────────────────────

async def notify_task_comment(
    db: AsyncSession,
    *,
    task_id: str,
    task_title: str,
    comment_content: str,
    author_id: str,
    author_name: str | None,
    mentions: list[str] | None = None,
    task_assignee_id: str | None = None,
    client_name: str | None = None,
) -> None:
    """Notify on a new task comment.

    - Assignee (if not the author) receives a TASK_COMMENT notification.
    - Each mentioned user (if not the author, and not already notified as assignee)
      receives a TASK_MENTION notification.
    Both channels (in-app + email) fire per user preference.
    """
    try:
        mentions = mentions or []
        notified: set[str] = set()
        snippet = (comment_content or "").strip()
        if len(snippet) > 200:
            snippet = snippet[:200].rstrip() + "…"
        author_display = author_name or "Someone"
        link = f"/tasks/{task_id}"
        client_line = f"<p><strong>Client:</strong> {client_name}</p>" if client_name else ""

        # 1) Assignee (if not author)
        if task_assignee_id and task_assignee_id != author_id:
            title = f"New comment on: {task_title}"
            message = f"{author_display} commented: {snippet}"
            if await _check_preference(db, user_id=task_assignee_id,
                                       event_type=EVENT_TASK_COMMENT, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=task_assignee_id,
                    notification_type=EVENT_TASK_COMMENT,
                    title=title,
                    message=message,
                    link=link,
                    data={"task_id": task_id, "task_title": task_title,
                          "author_id": author_id, "author_name": author_name},
                    entity_type="task_comment",
                    entity_id=task_id,
                    dedup_hours=1,  # allow multiple comment notifications per day
                )
            if await _check_preference(db, user_id=task_assignee_id,
                                       event_type=EVENT_TASK_COMMENT, channel="email"):
                email = await _get_user_email(db, task_assignee_id)
                if email:
                    body_html = f"""
                    <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
                        <h2 style="color: #035F9E;">New comment on your task</h2>
                        <p><strong>{author_display}</strong> commented on:</p>
                        <p style="font-size: 16px; font-weight: 600;">{task_title}</p>
                        {client_line}
                        <blockquote style="border-left: 3px solid #035F9E; padding-left: 12px;
                            color: #374151; margin: 12px 0;">{snippet}</blockquote>
                        <p style="margin-top: 16px;">
                            <a href="https://easecompliance.ai/tasks/{task_id}" style="background: #035F9E;
                               color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">View Task</a>
                        </p>
                    </div>
                    """
                    await _send_email_safe(
                        to_email=email,
                        subject=f"[EASE] New comment on: {task_title}",
                        body_html=body_html,
                    )
            notified.add(task_assignee_id)

        # 2) Mentions (if not author, not already notified)
        for mentioned_id in mentions:
            if not mentioned_id or mentioned_id == author_id or mentioned_id in notified:
                continue
            title = f"{author_display} mentioned you: {task_title}"
            message = f"{author_display} mentioned you in a comment: {snippet}"
            if await _check_preference(db, user_id=mentioned_id,
                                       event_type=EVENT_TASK_MENTION, channel="in_app"):
                await _create_notification(
                    db,
                    user_id=mentioned_id,
                    notification_type=EVENT_TASK_MENTION,
                    title=title,
                    message=message,
                    link=link,
                    data={"task_id": task_id, "task_title": task_title,
                          "author_id": author_id, "author_name": author_name},
                    entity_type="task_mention",
                    entity_id=f"{task_id}:{mentioned_id}",
                    dedup_hours=1,
                )
            if await _check_preference(db, user_id=mentioned_id,
                                       event_type=EVENT_TASK_MENTION, channel="email"):
                email = await _get_user_email(db, mentioned_id)
                if email:
                    body_html = f"""
                    <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
                        <h2 style="color: #035F9E;">You were mentioned</h2>
                        <p><strong>{author_display}</strong> mentioned you in a comment on:</p>
                        <p style="font-size: 16px; font-weight: 600;">{task_title}</p>
                        {client_line}
                        <blockquote style="border-left: 3px solid #035F9E; padding-left: 12px;
                            color: #374151; margin: 12px 0;">{snippet}</blockquote>
                        <p style="margin-top: 16px;">
                            <a href="https://easecompliance.ai/tasks/{task_id}" style="background: #035F9E;
                               color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">View Task</a>
                        </p>
                    </div>
                    """
                    await _send_email_safe(
                        to_email=email,
                        subject=f"[EASE] {author_display} mentioned you on: {task_title}",
                        body_html=body_html,
                    )
            notified.add(mentioned_id)

        log.info("notify_task_comment task=%s notified=%d", task_id, len(notified))
    except Exception:
        log.exception("notify_task_comment failed task=%s", task_id)


# ── 10. PROJECT COMMENT + MENTIONS ──────────────────────────────────────────

async def notify_project_comment(
    db: AsyncSession,
    *,
    project_id: str,
    project_name: str,
    comment_body: str,
    author_id: str,
    author_name: str | None,
    owner_id: str | None = None,
    member_ids: list[str] | None = None,
    mentions: list[str] | None = None,
    client_name: str | None = None,
) -> None:
    """Notify on a new project comment.

    - Project owner and all non-author members receive PROJECT_COMMENT (in-app
      only — avoids email-spamming large project teams for every comment).
    - Each @-mentioned user (not the author, not already notified as the owner
      or a member) receives PROJECT_MENTION in-app + email.
    """
    try:
        member_ids = member_ids or []
        mentions = mentions or []
        notified: set[str] = set()
        snippet = (comment_body or "").strip()
        if len(snippet) > 200:
            snippet = snippet[:200].rstrip() + "…"
        author_display = author_name or "Someone"
        link = f"/projects/{project_id}"
        client_line = f"<p><strong>Client:</strong> {client_name}</p>" if client_name else ""

        # 1) Owner + members (in-app only, no email to avoid team-scale spam)
        targets: list[str] = []
        if owner_id and owner_id != author_id:
            targets.append(owner_id)
        for m in member_ids:
            if m and m != author_id and m not in targets:
                targets.append(m)

        for uid in targets:
            if uid in notified:
                continue
            if await _check_preference(
                db, user_id=uid, event_type=EVENT_PROJECT_COMMENT, channel="in_app"
            ):
                await _create_notification(
                    db,
                    user_id=uid,
                    notification_type=EVENT_PROJECT_COMMENT,
                    title=f"New comment on project: {project_name}",
                    message=f"{author_display} commented: {snippet}",
                    link=link,
                    data={
                        "project_id": project_id,
                        "project_name": project_name,
                        "author_id": author_id,
                        "author_name": author_name,
                    },
                    entity_type="project_comment",
                    entity_id=f"{project_id}:{uid}",
                    dedup_hours=1,
                )
            notified.add(uid)

        # 2) Mentions — in-app + email
        for mentioned_id in mentions:
            if not mentioned_id or mentioned_id == author_id or mentioned_id in notified:
                continue
            title = f"{author_display} mentioned you on: {project_name}"
            message = f"{author_display} mentioned you in a project comment: {snippet}"
            if await _check_preference(
                db, user_id=mentioned_id, event_type=EVENT_PROJECT_MENTION, channel="in_app"
            ):
                await _create_notification(
                    db,
                    user_id=mentioned_id,
                    notification_type=EVENT_PROJECT_MENTION,
                    title=title,
                    message=message,
                    link=link,
                    data={
                        "project_id": project_id,
                        "project_name": project_name,
                        "author_id": author_id,
                        "author_name": author_name,
                    },
                    entity_type="project_mention",
                    entity_id=f"{project_id}:{mentioned_id}",
                    dedup_hours=1,
                )
            if await _check_preference(
                db, user_id=mentioned_id, event_type=EVENT_PROJECT_MENTION, channel="email"
            ):
                email = await _get_user_email(db, mentioned_id)
                if email:
                    body_html = f"""
                    <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 600px;">
                        <h2 style="color: #035F9E;">You were mentioned</h2>
                        <p><strong>{author_display}</strong> mentioned you in a comment on project:</p>
                        <p style="font-size: 16px; font-weight: 600;">{project_name}</p>
                        {client_line}
                        <blockquote style="border-left: 3px solid #035F9E; padding-left: 12px;
                            color: #374151; margin: 12px 0;">{snippet}</blockquote>
                        <p style="margin-top: 16px;">
                            <a href="https://easecompliance.ai/projects/{project_id}" style="background: #035F9E;
                               color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">View Project</a>
                        </p>
                    </div>
                    """
                    await _send_email_safe(
                        to_email=email,
                        subject=f"[EASE] {author_display} mentioned you on: {project_name}",
                        body_html=body_html,
                    )
            notified.add(mentioned_id)

        log.info("notify_project_comment project=%s notified=%d", project_id, len(notified))
    except Exception:
        log.exception("notify_project_comment failed project=%s", project_id)


# ── TICKET SLA BREACH ───────────────────────────────────────────────────────

async def check_ticket_sla_breaches(db: AsyncSession) -> int:
    """Find tickets that have crossed their SLA and haven't been notified yet.

    In-app only. Dedup by (entity_type, entity_id, type) within 24h window is
    handled by _create_notification, so safe to call on every inbox load.

    Returns the number of notifications created.
    """
    try:
        result = await db.execute(
            text("""
                SELECT t.id::text AS id,
                       t.title,
                       t.assigned_to::text AS assigned_to,
                       t.client_id::text AS client_id,
                       t.sla_due_at,
                       c.name AS client_name
                FROM support_tickets t
                LEFT JOIN clients c ON c.id = t.client_id
                WHERE t.deleted_at IS NULL
                  AND t.sla_paused_at IS NULL
                  AND t.sla_due_at IS NOT NULL
                  AND t.sla_due_at < now()
                  AND LOWER(t.status) NOT IN ('closed', 'resolved')
            """)
        )
        breached = [dict(r._mapping) for r in result.fetchall()]
        if not breached:
            return 0

        admin_ids: list[str] | None = None
        created = 0
        for ticket in breached:
            assignee = ticket.get("assigned_to")
            recipients: list[str] = []
            if assignee:
                recipients = [assignee]
            else:
                if admin_ids is None:
                    admins = await _get_admin_user_ids(db)
                    admin_ids = [a["id"] for a in admins]
                recipients = admin_ids

            title = f"SLA breached: {ticket.get('title') or 'Untitled ticket'}"
            client_name = ticket.get("client_name") or "Unknown client"
            message = f"Ticket for {client_name} has passed its SLA deadline."
            link = f"/support-center?ticket={ticket['id']}"
            data = {
                "ticket_id": ticket["id"],
                "client_id": ticket.get("client_id"),
                "sla_due_at": ticket.get("sla_due_at"),
            }

            for user_id in recipients:
                if not user_id:
                    continue
                if not await _check_preference(
                    db, user_id=user_id,
                    event_type=EVENT_TICKET_SLA_BREACH, channel="in_app",
                ):
                    continue
                nid = await _create_notification(
                    db,
                    user_id=user_id,
                    notification_type=EVENT_TICKET_SLA_BREACH,
                    title=title,
                    message=message,
                    link=link,
                    data=data,
                    entity_type="support_ticket_sla_breach",
                    entity_id=ticket["id"],
                    dedup_hours=24,
                )
                if nid:
                    created += 1

        if created:
            await db.commit()
            log.info("check_ticket_sla_breaches created=%d breached_tickets=%d",
                     created, len(breached))
        return created
    except Exception:
        log.exception("check_ticket_sla_breaches failed")
        return 0
