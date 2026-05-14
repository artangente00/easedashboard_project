"""097 — ERA-602 fix: data integrity (unique index, entity_type, county cleanup)

1. Replace sos_filings unique constraint with one that handles NULL
   county_or_locality via COALESCE — prevents PostgreSQL from treating
   NULLs as always-unique and allowing duplicate rows.
2. Standardize entity_type_applicability: 'corp' → 'corporation'
   (the seed script, data migration 092, and frontend all use 'corporation').
3. Standardize entity_type in service_orders: 'corp' → 'corporation'.
4. Normalize empty-string county_or_locality to NULL in both tables.
5. Backfill seed data from migrations 088/090/091 with placeholder tenant
   (already handled by 096, but this ensures any late-arriving NULLs are caught).

Revision ID: 097
Revises: 096
"""
from alembic import op
from sqlalchemy import text

revision = "097"
down_revision = "096"
branch_labels = None
depends_on = None

PLACEHOLDER_TENANT = "00000000-0000-0000-0000-000000000001"


def upgrade() -> None:
    conn = op.get_bind()

    # ── 1. Replace sos_filings unique constraint ─────────────────────────
    # The original UNIQUE constraint doesn't handle NULL county_or_locality
    # properly — PostgreSQL treats (tenant, 'CA', 'amendment', 'llc', 'domestic', NULL)
    # as never equal to itself, allowing duplicate rows on re-seed.
    conn.execute(text("""
        ALTER TABLE sos_filings
            DROP CONSTRAINT IF EXISTS uq_sos_filings_natural_key;
    """))
    conn.execute(text("""
        CREATE UNIQUE INDEX uq_sos_filings_natural_key
            ON sos_filings (
                tenant_id,
                state_code,
                filing_type,
                entity_type_applicability,
                domestic_foreign,
                COALESCE(county_or_locality, '')
            );
    """))

    # ── 2. Standardize entity_type_applicability in sos_filings ──────────
    conn.execute(text("""
        UPDATE sos_filings
        SET entity_type_applicability = 'corporation',
            updated_at = NOW()
        WHERE entity_type_applicability = 'corp';
    """))

    # ── 3. Standardize entity_type in service_orders ─────────────────────
    conn.execute(text("""
        UPDATE service_orders
        SET entity_type = 'corporation',
            updated_at = NOW()
        WHERE entity_type = 'corp';
    """))

    # ── 4. Normalize empty county_or_locality → NULL ─────────────────────
    conn.execute(text("""
        UPDATE sos_filings
        SET county_or_locality = NULL,
            updated_at = NOW()
        WHERE county_or_locality = '';
    """))
    conn.execute(text("""
        UPDATE service_orders
        SET county_or_locality = NULL,
            updated_at = NOW()
        WHERE county_or_locality = '';
    """))

    # ── 5. Safety net: backfill any remaining NULL tenant_id in seed tables
    # no_charge_rules uses organization_id (not tenant_id)
    for tbl in ("elite_pricing", "volume_discount_tiers"):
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


def downgrade() -> None:
    conn = op.get_bind()

    # Restore original named unique constraint (drops the COALESCE index)
    conn.execute(text("""
        DROP INDEX IF EXISTS uq_sos_filings_natural_key;
    """))
    conn.execute(text("""
        ALTER TABLE sos_filings
            ADD CONSTRAINT uq_sos_filings_natural_key UNIQUE (
                tenant_id, state_code, filing_type,
                entity_type_applicability, domestic_foreign, county_or_locality
            );
    """))
    # Entity type and county_or_locality changes are not reversed
    # (data was inconsistent before; reverting would re-introduce inconsistency)
