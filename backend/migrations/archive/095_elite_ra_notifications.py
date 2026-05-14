"""Add data JSONB column to notifications + user_notification_preferences table.

Supports Elite RA notification system (ERA-503): assignment, payment,
filing completion, renewal, overdue, approval, deadline events.

Revision ID: 095
Revises: 094
"""

revision = "095"
down_revision = "094"

from alembic import op


def upgrade() -> None:
    # Add data column to existing notifications table for structured event metadata
    op.execute("""
        ALTER TABLE notifications
            ADD COLUMN IF NOT EXISTS data JSONB DEFAULT '{}';
    """)

    # User-level notification preferences per event type
    op.execute("""
        CREATE TABLE IF NOT EXISTS user_notification_preferences (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id       UUID,
            user_id         TEXT NOT NULL,
            event_type      TEXT NOT NULL,
            email_enabled   BOOLEAN NOT NULL DEFAULT TRUE,
            in_app_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (tenant_id, user_id, event_type)
        );
        CREATE INDEX IF NOT EXISTS idx_unp_user_id
            ON user_notification_preferences(user_id);
        CREATE INDEX IF NOT EXISTS idx_unp_tenant_user
            ON user_notification_preferences(tenant_id, user_id);
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS user_notification_preferences CASCADE;")
    op.execute("ALTER TABLE notifications DROP COLUMN IF EXISTS data;")
