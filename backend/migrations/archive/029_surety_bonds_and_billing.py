"""029 — surety_bonds, dba_registrations, service_agreements, billing columns

Revision ID: 029
Revises: 028
"""
from alembic import op
import sqlalchemy as sa

revision = "029"
down_revision = "028"
branch_labels = None
depends_on = None


def upgrade():
    # surety_bonds table
    op.execute("""
        CREATE TABLE IF NOT EXISTS surety_bonds (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id),
            state TEXT NOT NULL,
            required_amount NUMERIC(14,2),
            current_amount NUMERIC(14,2),
            bond_provider TEXT,
            bond_number TEXT,
            effective_date DATE,
            expiration_date DATE,
            premium_amount NUMERIC(10,2),
            status TEXT NOT NULL DEFAULT 'active',
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_surety_bonds_client_id ON surety_bonds(client_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_surety_bonds_expiration ON surety_bonds(expiration_date) WHERE deleted_at IS NULL")

    # dba_registrations table (per spec — separate from client_dbas which is the team/DBA grouping)
    op.execute("""
        CREATE TABLE IF NOT EXISTS dba_registrations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id),
            dba_team_id UUID,
            dba_name TEXT NOT NULL,
            state TEXT NOT NULL,
            registration_status TEXT NOT NULL DEFAULT 'pending',
            registration_date DATE,
            expiration_date DATE,
            registration_number TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_dba_registrations_client_id ON dba_registrations(client_id)")

    # service_agreements table
    op.execute("""
        CREATE TABLE IF NOT EXISTS service_agreements (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id),
            service_tier TEXT NOT NULL DEFAULT 'grow',
            mrr NUMERIC(10,2),
            arr NUMERIC(12,2),
            modules_enabled JSONB DEFAULT '[]'::jsonb,
            contract_start_date DATE,
            contract_end_date DATE,
            billing_cycle TEXT NOT NULL DEFAULT 'monthly',
            stripe_customer_id TEXT,
            stripe_subscription_id TEXT,
            stripe_price_id TEXT,
            billing_status TEXT NOT NULL DEFAULT 'current',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_service_agreements_client_id ON service_agreements(client_id)")

    # Add billing columns to clients table
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS billing_status TEXT DEFAULT 'current'")
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT")
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS ein TEXT")
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS dba_name TEXT")
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS health_score INTEGER DEFAULT 0")
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS watchlist BOOLEAN DEFAULT false")
    op.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS last_nmls_check TIMESTAMPTZ")


def downgrade():
    pass
