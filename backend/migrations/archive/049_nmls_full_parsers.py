"""049 — NMLS Phase 2: new tables + retention columns for full 4-report parsers.

Adds:
  - Retention columns on company_licenses, mlo_persons, mlo_state_licenses
  - New table: nmls_company_license_items
  - New table: nmls_individual_license_items
  - New table: nmls_status_history
  - ease_priority / needs_triage on mlo_state_licenses
  - Drops person_state unique constraint (multiple license types per person)

Revision ID: 049_nmls_full_parsers
Revises: 048_nmls_company_licenses_enhance
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text

revision = '049'
down_revision = '048'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ═══════════════════════════════════════════════════════════════════
    # 1a. Retention columns on company_licenses
    # ═══════════════════════════════════════════════════════════════════
    conn.execute(text("""
        ALTER TABLE company_licenses
            ADD COLUMN IF NOT EXISTS first_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS last_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS active_in_last_report BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS last_import_id UUID;
    """))

    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_name = 'fk_company_licenses_last_import_id'
                  AND table_name = 'company_licenses'
            ) THEN
                ALTER TABLE company_licenses
                    ADD CONSTRAINT fk_company_licenses_last_import_id
                    FOREIGN KEY (last_import_id)
                    REFERENCES nmls_import_log(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """))

    # ═══════════════════════════════════════════════════════════════════
    # 1b. Retention + new columns on mlo_persons
    # ═══════════════════════════════════════════════════════════════════
    conn.execute(text("""
        ALTER TABLE mlo_persons
            ADD COLUMN IF NOT EXISTS suffix VARCHAR(20),
            ADD COLUMN IF NOT EXISTS first_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS last_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS active_in_last_report BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS last_import_id UUID;
    """))

    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_name = 'fk_mlo_persons_last_import_id'
                  AND table_name = 'mlo_persons'
            ) THEN
                ALTER TABLE mlo_persons
                    ADD CONSTRAINT fk_mlo_persons_last_import_id
                    FOREIGN KEY (last_import_id)
                    REFERENCES nmls_import_log(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """))

    # ═══════════════════════════════════════════════════════════════════
    # 1c. Retention + new columns on mlo_state_licenses
    # ═══════════════════════════════════════════════════════════════════
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            ADD COLUMN IF NOT EXISTS individual_nmls_id VARCHAR(20),
            ADD COLUMN IF NOT EXISTS license_name VARCHAR(255),
            ADD COLUMN IF NOT EXISTS industry_type VARCHAR(255),
            ADD COLUMN IF NOT EXISTS original_license_date_v2 DATE,
            ADD COLUMN IF NOT EXISTS sponsorship_status VARCHAR(50),
            ADD COLUMN IF NOT EXISTS sponsorship_status_date DATE,
            ADD COLUMN IF NOT EXISTS report_as_of_date DATE,
            ADD COLUMN IF NOT EXISTS report_generated_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS import_log_id UUID,
            ADD COLUMN IF NOT EXISTS first_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS last_seen_in_report_at TIMESTAMPTZ,
            ADD COLUMN IF NOT EXISTS active_in_last_report BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS ease_priority VARCHAR(5),
            ADD COLUMN IF NOT EXISTS needs_triage BOOLEAN DEFAULT FALSE;
    """))

    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_name = 'fk_mlo_state_licenses_import_log_id'
                  AND table_name = 'mlo_state_licenses'
            ) THEN
                ALTER TABLE mlo_state_licenses
                    ADD CONSTRAINT fk_mlo_state_licenses_import_log_id
                    FOREIGN KEY (import_log_id)
                    REFERENCES nmls_import_log(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """))

    # Drop the person_state unique constraint — we need multiple licenses per person
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            DROP CONSTRAINT IF EXISTS mlo_state_licenses_person_state_unique;
    """))

    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_mlo_state_licenses_import_log_id
            ON mlo_state_licenses(import_log_id);
        CREATE INDEX IF NOT EXISTS idx_mlo_state_licenses_active
            ON mlo_state_licenses(client_id, active_in_last_report);
        CREATE INDEX IF NOT EXISTS idx_mlo_state_licenses_individual_nmls
            ON mlo_state_licenses(individual_nmls_id);
    """))

    # ═══════════════════════════════════════════════════════════════════
    # 2. CREATE TABLE nmls_company_license_items
    # ═══════════════════════════════════════════════════════════════════
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS nmls_company_license_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            import_log_id UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            nmls_company_id VARCHAR(20),
            company_branch_name VARCHAR(255),
            branch_id_nmls VARCHAR(20),
            street VARCHAR(255),
            contact_person_name VARCHAR(255),
            contact_email VARCHAR(255),
            contact_phone VARCHAR(50),
            fiscal_year_end VARCHAR(10),
            license_number VARCHAR(100),
            license_name VARCHAR(255),
            industry_type VARCHAR(255),
            license_status VARCHAR(100),
            license_status_date DATE,
            renewed_through_year INTEGER,
            license_item_type VARCHAR(100),
            license_item_title VARCHAR(255),
            license_item_category VARCHAR(50),
            mu2_entity_id VARCHAR(100),
            mu2_entity_name VARCHAR(255),
            item_created_date DATE,
            item_created_by VARCHAR(100),
            report_as_of_date DATE,
            report_generated_at TIMESTAMPTZ,
            ease_priority VARCHAR(5),
            needs_triage BOOLEAN DEFAULT TRUE,
            first_seen_in_report_at TIMESTAMPTZ DEFAULT NOW(),
            last_seen_in_report_at TIMESTAMPTZ DEFAULT NOW(),
            active_in_last_report BOOLEAN DEFAULT TRUE,
            last_import_id UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            resolved_at TIMESTAMPTZ,
            resolution_notes TEXT,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_client_id
            ON nmls_company_license_items(client_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_import_log_id
            ON nmls_company_license_items(import_log_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_active
            ON nmls_company_license_items(client_id, active_in_last_report);
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_priority
            ON nmls_company_license_items(client_id, ease_priority);
        CREATE INDEX IF NOT EXISTS idx_nmls_cli_deleted_at
            ON nmls_company_license_items(deleted_at);
    """))

    # ═══════════════════════════════════════════════════════════════════
    # 3. CREATE TABLE nmls_individual_license_items
    # ═══════════════════════════════════════════════════════════════════
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS nmls_individual_license_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            import_log_id UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            individual_nmls_id VARCHAR(20),
            last_name VARCHAR(100),
            first_name VARCHAR(100),
            middle_name VARCHAR(100),
            suffix VARCHAR(20),
            email VARCHAR(255),
            license_number VARCHAR(100),
            license_name VARCHAR(255),
            industry_type VARCHAR(255),
            license_status VARCHAR(100),
            license_status_date DATE,
            renewed_through_year INTEGER,
            license_item_type VARCHAR(100),
            license_item_title VARCHAR(255),
            license_item_category VARCHAR(50),
            item_created_date DATE,
            item_created_by VARCHAR(100),
            report_as_of_date DATE,
            report_generated_at TIMESTAMPTZ,
            ease_priority VARCHAR(5),
            needs_triage BOOLEAN DEFAULT TRUE,
            first_seen_in_report_at TIMESTAMPTZ DEFAULT NOW(),
            last_seen_in_report_at TIMESTAMPTZ DEFAULT NOW(),
            active_in_last_report BOOLEAN DEFAULT TRUE,
            last_import_id UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            resolved_at TIMESTAMPTZ,
            resolution_notes TEXT,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_client_id
            ON nmls_individual_license_items(client_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_import_log_id
            ON nmls_individual_license_items(import_log_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_individual
            ON nmls_individual_license_items(individual_nmls_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_active
            ON nmls_individual_license_items(client_id, active_in_last_report);
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_priority
            ON nmls_individual_license_items(client_id, ease_priority);
        CREATE INDEX IF NOT EXISTS idx_nmls_ili_deleted_at
            ON nmls_individual_license_items(deleted_at);
    """))

    # ═══════════════════════════════════════════════════════════════════
    # 4. CREATE TABLE nmls_status_history
    # ═══════════════════════════════════════════════════════════════════
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS nmls_status_history (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            record_type VARCHAR(50) NOT NULL,
            record_id VARCHAR(255) NOT NULL,
            entity_name VARCHAR(255),
            prior_status VARCHAR(100),
            new_status VARCHAR(100),
            changed_at TIMESTAMPTZ DEFAULT NOW(),
            import_log_id UUID REFERENCES nmls_import_log(id) ON DELETE SET NULL,
            detected_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_nmls_status_history_client_id
            ON nmls_status_history(client_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_status_history_record
            ON nmls_status_history(record_type, record_id);
        CREATE INDEX IF NOT EXISTS idx_nmls_status_history_changed_at
            ON nmls_status_history(changed_at DESC);
    """))

    # ═══════════════════════════════════════════════════════════════════
    # 5. RLS on new tables
    # ═══════════════════════════════════════════════════════════════════
    for table in [
        'nmls_company_license_items',
        'nmls_individual_license_items',
        'nmls_status_history',
    ]:
        conn.execute(text(f"""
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

    # Drop RLS
    for table in ['nmls_status_history', 'nmls_individual_license_items', 'nmls_company_license_items']:
        conn.execute(text(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                END IF;
            END $$;
        """))

    # Drop new tables
    conn.execute(text("DROP TABLE IF EXISTS nmls_status_history CASCADE;"))
    conn.execute(text("DROP TABLE IF EXISTS nmls_individual_license_items CASCADE;"))
    conn.execute(text("DROP TABLE IF EXISTS nmls_company_license_items CASCADE;"))

    # Restore unique constraint on mlo_state_licenses
    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_name = 'mlo_state_licenses_person_state_unique'
            ) THEN
                ALTER TABLE mlo_state_licenses
                    ADD CONSTRAINT mlo_state_licenses_person_state_unique
                    UNIQUE (person_id, state_code);
            END IF;
        END $$;
    """))

    # Drop new columns from mlo_state_licenses
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            DROP COLUMN IF EXISTS individual_nmls_id,
            DROP COLUMN IF EXISTS license_name,
            DROP COLUMN IF EXISTS industry_type,
            DROP COLUMN IF EXISTS original_license_date_v2,
            DROP COLUMN IF EXISTS sponsorship_status,
            DROP COLUMN IF EXISTS sponsorship_status_date,
            DROP COLUMN IF EXISTS report_as_of_date,
            DROP COLUMN IF EXISTS report_generated_at,
            DROP COLUMN IF EXISTS import_log_id,
            DROP COLUMN IF EXISTS first_seen_in_report_at,
            DROP COLUMN IF EXISTS last_seen_in_report_at,
            DROP COLUMN IF EXISTS active_in_last_report,
            DROP COLUMN IF EXISTS ease_priority,
            DROP COLUMN IF EXISTS needs_triage;
    """))
    conn.execute(text("""
        ALTER TABLE mlo_state_licenses
            DROP CONSTRAINT IF EXISTS fk_mlo_state_licenses_import_log_id;
        DROP INDEX IF EXISTS idx_mlo_state_licenses_import_log_id;
        DROP INDEX IF EXISTS idx_mlo_state_licenses_active;
        DROP INDEX IF EXISTS idx_mlo_state_licenses_individual_nmls;
    """))

    # Drop new columns from mlo_persons
    conn.execute(text("""
        ALTER TABLE mlo_persons
            DROP COLUMN IF EXISTS suffix,
            DROP COLUMN IF EXISTS first_seen_in_report_at,
            DROP COLUMN IF EXISTS last_seen_in_report_at,
            DROP COLUMN IF EXISTS active_in_last_report,
            DROP COLUMN IF EXISTS last_import_id;
    """))
    conn.execute(text("""
        ALTER TABLE mlo_persons
            DROP CONSTRAINT IF EXISTS fk_mlo_persons_last_import_id;
    """))

    # Drop retention columns from company_licenses
    conn.execute(text("""
        ALTER TABLE company_licenses
            DROP COLUMN IF EXISTS first_seen_in_report_at,
            DROP COLUMN IF EXISTS last_seen_in_report_at,
            DROP COLUMN IF EXISTS active_in_last_report,
            DROP COLUMN IF EXISTS last_import_id;
    """))
    conn.execute(text("""
        ALTER TABLE company_licenses
            DROP CONSTRAINT IF EXISTS fk_company_licenses_last_import_id;
    """))
