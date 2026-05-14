"""014 — obligation_templates + obligation_engine trigger

Revision ID: 014
Revises: 013
Create Date: 2026-02-28
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
import sqlalchemy.dialects.postgresql as pg

revision = '014'
down_revision = '013'
branch_labels = None
depends_on = None


def upgrade():
    # ── obligation_templates ──────────────────────────────────────────────────
    # Config table: per state + license type → what obligations auto-generate
    op.execute("""
        CREATE TABLE IF NOT EXISTS obligation_templates (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state               VARCHAR(2) NOT NULL,
            license_type        VARCHAR(100) NOT NULL,
            obligation_name     VARCHAR(200) NOT NULL,
            obligation_type     VARCHAR(50) NOT NULL,  -- Renewal, RegistredAgent, DBA, SuretyBond, AnnualReport, Financial, MCR, Other
            frequency           VARCHAR(50) NOT NULL DEFAULT 'Annual',
            due_month           INTEGER,               -- 1-12, null = variable
            due_day             INTEGER,               -- 1-31, null = variable
            days_before_due_reminder  INTEGER NOT NULL DEFAULT 60,
            responsible_party   VARCHAR(100) NOT NULL DEFAULT 'EASE Team',
            default_assignee_role VARCHAR(50),
            surety_bond_amount  NUMERIC(12,2),
            filing_fee          NUMERIC(10,2),
            notes               TEXT,
            agency_name         VARCHAR(200),
            agency_url          TEXT,
            active              BOOLEAN NOT NULL DEFAULT true,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE(state, license_type, obligation_name)
        )
    """)

    op.execute("CREATE INDEX IF NOT EXISTS idx_ob_templates_state ON obligation_templates(state)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_ob_templates_type ON obligation_templates(license_type)")

    # ── obligation_engine_log ─────────────────────────────────────────────────
    # Audit trail of every auto-generation event
    op.execute("""
        CREATE TABLE IF NOT EXISTS obligation_engine_log (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            license_id      TEXT NOT NULL,
            template_id     UUID REFERENCES obligation_templates(id),
            obligation_id   UUID REFERENCES obligations(id),
            trigger_event   VARCHAR(100) NOT NULL,  -- license_added, license_renewed, manual
            obligations_generated INTEGER NOT NULL DEFAULT 0,
            status          VARCHAR(50) NOT NULL DEFAULT 'success',
            error_detail    TEXT,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_ob_engine_log_client ON obligation_engine_log(client_id)")

    # ── company_licenses additions ────────────────────────────────────────────
    # Add missing columns the License Manager needs
    for col, defn in [
        ("registered_agent_name",   "VARCHAR(200)"),
        ("registered_agent_state",  "VARCHAR(2)"),
        ("surety_bond_amount",       "NUMERIC(12,2)"),
        ("surety_bond_expiry",       "DATE"),
        ("surety_bond_company",      "VARCHAR(200)"),
        ("assigned_to",              "UUID REFERENCES public_users(id)"),
        ("renewal_fee",              "NUMERIC(10,2)"),
        ("application_date",         "DATE"),
        ("approved_date",            "DATE"),
        ("notes",                    "TEXT"),
    ]:
        op.execute(f"""
            ALTER TABLE company_licenses
            ADD COLUMN IF NOT EXISTS {col} {defn}
        """)

    # ── RLS policies ──────────────────────────────────────────────────────────
    op.execute("ALTER TABLE obligation_templates ENABLE ROW LEVEL SECURITY")
    op.execute('DROP POLICY IF EXISTS "obligation_templates_ease_team" ON obligation_templates')
    op.execute("""
        CREATE POLICY "obligation_templates_ease_team"
        ON obligation_templates FOR ALL
        USING (current_setting('app.is_ease_team', true) = 'true')
    """)

    op.execute("ALTER TABLE obligation_engine_log ENABLE ROW LEVEL SECURITY")
    op.execute('DROP POLICY IF EXISTS "obligation_engine_log_ease_team" ON obligation_engine_log')
    op.execute("""
        CREATE POLICY "obligation_engine_log_ease_team"
        ON obligation_engine_log FOR ALL
        USING (current_setting('app.is_ease_team', true) = 'true')
    """)


def downgrade():
    op.execute("DROP TABLE IF EXISTS obligation_engine_log CASCADE")
    op.execute("DROP TABLE IF EXISTS obligation_templates CASCADE")
