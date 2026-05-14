"""109 — Backfill missing email columns on ticket_messages.

Archived migration 056 tried to CREATE TABLE IF NOT EXISTS ticket_messages
with from_email/to_email/mailgun_message_id/sent_by_user_id, but the
baseline SQL already created the table with a DIFFERENT shape
(author_user_id, email_parsed_from[], etc). Because of IF NOT EXISTS,
056 silently no-opped — so every endpoint that SELECTs or INSERTs the
newer columns has been 500'ing in prod ever since (most obviously the
inbound email webhook and /tickets/{id}/messages).

This migration brings the live schema in line with what the code
assumes. Existing columns are left untouched; the new columns are
nullable so backfill is a no-op.

Revision ID: 109
Revises: 108
"""
from alembic import op


revision = "109"
down_revision = "108"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE ticket_messages "
        "ADD COLUMN IF NOT EXISTS from_email TEXT, "
        "ADD COLUMN IF NOT EXISTS to_email TEXT, "
        "ADD COLUMN IF NOT EXISTS mailgun_message_id TEXT, "
        "ADD COLUMN IF NOT EXISTS sent_by_user_id UUID"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_ticket_messages_mailgun_mid "
        "ON ticket_messages(mailgun_message_id) "
        "WHERE mailgun_message_id IS NOT NULL"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_ticket_messages_mailgun_mid")
    op.execute(
        "ALTER TABLE ticket_messages "
        "DROP COLUMN IF EXISTS sent_by_user_id, "
        "DROP COLUMN IF EXISTS mailgun_message_id, "
        "DROP COLUMN IF EXISTS to_email, "
        "DROP COLUMN IF EXISTS from_email"
    )
