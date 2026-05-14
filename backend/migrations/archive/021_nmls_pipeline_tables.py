"""021 — NMLS Import Pipeline tables + ALTER existing tables.

Creates:
  - nmls_import_log          (audit trail per import batch)
  - nmls_import_snapshot     (full row archive for day-over-day diff)
  - nmls_status_mapping      (NMLS status → EASE status translation)
  - license_item_type_config (37 known License Item Types)
  - license_item_title_pattern (regex/keyword auto-classification)
  - nmls_license_items       (individual license item records)

Alters:
  - company_licenses   (add NMLS import tracking columns)
  - mlo_persons        (add individual sponsorship + import columns)
  - mlo_state_licenses (add renewal + import columns)

Revision ID: 021
Revises: 020b
Create Date: 2026-03-01
"""
from alembic import op
import sqlalchemy as sa

revision = '021'
down_revision = '020b'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ══════════════════════════════════════════════════════════════════
    # TABLE 1 — nmls_import_log
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS nmls_import_log (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            report_type             VARCHAR(50) NOT NULL,
            file_name               TEXT NOT NULL,
            file_hash               VARCHAR(64) NOT NULL,
            file_size_bytes         INTEGER,
            as_of_date              DATE,
            nmls_company_id         VARCHAR(20),
            status                  VARCHAR(20) NOT NULL DEFAULT 'queued',
            total_rows              INTEGER DEFAULT 0,
            new_count               INTEGER DEFAULT 0,
            changed_count           INTEGER DEFAULT 0,
            removed_count           INTEGER DEFAULT 0,
            unchanged_count         INTEGER DEFAULT 0,
            error_message           TEXT,
            processing_started_at   TIMESTAMPTZ,
            processing_completed_at TIMESTAMPTZ,
            uploaded_by             TEXT,
            s3_key                  TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at              TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_nmls_import_log_client_id
            ON nmls_import_log(client_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_import_log_file_hash
            ON nmls_import_log(file_hash);
        CREATE INDEX IF NOT EXISTS idx_nmls_import_log_status
            ON nmls_import_log(status);
        CREATE INDEX IF NOT EXISTS idx_nmls_import_log_report_client_created
            ON nmls_import_log(report_type, client_id, created_at DESC);

        -- Prevent duplicate file processing
        CREATE UNIQUE INDEX IF NOT EXISTS uq_nmls_import_log_file_hash
            ON nmls_import_log(file_hash);
    """))

    # ══════════════════════════════════════════════════════════════════
    # TABLE 2 — nmls_import_snapshot
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS nmls_import_snapshot (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            import_log_id           UUID NOT NULL REFERENCES nmls_import_log(id) ON DELETE CASCADE,
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            report_type             VARCHAR(50) NOT NULL,
            composite_key           TEXT NOT NULL,
            row_data                JSONB NOT NULL,
            row_hash                VARCHAR(64) NOT NULL,
            status                  VARCHAR(20) NOT NULL DEFAULT 'active',
            change_type             VARCHAR(20),
            previous_snapshot_id    UUID,
            first_seen_import_id    UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            last_seen_import_id     UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            needs_triage            BOOLEAN NOT NULL DEFAULT FALSE,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at              TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_nmls_import_snapshot_composite
            ON nmls_import_snapshot(client_id, report_type, composite_key);
        CREATE INDEX IF NOT EXISTS idx_nmls_import_snapshot_import_log
            ON nmls_import_snapshot(import_log_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_import_snapshot_status
            ON nmls_import_snapshot(status);
        CREATE INDEX IF NOT EXISTS idx_nmls_import_snapshot_needs_triage
            ON nmls_import_snapshot(needs_triage) WHERE needs_triage = TRUE;

        -- One row per composite key per import
        CREATE UNIQUE INDEX IF NOT EXISTS uq_nmls_import_snapshot_log_key
            ON nmls_import_snapshot(import_log_id, composite_key);
    """))

    # ══════════════════════════════════════════════════════════════════
    # TABLE 3 — nmls_status_mapping
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS nmls_status_mapping (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            nmls_status_raw         TEXT NOT NULL UNIQUE,
            ease_status             VARCHAR(50) NOT NULL,
            triggers_obligation     BOOLEAN NOT NULL DEFAULT FALSE,
            obligation_trigger_type VARCHAR(50),
            priority                VARCHAR(10) NOT NULL DEFAULT 'P3',
            creates_alert           BOOLEAN NOT NULL DEFAULT FALSE,
            alert_message_template  TEXT,
            is_active_status        BOOLEAN NOT NULL DEFAULT FALSE,
            is_terminal_status      BOOLEAN NOT NULL DEFAULT FALSE,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    """))

    # ══════════════════════════════════════════════════════════════════
    # TABLE 4 — license_item_type_config
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS license_item_type_config (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            item_type               TEXT NOT NULL UNIQUE,
            display_name            TEXT NOT NULL,
            category                VARCHAR(50) NOT NULL,
            priority                VARCHAR(10) NOT NULL DEFAULT 'P3',
            auto_create_task        BOOLEAN NOT NULL DEFAULT TRUE,
            task_title_template     TEXT,
            sla_days                INTEGER,
            requires_title_triage   BOOLEAN NOT NULL DEFAULT FALSE,
            maps_to_obligation_type TEXT,
            creates_alert           BOOLEAN NOT NULL DEFAULT FALSE,
            is_active               BOOLEAN NOT NULL DEFAULT TRUE,
            is_auto_created         BOOLEAN NOT NULL DEFAULT FALSE,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    """))

    # ══════════════════════════════════════════════════════════════════
    # TABLE 5 — license_item_title_pattern
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS license_item_title_pattern (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            license_item_type_id    UUID NOT NULL REFERENCES license_item_type_config(id) ON DELETE CASCADE,
            pattern_type            VARCHAR(20) NOT NULL DEFAULT 'keyword',
            pattern                 TEXT NOT NULL,
            priority_override       VARCHAR(10),
            sla_override            INTEGER,
            task_title_override     TEXT,
            match_count             INTEGER NOT NULL DEFAULT 0,
            is_active               BOOLEAN NOT NULL DEFAULT TRUE,
            created_by              TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    """))

    # ══════════════════════════════════════════════════════════════════
    # TABLE 6 — nmls_license_items
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS nmls_license_items (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id                   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            import_log_id               UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            snapshot_id                 UUID REFERENCES nmls_import_snapshot(id) ON DELETE SET NULL,

            -- Entity linkage
            company_license_id          TEXT REFERENCES company_licenses(id) ON DELETE SET NULL,
            mlo_person_id               UUID REFERENCES mlo_persons(id) ON DELETE SET NULL,
            mlo_state_license_id        UUID REFERENCES mlo_state_licenses(id) ON DELETE SET NULL,

            -- NMLS fields
            nmls_entity_id              VARCHAR(20),
            license_number              VARCHAR(50),
            license_name                TEXT,
            license_status              VARCHAR(50),
            item_type                   TEXT,
            item_title                  TEXT,
            item_category               VARCHAR(50),
            mu2_entity_id               VARCHAR(20),
            mu2_entity_name             TEXT,
            item_created_date           DATE,
            item_created_by             TEXT,
            report_current_as_of        DATE,
            entity_type                 VARCHAR(20) NOT NULL,

            -- EASE enrichment
            license_item_type_config_id UUID REFERENCES license_item_type_config(id) ON DELETE SET NULL,
            pattern_id                  UUID REFERENCES license_item_title_pattern(id) ON DELETE SET NULL,
            ease_priority               VARCHAR(10) NOT NULL DEFAULT 'P3',
            needs_triage                BOOLEAN NOT NULL DEFAULT FALSE,

            -- Task linkage (no FK — tasks table naming inconsistent)
            task_id                     UUID,
            task_created_at             TIMESTAMPTZ,

            -- Status tracking
            item_status                 VARCHAR(20) NOT NULL DEFAULT 'open',
            first_detected_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
            resolved_at                 TIMESTAMPTZ,
            resolved_import_log_id      UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            resolution_type             VARCHAR(30),

            created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at                  TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_nmls_license_items_client_id
            ON nmls_license_items(client_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_license_items_company_license
            ON nmls_license_items(company_license_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_license_items_mlo_person
            ON nmls_license_items(mlo_person_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_license_items_status
            ON nmls_license_items(item_status);
        CREATE INDEX IF NOT EXISTS idx_nmls_license_items_needs_triage
            ON nmls_license_items(needs_triage) WHERE needs_triage = TRUE;
        CREATE INDEX IF NOT EXISTS idx_nmls_license_items_client_status_priority
            ON nmls_license_items(client_id, item_status, ease_priority);
    """))

    # ══════════════════════════════════════════════════════════════════
    # ALTER existing tables — ADD COLUMN IF NOT EXISTS
    # ══════════════════════════════════════════════════════════════════

    # -- company_licenses --
    conn.execute(sa.text("""
        ALTER TABLE company_licenses
            ADD COLUMN IF NOT EXISTS nmls_company_id     VARCHAR(20),
            ADD COLUMN IF NOT EXISTS branch_id_nmls      VARCHAR(20),
            ADD COLUMN IF NOT EXISTS contact_person_name  TEXT,
            ADD COLUMN IF NOT EXISTS contact_email        TEXT,
            ADD COLUMN IF NOT EXISTS contact_phone        TEXT,
            ADD COLUMN IF NOT EXISTS fiscal_year_end      VARCHAR(5),
            ADD COLUMN IF NOT EXISTS last_import_log_id   UUID,
            ADD COLUMN IF NOT EXISTS last_import_date     TIMESTAMPTZ;
    """))

    # -- mlo_persons --
    conn.execute(sa.text("""
        ALTER TABLE mlo_persons
            ADD COLUMN IF NOT EXISTS individual_id              VARCHAR(20),
            ADD COLUMN IF NOT EXISTS sponsorship_status         VARCHAR(50),
            ADD COLUMN IF NOT EXISTS sponsorship_status_date    DATE,
            ADD COLUMN IF NOT EXISTS worker_classification      VARCHAR(50),
            ADD COLUMN IF NOT EXISTS classification_begin_date  DATE,
            ADD COLUMN IF NOT EXISTS relationship_effective_date DATE,
            ADD COLUMN IF NOT EXISTS remote_classification      TEXT,
            ADD COLUMN IF NOT EXISTS last_import_log_id         UUID,
            ADD COLUMN IF NOT EXISTS last_import_date           TIMESTAMPTZ;
    """))

    # -- mlo_state_licenses --
    conn.execute(sa.text("""
        ALTER TABLE mlo_state_licenses
            ADD COLUMN IF NOT EXISTS renewed_through_year  VARCHAR(4),
            ADD COLUMN IF NOT EXISTS prevent_renewal       BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS original_license_date DATE,
            ADD COLUMN IF NOT EXISTS last_import_log_id    UUID,
            ADD COLUMN IF NOT EXISTS last_import_date      TIMESTAMPTZ;
    """))

    # ══════════════════════════════════════════════════════════════════
    # RLS — enable on all new client-scoped tables
    # ══════════════════════════════════════════════════════════════════

    for table in [
        'nmls_import_log',
        'nmls_import_snapshot',
        'nmls_license_items',
    ]:
        conn.execute(sa.text(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
                    ALTER TABLE {table} FORCE ROW LEVEL SECURITY;

                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    CREATE POLICY tenant_isolation ON {table}
                        USING (
                            current_setting('app.is_ease_team', true) = 'true'
                            OR client_id::text = current_setting('app.current_client_id', true)
                        );
                END IF;
            END $$;
        """))


def downgrade():
    conn = op.get_bind()

    # Drop RLS policies
    for table in ['nmls_license_items', 'nmls_import_snapshot', 'nmls_import_log']:
        conn.execute(sa.text(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                END IF;
            END $$;
        """))

    # Drop new columns from mlo_state_licenses
    conn.execute(sa.text("""
        ALTER TABLE mlo_state_licenses
            DROP COLUMN IF EXISTS renewed_through_year,
            DROP COLUMN IF EXISTS prevent_renewal,
            DROP COLUMN IF EXISTS original_license_date,
            DROP COLUMN IF EXISTS last_import_log_id,
            DROP COLUMN IF EXISTS last_import_date;
    """))

    # Drop new columns from mlo_persons
    conn.execute(sa.text("""
        ALTER TABLE mlo_persons
            DROP COLUMN IF EXISTS individual_id,
            DROP COLUMN IF EXISTS sponsorship_status,
            DROP COLUMN IF EXISTS sponsorship_status_date,
            DROP COLUMN IF EXISTS worker_classification,
            DROP COLUMN IF EXISTS classification_begin_date,
            DROP COLUMN IF EXISTS relationship_effective_date,
            DROP COLUMN IF EXISTS remote_classification,
            DROP COLUMN IF EXISTS last_import_log_id,
            DROP COLUMN IF EXISTS last_import_date;
    """))

    # Drop new columns from company_licenses
    conn.execute(sa.text("""
        ALTER TABLE company_licenses
            DROP COLUMN IF EXISTS nmls_company_id,
            DROP COLUMN IF EXISTS branch_id_nmls,
            DROP COLUMN IF EXISTS contact_person_name,
            DROP COLUMN IF EXISTS contact_email,
            DROP COLUMN IF EXISTS contact_phone,
            DROP COLUMN IF EXISTS fiscal_year_end,
            DROP COLUMN IF EXISTS last_import_log_id,
            DROP COLUMN IF EXISTS last_import_date;
    """))

    # Drop tables in reverse dependency order
    conn.execute(sa.text("DROP TABLE IF EXISTS nmls_license_items CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS license_item_title_pattern CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS license_item_type_config CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS nmls_status_mapping CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS nmls_import_snapshot CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS nmls_import_log CASCADE;"))
