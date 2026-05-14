"""107 — Add message_kind + metadata to ticket_messages.

The ticket messages table currently only supports inbound/outbound email.
To support call logs, internal notes, and other timeline entry types
without a new table, we extend the same row with:

- message_kind TEXT: 'email' (default), 'call_log', 'note', 'system'
- metadata     JSONB: arbitrary payload (call duration/outcome, note
                      author visibility, etc.)

Existing rows are backfilled to message_kind='email' since every row
today represents an email message.

Revision ID: 107
Revises: 106
"""
from alembic import op


revision = "107"
down_revision = "106"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE ticket_messages "
        "ADD COLUMN IF NOT EXISTS message_kind TEXT NOT NULL DEFAULT 'email'"
    )
    op.execute(
        "ALTER TABLE ticket_messages "
        "ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket_kind "
        "ON ticket_messages(ticket_id, message_kind)"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_ticket_messages_ticket_kind")
    op.execute("ALTER TABLE ticket_messages DROP COLUMN IF EXISTS metadata")
    op.execute("ALTER TABLE ticket_messages DROP COLUMN IF EXISTS message_kind")
