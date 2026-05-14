"""099 — Registered Agent unification schema.

Evolves `registered_agents` to be the source of truth for per-(client, state) RA
assignments whether the provider is EASE or a third party, and wires it to
`registered_agent_services` (the billing lifecycle table) via an optional FK.

Product intent: every state a client is licensed in needs exactly ONE registered
agent on record. That RA can be:
  - EASE (a paid service billed annually — links to registered_agent_services)
  - A third party (tracked for compliance, no billing)

Today the two tables are completely disconnected (no FK, no sync), which caused
contradictory UI states on the client profile:
  - "No registered agents found" (reads registered_agents) AND
  - "All licensed states have registered agents assigned" (false static copy)
at the same time.

This migration:
  1. Creates enum `ra_provider_type` ('EASE', 'THIRD_PARTY')
  2. Adds `provider_type` column to registered_agents (NOT NULL, default THIRD_PARTY)
     — default chosen so existing "just track who the RA is" rows land as
       third-party, matching original semantics of this table
  3. Adds nullable `service_id` UUID column FK to registered_agent_services.ra_service_id
     — NULL for third-party rows; populated for EASE-managed subscriptions
  4. ON DELETE SET NULL on the FK (deleting the billing row shouldn't destroy
     the compliance-tracking row)
  5. Partial index on service_id WHERE NOT NULL for efficient join lookups

Production RA tables are currently empty (verified via admin/ra-audit on
2026-04-19), so this migration adds columns with zero existing-row impact.

Revision ID: 099
Revises: 001 (post-squash; was 098 pre-squash)
"""
from alembic import op
from sqlalchemy import text


revision = "099"
# Was "098" before the migration chain squash; 098 now lives in
# backend/migrations/archive/ and is never run. See 001_prod_baseline_squash.py.
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()

    # 1. Create provider_type enum (uppercase to match existing enum conventions
    #    like raservicestatus, domesticorforeign — see baseline prod schema).
    conn.execute(text("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ra_provider_type') THEN
                CREATE TYPE ra_provider_type AS ENUM ('EASE', 'THIRD_PARTY');
            END IF;
        END$$;
    """))

    # 2. Add provider_type column. Default 'THIRD_PARTY' preserves original table
    #    semantics: this table historically tracked who-is-the-RA per state
    #    (tracking-only), and the existing boolean is_elite_ra flags the few
    #    where EASE was the RA. We keep is_elite_ra for backwards compatibility
    #    during the transition; a future migration can drop it after code is
    #    off that column.
    conn.execute(text("""
        ALTER TABLE registered_agents
            ADD COLUMN IF NOT EXISTS provider_type ra_provider_type
                NOT NULL DEFAULT 'THIRD_PARTY';
    """))

    # 3. Backfill provider_type from is_elite_ra where present.
    #    (No-op on an empty table; safe on any table that somehow has data.)
    conn.execute(text("""
        UPDATE registered_agents
        SET provider_type = 'EASE'
        WHERE is_elite_ra = TRUE
          AND provider_type = 'THIRD_PARTY';
    """))

    # 4. Add service_id FK column (nullable — only populated for EASE rows that
    #    have a corresponding registered_agent_services billing row).
    conn.execute(text("""
        ALTER TABLE registered_agents
            ADD COLUMN IF NOT EXISTS service_id UUID;
    """))

    # 5. Add FK constraint. ON DELETE SET NULL so that removing a billing row
    #    degrades the RA record rather than cascading a deletion.
    conn.execute(text("""
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_constraint
                WHERE conname = 'fk_registered_agents_service_id'
            ) THEN
                ALTER TABLE registered_agents
                    ADD CONSTRAINT fk_registered_agents_service_id
                    FOREIGN KEY (service_id)
                    REFERENCES registered_agent_services(ra_service_id)
                    ON DELETE SET NULL;
            END IF;
        END$$;
    """))

    # 6. Partial index on service_id for the EASE-row JOIN path. Partial (WHERE
    #    service_id IS NOT NULL) because third-party rows dominate and don't
    #    need index entries.
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_registered_agents_service_id
            ON registered_agents (service_id)
            WHERE service_id IS NOT NULL;
    """))


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP INDEX IF EXISTS idx_registered_agents_service_id;"))

    conn.execute(text("""
        ALTER TABLE registered_agents
            DROP CONSTRAINT IF EXISTS fk_registered_agents_service_id;
    """))

    conn.execute(text("ALTER TABLE registered_agents DROP COLUMN IF EXISTS service_id;"))

    conn.execute(text("ALTER TABLE registered_agents DROP COLUMN IF EXISTS provider_type;"))

    conn.execute(text("DROP TYPE IF EXISTS ra_provider_type;"))
