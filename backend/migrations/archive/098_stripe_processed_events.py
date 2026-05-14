"""098 — Add stripe_processed_events table for webhook idempotency.

Stores Stripe event IDs to prevent duplicate processing of webhook events.
UNIQUE constraint on stripe_event_id ensures at-most-once processing.

Revision ID: 098
Revises: 097
"""
from alembic import op
from sqlalchemy import text

revision = "098"
down_revision = "097"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS stripe_processed_events (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            stripe_event_id     TEXT NOT NULL,
            event_type          TEXT NOT NULL,
            processed_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
            result_summary      TEXT,
            CONSTRAINT uq_stripe_processed_events_event_id
                UNIQUE (stripe_event_id)
        );
        CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_event_id
            ON stripe_processed_events (stripe_event_id);
        CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_processed_at
            ON stripe_processed_events (processed_at);
    """))


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS stripe_processed_events CASCADE;")
