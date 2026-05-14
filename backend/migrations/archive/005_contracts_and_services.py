"""Add contracts table and client_services table

Revision ID: 005
Revises: 004
Create Date: 2026-02-27
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID
import uuid

revision = '005'
down_revision = '004'
branch_labels = None
depends_on = None


def upgrade():
    # contracts table — 1:1 with clients, auto-created on client add
    op.execute("""
        CREATE TABLE IF NOT EXISTS contracts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            client_type VARCHAR(50) DEFAULT 'broker_shop',
            monthly_subscription NUMERIC(12,2) DEFAULT 0,
            a_la_carte_monthly NUMERIC(12,2) DEFAULT 0,
            one_time_fees NUMERIC(12,2) DEFAULT 0,
            hourly_rate NUMERIC(10,2) DEFAULT 0,
            total_monthly_revenue NUMERIC(12,2) GENERATED ALWAYS AS
                (monthly_subscription + a_la_carte_monthly) STORED,
            annual_value NUMERIC(14,2) DEFAULT 0,
            contract_start DATE,
            contract_end VARCHAR(50),
            service_tier VARCHAR(100) DEFAULT 'Legacy',
            recommended_tier VARCHAR(100),
            tier_status VARCHAR(50),
            tier_mismatch BOOLEAN DEFAULT FALSE,
            billing_type VARCHAR(50),
            pricing_model VARCHAR(50),
            relationship_owner VARCHAR(100),
            client_status VARCHAR(50) DEFAULT 'Active',
            num_states INTEGER DEFAULT 0,
            num_los INTEGER DEFAULT 0,
            services_contracted INTEGER DEFAULT 0,
            services_performing INTEGER DEFAULT 0,
            discount_percent NUMERIC(5,2) DEFAULT 0,
            notes TEXT,
            services JSONB DEFAULT '{}',
            arr_goal NUMERIC(14,2) DEFAULT 1750000,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ,
            UNIQUE(client_id)
        )
    """)

    op.execute("CREATE INDEX IF NOT EXISTS idx_contracts_client_id ON contracts(client_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_contracts_service_tier ON contracts(service_tier)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_contracts_tier_mismatch ON contracts(tier_mismatch) WHERE tier_mismatch = TRUE")

    # Function to auto-create contract on client insert
    op.execute("""
        CREATE OR REPLACE FUNCTION create_contract_for_client()
        RETURNS TRIGGER AS $$
        BEGIN
            INSERT INTO contracts (client_id, num_states, client_status)
            VALUES (NEW.id, 0, 'Active')
            ON CONFLICT (client_id) DO NOTHING;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """)

    op.execute("""
        DROP TRIGGER IF EXISTS auto_create_contract ON clients;
        CREATE TRIGGER auto_create_contract
        AFTER INSERT ON clients
        FOR EACH ROW EXECUTE FUNCTION create_contract_for_client();
    """)

    # Backfill contracts for existing clients
    op.execute("""
        INSERT INTO contracts (client_id, num_states, client_status)
        SELECT id, 0, 'Active'
        FROM clients
        WHERE deleted_at IS NULL
        ON CONFLICT (client_id) DO NOTHING
    """)

    # Tier evaluation function
    op.execute("""
        CREATE OR REPLACE FUNCTION evaluate_recommended_tier(num_states INT, num_los INT)
        RETURNS VARCHAR AS $$
        BEGIN
            IF num_states = 0 THEN RETURN 'Launch';
            ELSIF num_states BETWEEN 1 AND 5 THEN RETURN 'Grow';
            ELSIF num_states BETWEEN 6 AND 12 THEN RETURN 'Scale';
            ELSIF num_states BETWEEN 13 AND 34 THEN RETURN 'Thrive';
            ELSIF num_los IS NOT NULL AND num_los > 100 THEN RETURN 'Enterprise Plus';
            ELSE RETURN 'Enterprise';
            END IF;
        END;
        $$ LANGUAGE plpgsql IMMUTABLE;
    """)

    # RLS
    op.execute("ALTER TABLE contracts ENABLE ROW LEVEL SECURITY")
    op.execute("""
        CREATE POLICY contracts_tenant_isolation ON contracts
        USING (
            current_setting('app.is_ease_team', TRUE)::boolean = TRUE
            OR client_id::text = ANY(
                string_to_array(current_setting('app.current_tenant_ids', TRUE), ',')
            )
        )
    """)

    op.execute("CREATE INDEX IF NOT EXISTS idx_contracts_deleted_at ON contracts(deleted_at) WHERE deleted_at IS NULL")


def downgrade():
    op.execute("DROP TRIGGER IF EXISTS auto_create_contract ON clients")
    op.execute("DROP FUNCTION IF EXISTS create_contract_for_client()")
    op.execute("DROP FUNCTION IF EXISTS evaluate_recommended_tier(int, int)")
    op.execute("DROP TABLE IF EXISTS contracts CASCADE")
