"""Add Elite RA Stripe fields to clients and billing_items tables.

- clients.elite_ra_stripe_customer_id — Stripe customer on the Elite RA account
- billing_items.stripe_invoice_id       — Stripe invoice ID (Elite RA account)
- billing_items.stripe_invoice_url      — Hosted invoice URL for client payment
- billing_items.stripe_payment_status   — Payment status synced from Stripe webhook

Revision ID: 057
Revises: 056
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '057'
down_revision = '056'
branch_labels = None
depends_on = None


def upgrade():
    # 1. Add Elite RA Stripe customer ID to clients table
    op.execute(text("""
        ALTER TABLE clients
        ADD COLUMN IF NOT EXISTS elite_ra_stripe_customer_id TEXT
    """))

    # 2. Add Stripe fields to billing_items table
    op.execute(text("""
        ALTER TABLE billing_items
        ADD COLUMN IF NOT EXISTS stripe_invoice_id TEXT
    """))
    op.execute(text("""
        ALTER TABLE billing_items
        ADD COLUMN IF NOT EXISTS stripe_invoice_url TEXT
    """))
    op.execute(text("""
        ALTER TABLE billing_items
        ADD COLUMN IF NOT EXISTS stripe_payment_status TEXT DEFAULT 'unpaid'
    """))


def downgrade():
    op.execute(text("ALTER TABLE billing_items DROP COLUMN IF EXISTS stripe_payment_status"))
    op.execute(text("ALTER TABLE billing_items DROP COLUMN IF EXISTS stripe_invoice_url"))
    op.execute(text("ALTER TABLE billing_items DROP COLUMN IF EXISTS stripe_invoice_id"))
    op.execute(text("ALTER TABLE clients DROP COLUMN IF EXISTS elite_ra_stripe_customer_id"))
