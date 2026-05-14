"""Add support_ticket_related_records table for linking tickets to entities.

Revision ID: 074
Revises: 073
Create Date: 2026-03-05
"""
from alembic import op
from sqlalchemy import text

revision = '074'
down_revision = '073'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(text("""
        CREATE TABLE IF NOT EXISTS support_ticket_related_records (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
            related_type TEXT NOT NULL,
            related_id TEXT NOT NULL,
            related_name TEXT,
            relationship_type TEXT DEFAULT 'related',
            created_at TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(ticket_id, related_type, related_id)
        )
    """))
    op.execute(text(
        "CREATE INDEX IF NOT EXISTS idx_support_ticket_related_records_ticket_id "
        "ON support_ticket_related_records(ticket_id)"
    ))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS support_ticket_related_records"))
