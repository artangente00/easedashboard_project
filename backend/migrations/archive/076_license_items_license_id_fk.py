"""Add license_id FK to license items tables.

Replaces string-based license_number+license_name correlation with a proper
TEXT foreign key to company_licenses (VARCHAR id). Backfills existing rows by matching on
client_id + license_number + license_name = license_name_type.
"""

from alembic import op
from sqlalchemy import text


revision = "076"
down_revision = "075"


def upgrade():
    conn = op.get_bind()

    # --- Step 1: Add nullable license_id column to both tables ---
    conn.execute(text("""
        ALTER TABLE nmls_company_license_items
        ADD COLUMN IF NOT EXISTS license_id TEXT REFERENCES company_licenses(id) ON DELETE SET NULL;
    """))
    conn.execute(text("""
        ALTER TABLE nmls_individual_license_items
        ADD COLUMN IF NOT EXISTS license_id TEXT REFERENCES company_licenses(id) ON DELETE SET NULL;
    """))

    # --- Step 2: Backfill from existing data ---
    conn.execute(text("""
        UPDATE nmls_company_license_items cli
        SET license_id = cl.id
        FROM company_licenses cl
        WHERE cli.client_id = cl.client_id
          AND cli.license_number = cl.license_number
          AND cli.license_name = cl.license_name_type
          AND cli.deleted_at IS NULL
          AND cl.deleted_at IS NULL
          AND cli.license_id IS NULL;
    """))
    conn.execute(text("""
        UPDATE nmls_individual_license_items ili
        SET license_id = cl.id
        FROM company_licenses cl
        WHERE ili.client_id = cl.client_id
          AND ili.license_number = cl.license_number
          AND ili.license_name = cl.license_name_type
          AND ili.deleted_at IS NULL
          AND cl.deleted_at IS NULL
          AND ili.license_id IS NULL;
    """))

    # --- Step 3: Create indexes for new FK queries ---
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_license_id
            ON nmls_company_license_items(license_id)
            WHERE deleted_at IS NULL;
    """))
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_license_id
            ON nmls_individual_license_items(license_id)
            WHERE deleted_at IS NULL;
    """))

    # --- Step 4: Drop old compound indexes from 075 (superseded) ---
    conn.execute(text("DROP INDEX IF EXISTS idx_nmls_cli_ln_lname;"))
    conn.execute(text("DROP INDEX IF EXISTS idx_nmls_ili_ln_lname;"))


def downgrade():
    conn = op.get_bind()

    # Drop new indexes
    conn.execute(text("DROP INDEX IF EXISTS idx_nmls_cli_license_id;"))
    conn.execute(text("DROP INDEX IF EXISTS idx_nmls_ili_license_id;"))

    # Drop license_id columns
    conn.execute(text("ALTER TABLE nmls_company_license_items DROP COLUMN IF EXISTS license_id;"))
    conn.execute(text("ALTER TABLE nmls_individual_license_items DROP COLUMN IF EXISTS license_id;"))

    # Recreate 075 compound indexes
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_ln_lname
            ON nmls_company_license_items(client_id, license_number, license_name)
            WHERE deleted_at IS NULL;
    """))
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_ln_lname
            ON nmls_individual_license_items(client_id, license_number, license_name)
            WHERE deleted_at IS NULL;
    """))
