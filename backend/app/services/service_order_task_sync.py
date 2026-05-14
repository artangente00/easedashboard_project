"""ERA-403: Bidirectional sync between service orders and the tasks system.

When a service order transitions to 'assigned' or 'ready_to_file', a task is
auto-created in the tasks table (if auto_create_tasks_for_orders is enabled).
Status changes in either direction are propagated with loop-prevention.
"""
from __future__ import annotations

import logging
from typing import Any, Optional
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

# ── Status mapping: service order → task ─────────────────────────────
ORDER_STATUS_TO_TASK: dict[str, str] = {
    "assigned": "open",
    "in_progress": "in_progress",
    "submitted_to_state": "in_progress",
    "completed": "completed",
    "on_hold": "blocked",
}

# ── Status mapping: task → service order ─────────────────────────────
TASK_STATUS_TO_ORDER: dict[str, str] = {
    "in_progress": "in_progress",
    "completed": "completed",
    "blocked": "on_hold",
}

# ── Priority mapping: service order → task ───────────────────────────
ORDER_PRIORITY_TO_TASK: dict[str, str] = {
    "urgent": "high",
    "high": "high",
    "normal": "medium",
}

# ── Filing type display names ────────────────────────────────────────
FILING_TYPE_LABELS: dict[str, str] = {
    "registered_agent": "Registered Agent",
    "corp_annual_report": "Corp Annual Report",
    "llc_annual_report": "LLC Annual Report",
    "dba_trade_name": "DBA / Trade Name",
    "amendment": "Amendment",
    "change_of_agent": "Change of Agent",
    "dissolution": "Dissolution",
    "withdrawal": "Withdrawal",
    "foreign_qualification": "Foreign Qualification",
    "conversion": "Conversion",
    "reinstatement": "Reinstatement",
    "certificate_of_good_standing": "Certificate of Good Standing",
    "miscellaneous": "Miscellaneous",
    "other": "Other",
}

# Statuses that trigger auto-creation of a linked task
TASK_CREATION_TRIGGERS = {"assigned", "ready_to_file"}


async def get_setting_auto_create(db: AsyncSession) -> bool:
    """Check if auto task creation is enabled (defaults to true)."""
    result = await db.execute(
        text(
            "SELECT value FROM tenant_settings "
            "WHERE key = 'auto_create_tasks_for_orders' "
            "AND (tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true' "
            "     OR tenant_id IS NULL) "
            "LIMIT 1"
        )
    )
    row = result.first()
    if row is None:
        return True
    return str(row[0]).lower() in ("true", "1", "yes")


async def create_task_for_order(
    db: AsyncSession,
    order: dict[str, Any],
    *,
    client_name: Optional[str] = None,
) -> Optional[dict[str, Any]]:
    """Create a task linked to a service order. Returns the new task row or None."""
    order_id = str(order["id"])

    # Already linked?
    if order.get("task_id"):
        logger.debug("Order %s already has task_id=%s, skipping creation", order_id, order["task_id"])
        return None

    # Check setting
    if not await get_setting_auto_create(db):
        logger.debug("auto_create_tasks_for_orders is disabled, skipping")
        return None

    # Fetch client name if not provided
    if not client_name:
        client_row = await db.execute(
            text("SELECT name FROM clients WHERE id = :cid AND deleted_at IS NULL"),
            {"cid": str(order["client_id"])},
        )
        r = client_row.first()
        client_name = r[0] if r else "Unknown Client"

    filing_label = FILING_TYPE_LABELS.get(order.get("filing_type", ""), order.get("filing_type", "Filing"))
    jurisdiction = order.get("jurisdiction_name") or order.get("jurisdiction_code", "")

    title = f"{filing_label} — {jurisdiction} for {client_name}"
    description = (
        f"Service order #{order_id}. "
        f"{filing_label} filing. "
        f"Speed: {order.get('speed_tier', 'standard')}."
    )
    if order.get("due_date"):
        description += f" Due: {order['due_date']}."

    task_status = ORDER_STATUS_TO_TASK.get(order.get("status", ""), "open")
    task_priority = ORDER_PRIORITY_TO_TASK.get(order.get("priority", "normal"), "medium")

    result = await db.execute(
        text(
            "INSERT INTO tasks "
            "(id, client_id, title, description, status, priority, due_date, "
            " assigned_to_id, service_order_id, created_at, updated_at) "
            "VALUES (gen_random_uuid(), :client_id, :title, :description, :status, "
            " :priority, :due_date, :assigned_to_id, :service_order_id, now(), now()) "
            "RETURNING id, client_id, title, description, status, priority, due_date, "
            " assigned_to_id, service_order_id, created_at, updated_at"
        ),
        {
            "client_id": str(order["client_id"]),
            "title": title,
            "description": description,
            "status": task_status,
            "priority": task_priority,
            "due_date": order.get("due_date"),
            "assigned_to_id": str(order["assigned_to"]) if order.get("assigned_to") else None,
            "service_order_id": order_id,
        },
    )
    task_row = result.first()
    if not task_row:
        return None

    task = dict(task_row._mapping)
    task_id = str(task["id"])

    # Store task_id back on the service order
    await db.execute(
        text("UPDATE service_orders SET task_id = :tid, updated_at = now() WHERE id = :oid"),
        {"tid": task_id, "oid": order_id},
    )

    logger.info("Created task %s for service order %s", task_id, order_id)
    return task


async def sync_order_status_to_task(
    db: AsyncSession,
    order_id: str,
    new_order_status: str,
    *,
    _from_task_sync: bool = False,
) -> None:
    """When a service order status changes, update the linked task."""
    if _from_task_sync:
        return

    task_status = ORDER_STATUS_TO_TASK.get(new_order_status)
    if task_status is None:
        return

    # Find linked task (tenant isolation via service_order join)
    result = await db.execute(
        text(
            "SELECT t.id, t.status FROM tasks t "
            "JOIN service_orders so ON so.id = t.service_order_id "
            "WHERE t.service_order_id = :oid AND t.deleted_at IS NULL "
            "AND (so.tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true') "
            "LIMIT 1"
        ),
        {"oid": order_id},
    )
    task = result.first()
    if not task:
        return

    current_task_status = task[1]
    if current_task_status == task_status:
        return

    # Don't reopen completed/cancelled tasks
    if current_task_status in ("completed", "cancelled"):
        return

    set_parts = ["status = :status", "updated_at = now()"]
    params: dict[str, Any] = {"tid": str(task[0]), "status": task_status}

    if task_status == "completed":
        set_parts.append("completed_at = now()")

    await db.execute(
        text(f"UPDATE tasks SET {', '.join(set_parts)} WHERE id = :tid"),
        params,
    )
    logger.info(
        "Synced order %s status '%s' → task %s status '%s'",
        order_id, new_order_status, task[0], task_status,
    )


async def sync_task_status_to_order(
    db: AsyncSession,
    task_id: str,
    new_task_status: str,
) -> Optional[str]:
    """When a task status changes, update the linked service order.

    Returns the new order status if updated, else None.
    """
    order_status = TASK_STATUS_TO_ORDER.get(new_task_status)
    if order_status is None:
        return None

    # Find linked order via task's service_order_id
    result = await db.execute(
        text("SELECT service_order_id FROM tasks WHERE id = :tid AND deleted_at IS NULL"),
        {"tid": task_id},
    )
    row = result.first()
    if not row or not row[0]:
        return None

    order_id = str(row[0])

    # Check current order status (with tenant isolation)
    order_result = await db.execute(
        text(
            "SELECT status FROM service_orders "
            "WHERE id = :oid AND deleted_at IS NULL "
            "AND (tenant_id = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true')"
        ),
        {"oid": order_id},
    )
    order_row = order_result.first()
    if not order_row:
        return None

    current_order_status = order_row[0]
    if current_order_status == order_status:
        return None

    # Don't update completed orders
    if current_order_status == "completed":
        return None

    # Validate the transition is allowed (shared constant avoids circular import)
    from app.core.constants import STATUS_TRANSITIONS

    allowed = STATUS_TRANSITIONS.get(current_order_status, [])
    if order_status not in allowed:
        logger.warning(
            "Task %s status '%s' maps to order status '%s' but transition "
            "'%s' → '%s' is not allowed, skipping",
            task_id, new_task_status, order_status, current_order_status, order_status,
        )
        return None

    set_parts = ["status = :status", "updated_at = now()"]
    params: dict[str, Any] = {"oid": order_id, "status": order_status}

    if order_status == "completed":
        set_parts.append("completed_at = now()")

    await db.execute(
        text(f"UPDATE service_orders SET {', '.join(set_parts)} WHERE id = :oid"),
        params,
    )
    logger.info(
        "Synced task %s status '%s' → order %s status '%s'",
        task_id, new_task_status, order_id, order_status,
    )
    return order_status


async def link_task_to_order(
    db: AsyncSession,
    order_id: str,
    task_id: str,
) -> None:
    """Manually link an existing task to a service order (bidirectional)."""
    await db.execute(
        text("UPDATE service_orders SET task_id = :tid, updated_at = now() WHERE id = :oid"),
        {"tid": task_id, "oid": order_id},
    )
    await db.execute(
        text("UPDATE tasks SET service_order_id = :oid, updated_at = now() WHERE id = :tid"),
        {"tid": task_id, "oid": order_id},
    )
    await db.commit()


async def unlink_task_from_order(
    db: AsyncSession,
    order_id: str,
) -> None:
    """Remove the task ↔ order link (does not delete the task)."""
    await db.execute(
        text("UPDATE tasks SET service_order_id = NULL, updated_at = now() WHERE service_order_id = :oid"),
        {"oid": order_id},
    )
    await db.execute(
        text("UPDATE service_orders SET task_id = NULL, updated_at = now() WHERE id = :oid"),
        {"oid": order_id},
    )
    await db.commit()
