"""Add soft-delete, updated_by, and updated_at to config tables for Phase 4 CRUD support.

Revision ID: 073
"""
from alembic import op

revision = "073"
down_revision = "072"
branch_labels = None
depends_on = None


def upgrade() -> None:
    tables = [
        "bond_requirements_config",
        "mcr_state_filing_config",
        "state_agency_directory",
        "obligation_templates",
    ]
    for table in tables:
        op.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;")
        op.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS updated_by UUID;")
        op.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();")


def downgrade() -> None:
    tables = [
        "bond_requirements_config",
        "mcr_state_filing_config",
        "state_agency_directory",
        "obligation_templates",
    ]
    for table in tables:
        op.execute(f"ALTER TABLE {table} DROP COLUMN IF EXISTS deleted_at;")
        op.execute(f"ALTER TABLE {table} DROP COLUMN IF EXISTS updated_by;")
        op.execute(f"ALTER TABLE {table} DROP COLUMN IF EXISTS updated_at;")
