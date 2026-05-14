"""Shared constants for the Elite RA service order subsystem.

Extracted here to avoid circular imports between service_orders,
billing_rules, service_order_task_sync, and tasks endpoints.
"""
from __future__ import annotations

from decimal import Decimal

# ── Default Elite service fee (fallback when elite_pricing table has no match) ─
DEFAULT_ELITE_FEE = Decimal("100.00")

# ── Active RA statuses — used by both service_orders.py and billing_rules.py ──
# An RA subscription is considered "active" if it's in any of these statuses.
ACTIVE_RA_STATUSES = (
    "paid",
    "ready_to_file",
    "assigned",
    "in_progress",
    "submitted_to_state",
    "pending_invoice",
    "invoice_sent",
)

# ── Service order status workflow ─────────────────────────────────────────────
STATUS_TRANSITIONS: dict[str, list[str]] = {
    "pending_approval": ["pending_invoice", "on_hold"],
    "pending_invoice": ["invoice_sent"],
    "invoice_sent": ["paid", "overdue"],
    "paid": ["ready_to_file"],
    "ready_to_file": ["assigned"],
    "assigned": ["in_progress", "on_hold"],
    "in_progress": ["submitted_to_state", "on_hold"],
    "submitted_to_state": ["completed", "on_hold"],
    "on_hold": ["in_progress", "assigned", "ready_to_file"],
    "overdue": ["paid"],
}
