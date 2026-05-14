"""Add compound indexes for license_number + license_name queries.

These indexes support the badge count, sidebar, and requirements queries
that now filter by both license_number and license_name to prevent
cross-contamination when multiple licenses share the same NMLS number.
"""

from alembic import op
from sqlalchemy import text


revision = "075"
down_revision = "074"


def upgrade():
    conn = op.get_bind()

    # Index for company license items — supports badge counts + sidebar queries
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_ln_lname
            ON nmls_company_license_items(client_id, license_number, license_name)
            WHERE deleted_at IS NULL;
    """))

    # Index for individual license items — same pattern
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_ln_lname
            ON nmls_individual_license_items(client_id, license_number, license_name)
            WHERE deleted_at IS NULL;
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP INDEX IF EXISTS idx_nmls_cli_ln_lname;"))
    conn.execute(text("DROP INDEX IF EXISTS idx_nmls_ili_ln_lname;"))
