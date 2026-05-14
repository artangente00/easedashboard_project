"""105 — Dedupe duplicate public_users rows for tpfund/demo.

During development we accumulated four public_users rows that all resolve to
Tim Pfund / the service-bypass principal:

    bb6e167f-144b-485e-a908-099a157ce299  tpfund@easeca.com                super_admin  (CANONICAL)
    eaf7c2a5-c786-4f71-bc20-471eab3b114e  tpfund+live-1776881151@easeca.com  team_member  (test invite)
    8d6a6beb-aa39-44bf-894b-0efab970a0b6  tpfund+invitetest@easeca.com       team_member  (test invite)
    5bdc6912-28dc-41ef-b3f3-1aca803d7af9  demo@easeca.com                   super_admin  (JIT-provisioned for service bypass)

The JIT-provisioning + cognito_sub backfill in resolve_internal_user_id means
`created_by_id` on newly-created rows can flip between these identities
depending on which row the email fallback matches first. Now that the
JWT-priority auth change is in place, the canonical row (bb6e167f) consistently
wins for real-user requests, but the stale duplicates remain and pollute
audit attribution.

This migration:
  1. Repoints every FK column across the entire schema that references
     public_users.id — roughly 90 FKs across ~70 tables — from any of the
     three duplicate IDs to the canonical bb6e167f.
  2. Also repoints the self-FK public_users.invited_by.
  3. Deletes the three duplicate rows.

Idempotent: if the dupes don't exist (fresh CI DB, or re-run after apply),
the UPDATEs touch 0 rows and the DELETE is a no-op.

Revision ID: 105
Revises: 104
"""
from alembic import op


revision = "105"
down_revision = "104"
branch_labels = None
depends_on = None


CANONICAL_ID = "bb6e167f-144b-485e-a908-099a157ce299"
DUPE_IDS = [
    "eaf7c2a5-c786-4f71-bc20-471eab3b114e",
    "8d6a6beb-aa39-44bf-894b-0efab970a0b6",
    "5bdc6912-28dc-41ef-b3f3-1aca803d7af9",
]


def upgrade() -> None:
    # Format dupe array as a Postgres literal: ARRAY['uuid1'::uuid, ...]
    dupe_array_sql = "ARRAY[" + ", ".join(f"'{d}'::uuid" for d in DUPE_IDS) + "]"

    op.execute(f"""
    DO $$
    DECLARE
        r RECORD;
        canonical UUID := '{CANONICAL_ID}'::uuid;
        dupes UUID[] := {dupe_array_sql};
        updated_count INTEGER;
        total_updated INTEGER := 0;
    BEGIN
        -- Sanity: canonical row must exist before we move refs to it.
        IF NOT EXISTS (SELECT 1 FROM public_users WHERE id = canonical) THEN
            RAISE NOTICE 'Canonical row % not found — skipping migration 105 (prod-specific cleanup)', canonical;
            RETURN;
        END IF;

        -- 1. Repoint every FK column pointing to public_users.id (except the
        --    self-FK, handled separately below to avoid ordering issues).
        FOR r IN
            SELECT
                tc.table_schema AS schema,
                tc.table_name AS tbl,
                kcu.column_name AS col
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
             AND tc.table_schema = kcu.table_schema
            JOIN information_schema.constraint_column_usage ccu
              ON tc.constraint_name = ccu.constraint_name
             AND tc.table_schema = ccu.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY'
              AND ccu.table_schema = 'public'
              AND ccu.table_name = 'public_users'
              AND ccu.column_name = 'id'
              AND tc.table_name <> 'public_users'
        LOOP
            EXECUTE format(
                'UPDATE %I.%I SET %I = $1 WHERE %I = ANY($2)',
                r.schema, r.tbl, r.col, r.col
            ) USING canonical, dupes;
            GET DIAGNOSTICS updated_count = ROW_COUNT;
            IF updated_count > 0 THEN
                RAISE NOTICE 'Repointed % rows in %.%(%)',
                    updated_count, r.schema, r.tbl, r.col;
                total_updated := total_updated + updated_count;
            END IF;
        END LOOP;

        -- 2. Handle self-FK public_users.invited_by separately.
        UPDATE public_users SET invited_by = canonical
         WHERE invited_by = ANY(dupes);
        GET DIAGNOSTICS updated_count = ROW_COUNT;
        IF updated_count > 0 THEN
            RAISE NOTICE 'Repointed % self-FK rows on public_users.invited_by', updated_count;
            total_updated := total_updated + updated_count;
        END IF;

        -- 3. Delete the duplicates.
        DELETE FROM public_users WHERE id = ANY(dupes);
        GET DIAGNOSTICS updated_count = ROW_COUNT;
        RAISE NOTICE 'Deleted % duplicate public_users rows (total FK refs repointed: %)',
            updated_count, total_updated;
    END $$;
    """)


def downgrade() -> None:
    # Deletion is irreversible without a backup — the duplicate rows had real
    # column data (usernames, emails, timestamps, invited_by chains) we didn't
    # archive before dropping. Downgrade is a no-op; recreate from a backup if
    # you need the rows restored.
    pass
