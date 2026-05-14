"""048 — Enhance company_licenses with full NMLS report fields.

Adds columns for Company/Branch Roster CSV import:
  - Address fields (street, city, address_state, country, postal_code)
  - Contact fields (company_contact_*, complaint_contact_*)
  - NMLS metadata (industry_type, license dates, renewed_through_year)
  - Import tracking (import_log_id FK, last_import_at, report timestamps)

All use ADD COLUMN IF NOT EXISTS for idempotency.

Revision ID: 048_nmls_company_licenses_enhance
Revises: 047
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text

revision = '048'
down_revision = '047'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ── Add NMLS Company/Branch Roster columns ──────────────────────────
    conn.execute(text("""
        ALTER TABLE company_licenses
            ADD COLUMN IF NOT EXISTS nmls_company_id VARCHAR(20),
            ADD COLUMN IF NOT EXISTS branch_id_nmls VARCHAR(20),
            ADD COLUMN IF NOT EXISTS registered_agent_name VARCHAR(255),
            ADD COLUMN IF NOT EXISTS company_name VARCHAR(255),
            ADD COLUMN IF NOT EXISTS street VARCHAR(255),
            ADD COLUMN IF NOT EXISTS city VARCHAR(100),
            ADD COLUMN IF NOT EXISTS address_state VARCHAR(10),
            ADD COLUMN IF NOT EXISTS country VARCHAR(10) DEFAULT 'USA',
            ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20),
            ADD COLUMN IF NOT EXISTS company_contact_name VARCHAR(255),
            ADD COLUMN IF NOT EXISTS company_contact_phone VARCHAR(50),
            ADD COLUMN IF NOT EXISTS company_contact_email VARCHAR(255),
            ADD COLUMN IF NOT EXISTS complaint_contact_name VARCHAR(255),
            ADD COLUMN IF NOT EXISTS complaint_contact_phone VARCHAR(50),
            ADD COLUMN IF NOT EXISTS complaint_contact_email VARCHAR(255),
            ADD COLUMN IF NOT EXISTS industry_type VARCHAR(255),
            ADD COLUMN IF NOT EXISTS license_status_date DATE,
            ADD COLUMN IF NOT EXISTS original_license_date DATE,
            ADD COLUMN IF NOT EXISTS renewed_through_year INTEGER,
            ADD COLUMN IF NOT EXISTS report_as_of_date DATE,
            ADD COLUMN IF NOT EXISTS report_generated_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS import_log_id UUID,
            ADD COLUMN IF NOT EXISTS last_import_at TIMESTAMPTZ;
    """))

    # ── FK for import_log_id (safe: only add if not already present) ────
    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_name = 'fk_company_licenses_import_log_id'
                  AND table_name = 'company_licenses'
            ) THEN
                ALTER TABLE company_licenses
                    ADD CONSTRAINT fk_company_licenses_import_log_id
                    FOREIGN KEY (import_log_id)
                    REFERENCES nmls_import_log(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """))

    # ── Indexes ─────────────────────────────────────────────────────────
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_company_licenses_nmls_company_id
            ON company_licenses(nmls_company_id);
        CREATE INDEX IF NOT EXISTS idx_company_licenses_import_log_id
            ON company_licenses(import_log_id);
        CREATE INDEX IF NOT EXISTS idx_company_licenses_status
            ON company_licenses(status);
        CREATE INDEX IF NOT EXISTS idx_company_licenses_client_id
            ON company_licenses(client_id);
    """))


def downgrade():
    conn = op.get_bind()

    # Drop FK
    conn.execute(text("""
        ALTER TABLE company_licenses
            DROP CONSTRAINT IF EXISTS fk_company_licenses_import_log_id;
    """))

    # Drop indexes
    conn.execute(text("""
        DROP INDEX IF EXISTS idx_company_licenses_nmls_company_id;
        DROP INDEX IF EXISTS idx_company_licenses_import_log_id;
        DROP INDEX IF EXISTS idx_company_licenses_status;
        DROP INDEX IF EXISTS idx_company_licenses_client_id;
    """))

    # Drop columns
    conn.execute(text("""
        ALTER TABLE company_licenses
            DROP COLUMN IF EXISTS company_name,
            DROP COLUMN IF EXISTS street,
            DROP COLUMN IF EXISTS city,
            DROP COLUMN IF EXISTS address_state,
            DROP COLUMN IF EXISTS country,
            DROP COLUMN IF EXISTS postal_code,
            DROP COLUMN IF EXISTS company_contact_name,
            DROP COLUMN IF EXISTS company_contact_phone,
            DROP COLUMN IF EXISTS company_contact_email,
            DROP COLUMN IF EXISTS complaint_contact_name,
            DROP COLUMN IF EXISTS complaint_contact_phone,
            DROP COLUMN IF EXISTS complaint_contact_email,
            DROP COLUMN IF EXISTS industry_type,
            DROP COLUMN IF EXISTS license_status_date,
            DROP COLUMN IF EXISTS original_license_date,
            DROP COLUMN IF EXISTS renewed_through_year,
            DROP COLUMN IF EXISTS report_as_of_date,
            DROP COLUMN IF EXISTS report_generated_at,
            DROP COLUMN IF EXISTS import_log_id,
            DROP COLUMN IF EXISTS last_import_at;
    """))
