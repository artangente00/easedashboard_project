"""106 — Add sla_paused_at to support_tickets for SLA pause/resume.

When a ticket moves to a "pending on client" status, the SLA clock should
pause. When the client responds (status moves back to open/in-progress),
the clock resumes. We track this by stamping sla_paused_at on pause, then
on resume we add elapsed-paused-duration to sla_due_at and null out
sla_paused_at.

Breach queries must also exclude tickets where sla_paused_at IS NOT NULL
(clock is currently paused, not actively running).

Revision ID: 106
Revises: 105
"""
from alembic import op


revision = "106"
down_revision = "105"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE support_tickets "
        "ADD COLUMN IF NOT EXISTS sla_paused_at TIMESTAMPTZ"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE support_tickets DROP COLUMN IF EXISTS sla_paused_at")
