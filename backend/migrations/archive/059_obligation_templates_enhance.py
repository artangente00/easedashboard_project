"""059 — Enhance obligation_templates with workflow, priority, dependencies, and more.

Adds columns that the spreadsheet has but the DB was missing:
- workflow (New Application, Renewal, Ongoing Maintenance, MLO New Application, MLO Renewal)
- trigger_type (new_application_initiated, annual_recurring, etc.)
- description (human-readable obligation description)
- required_documents (what docs are needed)
- filing_method (NMLS, Secretary of State, etc.)
- priority (P0, P1)
- depends_on (dependency chain: "Background Check, Surety Bond")

Then re-seeds from the Combined_NMLS_Database.xlsx with all fields populated.

Revision ID: 059
Revises: 058
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '059'
down_revision = '058'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Add new columns
    conn.execute(text("""
        ALTER TABLE obligation_templates
            ADD COLUMN IF NOT EXISTS workflow VARCHAR(50) DEFAULT 'New Application',
            ADD COLUMN IF NOT EXISTS trigger_type VARCHAR(100),
            ADD COLUMN IF NOT EXISTS description TEXT,
            ADD COLUMN IF NOT EXISTS required_documents TEXT,
            ADD COLUMN IF NOT EXISTS filing_method VARCHAR(100),
            ADD COLUMN IF NOT EXISTS priority VARCHAR(5) DEFAULT 'P1',
            ADD COLUMN IF NOT EXISTS depends_on TEXT;
    """))

    # Add index on workflow for filtering
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_ob_templates_workflow
            ON obligation_templates(workflow);
    """))

    # Drop existing unique constraint (state, license_type, obligation_name)
    # and replace with (state, license_type, workflow, obligation_name)
    conn.execute(text("""
        ALTER TABLE obligation_templates
            DROP CONSTRAINT IF EXISTS obligation_templates_state_license_type_obligation_name_key;
    """))
    conn.execute(text("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_ob_templates_state_lt_wf_name
            ON obligation_templates(state, license_type, workflow, obligation_name);
    """))

    # Re-seed will be done by a separate script that reads the Excel file,
    # since we can't bundle xlsx reading in a migration cleanly.
    # The migration just ensures the schema is ready.


def downgrade():
    conn = op.get_bind()
    conn.execute(text("""
        ALTER TABLE obligation_templates
            DROP COLUMN IF EXISTS workflow,
            DROP COLUMN IF EXISTS trigger_type,
            DROP COLUMN IF EXISTS description,
            DROP COLUMN IF EXISTS required_documents,
            DROP COLUMN IF EXISTS filing_method,
            DROP COLUMN IF EXISTS priority,
            DROP COLUMN IF EXISTS depends_on;
    """))
    conn.execute(text("""
        DROP INDEX IF EXISTS idx_ob_templates_workflow;
        DROP INDEX IF EXISTS uq_ob_templates_state_lt_wf_name;
    """))
