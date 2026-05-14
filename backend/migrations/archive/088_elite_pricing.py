"""088 — Elite pricing table with seed data

Stores EASE Elite RA service pricing. One row per service_type.

Revision ID: 088
Revises: 087
Create Date: 2026-03-21
"""
from alembic import op
from sqlalchemy import text

revision = '088'
down_revision = '087'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(text("""
        CREATE TABLE elite_pricing (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id       UUID,
            service_type    VARCHAR(50) NOT NULL,
            service_label   VARCHAR(100),
            fee_amount      DECIMAL(10,2) NOT NULL,
            fee_frequency   VARCHAR(20),
            is_active       BOOLEAN DEFAULT TRUE,
            notes           TEXT,
            created_at      TIMESTAMPTZ DEFAULT NOW(),
            updated_at      TIMESTAMPTZ DEFAULT NOW(),

            CONSTRAINT uq_elite_pricing_tenant_service UNIQUE (tenant_id, service_type)
        );

        CREATE INDEX idx_elite_pricing_tenant ON elite_pricing (tenant_id);
    """))

    # Seed pricing data from the Elite RA pricing table
    op.execute(text("""
        INSERT INTO elite_pricing (service_type, service_label, fee_amount, fee_frequency) VALUES
            ('registered_agent',            'Registered Agent (Annual Service)',     125.00, 'annual'),
            ('corp_annual_report',          'Corporate Annual Report Filing',        100.00, 'per_filing'),
            ('llc_annual_report',           'LLC Annual Report Filing',              100.00, 'per_filing'),
            ('dba_trade_name',              'DBA / Trade Name Filing',               100.00, 'per_filing'),
            ('amendment',                   'Amendment Filing',                      100.00, 'per_filing'),
            ('change_of_agent',             'Change of Agent Filing',                 50.00, 'per_filing'),
            ('dissolution',                 'Dissolution Filing',                    100.00, 'per_filing'),
            ('withdrawal',                  'Withdrawal Filing',                     100.00, 'per_filing'),
            ('foreign_qualification',       'Foreign Qualification Filing',          125.00, 'per_filing'),
            ('conversion',                  'Conversion Filing',                     150.00, 'per_filing'),
            ('reinstatement',               'Reinstatement Filing',                  150.00, 'per_filing'),
            ('certificate_of_good_standing','Certificate of Good Standing',          100.00, 'per_filing'),
            ('miscellaneous',               'Miscellaneous Filing',                  100.00, 'per_filing')
        ON CONFLICT DO NOTHING;
    """))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS elite_pricing CASCADE"))
