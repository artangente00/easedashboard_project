"""Compliance Alerts — bulk email alerts to clients."""

from __future__ import annotations

import logging
import math
from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import audit_service

logger = logging.getLogger(__name__)

# ── Schemas ──────────────────────────────────────────────────────────────────

class AlertCreate(BaseModel):
    alert_type: str = "general"
    subject: str
    body: str
    from_address: str = "compliance@easeca.com"
    states_filter: list[str] = []
    license_type_filter: Optional[str] = None
    audience_summary: Optional[str] = None
    recipient_count: int = 0
    status: str = "draft"
    send_timing: str = "now"
    scheduled_at: Optional[datetime] = None
    cc_internal: list[str] = []
    compliance_confirmed: bool = False
    recipients: list[dict[str, Any]] = []
    template_id: Optional[UUID] = None


class TemplateCreate(BaseModel):
    name: str
    alert_type: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None


class TestSendRequest(BaseModel):
    to_email: str


# ── Router ───────────────────────────────────────────────────────────────────

router = APIRouter(prefix="/compliance-alerts", tags=["Compliance Alerts"])

ALERT_COLUMNS = (
    "id, alert_type, subject, body, from_address, states_filter, "
    "license_type_filter, audience_summary, recipient_count, status, "
    "send_timing, scheduled_at, sent_at, cc_internal, compliance_confirmed, "
    "created_by, open_count, delivered_count, failed_count, "
    "mailgun_message_id, deleted_at, created_at, updated_at"
)

RECIPIENT_COLUMNS = (
    "id, alert_id, client_id, email_address, client_name, "
    "primary_contact_name, delivery_status, mailgun_message_id, "
    "delivered_at, opened_at, created_at"
)

TEMPLATE_COLUMNS = (
    "id, name, alert_type, subject, body, usage_count, "
    "last_used_at, deleted_at, created_at, updated_at"
)


# ── Stats (GET /stats) — MUST be before /{alert_id} ─────────────────────────

@router.get("/stats")
async def get_stats(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(text("""
        SELECT
            COUNT(*) FILTER (WHERE status IN ('sent', 'sending', 'failed', 'scheduled')) AS total_alerts,
            COUNT(*) FILTER (WHERE status = 'sent') AS sent_successfully,
            COALESCE(
                AVG(
                    CASE WHEN recipient_count > 0
                         THEN (open_count::float / recipient_count * 100)
                         ELSE 0 END
                ) FILTER (WHERE status = 'sent'),
                0
            ) AS avg_open_rate,
            COALESCE(SUM(failed_count) FILTER (WHERE status IN ('sent', 'failed')), 0) AS failed_count
        FROM compliance_alerts
        WHERE deleted_at IS NULL
    """))
    row = result.mappings().first()
    return {
        "total_alerts": row["total_alerts"] if row else 0,
        "sent_successfully": row["sent_successfully"] if row else 0,
        "avg_open_rate": round(float(row["avg_open_rate"]), 1) if row else 0,
        "failed_count": row["failed_count"] if row else 0,
    }


# ── Templates (GET/POST /templates) — MUST be before /{alert_id} ────────────

@router.get("/templates")
async def list_templates(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(text(
        "SELECT COUNT(*) FROM compliance_alert_templates WHERE deleted_at IS NULL"
    ))
    total = count_result.scalar() or 0

    result = await db.execute(text(f"""
        SELECT {TEMPLATE_COLUMNS}
        FROM compliance_alert_templates
        WHERE deleted_at IS NULL
        ORDER BY created_at DESC
        LIMIT :limit OFFSET :offset
    """), {"limit": per_page, "offset": (page - 1) * per_page})
    items = [dict(r._mapping) for r in result]
    return paginated_response(items, total, page, per_page)


@router.post("/templates", status_code=status.HTTP_201_CREATED)
async def create_template(
    data: TemplateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create alert templates")
    result = await db.execute(
        text(f"""
            INSERT INTO compliance_alert_templates (name, alert_type, subject, body)
            VALUES (:name, :alert_type, :subject, :body)
            RETURNING {TEMPLATE_COLUMNS}
        """),
        {
            "name": data.name,
            "alert_type": data.alert_type,
            "subject": data.subject,
            "body": data.body,
        },
    )
    await db.commit()
    row = dict(result.mappings().first())
    try:
        await audit_service.log_activity(db, action="create", entity_type="compliance_alert_templates", entity_id=str(row["id"]), user_id=None, details={})
    except Exception:
        pass
    return row


@router.delete("/templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(
    template_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete alert templates")
    await db.execute(
        text("""
            UPDATE compliance_alert_templates
            SET deleted_at = NOW(), updated_at = NOW()
            WHERE id = :template_id AND deleted_at IS NULL
        """),
        {"template_id": str(template_id)},
    )
    await db.commit()
    try:
        await audit_service.log_activity(db, action="delete", entity_type="compliance_alert_templates", entity_id=str(template_id), user_id=None, details={})
    except Exception:
        pass


# ── Audience Preview (GET /audience-preview) — MUST be before /{alert_id} ───

@router.get("/audience-preview")
async def audience_preview(
    alert_type: Optional[str] = None,
    states: Optional[str] = None,
    license_type: Optional[str] = None,
    active_only: bool = True,
    active_licenses_only: bool = False,
    compliance_only: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["c.deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if active_only:
        conditions.append("c.status = 'Active'")

    if states:
        state_list = [s.strip() for s in states.split(",") if s.strip()]
        if state_list:
            conditions.append("cl.state = ANY(:states)")
            params["states"] = state_list

    if license_type:
        conditions.append("cl.license_type = :license_type")
        params["license_type"] = license_type

    if active_licenses_only:
        conditions.append("cl.status = 'Active'")

    where_clause = " AND ".join(conditions)

    query = f"""
        SELECT c.id, c.name AS company_name,
               c.primary_contact AS primary_contact_name,
               c.primary_contact_email,
               c.status,
               array_agg(DISTINCT cl.state) FILTER (WHERE cl.state IS NOT NULL) AS states
        FROM clients c
        LEFT JOIN company_licenses cl ON cl.client_id = c.id AND cl.deleted_at IS NULL
        WHERE {where_clause}
        GROUP BY c.id, c.name, c.primary_contact, c.primary_contact_email, c.status
        ORDER BY c.name
    """

    result = await db.execute(text(query), params)
    clients = [dict(r._mapping) for r in result]

    return {"clients": clients, "total": len(clients)}


# ── List Alerts (GET /) ─────────────────────────────────────────────────────

@router.get("")
async def list_alerts(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status_filter: Optional[str] = Query(None, alias="status"),
    alert_type: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter

    if alert_type:
        conditions.append("alert_type = :alert_type")
        params["alert_type"] = alert_type

    if search:
        conditions.append("(subject ILIKE :search OR audience_summary ILIKE :search)")
        params["search"] = f"%{search}%"

    if date_from:
        conditions.append("created_at >= :date_from")
        params["date_from"] = date_from

    if date_to:
        conditions.append("created_at <= :date_to")
        params["date_to"] = date_to

    where_clause = " AND ".join(conditions)
    offset = (page - 1) * per_page
    params["limit"] = per_page
    params["offset"] = offset

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM compliance_alerts WHERE {where_clause}"),
        params,
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text(f"""
            SELECT {ALERT_COLUMNS}
            FROM compliance_alerts
            WHERE {where_clause}
            ORDER BY created_at DESC
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    items = []
    for r in result:
        row = dict(r._mapping)
        rc = row.get("recipient_count", 0) or 0
        oc = row.get("open_count", 0) or 0
        row["open_rate"] = round((oc / rc * 100), 1) if rc > 0 else 0
        items.append(row)

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


# ── Create Alert (POST /) ───────────────────────────────────────────────────

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_alert(
    data: AlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create compliance alerts")
    import json as _json

    # Insert the alert
    result = await db.execute(
        text(f"""
            INSERT INTO compliance_alerts (
                alert_type, subject, body, from_address, states_filter,
                license_type_filter, audience_summary, recipient_count,
                status, send_timing, scheduled_at, cc_internal,
                compliance_confirmed, created_by
            ) VALUES (
                :alert_type, :subject, :body, :from_address, :states_filter::jsonb,
                :license_type_filter, :audience_summary, :recipient_count,
                :status, :send_timing, :scheduled_at, :cc_internal::jsonb,
                :compliance_confirmed, :created_by
            )
            RETURNING {ALERT_COLUMNS}
        """),
        {
            "alert_type": data.alert_type,
            "subject": data.subject,
            "body": data.body,
            "from_address": data.from_address,
            "states_filter": _json.dumps(data.states_filter),
            "license_type_filter": data.license_type_filter,
            "audience_summary": data.audience_summary,
            "recipient_count": data.recipient_count,
            "status": data.status,
            "send_timing": data.send_timing,
            "scheduled_at": data.scheduled_at,
            "cc_internal": _json.dumps(data.cc_internal),
            "compliance_confirmed": data.compliance_confirmed,
            "created_by": str(current_user.id) if hasattr(current_user, "id") and current_user.id else None,
        },
    )
    alert = dict(result.mappings().first())
    alert_id = str(alert["id"])

    # Insert recipients (batched — single round-trip via executemany)
    if data.recipients:
        await db.execute(
            text("""
                INSERT INTO compliance_alert_recipients (
                    alert_id, client_id, email_address, client_name, primary_contact_name
                ) VALUES (:alert_id, :client_id, :email, :client_name, :contact_name)
            """),
            [
                {
                    "alert_id": alert_id,
                    "client_id": r.get("client_id"),
                    "email": r.get("email"),
                    "client_name": r.get("client_name"),
                    "contact_name": r.get("primary_contact_name"),
                }
                for r in data.recipients
            ],
        )

    # If status is "sending", fire the email
    if data.status == "sending":
        try:
            from app.services.mailgun_service import send_bulk

            mg_recipients = [
                {
                    "email": r.get("email", ""),
                    "name": r.get("primary_contact_name", ""),
                    "variables": {
                        "client_name": r.get("client_name", ""),
                        "primary_contact_name": r.get("primary_contact_name", ""),
                    },
                }
                for r in data.recipients
                if r.get("email")
            ]

            mg_result = await send_bulk(
                from_address=data.from_address,
                subject=data.subject,
                body_template=data.body,
                recipients=mg_recipients,
                cc=data.cc_internal if data.cc_internal else None,
            )

            await db.execute(
                text("""
                    UPDATE compliance_alerts
                    SET status = 'sent', sent_at = NOW(),
                        mailgun_message_id = :mg_id, updated_at = NOW()
                    WHERE id = :alert_id
                """),
                {
                    "alert_id": alert_id,
                    "mg_id": mg_result.get("id", ""),
                },
            )
            alert["status"] = "sent"

        except RuntimeError as exc:
            logger.warning("Mailgun not configured: %s", exc)
            await db.execute(
                text("""
                    UPDATE compliance_alerts
                    SET status = 'failed', updated_at = NOW()
                    WHERE id = :alert_id
                """),
                {"alert_id": alert_id},
            )
            await db.commit()
            raise HTTPException(
                status_code=503,
                detail="Mailgun not configured",
            ) from exc
        except Exception as exc:
            logger.error("Failed to send alert: %s", exc)
            await db.execute(
                text("""
                    UPDATE compliance_alerts
                    SET status = 'failed', updated_at = NOW()
                    WHERE id = :alert_id
                """),
                {"alert_id": alert_id},
            )
            alert["status"] = "failed"

    await db.commit()
    try:
        await audit_service.log_activity(db, action="create", entity_type="compliance_alerts", entity_id=str(alert["id"]), user_id=None, details={})
    except Exception:
        pass
    return alert


# ── Get Alert Detail (GET /{alert_id}) ──────────────────────────────────────

@router.get("/{alert_id}")
async def get_alert(
    alert_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(f"""
            SELECT {ALERT_COLUMNS}
            FROM compliance_alerts
            WHERE id = :alert_id AND deleted_at IS NULL
        """),
        {"alert_id": str(alert_id)},
    )
    alert = result.mappings().first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert_dict = dict(alert)
    rc = alert_dict.get("recipient_count", 0) or 0
    oc = alert_dict.get("open_count", 0) or 0
    alert_dict["open_rate"] = round((oc / rc * 100), 1) if rc > 0 else 0

    # Fetch recipients
    recipients_result = await db.execute(
        text(f"""
            SELECT {RECIPIENT_COLUMNS}
            FROM compliance_alert_recipients
            WHERE alert_id = :alert_id
            ORDER BY created_at
        """),
        {"alert_id": str(alert_id)},
    )
    alert_dict["recipients"] = [dict(r._mapping) for r in recipients_result]

    return alert_dict


# ── Retry Alert (POST /{alert_id}/retry) ────────────────────────────────────

@router.post("/{alert_id}/retry")
async def retry_alert(
    alert_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to retry compliance alerts")
    # Get the alert
    result = await db.execute(
        text(f"""
            SELECT {ALERT_COLUMNS}
            FROM compliance_alerts
            WHERE id = :alert_id AND deleted_at IS NULL
        """),
        {"alert_id": str(alert_id)},
    )
    alert = result.mappings().first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert_dict = dict(alert)

    if alert_dict["status"] not in ("failed", "sending"):
        raise HTTPException(status_code=400, detail="Only failed or stuck alerts can be retried")

    # Get recipients
    recipients_result = await db.execute(
        text("""
            SELECT email_address, client_name, primary_contact_name
            FROM compliance_alert_recipients
            WHERE alert_id = :alert_id
        """),
        {"alert_id": str(alert_id)},
    )
    recipients = [dict(r._mapping) for r in recipients_result]

    try:
        from app.services.mailgun_service import send_bulk

        mg_recipients = [
            {
                "email": r["email_address"],
                "name": r.get("primary_contact_name", ""),
                "variables": {
                    "client_name": r.get("client_name", ""),
                    "primary_contact_name": r.get("primary_contact_name", ""),
                },
            }
            for r in recipients
            if r.get("email_address")
        ]

        cc_list = alert_dict.get("cc_internal") or []

        mg_result = await send_bulk(
            from_address=alert_dict["from_address"],
            subject=alert_dict["subject"],
            body_template=alert_dict["body"],
            recipients=mg_recipients,
            cc=cc_list if cc_list else None,
        )

        await db.execute(
            text("""
                UPDATE compliance_alerts
                SET status = 'sent', sent_at = NOW(),
                    mailgun_message_id = :mg_id, updated_at = NOW()
                WHERE id = :alert_id
            """),
            {
                "alert_id": str(alert_id),
                "mg_id": mg_result.get("id", ""),
            },
        )
        await db.commit()
        return {"status": "sent", "message": "Alert retried successfully"}

    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="Mailgun not configured") from exc
    except Exception as exc:
        logger.error("Retry failed for alert %s: %s", alert_id, exc)
        raise HTTPException(status_code=500, detail=str(exc)) from exc


# ── Mailgun Webhook (POST /mailgun/webhook) — NO auth ───────────────────────

@router.post("/mailgun/webhook")
async def mailgun_webhook(
    payload: dict[str, Any],
    db: AsyncSession = Depends(get_db),
):
    event_data = payload.get("event-data", {})
    event_type = event_data.get("event", "")
    message_id = event_data.get("message", {}).get("headers", {}).get("message-id", "")

    if not message_id:
        return {"status": "ignored", "reason": "no message-id"}

    status_map = {
        "delivered": "delivered",
        "opened": "opened",
        "clicked": "clicked",
        "failed": "failed",
        "bounced": "bounced",
    }

    delivery_status = status_map.get(event_type)
    if not delivery_status:
        return {"status": "ignored", "reason": f"unhandled event: {event_type}"}

    update_fields = ["delivery_status = :delivery_status"]
    params: dict[str, Any] = {
        "mg_id": message_id,
        "delivery_status": delivery_status,
    }

    if delivery_status == "delivered":
        update_fields.append("delivered_at = NOW()")
    elif delivery_status == "opened":
        update_fields.append("opened_at = NOW()")

    set_clause = ", ".join(update_fields)

    await db.execute(
        text(f"""
            UPDATE compliance_alert_recipients
            SET {set_clause}
            WHERE mailgun_message_id = :mg_id
        """),
        params,
    )

    # Update aggregate counts on the parent alert
    if delivery_status in ("delivered", "opened", "failed", "bounced"):
        count_col = {
            "delivered": "delivered_count",
            "opened": "open_count",
            "failed": "failed_count",
            "bounced": "failed_count",
        }[delivery_status]

        await db.execute(
            text(f"""
                UPDATE compliance_alerts
                SET {count_col} = {count_col} + 1, updated_at = NOW()
                WHERE id = (
                    SELECT alert_id FROM compliance_alert_recipients
                    WHERE mailgun_message_id = :mg_id
                    LIMIT 1
                )
            """),
            {"mg_id": message_id},
        )

    await db.commit()
    return {"status": "processed", "event": event_type}


# ── Test Send (POST /{alert_id}/test-send) ──────────────────────────────────

@router.post("/{alert_id}/test-send")
async def test_send(
    alert_id: UUID,
    data: TestSendRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to test-send compliance alerts")
    result = await db.execute(
        text("""
            SELECT subject, body, from_address
            FROM compliance_alerts
            WHERE id = :alert_id AND deleted_at IS NULL
        """),
        {"alert_id": str(alert_id)},
    )
    alert = result.mappings().first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    try:
        from app.services.mailgun_service import send_single

        mg_result = await send_single(
            from_address=alert["from_address"],
            to_email=data.to_email,
            subject=f"[TEST] {alert['subject']}",
            body=alert["body"],
        )
        return {"status": "sent", "message_id": mg_result.get("id", "")}

    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="Mailgun not configured") from exc
    except Exception as exc:
        logger.error("Test send failed: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc)) from exc
