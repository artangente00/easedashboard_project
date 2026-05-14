"""Activity Log endpoint — unified audit feed for licensing changes."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/clients/{client_id}/activity-log", tags=["activity-log"])


@router.get("")
async def list_activity_log(
    client_id: UUID,
    event_type: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Unified activity feed from multiple audit sources."""
    cid = str(client_id)
    all_items = []

    # 1. Audit log entries (from audit_service)
    try:
        audit_params: dict = {"cid": cid}
        audit_conditions = ["client_id = :cid"]
        if event_type:
            audit_conditions.append("entity_type = :etype")
            audit_params["etype"] = event_type
        audit_where = " AND ".join(audit_conditions)
        audit_rows = await db.execute(
            text(
                f"SELECT id, action, entity_type, entity_id, user_name, user_email, "
                f"details, created_at "
                f"FROM audit_log_entries "
                f"WHERE {audit_where} "
                f"ORDER BY created_at DESC LIMIT 200"
            ),
            audit_params,
        )
        for r in audit_rows:
            m = r._mapping
            all_items.append({
                "id": str(m["id"]),
                "timestamp": str(m["created_at"]) if m["created_at"] else None,
                "event_type": m["entity_type"],
                "action": m["action"],
                "description": f"{m['action']} {m['entity_type']}",
                "performed_by": m["user_name"] or m["user_email"] or "System",
                "details": m.get("details"),
                "source": "audit_log",
            })
    except Exception:
        pass  # Table may not exist yet

    # 2. Obligation fulfillments
    try:
        obl_params: dict = {"cid": cid}
        obl_conditions = ["of2.client_id = :cid"]
        obl_where = " AND ".join(obl_conditions)
        obl_rows = await db.execute(
            text(
                f"SELECT of2.id, of2.obligation_id, of2.status, of2.completed_at, "
                f"of2.completed_by_user_id, of2.notes, of2.created_at, "
                f"ot.obligation_name, ot.state_code "
                f"FROM obligation_fulfillments of2 "
                f"LEFT JOIN obligation_instances oi ON of2.obligation_id = oi.id "
                f"LEFT JOIN obligation_templates ot ON oi.template_id = ot.id "
                f"WHERE {obl_where} "
                f"ORDER BY of2.created_at DESC LIMIT 200"
            ),
            obl_params,
        )
        for r in obl_rows:
            m = r._mapping
            all_items.append({
                "id": str(m["id"]),
                "timestamp": str(m["completed_at"] or m["created_at"]),
                "event_type": "obligation",
                "action": m["status"] or "completed",
                "description": f"Obligation: {m.get('obligation_name') or 'Unknown'}",
                "state": m.get("state_code"),
                "performed_by": "System",
                "source": "obligation_fulfillment",
            })
    except Exception:
        pass

    # 3. Cascade trigger log
    try:
        casc_rows = await db.execute(
            text(
                "SELECT id, rule_id, rule_name, entity_type, entity_id, "
                "action_type, outcome, outcome_detail, "
                "from_state, to_state, fired_at "
                "FROM cascade_trigger_log "
                "WHERE client_id = :cid "
                "ORDER BY fired_at DESC LIMIT 100"
            ),
            {"cid": cid},
        )
        for r in casc_rows:
            m = r._mapping
            all_items.append({
                "id": str(m["id"]),
                "timestamp": str(m["fired_at"]) if m["fired_at"] else None,
                "event_type": "cascade",
                "action": m["action_type"] or "triggered",
                "description": f"Cascade: {m.get('rule_name') or m['action_type'] or ''} on {m['entity_type'] or ''}",
                "performed_by": "Automation",
                "details": m.get("outcome_detail"),
                "source": "cascade_trigger",
            })
    except Exception:
        pass

    # 4. Company license events (filings, renewals)
    try:
        ev_params: dict = {"cid": cid}
        ev_conditions = ["client_id = :cid"]
        if state:
            ev_conditions.append("jurisdiction = :state")
            ev_params["state"] = state
        ev_where = " AND ".join(ev_conditions)
        ev_rows = await db.execute(
            text(
                f"SELECT id, entity_name, jurisdiction, event_name, event_type, "
                f"event_due_date, status, completed_date, notes, created_at "
                f"FROM company_license_events "
                f"WHERE {ev_where} "
                f"ORDER BY created_at DESC LIMIT 200"
            ),
            ev_params,
        )
        for r in ev_rows:
            m = r._mapping
            all_items.append({
                "id": str(m["id"]),
                "timestamp": str(m["completed_date"] or m["created_at"]),
                "event_type": m["event_type"] or "filing",
                "action": m["status"] or "created",
                "description": f"{m['event_name']} — {m['entity_name'] or ''}",
                "state": m.get("jurisdiction"),
                "performed_by": "System",
                "source": "license_event",
            })
    except Exception:
        pass

    # Sort all items by timestamp descending
    all_items.sort(key=lambda x: x.get("timestamp") or "", reverse=True)

    # Apply state filter if specified
    if state:
        all_items = [i for i in all_items if i.get("state", "").upper() == state.upper() or not i.get("state")]

    total = len(all_items)
    page = all_items[offset:offset + limit]

    return {"items": page, "total": total}
