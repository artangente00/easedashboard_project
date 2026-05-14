"""113 — Profile Redesign alignment: proper columns + notes-JSON backfill.

The Next.js onboarding proxy used to stash fields with no real column into
`clients.notes` as JSON — county, fiscalYearEndDay, noBranch, noDBATeam,
noCorporateTeam. This migration adds proper columns, backfills from the JSON,
and the onboarding backend stops reading/writing through notes for these.

Also adds the three Company Profile fields the Profile Redesign doc flagged
as NEW on the Company entity: dba_name, category (broker/lender/servicer),
plus fiscal_year_end_day which had no column. (EIN already exists.)

documentsNotAvailable (a per-document-type waiver map) stays in notes JSON
for now — it's richer than a flag and wants its own table. Ship 5.

Revision ID: 113
Revises: 112
"""
from alembic import op


revision = "113"
down_revision = "112"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── New columns ────────────────────────────────────────────────────
    op.execute(
        """
        ALTER TABLE clients
          ADD COLUMN IF NOT EXISTS dba_name TEXT,
          ADD COLUMN IF NOT EXISTS category TEXT,
          ADD COLUMN IF NOT EXISTS county TEXT,
          ADD COLUMN IF NOT EXISTS fiscal_year_end_day INTEGER,
          ADD COLUMN IF NOT EXISTS no_branches BOOLEAN DEFAULT false NOT NULL,
          ADD COLUMN IF NOT EXISTS no_dba_team BOOLEAN DEFAULT false NOT NULL,
          ADD COLUMN IF NOT EXISTS no_corporate_team BOOLEAN DEFAULT false NOT NULL
        """
    )
    op.execute(
        """
        DO $$ BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_category_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_category_check
              CHECK (category IS NULL
                     OR category IN ('broker', 'lender', 'servicer', 'other'));
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_fiscal_year_end_day_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_fiscal_year_end_day_check
              CHECK (fiscal_year_end_day IS NULL
                     OR (fiscal_year_end_day BETWEEN 1 AND 31));
          END IF;
        END $$;
        """
    )

    # ── Backfill from notes JSON ───────────────────────────────────────
    # Only rows where notes is valid JSON object. pg_typeof check avoids
    # crashing on non-JSON free-form notes.
    op.execute(
        """
        UPDATE clients
           SET county = COALESCE(county,
                                 NULLIF(btrim(notes::jsonb->>'county'), '')),
               fiscal_year_end_day = COALESCE(
                 fiscal_year_end_day,
                 CASE
                   WHEN (notes::jsonb->>'fiscalYearEndDay') ~ '^[0-9]+$'
                   THEN (notes::jsonb->>'fiscalYearEndDay')::int
                 END
               ),
               no_branches = COALESCE(
                 (notes::jsonb->>'noBranch')::boolean, no_branches
               ),
               no_dba_team = COALESCE(
                 (notes::jsonb->>'noDBATeam')::boolean, no_dba_team
               ),
               no_corporate_team = COALESCE(
                 (notes::jsonb->>'noCorporateTeam')::boolean, no_corporate_team
               )
         WHERE notes IS NOT NULL
           AND notes <> ''
           AND notes ~ '^\\s*\\{'
           AND (notes::jsonb ?| ARRAY[
             'county', 'fiscalYearEndDay', 'noBranch', 'noDBATeam', 'noCorporateTeam'
           ]);
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE clients
          DROP CONSTRAINT IF EXISTS clients_category_check,
          DROP CONSTRAINT IF EXISTS clients_fiscal_year_end_day_check;
        ALTER TABLE clients
          DROP COLUMN IF EXISTS no_corporate_team,
          DROP COLUMN IF EXISTS no_dba_team,
          DROP COLUMN IF EXISTS no_branches,
          DROP COLUMN IF EXISTS fiscal_year_end_day,
          DROP COLUMN IF EXISTS county,
          DROP COLUMN IF EXISTS category,
          DROP COLUMN IF EXISTS dba_name;
        """
    )
