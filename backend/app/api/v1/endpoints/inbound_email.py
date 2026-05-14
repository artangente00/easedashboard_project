"""Inbound email webhook — receives emails from Mailgun Routes and creates support tickets.

Each inbox (licensing@easeca.com, billing@easeca.com, etc.) forwards to
mail.easeca.com via a Mailgun Route that POSTs here.

Also provides inbox-stats and global ticket listing endpoints for the
EASE support center multi-inbox UI.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import math
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_team
from app.schemas.common import paginated_response
from app.services.notification_service import check_ticket_sla_breaches

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/tickets", tags=["tickets"])

# ── Inbox → ticket category + SLA mapping ────────────────────────────────────

INBOX_MAP = {
    "support":    {"category": "general",         "priority": "medium", "sla_hours": 24,  "label": "General Support",        "from_name": "EASE Support",        "from_addr": "support@easecompliance.ai"},
    "licensing":  {"category": "licensing",        "priority": "medium", "sla_hours": 24,  "label": "Licensing",              "from_name": "EASE Licensing",      "from_addr": "licensing@easecompliance.ai"},
    "filings":    {"category": "filings",          "priority": "medium", "sla_hours": 24,  "label": "Filings",                "from_name": "EASE Filings",        "from_addr": "filings@easecompliance.ai"},
    "exams":      {"category": "examinations",     "priority": "high",   "sla_hours": 4,   "label": "Regulatory Examination", "from_name": "EASE Exam Desk",      "from_addr": "exams@easecompliance.ai"},
    "complaints": {"category": "complaints",       "priority": "high",   "sla_hours": 4,   "label": "Consumer Complaint",     "from_name": "EASE Complaint Desk", "from_addr": "complaints@easecompliance.ai"},
    "training":   {"category": "training",         "priority": "low",    "sla_hours": 48,  "label": "Training",               "from_name": "EASE Training",       "from_addr": "training@easecompliance.ai"},
    "auditdesk":  {"category": "loan_audits",      "priority": "medium", "sla_hours": 24,  "label": "Loan Audit",             "from_name": "EASE Audit Desk",     "from_addr": "auditdesk@easecompliance.ai"},
    "billing":    {"category": "billing",          "priority": "medium", "sla_hours": 48,  "label": "Billing",                "from_name": "EASE Billing",        "from_addr": "billing@easecompliance.ai"},
    "marketing":  {"category": "marketing_review", "priority": "low",    "sla_hours": 48,  "label": "Marketing Review",       "from_name": "EASE Marketing",      "from_addr": "marketing@easecompliance.ai"},
    "onboarding": {"category": "onboarding",       "priority": "medium", "sla_hours": 24,  "label": "Onboarding",             "from_name": "EASE Onboarding",     "from_addr": "onboarding@easecompliance.ai"},
}

ACK_TEMPLATE = """Hi {sender_name},

Thank you for contacting EASE Compliance Advisors. We've received your message and created a support ticket.

Ticket Reference: #{ticket_id_short}
Category: {label}
Submitted: {created_at}

Our team will respond within {sla_hours} hours.

If this is urgent, please reply to this email or call us at (877) 780-EASE.

— EASE Compliance Team
3062 E Walton Blvd, Auburn Hills, MI 48326
"""


SELECT_COLS = (
    "id, client_id, title, title AS subject, description, status, priority, category, "
    "assigned_to, assigned_to AS owner_user_id, source, sender_email, sender_name, "
    "inbox_address, sla_hours, sla_due_at, sla_paused_at, "
    "created_at, updated_at"
)

# Case-insensitive set of statuses that pause the SLA clock.
SLA_PAUSE_STATUSES = {"pending_client", "waiting_on_client"}


def _is_paused_status(status_value: Optional[str]) -> bool:
    return bool(status_value) and status_value.lower() in SLA_PAUSE_STATUSES


# ── Inbox stats + global ticket list (authenticated, EASE team only) ─────────


@router.get("/inbox-stats")
async def get_inbox_stats(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Per-inbox ticket counts for the support center sidebar."""
    # Opportunistic SLA breach check — runs when EASE team loads the support
    # center. _create_notification dedupes on (entity, type) within 24h so
    # we don't spam. Safe to await: in-app only, wrapped in try/except.
    await check_ticket_sla_breaches(db)

    result = await db.execute(text("""
        SELECT
            LOWER(SPLIT_PART(inbox_address, '@', 1)) AS inbox_key,
            COUNT(*) AS total,
            COUNT(*) FILTER (WHERE status = 'open') AS open,
            COUNT(*) FILTER (WHERE status = 'open' AND assigned_to IS NULL) AS unread,
            COUNT(*) FILTER (WHERE priority IN ('high','critical')) AS high_priority,
            COUNT(*) FILTER (WHERE sla_due_at < NOW()
                             AND sla_paused_at IS NULL
                             AND status NOT IN ('closed','resolved')) AS sla_breached
        FROM support_tickets
        WHERE deleted_at IS NULL AND inbox_address IS NOT NULL
        GROUP BY LOWER(SPLIT_PART(inbox_address, '@', 1))
    """))
    rows = {r["inbox_key"]: dict(r) for r in result.mappings().all()}

    inboxes = []
    for key, cfg in INBOX_MAP.items():
        counts = rows.get(key, {})
        inboxes.append({
            "inbox_key": key,
            "label": cfg["label"],
            "from_addr": cfg["from_addr"],
            "total": counts.get("total", 0),
            "open": counts.get("open", 0),
            "unread": counts.get("unread", 0),
            "high_priority": counts.get("high_priority", 0),
            "sla_breached": counts.get("sla_breached", 0),
        })

    # Aggregates for special sidebar items + per-user unread count.
    internal_uid = await resolve_internal_user_id(db, current_user)
    agg = await db.execute(
        text("""
            SELECT
                COUNT(*) AS total,
                COUNT(*) FILTER (WHERE t.status = 'open') AS open,
                COUNT(*) FILTER (
                    WHERE v.last_viewed_at IS NULL OR v.last_viewed_at < t.updated_at
                ) AS unread,
                COUNT(*) FILTER (WHERE t.client_id IS NULL) AS unassigned,
                COUNT(*) FILTER (WHERE t.priority IN ('high','critical')) AS high_priority,
                COUNT(*) FILTER (
                    WHERE t.sla_due_at < NOW() AND t.sla_paused_at IS NULL
                      AND t.status NOT IN ('closed','resolved')
                ) AS sla_breached
            FROM support_tickets t
            LEFT JOIN ticket_views v
                ON v.ticket_id = t.id AND v.user_id = CAST(:viewer_id AS uuid)
            WHERE t.deleted_at IS NULL
        """),
        {"viewer_id": internal_uid},
    )
    totals = dict(agg.mappings().first())

    return {"inboxes": inboxes, "totals": totals}


@router.get("")
async def list_all_tickets(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = None,
    category: Optional[str] = None,
    inbox_key: Optional[str] = None,
    unassigned: Optional[bool] = None,
    high_priority_only: Optional[bool] = None,
    sla_breached_only: Optional[bool] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Global ticket list for EASE team with inbox / special filters."""
    # All conditions reference the `t` alias so they compose cleanly with
    # the ticket_views LEFT JOIN below.
    conditions: list[str] = ["t.deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if inbox_key:
        conditions.append("LOWER(SPLIT_PART(t.inbox_address, '@', 1)) = :inbox_key")
        params["inbox_key"] = inbox_key.lower()

    def _append_in_clause(col: str, raw: str, prefix: str) -> None:
        vals = [v.strip() for v in raw.split(",") if v.strip()]
        if len(vals) == 1:
            conditions.append(f"t.{col} = :{prefix}")
            params[prefix] = vals[0]
        elif len(vals) > 1:
            placeholders = ", ".join(f":{prefix}_{i}" for i in range(len(vals)))
            conditions.append(f"t.{col} IN ({placeholders})")
            for i, v in enumerate(vals):
                params[f"{prefix}_{i}"] = v

    if status_filter:
        _append_in_clause("status", status_filter, "status")

    if priority:
        _append_in_clause("priority", priority, "priority")

    if category:
        _append_in_clause("category", category, "category")

    if unassigned:
        conditions.append("t.client_id IS NULL")

    if high_priority_only:
        conditions.append("t.priority IN ('high', 'critical')")

    if sla_breached_only:
        conditions.append(
            "t.sla_due_at < NOW() AND t.sla_paused_at IS NULL "
            "AND t.status NOT IN ('closed', 'resolved')"
        )

    if search:
        conditions.append(
            "(t.title ILIKE :search OR t.description ILIKE :search OR t.sender_email ILIKE :search)"
        )
        params["search"] = f"%{search}%"

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM support_tickets t WHERE {where}"),  # noqa: S608
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    # Left-join ticket_views for the current user so each row carries
    # is_unread. Unread = no view row OR the ticket was updated after
    # the user last viewed it (Outlook semantics).
    internal_uid = await resolve_internal_user_id(db, current_user)
    params["viewer_id"] = internal_uid

    rows = await db.execute(
        text(
            f"""
            SELECT
                t.id, t.client_id, t.title, t.title AS subject, t.description,
                t.status, t.priority, t.category,
                t.assigned_to, t.assigned_to AS owner_user_id,
                t.source, t.sender_email, t.sender_name, t.inbox_address,
                t.sla_hours, t.sla_due_at, t.sla_paused_at,
                t.created_at, t.updated_at,
                (v.last_viewed_at IS NULL OR v.last_viewed_at < t.updated_at) AS is_unread
            FROM support_tickets t
            LEFT JOIN ticket_views v
                ON v.ticket_id = t.id AND v.user_id = CAST(:viewer_id AS uuid)
            WHERE {where}
            ORDER BY t.created_at DESC
            LIMIT :limit OFFSET :offset
            """  # noqa: S608
        ),
        params,
    )

    return {
        "items": [dict(r._mapping) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


async def _verify_mailgun_signature(token: str, timestamp: str, signature: str) -> bool:
    """Verify Mailgun webhook HMAC-SHA256 signature."""
    try:
        from app.core.secrets import get_secret
        key = get_secret("ease-dashboard/mailgun", "webhook_signing_key", env_var="MAILGUN_WEBHOOK_KEY")
        if not key:
            # Fallback to api_key field
            key = get_secret("ease-dashboard/mailgun", "api_key")
        if not key:
            logger.warning("Mailgun signing key not configured")
            return False
        digest = hmac.new(key.encode(), f"{timestamp}{token}".encode(), hashlib.sha256).hexdigest()
        return hmac.compare_digest(digest, signature)
    except Exception as exc:
        logger.warning("Mailgun signature verification failed: %s", exc)
        return False


def _extract_inbox(recipient: str) -> Optional[str]:
    """Extract the inbox prefix from recipient address, e.g. 'licensing@mail.easeca.com' → 'licensing'."""
    if not recipient:
        return None
    local = recipient.split("@")[0].lower().strip()
    return local if local in INBOX_MAP else "support"


def _parse_sender(from_header: str) -> tuple[str, str]:
    """Parse 'First Last <email@domain.com>' → (name, email)."""
    from_header = from_header.strip()
    if "<" in from_header and ">" in from_header:
        name = from_header.split("<")[0].strip().strip('"')
        email = from_header.split("<")[1].split(">")[0].strip()
    else:
        name = from_header.split("@")[0].replace(".", " ").title()
        email = from_header
    return name, email


@router.post("/inbound-email")
async def inbound_email_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Receive inbound email from Mailgun Route, create support ticket."""

    # Parse multipart/form-data from Mailgun
    try:
        form = await request.form()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid form data")

    # Verify Mailgun signature
    token     = form.get("token", "")
    timestamp = form.get("timestamp", "")
    signature = form.get("signature", "")
    if token and signature:  # Only verify if fields present (skip in dev/test)
        valid = await _verify_mailgun_signature(str(token), str(timestamp), str(signature))
        if not valid:
            raise HTTPException(status_code=403, detail="Invalid Mailgun signature")

    # Extract fields
    recipient   = str(form.get("recipient", "") or form.get("To", ""))
    from_header = str(form.get("from", "") or form.get("From", ""))
    subject     = str(form.get("subject", "") or form.get("Subject", "No Subject"))
    body_text   = str(form.get("body-plain", "") or form.get("stripped-text", ""))
    reply_to    = str(form.get("Reply-To", from_header))
    message_id  = str(form.get("Message-Id", "") or form.get("message-id", ""))

    inbox_key   = _extract_inbox(recipient)
    inbox_cfg   = INBOX_MAP.get(inbox_key or "support", INBOX_MAP["support"])
    sender_name, sender_email = _parse_sender(from_header)
    in_reply_to = str(form.get("In-Reply-To", "") or form.get("in-reply-to", "")).strip()
    references  = str(form.get("References", "") or form.get("references", "")).strip()

    logger.info("Inbound email: inbox=%s from=%s subject=%s", inbox_key, sender_email, subject)

    # Check if this is a reply to an existing ticket thread
    await db.execute(text("SELECT set_config('app.is_ease_team', 'true', true)"))
    parent_ticket_id: Optional[str] = None
    if in_reply_to or references:
        search_ids = [mid.strip("<>") for mid in (in_reply_to + " " + references).split() if mid]
        for mid in search_ids[:5]:
            # Stored mailgun_message_id may have surrounding `<...>` (raw header
            # value) or be already stripped — match either shape.
            result_thread = await db.execute(
                text(
                    "SELECT tm.ticket_id FROM ticket_messages tm "
                    "JOIN support_tickets st ON st.id = tm.ticket_id "
                    "WHERE st.deleted_at IS NULL "
                    "AND tm.mailgun_message_id IN (:mid, :mid_bracketed) "
                    "LIMIT 1"
                ),
                {"mid": mid, "mid_bracketed": f"<{mid}>"},
            )
            thread_row = result_thread.first()
            if thread_row:
                parent_ticket_id = str(thread_row[0])
                logger.info("Inbound email is reply to ticket %s", parent_ticket_id)
                # Append as message to existing ticket rather than creating new
                await db.execute(
                    text("""INSERT INTO ticket_messages (ticket_id, direction, source, from_email, body_text, mailgun_message_id)
                            VALUES (:tid, 'INBOUND', 'EMAIL', :from_email, :body, :mid)"""),
                    {"tid": parent_ticket_id, "from_email": sender_email, "body": body_text[:8000], "mid": message_id},
                )
                # Client replied — resume SLA clock if it was paused.
                await db.execute(
                    text("""
                        UPDATE support_tickets
                        SET sla_due_at = sla_due_at + (now() - sla_paused_at),
                            sla_paused_at = NULL,
                            updated_at = now()
                        WHERE id = :tid AND sla_paused_at IS NOT NULL
                    """),
                    {"tid": parent_ticket_id},
                )
                await db.commit()
                return {"status": "ok", "action": "thread_appended", "ticket_id": parent_ticket_id}
            break

    # Look up client by sender email (check public_users first, then clients.primary_email)
    client_id: Optional[str] = None
    try:
        result = await db.execute(
            text("""
                SELECT c.id FROM clients c
                INNER JOIN public_users u ON u.client_id = c.id
                WHERE LOWER(u.email) = LOWER(:email) AND c.deleted_at IS NULL
                LIMIT 1
            """),
            {"email": sender_email},
        )
        row = result.first()
        if row:
            client_id = str(row[0])
        else:
            # Try by primary_email on clients table
            result2 = await db.execute(
                text("SELECT id FROM clients WHERE LOWER(primary_email) = LOWER(:email) AND deleted_at IS NULL LIMIT 1"),
                {"email": sender_email},
            )
            row2 = result2.first()
            if row2:
                client_id = str(row2[0])
    except Exception as exc:
        logger.warning("Client lookup failed: %s", exc)

    # Find a default "unassigned" client if no match — use a catch-all or leave null
    # For now we require client_id due to FK constraint — use a special "Inbound" client or skip
    if not client_id:
        # Try to find an internal/general client to park unmatched tickets
        try:
            result3 = await db.execute(
                text("SELECT id FROM clients WHERE LOWER(name) LIKE '%ease%' AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1"),
            )
            row3 = result3.first()
            if row3:
                client_id = str(row3[0])
        except Exception:
            pass

    if not client_id:
        # Unknown sender — still create ticket, mark as unassigned so EASE team can claim it
        logger.info("Unknown sender %s — creating unassigned ticket", sender_email)
        # client_id stays None; we'll insert with NULL (requires FK to be nullable)

    # Create ticket
    import datetime
    sla_hours = inbox_cfg["sla_hours"]
    sla_due_at = datetime.datetime.utcnow() + datetime.timedelta(hours=sla_hours)

    ticket_result = await db.execute(
        text("""
            INSERT INTO support_tickets (
                client_id, title, description, category, priority, status,
                source, sender_email, sender_name, reply_to, mailgun_message_id,
                email_subject, email_body_text, inbox_address,
                sla_hours, sla_due_at, client_visible
            ) VALUES (
                :client_id, :title, :description, :category, :priority, 'open',
                'email', :sender_email, :sender_name, :reply_to, :message_id,
                :subject, :body_text, :inbox_address,
                :sla_hours, :sla_due_at, TRUE
            )
            RETURNING id, created_at
        """),
        {
            "client_id":     client_id,
            "title":         subject[:255],
            "description":   body_text[:4000] if body_text else f"Email from {sender_email}",
            "category":      inbox_cfg["category"],
            "priority":      inbox_cfg["priority"],
            "sender_email":  sender_email,
            "sender_name":   sender_name,
            "reply_to":      reply_to,
            "message_id":    message_id[:500] if message_id else None,
            "subject":       subject[:500],
            "body_text":     body_text[:8000] if body_text else None,
            "inbox_address": recipient[:255],
            "sla_hours":     sla_hours,
            "sla_due_at":    sla_due_at,
        },
    )
    await db.commit()

    ticket_row = ticket_result.first()
    ticket_id  = str(ticket_row[0])
    created_at = ticket_row[1]
    ticket_id_short = ticket_id[:8].upper()

    # Mirror the inbound email into ticket_messages so subsequent replies can
    # thread to it via ticket_messages.mailgun_message_id lookup. Without this
    # row the threading detector at line 345 finds nothing and treats the
    # reply as a brand-new ticket.
    if message_id:
        await db.execute(
            text(
                "INSERT INTO ticket_messages "
                "(ticket_id, direction, source, from_email, body_text, mailgun_message_id) "
                "VALUES (:tid, 'INBOUND', 'EMAIL', :from_email, :body, :mid)"
            ),
            {
                "tid": ticket_id,
                "from_email": sender_email,
                "body": body_text[:8000] if body_text else None,
                "mid": message_id,
            },
        )
        await db.commit()

    logger.info("Created ticket %s for %s → client %s", ticket_id, sender_email, client_id)

    # Send auto-reply acknowledgment
    try:
        from app.services.mailgun_service import get_mailgun_key
        import httpx
        api_key = await get_mailgun_key()
        ack_body = ACK_TEMPLATE.format(
            sender_name=sender_name or "there",
            ticket_id_short=ticket_id_short,
            label=inbox_cfg["label"],
            created_at=created_at.strftime("%B %d, %Y at %I:%M %p UTC") if created_at else "just now",
            sla_hours=sla_hours,
        )
        async with httpx.AsyncClient() as client_http:
            await client_http.post(
                f"https://api.mailgun.net/v3/mail.easecompliance.ai/messages",
                auth=("api", api_key),
                data={
                    "from":    f"{inbox_cfg['from_name']} <{inbox_cfg['from_addr']}>",
                    "to":      reply_to or sender_email,
                    "subject": f"Re: {subject} [Ticket #{ticket_id_short}]",
                    "text":    ack_body,
                    "h:In-Reply-To": message_id,
                },
                timeout=10.0,
            )
        logger.info("Auto-reply sent to %s", sender_email)
    except Exception as exc:
        logger.warning("Auto-reply failed (non-fatal): %s", exc)

    return {
        "status": "ok",
        "action": "ticket_created",
        "ticket_id": ticket_id,
        "category": inbox_cfg["category"],
    }


# ── Single ticket detail + CRUD (EASE team, no client_id in path) ─────────


SELECT_COLS_FULL = (
    "t.id, t.client_id, t.title, t.title AS subject, t.description, t.status, t.priority, "
    "t.category, t.assigned_to, t.assigned_to AS owner_user_id, t.source, t.sender_email, "
    "t.sender_name, t.inbox_address, t.sla_hours, t.sla_due_at, t.sla_paused_at, "
    "t.created_at, t.updated_at, "
    "c.name AS client_name, c.primary_email AS client_email"
)


@router.get("/{ticket_id}")
async def get_ticket_detail(
    ticket_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Get single ticket by ID (EASE team, no client_id required)."""
    result = await db.execute(
        text(
            f"SELECT {SELECT_COLS_FULL} FROM support_tickets t "  # noqa: S608
            "LEFT JOIN clients c ON c.id = t.client_id "
            "WHERE t.id = :id AND t.deleted_at IS NULL"
        ),
        {"id": ticket_id},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return dict(row)


@router.post("/{ticket_id}/mark-read", status_code=204)
async def mark_ticket_read(
    ticket_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Record that the current user has viewed this ticket. Idempotent.

    Drives the Outlook-style unread indicator: a ticket is "unread" for a
    user when no view row exists, or when the ticket has been updated
    since they last opened it.
    """
    # Confirm ticket exists so we don't create orphan view rows.
    check = await db.execute(
        text("SELECT id FROM support_tickets WHERE id = :id AND deleted_at IS NULL"),
        {"id": ticket_id},
    )
    if not check.first():
        raise HTTPException(status_code=404, detail="Ticket not found")

    internal_uid = await resolve_internal_user_id(db, current_user)
    await db.execute(
        text("""
            INSERT INTO ticket_views (ticket_id, user_id, last_viewed_at)
            VALUES (CAST(:tid AS uuid), CAST(:uid AS uuid), now())
            ON CONFLICT (ticket_id, user_id)
            DO UPDATE SET last_viewed_at = EXCLUDED.last_viewed_at
        """),
        {"tid": ticket_id, "uid": internal_uid},
    )
    await db.commit()


@router.post("")
async def create_ticket_global(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create ticket from support center (client_id in body, not URL path)."""
    body = await request.json()

    title = body.get("subject", body.get("title", "No Subject"))
    description = body.get("description", "")
    client_id = body.get("client_id")
    priority = body.get("priority", "medium")
    category = body.get("category", "general")
    related_type = body.get("related_type")
    related_id = body.get("related_id")
    source = body.get("source", "portal")
    inbox_address = body.get("inbox_address")

    # Calculate SLA
    import datetime
    inbox_key = _extract_inbox(inbox_address) if inbox_address else None
    inbox_cfg = INBOX_MAP.get(inbox_key or "support", INBOX_MAP["support"])
    sla_hours = inbox_cfg["sla_hours"]
    sla_due_at = datetime.datetime.utcnow() + datetime.timedelta(hours=sla_hours)

    result = await db.execute(
        text(f"""
            INSERT INTO support_tickets (
                client_id, title, description, category, priority, status,
                source, inbox_address, sla_hours, sla_due_at, client_visible
            ) VALUES (
                :client_id, :title, :description, :category, :priority, 'open',
                :source, :inbox_address, :sla_hours, :sla_due_at, TRUE
            )
            RETURNING {SELECT_COLS}
        """),
        {
            "client_id": client_id,
            "title": title[:255],
            "description": description[:4000] if description else None,
            "category": category,
            "priority": priority,
            "source": source,
            "inbox_address": inbox_address,
            "sla_hours": sla_hours,
            "sla_due_at": sla_due_at,
        },
    )
    await db.commit()
    row = result.mappings().first()

    # Link related record if provided
    if related_type and related_id and row:
        try:
            await db.execute(
                text("""
                    INSERT INTO support_ticket_related_records (ticket_id, related_type, related_id, related_name)
                    VALUES (:ticket_id, :related_type, :related_id, :related_name)
                    ON CONFLICT (ticket_id, related_type, related_id) DO NOTHING
                """),
                {
                    "ticket_id": str(row["id"]),
                    "related_type": related_type,
                    "related_id": related_id,
                    "related_name": body.get("related_name"),
                },
            )
            await db.commit()
        except Exception as exc:
            logger.warning("Failed to link related record: %s", exc)

    return dict(row)


@router.patch("/{ticket_id}")
async def update_ticket_global(
    ticket_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update ticket by ID (EASE team, no client_id required)."""
    body = await request.json()
    if not body:
        raise HTTPException(status_code=400, detail="No update data provided")

    # Build SET clause from allowed fields
    allowed = {
        "title", "description", "status", "priority", "category",
        "assigned_to", "client_id", "source", "inbox_address",
    }
    # Map frontend field names to DB column names
    if "subject" in body:
        body["title"] = body.pop("subject")
    if "owner_user_id" in body:
        body["assigned_to"] = body.pop("owner_user_id")

    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    # ── SLA pause/resume: stamp sla_paused_at when moving INTO a pending_client
    # status; when moving OUT, add the paused duration to sla_due_at and clear
    # the stamp. Only touches these cols when the status changes across the
    # pause boundary — other updates leave SLA state alone.
    if "status" in updates:
        current_row = await db.execute(
            text(
                "SELECT status, sla_paused_at FROM support_tickets "
                "WHERE id = :id AND deleted_at IS NULL"
            ),
            {"id": ticket_id},
        )
        current = current_row.mappings().first()
        if current:
            was_paused = _is_paused_status(current["status"])
            will_be_paused = _is_paused_status(updates["status"])
            if will_be_paused and not was_paused:
                updates["sla_paused_at"] = "__now__"
            elif was_paused and not will_be_paused:
                updates["sla_paused_at"] = None

    set_parts: list[str] = []
    for k, v in updates.items():
        if k == "sla_paused_at" and v == "__now__":
            set_parts.append("sla_paused_at = now()")
        elif k == "sla_paused_at" and v is None:
            # Resume: extend sla_due_at by the paused interval, then clear stamp.
            set_parts.append(
                "sla_due_at = sla_due_at + (now() - sla_paused_at), "
                "sla_paused_at = NULL"
            )
        else:
            set_parts.append(f"{k} = :{k}")
    set_clause = ", ".join(set_parts)

    # Strip sentinel values from bound params so the driver doesn't see them.
    bind_updates = {
        k: v for k, v in updates.items()
        if not (k == "sla_paused_at" and v in ("__now__", None))
    }
    bind_updates["id"] = ticket_id

    result = await db.execute(
        text(
            f"UPDATE support_tickets SET {set_clause}, updated_at = now() "  # noqa: S608
            f"WHERE id = :id AND deleted_at IS NULL RETURNING {SELECT_COLS}"
        ),
        bind_updates,
    )
    await db.commit()
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return dict(row)


# ── Ticket messages ───────────────────────────────────────────────────────


@router.get("/{ticket_id}/messages")
async def list_ticket_messages(
    ticket_id: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """List all messages for a ticket."""
    # Verify ticket exists
    check = await db.execute(
        text("SELECT id FROM support_tickets WHERE id = :id AND deleted_at IS NULL"),
        {"id": ticket_id},
    )
    if not check.first():
        raise HTTPException(status_code=404, detail="Ticket not found")

    count_result = await db.execute(
        text("SELECT COUNT(*) FROM ticket_messages WHERE ticket_id = :ticket_id"),
        {"ticket_id": ticket_id},
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text("""
            SELECT id, ticket_id, direction, from_email, to_email,
                   body_text, body_html, mailgun_message_id,
                   sent_by_user_id, message_kind, metadata, created_at
            FROM ticket_messages
            WHERE ticket_id = :ticket_id
            ORDER BY created_at ASC
            LIMIT :limit OFFSET :offset
        """),
        {"ticket_id": ticket_id, "limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.post("/{ticket_id}/messages")
async def create_ticket_message(
    ticket_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Add a message to a ticket.

    Supports multiple kinds of timeline entries via message_kind:
    'email' (default), 'call_log', 'note', 'system'. Arbitrary context
    (call duration/outcome, etc.) goes in the metadata JSONB column.
    """
    body = await request.json()

    # Verify ticket exists
    check = await db.execute(
        text("SELECT id FROM support_tickets WHERE id = :id AND deleted_at IS NULL"),
        {"id": ticket_id},
    )
    if not check.first():
        raise HTTPException(status_code=404, detail="Ticket not found")

    # messagedirection is an UPPERCASE enum ('INBOUND'/'OUTBOUND'/'INTERNAL').
    direction = str(body.get("direction", "OUTBOUND")).upper()
    if direction not in ("INBOUND", "OUTBOUND", "INTERNAL"):
        direction = "OUTBOUND"

    message_kind = str(body.get("message_kind", "email")).lower()
    if message_kind not in ("email", "call_log", "note", "system"):
        message_kind = "email"

    metadata = body.get("metadata") or {}
    if not isinstance(metadata, dict):
        metadata = {}

    body_text = body.get("body_text", "")
    body_html = body.get("body_html")
    from_email = body.get("from_email")
    to_email = body.get("to_email")

    try:
        sent_by = UUID(current_user.sub) if current_user.sub else None
    except Exception:
        sent_by = None

    # messagesource is another UPPERCASE enum: PORTAL|EMAIL|SYSTEM.
    # Map our message_kind onto it so the column's NOT NULL is satisfied.
    source_by_kind = {
        "call_log": "SYSTEM",
        "note": "PORTAL",
        "system": "SYSTEM",
        "email": "PORTAL",
    }
    source = source_by_kind.get(message_kind, "PORTAL")

    result = await db.execute(
        text("""
            INSERT INTO ticket_messages (
                ticket_id, direction, source, from_email, to_email,
                body_text, body_html, sent_by_user_id,
                message_kind, metadata
            )
            VALUES (
                :ticket_id, :direction, :source, :from_email, :to_email,
                :body_text, :body_html, :sent_by,
                :message_kind, CAST(:metadata AS jsonb)
            )
            RETURNING id, ticket_id, direction, from_email, to_email,
                      body_text, body_html, sent_by_user_id,
                      message_kind, metadata, created_at
        """),
        {
            "ticket_id": ticket_id,
            "direction": direction,
            "source": source,
            "from_email": from_email,
            "to_email": to_email,
            "body_text": body_text[:8000] if body_text else "",
            "body_html": body_html[:16000] if body_html else None,
            "sent_by": str(sent_by) if sent_by else None,
            "message_kind": message_kind,
            "metadata": json.dumps(metadata),
        },
    )
    await db.commit()

    # Update ticket last activity
    await db.execute(
        text("UPDATE support_tickets SET updated_at = now() WHERE id = :id"),
        {"id": ticket_id},
    )
    await db.commit()

    row = result.mappings().first()
    return dict(row)


# ── Send outbound email via Mailgun ───────────────────────────────────────


@router.post("/{ticket_id}/send-email")
async def send_ticket_email(
    ticket_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Send outbound email for a ticket via Mailgun and store as outbound message."""
    body = await request.json()

    to_email = body.get("recipientEmail", body.get("to_email"))
    to_name = body.get("recipientName", body.get("to_name", ""))
    subject_override = body.get("subject")
    email_body_text = body.get("body_text")
    email_body_html = body.get("body_html")
    from_inbox = body.get("from_inbox", "support")
    message_id = body.get("messageId")
    cc = body.get("cc")
    reply_to = body.get("reply_to")

    if not to_email:
        raise HTTPException(status_code=400, detail="recipientEmail is required")

    # Get ticket
    ticket_result = await db.execute(
        text(f"SELECT {SELECT_COLS} FROM support_tickets WHERE id = :id AND deleted_at IS NULL"),
        {"id": ticket_id},
    )
    ticket = ticket_result.mappings().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    # If messageId provided, get message content from it
    if message_id:
        msg_result = await db.execute(
            text("SELECT body_text, body_html FROM ticket_messages WHERE id = :id"),
            {"id": message_id},
        )
        msg_row = msg_result.mappings().first()
        if msg_row:
            email_body_text = email_body_text or msg_row.get("body_text", "")
            email_body_html = email_body_html or msg_row.get("body_html")

    if not email_body_text:
        raise HTTPException(status_code=400, detail="Email body is required")

    # Determine from address
    inbox_cfg = INBOX_MAP.get(from_inbox, INBOX_MAP["support"])
    from_addr = f"{inbox_cfg['from_name']} <{inbox_cfg['from_addr']}>"
    subject = subject_override or ticket.get("subject", ticket.get("title", "Support Request"))
    ticket_id_short = ticket_id[:8].upper()

    # Build threading headers from existing ticket messages
    import uuid
    outbound_message_id = f"<{uuid.uuid4()}@mail.easecompliance.ai>"

    thread_result = await db.execute(
        text("""
            SELECT mailgun_message_id
            FROM ticket_messages
            WHERE ticket_id = :ticket_id AND mailgun_message_id IS NOT NULL
            ORDER BY created_at ASC
        """),
        {"ticket_id": ticket_id},
    )
    thread_rows = thread_result.mappings().all()
    thread_message_ids = [r["mailgun_message_id"] for r in thread_rows]

    in_reply_to = thread_message_ids[-1] if thread_message_ids else None
    references = " ".join(thread_message_ids) if thread_message_ids else None

    # Send via Mailgun service
    try:
        from app.services.mailgun_service import send_ticket_email as mailgun_send

        await mailgun_send(
            from_address=from_addr,
            to_email=to_email,
            to_name=to_name or None,
            subject=f"{subject} [Ticket #{ticket_id_short}]",
            body_text=email_body_text,
            body_html=email_body_html,
            message_id=outbound_message_id,
            in_reply_to=in_reply_to,
            references=references,
            cc=cc,
            reply_to=reply_to,
        )
        logger.info("Outbound email sent to %s for ticket %s", to_email, ticket_id)
    except Exception as exc:
        logger.error("Failed to send email: %s", exc)
        raise HTTPException(status_code=502, detail=f"Failed to send email: {exc}")

    # Store outbound message if we didn't already have one
    if not message_id:
        await db.execute(
            text("""
                INSERT INTO ticket_messages
                    (ticket_id, direction, source, from_email, to_email, body_text, body_html,
                     mailgun_message_id, email_in_reply_to, email_references)
                VALUES
                    (:ticket_id, 'OUTBOUND', 'EMAIL', :from_email, :to_email, :body_text, :body_html,
                     :mid, :in_reply_to, :references)
            """),
            {
                "ticket_id": ticket_id,
                "from_email": inbox_cfg["from_addr"],
                "to_email": to_email,
                "body_text": email_body_text[:8000],
                "body_html": email_body_html[:16000] if email_body_html else None,
                "mid": outbound_message_id,
                "in_reply_to": in_reply_to,
                "references": references,
            },
        )
    else:
        await db.execute(
            text("""
                UPDATE ticket_messages
                SET mailgun_message_id = :mid, email_in_reply_to = :in_reply_to, email_references = :references
                WHERE id = :id
            """),
            {"mid": outbound_message_id, "in_reply_to": in_reply_to, "references": references, "id": message_id},
        )

    # Update ticket timestamp
    await db.execute(
        text("UPDATE support_tickets SET updated_at = now() WHERE id = :id"),
        {"id": ticket_id},
    )
    await db.commit()

    return {"success": True, "messageId": outbound_message_id}


# ── Related records ───────────────────────────────────────────────────────


@router.get("/{ticket_id}/related-records")
async def list_related_records(
    ticket_id: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """List related records for a ticket."""
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM support_ticket_related_records WHERE ticket_id = :ticket_id"),
        {"ticket_id": ticket_id},
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text("""
            SELECT id, ticket_id, related_type, related_id, related_name,
                   relationship_type, created_at
            FROM support_ticket_related_records
            WHERE ticket_id = :ticket_id
            ORDER BY created_at ASC
            LIMIT :limit OFFSET :offset
        """),
        {"ticket_id": ticket_id, "limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.post("/{ticket_id}/related-records")
async def add_related_record(
    ticket_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Link a record to a ticket."""
    body = await request.json()
    related_type = body.get("related_type")
    related_id = body.get("related_id")
    related_name = body.get("related_name")
    relationship_type = body.get("relationship_type", "related")

    if not related_type or not related_id:
        raise HTTPException(status_code=400, detail="related_type and related_id are required")

    result = await db.execute(
        text("""
            INSERT INTO support_ticket_related_records (ticket_id, related_type, related_id, related_name, relationship_type)
            VALUES (:ticket_id, :related_type, :related_id, :related_name, :relationship_type)
            ON CONFLICT (ticket_id, related_type, related_id) DO NOTHING
            RETURNING id, ticket_id, related_type, related_id, related_name, relationship_type, created_at
        """),
        {
            "ticket_id": ticket_id,
            "related_type": related_type,
            "related_id": related_id,
            "related_name": related_name,
            "relationship_type": relationship_type,
        },
    )
    await db.commit()
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=409, detail="Related record already exists")
    return dict(row)


@router.delete("/{ticket_id}/related-records/{record_id}")
async def remove_related_record(
    ticket_id: str,
    record_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Unlink a related record from a ticket."""
    result = await db.execute(
        text(
            "DELETE FROM support_ticket_related_records "
            "WHERE id = :id AND ticket_id = :ticket_id"
        ),
        {"id": record_id, "ticket_id": ticket_id},
    )
    await db.commit()
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Related record not found")
    return {"success": True}


@router.get("/by-related")
async def get_tickets_by_related(
    type: str = Query(..., description="Related record type (e.g. company_license, client, obligation)"),
    id: str = Query(..., description="Related record UUID"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Get tickets linked to a specific entity via ticket_related_records."""
    result = await db.execute(
        text("""
            SELECT DISTINCT t.id, t.title, t.status, t.priority, t.category,
                   t.inbox_address, t.created_at, t.updated_at,
                   (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = t.id) AS message_count
            FROM support_tickets t
            JOIN support_ticket_related_records r ON r.ticket_id = t.id
            WHERE r.related_type = :related_type
              AND r.related_id = :related_id
              AND t.deleted_at IS NULL
            ORDER BY t.updated_at DESC
            LIMIT 50
        """),
        {"related_type": type, "related_id": id},
    )
    rows = result.mappings().all()
    return {
        "items": [dict(row) for row in rows],
        "total": len(rows),
    }


# ── Ticket attachments (S3-backed, stored in ticket_attachments) ──────────


def _attachment_presigned_url(storage_path: str, expires_in: int = 3600) -> str:
    """Generate a short-lived presigned GET URL for a ticket attachment."""
    import boto3  # lazy so storage.py imports stay self-contained
    from app.core.config import settings
    s3 = boto3.client("s3", region_name=settings.S3_REGION)
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.S3_BUCKET, "Key": storage_path},
        ExpiresIn=expires_in,
    )


_MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024  # 25 MB per file


@router.get("/{ticket_id}/attachments")
async def list_ticket_attachments(
    ticket_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """List attachments for a ticket. Download URLs are short-lived."""
    check = await db.execute(
        text("SELECT id FROM support_tickets WHERE id = :id AND deleted_at IS NULL"),
        {"id": ticket_id},
    )
    if not check.first():
        raise HTTPException(status_code=404, detail="Ticket not found")

    result = await db.execute(
        text("""
            SELECT id::text AS id, ticket_id::text AS ticket_id,
                   message_id::text AS message_id,
                   storage_path, filename, mime_type, size_bytes, created_at
            FROM ticket_attachments
            WHERE ticket_id = :ticket_id
            ORDER BY created_at DESC
        """),
        {"ticket_id": ticket_id},
    )
    items = []
    for row in result.mappings().all():
        item = dict(row)
        try:
            item["signed_url"] = _attachment_presigned_url(item["storage_path"])
        except Exception:
            logger.exception("Failed to sign attachment url id=%s", item["id"])
            item["signed_url"] = None
        items.append(item)
    return {"items": items, "total": len(items)}


@router.post("/{ticket_id}/attachments")
async def upload_ticket_attachment(
    ticket_id: str,
    file: "UploadFile" = File(...),  # noqa: F821 — UploadFile imported below
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Upload a file to S3 and record it as an attachment on the ticket."""
    import boto3
    from botocore.exceptions import ClientError
    from app.core.config import settings

    check = await db.execute(
        text("SELECT id FROM support_tickets WHERE id = :id AND deleted_at IS NULL"),
        {"id": ticket_id},
    )
    if not check.first():
        raise HTTPException(status_code=404, detail="Ticket not found")

    contents = await file.read()
    if len(contents) > _MAX_ATTACHMENT_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {_MAX_ATTACHMENT_BYTES // (1024*1024)}MB limit",
        )

    filename = file.filename or "attachment"
    mime_type = file.content_type or "application/octet-stream"
    attachment_id = str(__import__("uuid").uuid4())
    safe_name = filename.replace("/", "_")
    storage_path = f"tickets/{ticket_id}/{attachment_id}/{safe_name}"

    try:
        s3 = boto3.client("s3", region_name=settings.S3_REGION)
        s3.put_object(
            Bucket=settings.S3_BUCKET,
            Key=storage_path,
            Body=contents,
            ContentType=mime_type,
        )
    except ClientError:
        logger.exception("S3 upload failed ticket=%s", ticket_id)
        raise HTTPException(status_code=500, detail="Upload failed")

    await db.execute(
        text("""
            INSERT INTO ticket_attachments
                (id, ticket_id, storage_path, filename, mime_type, size_bytes)
            VALUES
                (:id, :ticket_id, :storage_path, :filename, :mime_type, :size_bytes)
        """),
        {
            "id": attachment_id,
            "ticket_id": ticket_id,
            "storage_path": storage_path,
            "filename": filename,
            "mime_type": mime_type,
            "size_bytes": len(contents),
        },
    )
    await db.execute(
        text("UPDATE support_tickets SET updated_at = now() WHERE id = :id"),
        {"id": ticket_id},
    )
    await db.commit()

    return {
        "id": attachment_id,
        "ticket_id": ticket_id,
        "storage_path": storage_path,
        "filename": filename,
        "mime_type": mime_type,
        "size_bytes": len(contents),
        "signed_url": _attachment_presigned_url(storage_path),
    }


@router.get("/{ticket_id}/attachments/{attachment_id}/download")
async def download_ticket_attachment(
    ticket_id: str,
    attachment_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Return a short-lived presigned GET URL for an attachment."""
    result = await db.execute(
        text("""
            SELECT storage_path, filename FROM ticket_attachments
            WHERE id = :id AND ticket_id = :ticket_id
        """),
        {"id": attachment_id, "ticket_id": ticket_id},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Attachment not found")

    return {
        "filename": row["filename"],
        "url": _attachment_presigned_url(row["storage_path"]),
    }


@router.delete("/{ticket_id}/attachments/{attachment_id}", status_code=204)
async def delete_ticket_attachment(
    ticket_id: str,
    attachment_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Remove an attachment. S3 object is deleted; row is hard-deleted."""
    import boto3
    from botocore.exceptions import ClientError
    from app.core.config import settings

    result = await db.execute(
        text("""
            SELECT storage_path FROM ticket_attachments
            WHERE id = :id AND ticket_id = :ticket_id
        """),
        {"id": attachment_id, "ticket_id": ticket_id},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Attachment not found")

    try:
        boto3.client("s3", region_name=settings.S3_REGION).delete_object(
            Bucket=settings.S3_BUCKET,
            Key=row["storage_path"],
        )
    except ClientError:
        logger.warning("S3 delete failed for %s; DB row will still be removed",
                       row["storage_path"])

    await db.execute(
        text("DELETE FROM ticket_attachments WHERE id = :id"),
        {"id": attachment_id},
    )
    await db.commit()


# ── Ticket escalation ─────────────────────────────────────────────────────

@router.post("/{ticket_id}/escalate")
async def escalate_ticket(
    ticket_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Mark a ticket escalated, bump priority to urgent, log a system
    timeline entry with the reason, and notify admins in-app.

    Accepts an optional {"reason": str} body. Reason (if provided) is
    stored in the system message_kind entry so the timeline has context.
    """
    body: dict = {}
    try:
        body = await request.json()
    except Exception:
        body = {}
    reason_raw = body.get("reason") if isinstance(body, dict) else None
    reason = reason_raw.strip() if isinstance(reason_raw, str) else None

    # Confirm ticket exists + grab current fields for audit.
    check = await db.execute(
        text("""
            SELECT id::text AS id, title, client_id::text AS client_id,
                   status, priority
            FROM support_tickets
            WHERE id = :id AND deleted_at IS NULL
        """),
        {"id": ticket_id},
    )
    ticket_row = check.mappings().first()
    if not ticket_row:
        raise HTTPException(status_code=404, detail="Ticket not found")

    # Status → 'escalated', priority → 'urgent' (idempotent if already set).
    await db.execute(
        text("""
            UPDATE support_tickets
            SET status = 'escalated',
                priority = 'urgent',
                updated_at = now()
            WHERE id = :id
        """),
        {"id": ticket_id},
    )

    # Timeline entry — shows up in the activity feed as a system event.
    system_body = reason or "Ticket escalated"
    await db.execute(
        text("""
            INSERT INTO ticket_messages
                (ticket_id, direction, source, body_text,
                 message_kind, metadata)
            VALUES
                (:ticket_id, 'OUTBOUND', 'SYSTEM', :body_text, 'system',
                 CAST(:metadata AS jsonb))
        """),
        {
            "ticket_id": ticket_id,
            "body_text": f"[escalated] {system_body}"[:8000],
            "metadata": json.dumps({
                "event": "escalated",
                "reason": reason,
                "by_user_id": current_user.sub,
            }),
        },
    )
    await db.commit()

    # Notify admins (in-app only; dedup by entity+type+24h).
    try:
        from app.services.notification_service import (
            EVENT_TICKET_ESCALATED,
            _create_notification,
            _get_admin_user_ids,
            _check_preference,
        )
        admins = await _get_admin_user_ids(db)
        title = f"Ticket escalated: {ticket_row['title'] or 'Untitled'}"
        message = reason or "No reason provided."
        link = f"/support-center?ticket={ticket_id}"
        for admin in admins:
            uid = admin.get("id")
            if not uid:
                continue
            if not await _check_preference(
                db, user_id=uid,
                event_type=EVENT_TICKET_ESCALATED, channel="in_app",
            ):
                continue
            await _create_notification(
                db,
                user_id=uid,
                notification_type=EVENT_TICKET_ESCALATED,
                title=title,
                message=message,
                link=link,
                data={"ticket_id": ticket_id, "reason": reason},
                entity_type="support_ticket_escalation",
                entity_id=ticket_id,
                dedup_hours=1,
            )
        await db.commit()
    except Exception:
        logger.exception("escalation notify failed ticket=%s", ticket_id)

    return {
        "id": ticket_id,
        "status": "escalated",
        "priority": "urgent",
        "reason": reason,
    }
