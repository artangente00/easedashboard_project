"""044 — Fireflies huddle integration columns

Adds Fireflies-sourced fields to compliance_huddle_meetings and
fireflies_unmatched_meetings, plus a source index.

Revision ID: 044
Revises: 043
Create Date: 2026-03-02
"""
from alembic import op

revision = '044'
down_revision = '043'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── compliance_huddle_meetings additions ─────────────────────────
    op.execute("""
        ALTER TABLE compliance_huddle_meetings
            ADD COLUMN IF NOT EXISTS title VARCHAR,
            ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
            ADD COLUMN IF NOT EXISTS attendees JSONB DEFAULT '[]'::jsonb,
            ADD COLUMN IF NOT EXISTS summary_overview TEXT,
            ADD COLUMN IF NOT EXISTS summary_action_items JSONB DEFAULT '[]'::jsonb,
            ADD COLUMN IF NOT EXISTS summary_bullets TEXT,
            ADD COLUMN IF NOT EXISTS participants_matched JSONB DEFAULT '[]'::jsonb,
            ADD COLUMN IF NOT EXISTS source VARCHAR DEFAULT 'manual',
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL
    """)

    # ── fireflies_unmatched_meetings additions ───────────────────────
    op.execute("""
        ALTER TABLE fireflies_unmatched_meetings
            ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
            ADD COLUMN IF NOT EXISTS summary_overview TEXT,
            ADD COLUMN IF NOT EXISTS summary_action_items JSONB DEFAULT '[]'::jsonb
    """)

    # ── index ────────────────────────────────────────────────────────
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_huddle_meetings_source
            ON compliance_huddle_meetings(source)
    """)


def downgrade() -> None:
    pass  # intentionally non-destructive
