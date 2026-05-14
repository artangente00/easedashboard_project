"""013 — Alerts, Alert Rules, MLO Persons, Control Person MU2 fields.

Revision ID: 013
Revises: 012
"""
from alembic import op
import sqlalchemy as sa

revision = '013'
down_revision = '012'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ══════════════════════════════════════════════════════════════════
    # SECTION 1 — ALERT RULES
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS alert_rules (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID REFERENCES clients(id) ON DELETE CASCADE,
            name                TEXT NOT NULL,
            description         TEXT,
            rule_type           TEXT DEFAULT 'plain_english',
            condition_text      TEXT,
            entity_type         TEXT,
            severity            TEXT DEFAULT 'medium',
            channels            JSONB DEFAULT '["in_app"]',
            is_active           BOOLEAN DEFAULT TRUE,
            is_global           BOOLEAN DEFAULT FALSE,
            created_by          UUID REFERENCES public_users(id) ON DELETE SET NULL,
            created_at          TIMESTAMPTZ DEFAULT NOW(),
            updated_at          TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_alert_rules_client_id
            ON alert_rules(client_id);
    """))

    # ══════════════════════════════════════════════════════════════════
    # SECTION 2 — ALERTS
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS alerts (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            rule_id             UUID REFERENCES alert_rules(id) ON DELETE SET NULL,
            entity_type         TEXT,
            entity_id           TEXT,
            title               TEXT NOT NULL,
            message             TEXT,
            severity            TEXT DEFAULT 'medium',
            status              TEXT DEFAULT 'open',
            acknowledged_by     UUID REFERENCES public_users(id) ON DELETE SET NULL,
            acknowledged_at     TIMESTAMPTZ,
            resolved_at         TIMESTAMPTZ,
            is_internal         BOOLEAN DEFAULT FALSE,
            channels_sent       JSONB DEFAULT '[]',
            metadata            JSONB DEFAULT '{}',
            created_at          TIMESTAMPTZ DEFAULT NOW(),
            updated_at          TIMESTAMPTZ DEFAULT NOW(),
            deleted_at          TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_alerts_client_id
            ON alerts(client_id);
        CREATE INDEX IF NOT EXISTS idx_alerts_status
            ON alerts(status);
        CREATE INDEX IF NOT EXISTS idx_alerts_entity
            ON alerts(entity_type, entity_id);
    """))

    # ══════════════════════════════════════════════════════════════════
    # SECTION 3 — MLO PERSONS
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS mlo_persons (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            branch_id               UUID REFERENCES client_branches(id) ON DELETE SET NULL,
            dba_team_id             UUID REFERENCES dba_teams(id) ON DELETE SET NULL,
            first_name              TEXT NOT NULL,
            last_name               TEXT NOT NULL,
            nmls_id                 TEXT,
            email                   TEXT,
            phone                   TEXT,
            employment_type         TEXT DEFAULT 'w2',
            employment_status       TEXT DEFAULT 'active',
            employment_start_date   DATE,
            employment_end_date     DATE,
            termination_reason      TEXT,
            licensed_states         TEXT[] DEFAULT '{}',
            total_licenses          INTEGER DEFAULT 0,
            open_alerts             INTEGER DEFAULT 0,
            ce_status               TEXT DEFAULT 'unknown',
            ce_hours_completed      INTEGER DEFAULT 0,
            last_nmls_check         TIMESTAMPTZ,
            version                 INTEGER DEFAULT 0,
            created_at              TIMESTAMPTZ DEFAULT NOW(),
            updated_at              TIMESTAMPTZ DEFAULT NOW(),
            deleted_at              TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_mlo_persons_client_id
            ON mlo_persons(client_id);
        CREATE INDEX IF NOT EXISTS idx_mlo_persons_nmls_id
            ON mlo_persons(nmls_id);
    """))

    # Add FK from mlo_state_licenses to mlo_persons
    conn.execute(sa.text("""
        ALTER TABLE mlo_state_licenses
            ADD COLUMN IF NOT EXISTS mlo_person_id UUID
                REFERENCES mlo_persons(id) ON DELETE SET NULL;

        CREATE INDEX IF NOT EXISTS idx_mlo_state_licenses_person
            ON mlo_state_licenses(mlo_person_id);
    """))

    # ══════════════════════════════════════════════════════════════════
    # SECTION 4 — CONTROL PERSON MU2 FIELDS
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        ALTER TABLE control_persons
            ADD COLUMN IF NOT EXISTS mu2_filing_status TEXT DEFAULT 'not_filed',
            ADD COLUMN IF NOT EXISTS mu2_last_filed DATE,
            ADD COLUMN IF NOT EXISTS mu2_next_due DATE,
            ADD COLUMN IF NOT EXISTS background_check_status TEXT DEFAULT 'pending',
            ADD COLUMN IF NOT EXISTS background_check_date DATE,
            ADD COLUMN IF NOT EXISTS credit_report_date DATE,
            ADD COLUMN IF NOT EXISTS ownership_pct NUMERIC(5,2),
            ADD COLUMN IF NOT EXISTS role_type TEXT DEFAULT 'officer';
    """))

    # ══════════════════════════════════════════════════════════════════
    # SECTION 5 — RLS POLICIES
    # ══════════════════════════════════════════════════════════════════

    # Standard dual-policy RLS for client-scoped tables
    for table in ['alert_rules', 'alerts', 'mlo_persons']:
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

    # Alerts has an additional client-portal policy:
    # clients can only see non-internal, non-dismissed alerts
    conn.execute(sa.text("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='alerts') THEN
                DROP POLICY IF EXISTS client_portal_alerts ON alerts;
                CREATE POLICY client_portal_alerts ON alerts
                    FOR SELECT
                    USING (
                        current_setting('app.is_ease_team', true) = 'true'
                        OR (
                            client_id::text = current_setting('app.current_client_id', true)
                            AND is_internal = FALSE
                            AND status != 'dismissed'
                        )
                    );

                -- Replace the generic tenant_isolation with the more specific policies
                DROP POLICY IF EXISTS tenant_isolation ON alerts;

                -- EASE team: full access (all operations)
                CREATE POLICY ease_team_alerts ON alerts
                    USING (
                        current_setting('app.is_ease_team', true) = 'true'
                    );
            END IF;
        END $$;
    """))


def downgrade():
    conn = op.get_bind()

    # Drop RLS policies
    for table in ['alerts', 'alert_rules', 'mlo_persons']:
        conn.execute(sa.text(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    DROP POLICY IF EXISTS client_portal_alerts ON {table};
                    DROP POLICY IF EXISTS ease_team_alerts ON {table};
                END IF;
            END $$;
        """))

    # Drop MU2 columns from control_persons
    conn.execute(sa.text("""
        ALTER TABLE control_persons
            DROP COLUMN IF EXISTS mu2_filing_status,
            DROP COLUMN IF EXISTS mu2_last_filed,
            DROP COLUMN IF EXISTS mu2_next_due,
            DROP COLUMN IF EXISTS background_check_status,
            DROP COLUMN IF EXISTS background_check_date,
            DROP COLUMN IF EXISTS credit_report_date,
            DROP COLUMN IF EXISTS ownership_pct,
            DROP COLUMN IF EXISTS role_type;
    """))

    # Drop FK column from mlo_state_licenses
    conn.execute(sa.text("""
        DROP INDEX IF EXISTS idx_mlo_state_licenses_person;
        ALTER TABLE mlo_state_licenses DROP COLUMN IF EXISTS mlo_person_id;
    """))

    # Drop tables in dependency order
    conn.execute(sa.text("DROP TABLE IF EXISTS mlo_persons CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS alerts CASCADE;"))
    conn.execute(sa.text("DROP TABLE IF EXISTS alert_rules CASCADE;"))
