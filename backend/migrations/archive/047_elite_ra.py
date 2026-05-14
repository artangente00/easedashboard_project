"""047 — Elite Registered Agent

Adds fiscal_year_end_month to clients, new FilingType enum values,
state_rules table, dba_registrations table, and seeds state_rules from JSON.

Revision ID: 047
Revises: 046
Create Date: 2026-03-03
"""
from alembic import op
from sqlalchemy import text
import json
import os

revision = '047'
down_revision = '046'
branch_labels = None
depends_on = None


def upgrade():
    # ── A) Add fiscal_year_end_month to clients ─────────────────────────
    op.execute(text("""
        ALTER TABLE clients ADD COLUMN IF NOT EXISTS fiscal_year_end_month INTEGER
            CHECK (fiscal_year_end_month BETWEEN 1 AND 12);
        COMMENT ON COLUMN clients.fiscal_year_end_month IS
            'Month number (1-12) of fiscal year end. Used for deadline calculation in NC, SC, TN, VT, NM and similar states.';
    """))

    # ── B) Add missing FilingType enum values ───────────────────────────
    op.execute(text("ALTER TYPE filingtype ADD VALUE IF NOT EXISTS 'CHANGE_OF_AGENT';"))
    op.execute(text("ALTER TYPE filingtype ADD VALUE IF NOT EXISTS 'DISSOLUTION';"))
    op.execute(text("ALTER TYPE filingtype ADD VALUE IF NOT EXISTS 'WITHDRAWAL';"))
    op.execute(text("ALTER TYPE filingtype ADD VALUE IF NOT EXISTS 'ANNUAL_REPORT';"))

    # ── C) Create state_rules table ─────────────────────────────────────
    op.execute(text("DROP TABLE IF EXISTS state_rules CASCADE"))
    op.execute(text("""
        CREATE TABLE state_rules (
            id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state                           VARCHAR(100) NOT NULL,
            state_abbrev                    CHAR(2) NOT NULL UNIQUE,

            -- LLC annual report
            llc_no_report                   BOOLEAN NOT NULL DEFAULT FALSE,
            llc_due_date_pattern            VARCHAR(50),
            llc_frequency                   VARCHAR(20),
            llc_fixed_month                 INTEGER,
            llc_fixed_day                   INTEGER,
            llc_biennial_parity             VARCHAR(20),
            llc_dom_fee                     DECIMAL(10,2),
            llc_for_fee                     DECIMAL(10,2),

            -- Corp annual report
            corp_no_report                  BOOLEAN NOT NULL DEFAULT FALSE,
            corp_due_date_pattern           VARCHAR(50),
            corp_frequency                  VARCHAR(20),
            corp_fixed_month                INTEGER,
            corp_fixed_day                  INTEGER,
            corp_biennial_parity            VARCHAR(20),
            corp_dom_fee                    DECIMAL(10,2),
            corp_for_fee                    DECIMAL(10,2),

            -- Deadline notes and special handling
            deadline_notes                  TEXT,
            fiscal_year_months_after        INTEGER DEFAULT 4,
            fiscal_year_fixed_day           INTEGER DEFAULT 15,
            grace_period_days               INTEGER DEFAULT 0,
            revenue_based_fee               BOOLEAN DEFAULT FALSE,

            -- DBA rules
            dba_allowed                     BOOLEAN DEFAULT TRUE,
            dba_filing_level                VARCHAR(20),
            dba_fee                         DECIMAL(10,2),
            dba_fee_raw                     VARCHAR(100),
            dba_form_name                   VARCHAR(255),
            dba_publication_required        BOOLEAN DEFAULT FALSE,
            dba_renewal_years               INTEGER,
            dba_notes                       TEXT,

            -- Amendment fees (text)
            amendment_llc_domestic_text      TEXT,
            amendment_llc_foreign_text       TEXT,
            amendment_corp_domestic_text     TEXT,
            amendment_corp_foreign_text      TEXT,

            -- Change of Agent fees (text)
            change_of_agent_llc_domestic_text  TEXT,
            change_of_agent_llc_foreign_text   TEXT,
            change_of_agent_corp_domestic_text TEXT,
            change_of_agent_corp_foreign_text  TEXT,

            -- Dissolution fees (text)
            dissolution_llc_text            TEXT,
            dissolution_corp_text           TEXT,

            -- Withdrawal fees (text)
            withdrawal_llc_text             TEXT,
            withdrawal_corp_text            TEXT,

            created_at                      TIMESTAMPTZ DEFAULT NOW(),
            updated_at                      TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_state_rules_abbrev ON state_rules(state_abbrev);
    """))

    # ── D) Create dba_registrations table ───────────────────────────────
    # Migration 029 created dba_registrations with a different schema (registration_status vs status).
    # Drop and recreate with the richer Elite RA schema.
    op.execute(text("DROP TABLE IF EXISTS dba_registrations CASCADE"))
    op.execute(text("""
        CREATE TABLE dba_registrations (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            dba_name            VARCHAR(255) NOT NULL,
            state               CHAR(2) NOT NULL,
            county              VARCHAR(100),
            entity_type         VARCHAR(50),
            domestic_or_foreign VARCHAR(20),
            filing_date         DATE,
            expiration_date     DATE,
            renewal_date        DATE,
            state_fee           DECIMAL(10,2),
            service_fee         DECIMAL(10,2) DEFAULT 100.00,
            total_cost          DECIMAL(10,2),
            status              VARCHAR(30) DEFAULT 'ACTIVE',
            publication_required BOOLEAN DEFAULT FALSE,
            publication_completed BOOLEAN DEFAULT FALSE,
            filing_request_id   UUID REFERENCES filing_requests(filing_request_id) ON DELETE SET NULL,
            notes               TEXT,
            deleted_at          TIMESTAMPTZ,
            created_at          TIMESTAMPTZ DEFAULT NOW(),
            updated_at          TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_dba_registrations_client_id ON dba_registrations(client_id);
        CREATE INDEX IF NOT EXISTS idx_dba_registrations_state ON dba_registrations(state);
        CREATE INDEX IF NOT EXISTS idx_dba_registrations_status ON dba_registrations(status);
        CREATE INDEX IF NOT EXISTS idx_dba_registrations_renewal_date ON dba_registrations(renewal_date);
        CREATE INDEX IF NOT EXISTS idx_dba_registrations_deleted_at ON dba_registrations(deleted_at);
    """))

    # ── E) Seed state_rules from JSON ───────────────────────────────────
    seed_path = os.path.join(os.path.dirname(__file__), '..', '..', 'state_rules_seed.json')
    # Fall back to /tmp if not found locally
    if not os.path.exists(seed_path):
        seed_path = '/tmp/state_rules_seed.json'

    with open(seed_path, 'r') as f:
        states = json.load(f)

    # Special-case overrides per spec
    overrides = {
        'AZ': {'llc_no_report': True},
        'OH': {'llc_no_report': True, 'corp_no_report': True},
        'OK': {'corp_no_report': True},
        'SC': {'llc_no_report': True},
        'AL': {'revenue_based_fee': True},
        'DE': {'revenue_based_fee': True},
        'AK': {'llc_biennial_parity': 'formation_year', 'corp_biennial_parity': 'formation_year'},
        'WY': {'llc_biennial_parity': 'formation_year', 'corp_biennial_parity': 'formation_year'},
        'CA': {'llc_due_date_pattern': 'anniversary_month_end', 'llc_biennial_parity': None},
        'IA': {'llc_biennial_parity': 'odd'},
        'NE': {'llc_biennial_parity': 'odd', 'llc_dom_fee': 10.00},
        'CO': {'grace_period_days': 60},
        'KS': {'llc_dom_fee': 50.00},
        'MI': {'llc_fixed_month': 2, 'llc_fixed_day': 15, 'corp_fixed_month': 5, 'corp_fixed_day': 15},
        'PA': {'llc_fixed_month': 9, 'llc_fixed_day': 30, 'corp_fixed_month': 6, 'corp_fixed_day': 30, 'llc_dom_fee': 7.00},
        'CT': {'llc_fixed_month': 3, 'llc_fixed_day': 31, 'corp_due_date_pattern': 'anniversary'},
    }

    # Fiscal-year-based states
    fiscal_year_states = {
        'NC': 'corp',  # Corps use fiscal year based
        'SC': 'corp',
        'TN': 'llc',
        'VT': 'corp',
        'NM': 'llc',
    }

    conn = op.get_bind()

    insert_sql = text("""
        INSERT INTO state_rules (
            state, state_abbrev,
            llc_no_report, llc_due_date_pattern, llc_frequency,
            llc_fixed_month, llc_fixed_day, llc_biennial_parity,
            llc_dom_fee, llc_for_fee,
            corp_no_report, corp_due_date_pattern, corp_frequency,
            corp_fixed_month, corp_fixed_day, corp_biennial_parity,
            corp_dom_fee, corp_for_fee,
            deadline_notes, grace_period_days, revenue_based_fee,
            dba_allowed, dba_filing_level, dba_fee, dba_fee_raw,
            dba_form_name, dba_publication_required, dba_notes,
            amendment_llc_domestic_text, amendment_llc_foreign_text,
            amendment_corp_domestic_text, amendment_corp_foreign_text,
            change_of_agent_llc_domestic_text, change_of_agent_llc_foreign_text,
            change_of_agent_corp_domestic_text, change_of_agent_corp_foreign_text,
            dissolution_llc_text, dissolution_corp_text,
            withdrawal_llc_text, withdrawal_corp_text
        ) VALUES (
            :state, :state_abbrev,
            :llc_no_report, :llc_due_date_pattern, :llc_frequency,
            :llc_fixed_month, :llc_fixed_day, :llc_biennial_parity,
            :llc_dom_fee, :llc_for_fee,
            :corp_no_report, :corp_due_date_pattern, :corp_frequency,
            :corp_fixed_month, :corp_fixed_day, :corp_biennial_parity,
            :corp_dom_fee, :corp_for_fee,
            :deadline_notes, :grace_period_days, :revenue_based_fee,
            :dba_allowed, :dba_filing_level, :dba_fee, :dba_fee_raw,
            :dba_form_name, :dba_publication_required, :dba_notes,
            :amendment_llc_domestic_text, :amendment_llc_foreign_text,
            :amendment_corp_domestic_text, :amendment_corp_foreign_text,
            :change_of_agent_llc_domestic_text, :change_of_agent_llc_foreign_text,
            :change_of_agent_corp_domestic_text, :change_of_agent_corp_foreign_text,
            :dissolution_llc_text, :dissolution_corp_text,
            :withdrawal_llc_text, :withdrawal_corp_text
        )
        ON CONFLICT (state_abbrev) DO NOTHING
    """)

    for s in states:
        abbrev = s['state_abbrev']

        # Apply overrides
        if abbrev in overrides:
            for k, v in overrides[abbrev].items():
                s[k] = v

        # Apply fiscal-year-based overrides
        if abbrev in fiscal_year_states:
            target = fiscal_year_states[abbrev]
            s[f'{target}_due_date_pattern'] = 'fiscal_year_based'

        # Normalize N/A and empty strings to None
        for key in list(s.keys()):
            if s[key] == 'N/A' or s[key] == '':
                s[key] = None

        params = {
            'state': s.get('state'),
            'state_abbrev': abbrev,
            'llc_no_report': bool(s.get('llc_no_report', False)),
            'llc_due_date_pattern': s.get('llc_due_date_pattern'),
            'llc_frequency': s.get('llc_frequency'),
            'llc_fixed_month': s.get('llc_fixed_month'),
            'llc_fixed_day': s.get('llc_fixed_day'),
            'llc_biennial_parity': s.get('llc_biennial_parity'),
            'llc_dom_fee': s.get('llc_dom_fee'),
            'llc_for_fee': s.get('llc_for_fee'),
            'corp_no_report': bool(s.get('corp_no_report', False)),
            'corp_due_date_pattern': s.get('corp_due_date_pattern'),
            'corp_frequency': s.get('corp_frequency'),
            'corp_fixed_month': s.get('corp_fixed_month'),
            'corp_fixed_day': s.get('corp_fixed_day'),
            'corp_biennial_parity': s.get('corp_biennial_parity'),
            'corp_dom_fee': s.get('corp_dom_fee'),
            'corp_for_fee': s.get('corp_for_fee'),
            'deadline_notes': s.get('deadline_notes'),
            'grace_period_days': s.get('grace_period_days', 0) or 0,
            'revenue_based_fee': bool(s.get('revenue_based_fee', False)),
            'dba_allowed': bool(s.get('dba_allowed', True)),
            'dba_filing_level': s.get('dba_filing_level'),
            'dba_fee': s.get('dba_fee'),
            'dba_fee_raw': s.get('dba_fee_raw'),
            'dba_form_name': s.get('dba_form_name'),
            'dba_publication_required': bool(s.get('dba_publication_required', False)),
            'dba_notes': s.get('dba_notes'),
            'amendment_llc_domestic_text': s.get('amendment_llc_domestic_text'),
            'amendment_llc_foreign_text': s.get('amendment_llc_foreign_text'),
            'amendment_corp_domestic_text': s.get('amendment_corp_domestic_text'),
            'amendment_corp_foreign_text': s.get('amendment_corp_foreign_text'),
            'change_of_agent_llc_domestic_text': s.get('change_of_agent_llc_domestic_text'),
            'change_of_agent_llc_foreign_text': s.get('change_of_agent_llc_foreign_text'),
            'change_of_agent_corp_domestic_text': s.get('change_of_agent_corp_domestic_text'),
            'change_of_agent_corp_foreign_text': s.get('change_of_agent_corp_foreign_text'),
            'dissolution_llc_text': s.get('dissolution_llc_text'),
            'dissolution_corp_text': s.get('dissolution_corp_text'),
            'withdrawal_llc_text': s.get('withdrawal_llc_text'),
            'withdrawal_corp_text': s.get('withdrawal_corp_text'),
        }

        conn.execute(insert_sql, params)


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS dba_registrations CASCADE"))
    op.execute(text("DROP TABLE IF EXISTS state_rules CASCADE"))
    op.execute(text("ALTER TABLE clients DROP COLUMN IF EXISTS fiscal_year_end_month"))
