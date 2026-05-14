"""091 — Volume discount tiers table with seed data

Three-tier volume discount structure: 5-9 entities = 10%,
10-24 = 15%, 25+ = 20%. Applies to service fees only, never state fees.

Revision ID: 091
Revises: 090
Create Date: 2026-03-21
"""
from alembic import op
from sqlalchemy import text

revision = '091'
down_revision = '090'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(text("""
        CREATE TABLE volume_discount_tiers (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id           UUID,
            min_entities        INTEGER NOT NULL,
            max_entities        INTEGER,
            discount_percent    DECIMAL(5,2) NOT NULL,
            applies_to          VARCHAR(20) DEFAULT 'service_fee',
            is_active           BOOLEAN DEFAULT TRUE,
            created_at          TIMESTAMPTZ DEFAULT NOW(),
            updated_at          TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE INDEX idx_volume_discount_tiers_tenant ON volume_discount_tiers (tenant_id);

        COMMENT ON COLUMN volume_discount_tiers.applies_to IS
            'Always service_fee — volume discounts never apply to state fees.';
    """))

    # Seed the 3 standard tiers
    op.execute(text("""
        INSERT INTO volume_discount_tiers (min_entities, max_entities, discount_percent, applies_to) VALUES
            (5,  9,    10.00, 'service_fee'),
            (10, 24,   15.00, 'service_fee'),
            (25, NULL,  20.00, 'service_fee')
        ON CONFLICT DO NOTHING;
    """))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS volume_discount_tiers CASCADE"))
