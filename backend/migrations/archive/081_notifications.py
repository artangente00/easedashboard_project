"""Add notifications table for in-app alerts (follow-up reminders, etc.)

Revision ID: 081
Revises: 080
"""

revision = "081"
down_revision = "080"

from alembic import op


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS notifications (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id       UUID,
            user_id         TEXT,
            type            TEXT NOT NULL DEFAULT 'FOLLOW_UP_REMINDER',
            title           TEXT NOT NULL,
            body            TEXT,
            link            TEXT,
            read            BOOLEAN NOT NULL DEFAULT FALSE,
            dismissed        BOOLEAN NOT NULL DEFAULT FALSE,
            entity_type     TEXT,
            entity_id       TEXT,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_notifications_user_id ON notifications(user_id);
        CREATE INDEX idx_notifications_tenant_read ON notifications(tenant_id, read);
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS notifications CASCADE;")
