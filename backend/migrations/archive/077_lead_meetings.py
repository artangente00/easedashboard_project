"""Create lead_meetings table for Firefly notes → leads integration.

When a Fireflies.ai meeting transcript has a participant whose email
matches a lead's email, the meeting details are stored here.
"""

from alembic import op
from sqlalchemy import text


revision = "077"
down_revision = "076"


def upgrade():
    conn = op.get_bind()
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS lead_meetings (
            id TEXT NOT NULL PRIMARY KEY,
            lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
            fireflies_meeting_id TEXT,
            title TEXT,
            meeting_date TIMESTAMPTZ(6),
            duration_minutes INTEGER,
            summary_overview TEXT,
            summary_action_items JSONB,
            attendees JSONB,
            fireflies_meeting_url TEXT,
            created_at TIMESTAMPTZ(6) DEFAULT now()
        );

        CREATE INDEX IF NOT EXISTS idx_lead_meetings_lead_id
            ON lead_meetings(lead_id);

        CREATE UNIQUE INDEX IF NOT EXISTS idx_lead_meetings_unique
            ON lead_meetings(lead_id, fireflies_meeting_id);
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("""
        DROP TABLE IF EXISTS lead_meetings;
    """))
