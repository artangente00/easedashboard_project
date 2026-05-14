"""016 client contract and revenue fields

Revision ID: 016
Revises: 015
Create Date: 2026-03-01
"""
from alembic import op

revision = '016'
down_revision = '015'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE clients
        ADD COLUMN IF NOT EXISTS relationship_owner     VARCHAR(100),
        ADD COLUMN IF NOT EXISTS client_type            VARCHAR(50) DEFAULT 'broker_shop',
        ADD COLUMN IF NOT EXISTS service_tier           VARCHAR(50),
        ADD COLUMN IF NOT EXISTS tier_status            VARCHAR(50),
        ADD COLUMN IF NOT EXISTS contract_start_date    DATE,
        ADD COLUMN IF NOT EXISTS contract_end_date      VARCHAR(50) DEFAULT 'Auto Renew',
        ADD COLUMN IF NOT EXISTS monthly_subscription   NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS monthly_alacarte       NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS one_time_fees          NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS hourly_rate            NUMERIC(8,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS total_monthly_revenue  NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS annual_value           NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS num_los                INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS num_states_licensed    INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS billing_type           VARCHAR(50),
        ADD COLUMN IF NOT EXISTS pricing_model          VARCHAR(50),
        ADD COLUMN IF NOT EXISTS is_aged_client         BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS discount_pct           NUMERIC(5,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS discount_months        INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS discount_expiry        DATE,
        ADD COLUMN IF NOT EXISTS discount_status        VARCHAR(50),
        ADD COLUMN IF NOT EXISTS num_svc_contracted     INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS num_svc_performing     INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS services_contracted    JSONB DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS services_performing    JSONB DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS internal_notes         TEXT,
        ADD COLUMN IF NOT EXISTS contact_name          VARCHAR(255),
        ADD COLUMN IF NOT EXISTS contact_finalized      BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS contract_in_airtable   BOOLEAN DEFAULT FALSE
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_clients_relationship_owner
            ON clients(relationship_owner) WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_clients_service_tier
            ON clients(service_tier) WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_clients_total_monthly_revenue
            ON clients(total_monthly_revenue) WHERE deleted_at IS NULL;
    """)


def downgrade():
    for col in ['relationship_owner','client_type','service_tier','tier_status',
                'contract_start_date','contract_end_date','monthly_subscription',
                'monthly_alacarte','one_time_fees','hourly_rate','total_monthly_revenue',
                'annual_value','num_los','num_states_licensed','billing_type','pricing_model',
                'is_aged_client','discount_pct','discount_months','discount_expiry',
                'discount_status','num_svc_contracted','num_svc_performing',
                'services_contracted','services_performing','internal_notes',
                'contact_name','contact_finalized','contract_in_airtable']:
        op.execute(f"ALTER TABLE clients DROP COLUMN IF EXISTS {col}")
