"""065 — Add MLO roster columns to mlo_state_licenses and people tables.

Adds columns needed for the Compliance Command Center MLO Roster tab:
  - mlo_state_licenses: license_name, license_status_date, renewed_through_year,
    sponsorship_status, sponsorship_status_date, original_license_date
  - people: ce_status, ce_hours_completed, ce_hours_required, ce_due_date

Revision ID: 065
Revises: 064
Create Date: 2026-03-05
"""
from alembic import op
from sqlalchemy import text

revision = '065'
down_revision = '064'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ── mlo_state_licenses enhancements ──────────────────────────────────────
    for col, dtype, default in [
        ('license_name', 'TEXT', None),
        ('license_status_date', 'DATE', None),
        ('renewed_through_year', 'INTEGER', None),
        ('sponsorship_status', 'TEXT', None),
        ('sponsorship_status_date', 'DATE', None),
        ('original_license_date', 'DATE', None),
    ]:
        conn.execute(text(f"""
            DO $$ BEGIN
                ALTER TABLE mlo_state_licenses ADD COLUMN {col} {dtype}{' DEFAULT ' + repr(default) if default else ''};
            EXCEPTION WHEN duplicate_column THEN NULL;
            END $$
        """))

    # ── people table CE tracking ─────────────────────────────────────────────
    for col, dtype, default in [
        ('ce_status', 'TEXT', None),
        ('ce_hours_completed', 'NUMERIC(5,1)', None),
        ('ce_hours_required', 'NUMERIC(5,1)', None),
        ('ce_due_date', 'DATE', None),
    ]:
        conn.execute(text(f"""
            DO $$ BEGIN
                ALTER TABLE people ADD COLUMN {col} {dtype}{' DEFAULT ' + repr(default) if default else ''};
            EXCEPTION WHEN duplicate_column THEN NULL;
            END $$
        """))

    print("  mlo_state_licenses + people: columns added for MLO Roster tab")


def downgrade():
    conn = op.get_bind()
    for col in ['license_name', 'license_status_date', 'renewed_through_year',
                'sponsorship_status', 'sponsorship_status_date', 'original_license_date']:
        conn.execute(text(f"ALTER TABLE mlo_state_licenses DROP COLUMN IF EXISTS {col}"))
    for col in ['ce_status', 'ce_hours_completed', 'ce_hours_required', 'ce_due_date']:
        conn.execute(text(f"ALTER TABLE people DROP COLUMN IF EXISTS {col}"))
