"""108 — Point ticket_attachments.ticket_id at support_tickets.

The legacy ticket_attachments FK references the older `tickets` table;
current support code inserts into `support_tickets`. This was never
exercised because no attachment endpoints existed. Before we wire up
upload/list/download, re-point the FK so inserts won't violate it.

Existing rows (if any) referencing the legacy tickets table are left
in place as orphans — they aren't reachable via the new UI and
deleting them would require knowing whether the old system is still
used elsewhere.

Revision ID: 108
Revises: 107
"""
from alembic import op


revision = "108"
down_revision = "107"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE ticket_attachments "
        "DROP CONSTRAINT IF EXISTS ticket_attachments_ticket_id_fkey"
    )
    op.execute(
        "ALTER TABLE ticket_attachments "
        "ADD CONSTRAINT ticket_attachments_ticket_id_fkey "
        "FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE ticket_attachments "
        "DROP CONSTRAINT IF EXISTS ticket_attachments_ticket_id_fkey"
    )
    op.execute(
        "ALTER TABLE ticket_attachments "
        "ADD CONSTRAINT ticket_attachments_ticket_id_fkey "
        "FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE"
    )
