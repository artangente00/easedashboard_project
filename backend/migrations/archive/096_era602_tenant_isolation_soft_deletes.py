"""096 — ERA-602 fix: tenant isolation + soft deletes + FK safety

Schema changes for all 8 Elite RA tables:
  1. Add tenant_id to service_order_activity_log, service_order_notes, tenant_settings
  2. Backfill NULL tenant_id with placeholder UUID across all 8 tables
  3. ALTER tenant_id to NOT NULL on all 8 tables
  4. Add deleted_at (TIMESTAMPTZ, nullable) + index on all 8 tables
  5. Fix tenant_settings unique constraint: global key → per-tenant (tenant_id, key)
  6. Change service_orders.client_id FK from CASCADE to RESTRICT

Placeholder tenant '00000000-0000-0000-0000-000000000001':
  This is a migration placeholder. In production, run a manual UPDATE to set
  correct tenant_id values BEFORE deploying this migration. If rows already
  have a real tenant_id they are left untouched.

Revision ID: 096
Revises: 095
"""
from alembic import op
from sqlalchemy import text

revision = "096"
down_revision = "095"
branch_labels = None
depends_on = None

PLACEHOLDER_TENANT = "00000000-0000-0000-0000-000000000001"

# All 8 Elite RA tables
TABLES = [
    "sos_filings",
    "elite_pricing",
    "service_orders",
    "no_charge_rules",
    "volume_discount_tiers",
    "tenant_settings",
    "service_order_activity_log",
    "service_order_notes",
]


def upgrade() -> None:
    conn = op.get_bind()

    # ── 1. Add tenant_id to tables that are missing it ───────────────────
    for tbl in ("service_order_activity_log", "service_order_notes", "tenant_settings"):
        conn.execute(text(f"""
            ALTER TABLE {tbl}
                ADD COLUMN IF NOT EXISTS tenant_id UUID;
        """))

    # ── 2. Backfill NULL tenant_id with placeholder ──────────────────────
    # no_charge_rules uses organization_id (not tenant_id) — handle separately
    for tbl in TABLES:
        if tbl == "no_charge_rules":
            continue
        conn.execute(text(f"""
            UPDATE {tbl}
            SET tenant_id = :tid
            WHERE tenant_id IS NULL;
        """), {"tid": PLACEHOLDER_TENANT})

    conn.execute(text("""
        UPDATE no_charge_rules
        SET organization_id = :tid
        WHERE organization_id IS NULL;
    """), {"tid": PLACEHOLDER_TENANT})

    # ── 3. ALTER tenant_id to NOT NULL on all 8 tables ───────────────────
    # no_charge_rules uses organization_id — handle separately
    for tbl in TABLES:
        if tbl == "no_charge_rules":
            continue
        conn.execute(text(f"""
            ALTER TABLE {tbl}
                ALTER COLUMN tenant_id SET NOT NULL;
        """))

    conn.execute(text("""
        ALTER TABLE no_charge_rules
            ALTER COLUMN organization_id SET NOT NULL;
    """))

    # ── 4. Add deleted_at + index on all 8 tables ────────────────────────
    for tbl in TABLES:
        conn.execute(text(f"""
            ALTER TABLE {tbl}
                ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
        """))
        conn.execute(text(f"""
            CREATE INDEX IF NOT EXISTS idx_{tbl}_deleted_at
                ON {tbl} (deleted_at);
        """))

    # ── 5. Fix tenant_settings unique constraint ─────────────────────────
    # Drop the global-scope unique on key, replace with per-tenant unique
    conn.execute(text("""
        ALTER TABLE tenant_settings
            DROP CONSTRAINT IF EXISTS tenant_settings_key_key;
    """))
    conn.execute(text("""
        ALTER TABLE tenant_settings
            ADD CONSTRAINT uq_tenant_settings_tenant_key UNIQUE (tenant_id, key);
    """))

    # ── 6. Change service_orders.client_id FK from CASCADE to RESTRICT ───
    # Drop the existing FK constraint and re-create with RESTRICT
    conn.execute(text("""
        ALTER TABLE service_orders
            DROP CONSTRAINT IF EXISTS service_orders_client_id_fkey;
    """))
    conn.execute(text("""
        ALTER TABLE service_orders
            ADD CONSTRAINT service_orders_client_id_fkey
            FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT;
    """))

    # ── 7. Add indexes for tenant_id on newly-modified tables ────────────
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_so_activity_log_tenant
            ON service_order_activity_log (tenant_id);
    """))
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_so_notes_tenant
            ON service_order_notes (tenant_id);
    """))
    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_tenant_settings_tenant
            ON tenant_settings (tenant_id);
    """))


def downgrade() -> None:
    conn = op.get_bind()

    # Reverse FK change: back to CASCADE
    conn.execute(text("""
        ALTER TABLE service_orders
            DROP CONSTRAINT IF EXISTS service_orders_client_id_fkey;
    """))
    conn.execute(text("""
        ALTER TABLE service_orders
            ADD CONSTRAINT service_orders_client_id_fkey
            FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;
    """))

    # Reverse tenant_settings unique
    conn.execute(text("""
        ALTER TABLE tenant_settings
            DROP CONSTRAINT IF EXISTS uq_tenant_settings_tenant_key;
    """))
    conn.execute(text("""
        ALTER TABLE tenant_settings
            ADD CONSTRAINT tenant_settings_key_key UNIQUE (key);
    """))

    # Drop deleted_at columns and indexes
    for tbl in TABLES:
        conn.execute(text(f"DROP INDEX IF EXISTS idx_{tbl}_deleted_at;"))
        conn.execute(text(f"ALTER TABLE {tbl} DROP COLUMN IF EXISTS deleted_at;"))

    # Drop tenant indexes on newly-modified tables
    conn.execute(text("DROP INDEX IF EXISTS idx_so_activity_log_tenant;"))
    conn.execute(text("DROP INDEX IF EXISTS idx_so_notes_tenant;"))
    conn.execute(text("DROP INDEX IF EXISTS idx_tenant_settings_tenant;"))

    # Allow NULL tenant_id again
    for tbl in TABLES:
        if tbl == "no_charge_rules":
            continue
        conn.execute(text(f"""
            ALTER TABLE {tbl}
                ALTER COLUMN tenant_id DROP NOT NULL;
        """))

    conn.execute(text("""
        ALTER TABLE no_charge_rules
            ALTER COLUMN organization_id DROP NOT NULL;
    """))

    # Drop tenant_id from tables that didn't originally have it
    for tbl in ("service_order_activity_log", "service_order_notes", "tenant_settings"):
        conn.execute(text(f"ALTER TABLE {tbl} DROP COLUMN IF EXISTS tenant_id;"))
