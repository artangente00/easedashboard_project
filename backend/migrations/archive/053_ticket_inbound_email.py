"""053 — Add inbound email fields to support_tickets

Revision ID: 053
Revises: 052
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text

revision = '053'
down_revision = '052'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()
    conn.execute(text("""
        ALTER TABLE support_tickets
            ADD COLUMN IF NOT EXISTS source          TEXT DEFAULT 'portal',
            ADD COLUMN IF NOT EXISTS sender_email    TEXT,
            ADD COLUMN IF NOT EXISTS sender_name     TEXT,
            ADD COLUMN IF NOT EXISTS reply_to        TEXT,
            ADD COLUMN IF NOT EXISTS mailgun_message_id TEXT,
            ADD COLUMN IF NOT EXISTS email_subject   TEXT,
            ADD COLUMN IF NOT EXISTS email_body_text TEXT,
            ADD COLUMN IF NOT EXISTS inbox_address   TEXT;
    """))
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_support_tickets_source
            ON support_tickets (source);
        CREATE INDEX IF NOT EXISTS idx_support_tickets_sender_email
            ON support_tickets (sender_email);
        CREATE INDEX IF NOT EXISTS idx_support_tickets_mailgun_message_id
            ON support_tickets (mailgun_message_id);
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("""
        ALTER TABLE support_tickets
            DROP COLUMN IF EXISTS source,
            DROP COLUMN IF EXISTS sender_email,
            DROP COLUMN IF EXISTS sender_name,
            DROP COLUMN IF EXISTS reply_to,
            DROP COLUMN IF EXISTS mailgun_message_id,
            DROP COLUMN IF EXISTS email_subject,
            DROP COLUMN IF EXISTS email_body_text,
            DROP COLUMN IF EXISTS inbox_address;
    """))
