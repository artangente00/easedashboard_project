"""Add filing_category to company_license_events for unified filing tracking.

Revision ID: 066
"""
from alembic import op
import sqlalchemy as sa

revision = "066"
down_revision = "065"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        DO $$ BEGIN
            ALTER TABLE company_license_events
                ADD COLUMN filing_category VARCHAR(50);
        EXCEPTION WHEN duplicate_column THEN NULL;
        END $$;
    """)
    # Backfill existing SoS events
    op.execute("""
        UPDATE company_license_events
        SET filing_category = 'SoS'
        WHERE filing_category IS NULL
          AND (event_type ILIKE '%annual report%'
               OR event_type ILIKE '%secretary of state%'
               OR event_type ILIKE '%sos%'
               OR event_type ILIKE '%business filing%');
    """)


def downgrade() -> None:
    op.execute("ALTER TABLE company_license_events DROP COLUMN IF EXISTS filing_category;")
