"""Create lead_research_cache table for AI Lead Research Agent results."""

from alembic import op
from sqlalchemy import text


revision = "079"
down_revision = "078"


def upgrade():
    conn = op.get_bind()
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS lead_research_cache (
            id TEXT NOT NULL PRIMARY KEY,
            lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
            research_data JSONB NOT NULL,
            sources JSONB,
            generated_at TIMESTAMPTZ(6) DEFAULT now(),
            expires_at TIMESTAMPTZ(6) DEFAULT (now() + interval '7 days')
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_lead_research_lead
            ON lead_research_cache(lead_id);
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS lead_research_cache;"))
