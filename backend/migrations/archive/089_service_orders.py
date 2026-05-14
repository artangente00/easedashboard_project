"""089 — Service orders table

Tracks individual filing service orders: cost breakdown, status workflow,
Stripe integration, document attachments, and renewal chaining.

Revision ID: 089
Revises: 088
Create Date: 2026-03-21
"""
from alembic import op
from sqlalchemy import text

revision = '089'
down_revision = '088'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(text("""
        CREATE TABLE service_orders (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id                   UUID,
            client_id                   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            filing_type                 VARCHAR(50) NOT NULL,
            jurisdiction_code           VARCHAR(2) NOT NULL,
            jurisdiction_name           VARCHAR(100),
            county_or_locality          VARCHAR(100),
            entity_type                 VARCHAR(50),
            entity_name                 VARCHAR(255),
            domestic_foreign            VARCHAR(10),
            speed_tier                  VARCHAR(15) DEFAULT 'standard',
            dba_name                    VARCHAR(255),
            confirmation_number         VARCHAR(100),

            -- Cost breakdown
            state_fee                   DECIMAL(10,2),
            elite_fee                   DECIMAL(10,2),
            discount_amount             DECIMAL(10,2) DEFAULT 0,
            discount_type               VARCHAR(10),
            discount_billing_code       VARCHAR(30),
            total_amount                DECIMAL(10,2),

            -- Status & workflow
            status                      VARCHAR(30) NOT NULL DEFAULT 'pending_invoice',
            assigned_to                 UUID REFERENCES public_users(id) ON DELETE SET NULL,
            priority                    VARCHAR(10) DEFAULT 'normal',
            due_date                    DATE,
            requires_approval           BOOLEAN DEFAULT FALSE,

            -- Stripe
            stripe_invoice_id           VARCHAR(255),
            stripe_payment_intent_id    VARCHAR(255),
            stripe_subscription_id      VARCHAR(255),

            -- Documents
            documents                   JSONB DEFAULT '[]'::jsonb,

            -- Notes & tracking
            notes                       TEXT,
            internal_notes              TEXT,
            completed_at                TIMESTAMPTZ,
            created_at                  TIMESTAMPTZ DEFAULT NOW(),
            updated_at                  TIMESTAMPTZ DEFAULT NOW(),
            created_by                  UUID REFERENCES public_users(id) ON DELETE SET NULL,

            -- Renewal chain
            parent_order_id             UUID REFERENCES service_orders(id) ON DELETE SET NULL,
            next_order_id               UUID REFERENCES service_orders(id) ON DELETE SET NULL,

            -- Related task
            task_id                     UUID,

            -- Constraints
            CONSTRAINT chk_service_orders_status CHECK (
                status IN (
                    'pending_invoice', 'invoice_sent', 'paid', 'ready_to_file',
                    'assigned', 'in_progress', 'submitted_to_state', 'completed',
                    'on_hold', 'overdue', 'pending_approval'
                )
            ),
            CONSTRAINT chk_service_orders_speed_tier CHECK (
                speed_tier IN ('standard', 'expedited', 'same_day')
            ),
            CONSTRAINT chk_service_orders_priority CHECK (
                priority IN ('normal', 'high', 'urgent')
            )
        );

        -- Indexes
        CREATE INDEX idx_service_orders_tenant_client
            ON service_orders (tenant_id, client_id);
        CREATE INDEX idx_service_orders_tenant_status
            ON service_orders (tenant_id, status);
        CREATE INDEX idx_service_orders_tenant_assigned
            ON service_orders (tenant_id, assigned_to);
        CREATE INDEX idx_service_orders_tenant_jurisdiction
            ON service_orders (tenant_id, jurisdiction_code);
        CREATE INDEX idx_service_orders_tenant_due_date
            ON service_orders (tenant_id, due_date);
        CREATE INDEX idx_service_orders_tenant_type_status
            ON service_orders (tenant_id, filing_type, status);
    """))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS service_orders CASCADE"))
