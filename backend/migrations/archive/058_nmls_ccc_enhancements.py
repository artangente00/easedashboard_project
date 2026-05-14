"""058 — NMLS CCC enhancements: cascade pending table, SLA dates, classification risk

Adds:
- nmls_cascade_pending table for async cascade trigger bridging
- sla_due_date on license item tables
- classification_risk on mlo_state_licenses
- license_notes table for collaboration

Revision ID: 058
Revises: 057
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '058'
down_revision = '057'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # nmls_cascade_pending — bridge between sync worker and async cascade engine
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS nmls_cascade_pending (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            import_log_id UUID REFERENCES nmls_import_log(id),
            entity_type VARCHAR(50) NOT NULL,
            entity_id VARCHAR(100) NOT NULL,
            client_id UUID NOT NULL,
            old_state VARCHAR(100),
            new_state VARCHAR(100),
            extra_context JSONB,
            processed BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMPTZ DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_nmls_cascade_pending_unprocessed
            ON nmls_cascade_pending(processed) WHERE processed = FALSE;
        CREATE INDEX IF NOT EXISTS idx_nmls_cascade_pending_client
            ON nmls_cascade_pending(client_id);
    """))

    # SLA dates on license item tables
    conn.execute(text("""
        ALTER TABLE nmls_company_license_items
            ADD COLUMN IF NOT EXISTS sla_due_date DATE;
        ALTER TABLE nmls_individual_license_items
            ADD COLUMN IF NOT EXISTS sla_due_date DATE;
    """))

    # Classification risk flag
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            ADD COLUMN IF NOT EXISTS classification_risk BOOLEAN DEFAULT FALSE;
    """))

    # License notes for collaboration
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS license_notes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            license_id VARCHAR(100) NOT NULL,
            client_id UUID NOT NULL,
            user_id UUID NOT NULL,
            note TEXT NOT NULL,
            created_at TIMESTAMPTZ DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_license_notes_license
            ON license_notes(license_id, client_id);
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS license_notes"))
    conn.execute(text("DROP TABLE IF EXISTS nmls_cascade_pending"))
    conn.execute(text("""
        ALTER TABLE nmls_company_license_items DROP COLUMN IF EXISTS sla_due_date;
        ALTER TABLE nmls_individual_license_items DROP COLUMN IF EXISTS sla_due_date;
        ALTER TABLE mlo_state_licenses DROP COLUMN IF EXISTS classification_risk;
    """))
