"""110 — Point ticket_messages.ticket_id at support_tickets.

Same drift pattern as migration 108 did for ticket_attachments: the
legacy FK on ticket_messages.ticket_id references the older `tickets`
table, but current support code writes into `support_tickets`. Every
INSERT into ticket_messages for a real support ticket therefore
violates the FK with ForeignKeyViolationError, which took down call
logs and the escalation system-entry the moment they tried to append
a row.

Any pre-existing rows pointing to the legacy tickets table are left
as orphans (not deleted) — same rationale as 108.

Revision ID: 110
Revises: 109
"""
from alembic import op


revision = "110"
down_revision = "109"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE ticket_messages "
        "DROP CONSTRAINT IF EXISTS ticket_messages_ticket_id_fkey"
    )
    op.execute(
        "ALTER TABLE ticket_messages "
        "ADD CONSTRAINT ticket_messages_ticket_id_fkey "
        "FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE ticket_messages "
        "DROP CONSTRAINT IF EXISTS ticket_messages_ticket_id_fkey"
    )
    op.execute(
        "ALTER TABLE ticket_messages "
        "ADD CONSTRAINT ticket_messages_ticket_id_fkey "
        "FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE"
    )
