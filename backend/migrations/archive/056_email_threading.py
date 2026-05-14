"""Email thread tracking + nullable client_id on support_tickets

Revision ID: 056
Revises: 055
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '056'
down_revision = '055'
branch_labels = None
depends_on = None


def upgrade():
    # 1. Make support_tickets.client_id nullable so unknown senders still create tickets
    op.execute(text("ALTER TABLE support_tickets ALTER COLUMN client_id DROP NOT NULL"))

    # 2. Add thread tracking columns
    op.execute(text("""
        ALTER TABLE support_tickets
            ADD COLUMN IF NOT EXISTS in_reply_to_message_id TEXT,
            ADD COLUMN IF NOT EXISTS thread_root_ticket_id UUID REFERENCES support_tickets(id),
            ADD COLUMN IF NOT EXISTS unassigned_sender_email TEXT
    """))

    # 3. ticket_messages — threaded conversation log
    op.execute(text("""
        CREATE TABLE IF NOT EXISTS ticket_messages (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            ticket_id       UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
            direction       VARCHAR(10) NOT NULL CHECK (direction IN ('inbound','outbound')),
            from_email      TEXT,
            to_email        TEXT,
            body_text       TEXT,
            body_html       TEXT,
            mailgun_message_id TEXT,
            sent_by_user_id UUID,
            created_at      TIMESTAMPTZ DEFAULT NOW()
        )
    """))

    op.execute(text("CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket_id ON ticket_messages(ticket_id)"))
    op.execute(text("CREATE INDEX IF NOT EXISTS idx_support_tickets_mailgun_mid ON support_tickets(mailgun_message_id) WHERE mailgun_message_id IS NOT NULL"))
    op.execute(text("CREATE INDEX IF NOT EXISTS idx_support_tickets_in_reply ON support_tickets(in_reply_to_message_id) WHERE in_reply_to_message_id IS NOT NULL"))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS ticket_messages"))
    op.execute(text("ALTER TABLE support_tickets ADD CONSTRAINT support_tickets_client_id_fkey FOREIGN KEY (client_id) REFERENCES clients(id) NOT VALID"))
