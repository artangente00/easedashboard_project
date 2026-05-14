"""025 — Compliance alerts: alerts, recipients, templates tables

Revision ID: 025
Revises: 024
Create Date: 2026-03-01
"""

import sqlalchemy as sa
from alembic import op

revision = "025"
down_revision = "024"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS compliance_alerts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            alert_type VARCHAR(30) NOT NULL CHECK (alert_type IN ('state_based', 'license_type_based', 'general')),
            subject TEXT NOT NULL,
            body TEXT NOT NULL,
            from_address VARCHAR(255) DEFAULT 'compliance@easeca.com',
            states_filter JSONB DEFAULT '[]'::jsonb,
            license_type_filter TEXT,
            audience_summary TEXT,
            recipient_count INTEGER DEFAULT 0,
            status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled')),
            send_timing VARCHAR(10) DEFAULT 'now',
            scheduled_at TIMESTAMPTZ,
            sent_at TIMESTAMPTZ,
            cc_internal JSONB DEFAULT '[]'::jsonb,
            compliance_confirmed BOOLEAN DEFAULT false,
            created_by UUID,
            open_count INTEGER DEFAULT 0,
            delivered_count INTEGER DEFAULT 0,
            failed_count INTEGER DEFAULT 0,
            mailgun_message_id TEXT,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS compliance_alert_recipients (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            alert_id UUID REFERENCES compliance_alerts(id) ON DELETE CASCADE,
            client_id UUID,
            email_address TEXT,
            client_name TEXT,
            primary_contact_name TEXT,
            delivery_status VARCHAR(20) DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'delivered', 'opened', 'clicked', 'bounced', 'failed')),
            mailgun_message_id TEXT,
            delivered_at TIMESTAMPTZ,
            opened_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS compliance_alert_templates (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL,
            alert_type VARCHAR(30),
            subject TEXT,
            body TEXT,
            usage_count INTEGER DEFAULT 0,
            last_used_at TIMESTAMPTZ,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    op.execute(sa.text("""
        CREATE INDEX IF NOT EXISTS idx_compliance_alerts_status
        ON compliance_alerts(status);
    """))
    op.execute(sa.text("""
        CREATE INDEX IF NOT EXISTS idx_compliance_alerts_created_at
        ON compliance_alerts(created_at DESC);
    """))
    op.execute(sa.text("""
        CREATE INDEX IF NOT EXISTS idx_compliance_alert_recipients_alert_id
        ON compliance_alert_recipients(alert_id);
    """))
    op.execute(sa.text("""
        CREATE INDEX IF NOT EXISTS idx_compliance_alert_recipients_client_id
        ON compliance_alert_recipients(client_id);
    """))


def downgrade() -> None:
    op.execute(sa.text("DROP INDEX IF EXISTS idx_compliance_alert_recipients_client_id;"))
    op.execute(sa.text("DROP INDEX IF EXISTS idx_compliance_alert_recipients_alert_id;"))
    op.execute(sa.text("DROP INDEX IF EXISTS idx_compliance_alerts_created_at;"))
    op.execute(sa.text("DROP INDEX IF EXISTS idx_compliance_alerts_status;"))
    op.execute(sa.text("DROP TABLE IF EXISTS compliance_alert_templates;"))
    op.execute(sa.text("DROP TABLE IF EXISTS compliance_alert_recipients;"))
    op.execute(sa.text("DROP TABLE IF EXISTS compliance_alerts;"))
