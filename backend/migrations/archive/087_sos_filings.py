"""087 — Unified sos_filings table (Elite RA data foundation)

Replaces the flat LLC/Corp column layout in state_rules with a normalized
one-row-per-(state, filing_type, entity_type, domestic_foreign) design.
The old state_rules table is NOT dropped — migration 092 handles data copy
and deprecation.

Revision ID: 087
Revises: 086
Create Date: 2026-03-21
"""
from alembic import op
from sqlalchemy import text

revision = '087'
down_revision = '086'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(text("""
        CREATE TABLE sos_filings (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id                   UUID,

            -- Jurisdiction
            state_code                  VARCHAR(2) NOT NULL,
            state_name                  VARCHAR(100) NOT NULL,
            county_or_locality          VARCHAR(100),

            -- Filing classification
            filing_type                 VARCHAR(50) NOT NULL,
            entity_type_applicability   VARCHAR(20) NOT NULL,
            domestic_foreign            VARCHAR(10) NOT NULL,
            display_name                VARCHAR(255),

            -- Fee structure (3 speed tiers)
            fee_standard                DECIMAL(10,2),
            fee_expedited               DECIMAL(10,2),
            fee_same_day                DECIMAL(10,2),
            fee_online                  DECIMAL(10,2),
            fee_notes                   TEXT,

            -- Processing times
            processing_days_standard    INTEGER,
            processing_days_expedited   INTEGER,
            processing_days_same_day    INTEGER,
            same_day_available          BOOLEAN DEFAULT FALSE,

            -- Filing methods
            filing_method_online        BOOLEAN DEFAULT FALSE,
            filing_method_paper         BOOLEAN DEFAULT TRUE,
            filing_method_fax           BOOLEAN DEFAULT FALSE,

            -- Deadline / renewal info
            filing_frequency            VARCHAR(20),
            filing_pattern              VARCHAR(30),
            fixed_month                 INTEGER,
            fixed_day                   INTEGER,
            biennial_parity             VARCHAR(4),
            grace_period_days           INTEGER DEFAULT 0,
            no_filing_required          BOOLEAN DEFAULT FALSE,

            -- Forms & agency
            required_forms              TEXT,
            filing_agency               VARCHAR(200) DEFAULT 'Secretary of State',
            agency_url                  VARCHAR(500),
            notes                       TEXT,
            publication_required        BOOLEAN DEFAULT FALSE,

            -- Metadata
            is_active                   BOOLEAN DEFAULT TRUE,
            fee_last_verified           TIMESTAMPTZ,
            verification_source         VARCHAR(255),
            created_at                  TIMESTAMPTZ DEFAULT NOW(),
            updated_at                  TIMESTAMPTZ DEFAULT NOW(),

            -- Constraints
            CONSTRAINT chk_sos_filings_filing_type CHECK (
                filing_type IN (
                    'registered_agent', 'corp_annual_report', 'llc_annual_report',
                    'dba_trade_name', 'amendment', 'change_of_agent', 'dissolution',
                    'withdrawal', 'foreign_qualification', 'conversion',
                    'reinstatement', 'certificate_of_good_standing',
                    'miscellaneous', 'other'
                )
            ),
            CONSTRAINT chk_sos_filings_domestic_foreign CHECK (
                domestic_foreign IN ('domestic', 'foreign', 'both')
            ),
            CONSTRAINT uq_sos_filings_natural_key UNIQUE (
                tenant_id, state_code, filing_type,
                entity_type_applicability, domestic_foreign, county_or_locality
            )
        );

        COMMENT ON TABLE sos_filings IS
            'Unified SoS filing requirements. One row per (state, filing_type, entity_type, domestic_foreign). Replaces state_rules.';
        COMMENT ON COLUMN sos_filings.tenant_id IS
            'Nullable until tenants table is created. RLS provides tenant isolation today.';

        -- Indexes
        CREATE INDEX idx_sos_filings_tenant_state
            ON sos_filings (tenant_id, state_code);
        CREATE INDEX idx_sos_filings_tenant_type
            ON sos_filings (tenant_id, filing_type);
        CREATE INDEX idx_sos_filings_tenant_state_type
            ON sos_filings (tenant_id, state_code, filing_type);
        CREATE INDEX idx_sos_filings_tenant_type_entity_dom
            ON sos_filings (tenant_id, filing_type, entity_type_applicability, domestic_foreign);
    """))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS sos_filings CASCADE"))
