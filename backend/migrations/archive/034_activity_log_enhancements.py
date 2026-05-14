"""034 — Activity log: ensure audit_log_entries table + add client_name/user_name/ip_address

Revision ID: 034
Revises: 033
Create Date: 2026-03-02
"""
from alembic import op
import sqlalchemy as sa

revision = "034"
down_revision = "033"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create table if not exists (idempotent)
    op.execute("""
        CREATE TABLE IF NOT EXISTS audit_log_entries (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            action TEXT NOT NULL,
            entity_type TEXT NOT NULL,
            entity_id TEXT,
            user_id TEXT,
            user_name TEXT,
            user_email TEXT,
            organization_id TEXT,
            client_id TEXT,
            client_name TEXT,
            ip_address TEXT,
            user_agent TEXT,
            details JSONB,
            created_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # Add new columns if table already existed without them (idempotent)
    op.execute("ALTER TABLE audit_log_entries ADD COLUMN IF NOT EXISTS user_name TEXT")
    op.execute("ALTER TABLE audit_log_entries ADD COLUMN IF NOT EXISTS user_email TEXT")
    op.execute("ALTER TABLE audit_log_entries ADD COLUMN IF NOT EXISTS client_name TEXT")
    op.execute("ALTER TABLE audit_log_entries ADD COLUMN IF NOT EXISTS ip_address TEXT")
    op.execute("ALTER TABLE audit_log_entries ADD COLUMN IF NOT EXISTS user_agent TEXT")

    # Indexes
    op.execute("CREATE INDEX IF NOT EXISTS idx_audit_log_client_id ON audit_log_entries(client_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log_entries(user_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_audit_log_entity_type ON audit_log_entries(entity_type)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log_entries(action)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log_entries(created_at DESC)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_audit_log_org_id ON audit_log_entries(organization_id)")


def downgrade() -> None:
    pass  # Never drop audit logs
