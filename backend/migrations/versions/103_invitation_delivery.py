"""103 — Invitation delivery tracking columns.

Adds columns to the `invitations` table for Mailgun webhook-driven delivery
state. Mailgun webhooks fire for delivered / bounced / failed / complained
events and update these columns so admins can see real deliverability
status instead of assuming every 'pending' invite reached its recipient.

Revision ID: 103
Revises: 102
"""
from alembic import op


revision = "103"
down_revision = "102"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE invitations
          ADD COLUMN IF NOT EXISTS delivery_status TEXT NOT NULL DEFAULT 'pending',
          ADD COLUMN IF NOT EXISTS delivery_detail TEXT,
          ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS delivery_events JSONB NOT NULL DEFAULT '[]'::jsonb
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_invitations_delivery_status "
        "ON invitations(delivery_status)"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_invitations_delivery_status")
    op.execute(
        """
        ALTER TABLE invitations
          DROP COLUMN IF EXISTS delivery_events,
          DROP COLUMN IF EXISTS delivered_at,
          DROP COLUMN IF EXISTS delivery_detail,
          DROP COLUMN IF EXISTS delivery_status
        """
    )
