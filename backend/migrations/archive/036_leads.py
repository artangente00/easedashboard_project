"""036 — Leads CRM tables

Revision ID: 036
Revises: 035
Create Date: 2026-03-02
"""
from alembic import op

revision = "036"
down_revision = "035"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS leads (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            status TEXT NOT NULL DEFAULT 'LEAD_RECEIVED',
            priority TEXT NOT NULL DEFAULT 'MEDIUM',
            lead_owner_id TEXT,
            lead_owner_name TEXT,
            first_name TEXT,
            last_name TEXT,
            full_name TEXT,
            email TEXT,
            cell_phone TEXT,
            business_phone TEXT,
            company_name TEXT,
            company_website TEXT,
            company_nmls_id TEXT,
            relationship_type TEXT DEFAULT 'PROSPECT',
            lead_source TEXT DEFAULT 'OTHER',
            lead_source_detail TEXT,
            interested_in TEXT[] DEFAULT '{}',
            priority_tags TEXT[] DEFAULT '{}',
            lead_score INTEGER DEFAULT 0,
            company_size_lo_count INTEGER,
            states_licensed TEXT[] DEFAULT '{}',
            annual_loan_volume_range TEXT DEFAULT 'UNKNOWN',
            subscribe_compliance_digest BOOLEAN DEFAULT TRUE,
            how_can_ease_help TEXT,
            details_internal TEXT,
            next_follow_up_at TIMESTAMPTZ,
            last_activity_at TIMESTAMPTZ DEFAULT now(),
            converted_client_id TEXT,
            converted_at TIMESTAMPTZ,
            watchers TEXT[] DEFAULT '{}',
            archived BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS lead_notes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
            author_id TEXT,
            author_name TEXT,
            content TEXT NOT NULL,
            is_pinned BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS lead_activities (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
            actor_id TEXT,
            actor_name TEXT,
            type TEXT NOT NULL,
            summary TEXT NOT NULL,
            details TEXT,
            timestamp TIMESTAMPTZ DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS lead_attachments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
            file_name TEXT NOT NULL,
            file_url TEXT NOT NULL,
            file_type TEXT,
            file_size INTEGER,
            uploaded_by_id TEXT,
            uploaded_by_name TEXT,
            created_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
        CREATE INDEX IF NOT EXISTS idx_leads_owner ON leads(lead_owner_id);
        CREATE INDEX IF NOT EXISTS idx_leads_priority ON leads(priority);
        CREATE INDEX IF NOT EXISTS idx_leads_archived ON leads(archived);
        CREATE INDEX IF NOT EXISTS idx_leads_next_followup ON leads(next_follow_up_at);
        CREATE INDEX IF NOT EXISTS idx_leads_updated ON leads(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_lead_notes_lead ON lead_notes(lead_id);
        CREATE INDEX IF NOT EXISTS idx_lead_activities_lead ON lead_activities(lead_id);
        CREATE INDEX IF NOT EXISTS idx_lead_attachments_lead ON lead_attachments(lead_id);
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS lead_attachments")
    op.execute("DROP TABLE IF EXISTS lead_activities")
    op.execute("DROP TABLE IF EXISTS lead_notes")
    op.execute("DROP TABLE IF EXISTS leads")
