"""Migration 011 — Schema Hardening

Three changes to harden the schema for production multi-tenant use:

a) Rename clerk_user_id → cognito_sub on public_users
   Clerk is gone; Cognito is the auth provider. The column name should
   reflect the actual IdP. Adds a lookup index on the new column.

b) Optimistic locking (version column) on high-contention tables
   clients, tasks, company_licenses, obligations each get an integer
   `version` column that auto-increments via trigger on every UPDATE.
   The FastAPI layer can pass `version` in PATCH to detect stale writes.

c) JWKS cache persistence table (jwks_cache)
   Allows the FastAPI JWKS verification layer to survive container
   restarts without hammering the Cognito JWKS endpoint. No RLS needed
   (global platform config, not tenant-scoped).

Revision ID: 011
Revises: 010
Create Date: 2026-02-28
"""
from alembic import op

revision = '011'
down_revision = '010'
branch_labels = None
depends_on = None


def upgrade() -> None:

    # ══════════════════════════════════════════════════════════════════
    # PART A — Rename clerk_user_id → cognito_sub
    # ══════════════════════════════════════════════════════════════════
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'public_users'
                  AND column_name = 'clerk_user_id'
            ) THEN
                ALTER TABLE public_users RENAME COLUMN clerk_user_id TO cognito_sub;
            END IF;
        END $$;
    """)

    # Drop the old unique index/constraint if it exists, create new one
    op.execute("""
        DO $$ BEGIN
            -- Drop old unique constraint (Alembic may have created it as a constraint)
            IF EXISTS (
                SELECT 1 FROM pg_constraint
                WHERE conname = 'public_users_clerk_user_id_key'
            ) THEN
                ALTER TABLE public_users DROP CONSTRAINT public_users_clerk_user_id_key;
            END IF;
        END $$;
    """)

    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS idx_public_users_cognito_sub
            ON public_users (cognito_sub);
    """)

    # ══════════════════════════════════════════════════════════════════
    # PART B — Optimistic locking: version column + auto-increment trigger
    # ══════════════════════════════════════════════════════════════════

    # B.1 — Add version column to high-contention tables
    op.execute("""
        DO $$ BEGIN
            ALTER TABLE clients
                ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE tasks
                ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE company_licenses
                ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE obligations
                ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;
        END $$;
    """)

    # B.2 — Trigger function: bumps version on every UPDATE
    op.execute("""
        CREATE OR REPLACE FUNCTION bump_version()
        RETURNS TRIGGER
        LANGUAGE plpgsql
        AS $fn$
        BEGIN
            NEW.version := OLD.version + 1;
            RETURN NEW;
        END;
        $fn$;
    """)

    # B.3 — Attach trigger to each table
    #        CREATE OR REPLACE TRIGGER requires PG 14+
    op.execute("""
        DO $$ BEGIN
            -- clients
            IF NOT EXISTS (
                SELECT 1 FROM pg_trigger WHERE tgname = 'trg_clients_bump_version'
            ) THEN
                CREATE TRIGGER trg_clients_bump_version
                    BEFORE UPDATE ON clients
                    FOR EACH ROW EXECUTE FUNCTION bump_version();
            END IF;

            -- tasks
            IF NOT EXISTS (
                SELECT 1 FROM pg_trigger WHERE tgname = 'trg_tasks_bump_version'
            ) THEN
                CREATE TRIGGER trg_tasks_bump_version
                    BEFORE UPDATE ON tasks
                    FOR EACH ROW EXECUTE FUNCTION bump_version();
            END IF;

            -- company_licenses
            IF NOT EXISTS (
                SELECT 1 FROM pg_trigger WHERE tgname = 'trg_company_licenses_bump_version'
            ) THEN
                CREATE TRIGGER trg_company_licenses_bump_version
                    BEFORE UPDATE ON company_licenses
                    FOR EACH ROW EXECUTE FUNCTION bump_version();
            END IF;

            -- obligations
            IF NOT EXISTS (
                SELECT 1 FROM pg_trigger WHERE tgname = 'trg_obligations_bump_version'
            ) THEN
                CREATE TRIGGER trg_obligations_bump_version
                    BEFORE UPDATE ON obligations
                    FOR EACH ROW EXECUTE FUNCTION bump_version();
            END IF;
        END $$;
    """)

    # ══════════════════════════════════════════════════════════════════
    # PART C — JWKS cache persistence table
    # ══════════════════════════════════════════════════════════════════
    op.execute("""
        CREATE TABLE IF NOT EXISTS jwks_cache (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            pool_id     TEXT NOT NULL UNIQUE,
            jwks_json   JSONB NOT NULL,
            fetched_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
            expires_at  TIMESTAMPTZ NOT NULL
        );
    """)


def downgrade() -> None:
    # JWKS cache table
    op.execute("DROP TABLE IF EXISTS jwks_cache;")

    # Triggers
    op.execute("DROP TRIGGER IF EXISTS trg_clients_bump_version ON clients;")
    op.execute("DROP TRIGGER IF EXISTS trg_tasks_bump_version ON tasks;")
    op.execute("DROP TRIGGER IF EXISTS trg_company_licenses_bump_version ON company_licenses;")
    op.execute("DROP TRIGGER IF EXISTS trg_obligations_bump_version ON obligations;")
    op.execute("DROP FUNCTION IF EXISTS bump_version();")

    # Version columns
    op.execute("ALTER TABLE clients DROP COLUMN IF EXISTS version;")
    op.execute("ALTER TABLE tasks DROP COLUMN IF EXISTS version;")
    op.execute("ALTER TABLE company_licenses DROP COLUMN IF EXISTS version;")
    op.execute("ALTER TABLE obligations DROP COLUMN IF EXISTS version;")

    # Rename cognito_sub back to clerk_user_id
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'public_users'
                  AND column_name = 'cognito_sub'
            ) THEN
                DROP INDEX IF EXISTS idx_public_users_cognito_sub;
                ALTER TABLE public_users RENAME COLUMN cognito_sub TO clerk_user_id;
                ALTER TABLE public_users
                    ADD CONSTRAINT public_users_clerk_user_id_key UNIQUE (clerk_user_id);
            END IF;
        END $$;
    """)
