"""050 — Add missing columns to mlo_state_licenses, mlo_persons, nmls_import_log

Adds columns the NMLS worker expects but weren't included in migration 049.

Revision ID: 050
Revises: 049
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text

revision = '050'
down_revision = '049'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # mlo_state_licenses — missing columns
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS renewed_through_year INTEGER,
            ADD COLUMN IF NOT EXISTS prevent_renewal BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS sponsorship_status_date DATE,
            ADD COLUMN IF NOT EXISTS last_import_id UUID,
            ADD COLUMN IF NOT EXISTS client_id UUID;
    """))

    # mlo_persons — missing columns (may already exist from 049, all IF NOT EXISTS)
    conn.execute(text("""
        ALTER TABLE mlo_persons
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS suffix VARCHAR(20),
            ADD COLUMN IF NOT EXISTS worker_classification VARCHAR(50),
            ADD COLUMN IF NOT EXISTS remote_classification VARCHAR(50),
            ADD COLUMN IF NOT EXISTS relationship_effective_date DATE,
            ADD COLUMN IF NOT EXISTS first_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS last_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS active_in_last_report BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS last_import_id UUID;
    """))

    # nmls_import_log — missing columns the worker updates
    conn.execute(text("""
        ALTER TABLE nmls_import_log
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS removed_count INTEGER DEFAULT 0,
            ADD COLUMN IF NOT EXISTS unchanged_count INTEGER DEFAULT 0,
            ADD COLUMN IF NOT EXISTS new_count INTEGER DEFAULT 0,
            ADD COLUMN IF NOT EXISTS changed_count INTEGER DEFAULT 0,
            ADD COLUMN IF NOT EXISTS processing_duration_seconds FLOAT;
    """))

    # company_licenses — deleted_at (may already exist from 002, IF NOT EXISTS)
    conn.execute(text("""
        ALTER TABLE company_licenses
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    """))

    # nmls_company_license_items — deleted_at  
    conn.execute(text("""
        ALTER TABLE nmls_company_license_items
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    """))

    # nmls_individual_license_items — deleted_at
    conn.execute(text("""
        ALTER TABLE nmls_individual_license_items
            ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
    """))

    # Indexes for new columns
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_mlo_state_licenses_deleted_at
            ON mlo_state_licenses(deleted_at);
        CREATE INDEX IF NOT EXISTS idx_mlo_state_licenses_client_id
            ON mlo_state_licenses(client_id);
        CREATE INDEX IF NOT EXISTS idx_mlo_persons_deleted_at
            ON mlo_persons(deleted_at);
    """))


def downgrade():
    pass
