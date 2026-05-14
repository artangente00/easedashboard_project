"""112 — Onboarding Plan & Services step: contract intent columns.

The new wizard Step 1 ("Plan & Services") captures the SOS structure:
engagement type (full-service subscription vs à la carte only), à la carte
pricing band when alacarte-only, pipeline management add-on (model + level),
and the NMLS filing status (so brand-new companies without an NMLS ID can
still onboard — Ship 2 made NMLS optional in the wizard).

Tier, lo_band, lo_band_fee, preferred_partner_credit, monthly_subscription,
monthly_alacarte, total_monthly_revenue already exist on `clients`.

Revision ID: 112
Revises: 115
"""
from alembic import op


revision = "112"
down_revision = "115"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE clients
          ADD COLUMN IF NOT EXISTS engagement_type TEXT,
          ADD COLUMN IF NOT EXISTS alacarte_band TEXT,
          ADD COLUMN IF NOT EXISTS pipeline_mgmt_model TEXT,
          ADD COLUMN IF NOT EXISTS pipeline_mgmt_level INTEGER,
          ADD COLUMN IF NOT EXISTS nmls_status TEXT
        """
    )
    op.execute(
        """
        DO $$ BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_engagement_type_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_engagement_type_check
              CHECK (engagement_type IS NULL
                     OR engagement_type IN ('full_service', 'alacarte_only'));
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_alacarte_band_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_alacarte_band_check
              CHECK (alacarte_band IS NULL
                     OR alacarte_band IN ('launch_grow', 'scale', 'thrive_enterprise'));
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_pipeline_mgmt_model_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_pipeline_mgmt_model_check
              CHECK (pipeline_mgmt_model IS NULL
                     OR pipeline_mgmt_model IN ('lead_based', 'self_gen'));
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_pipeline_mgmt_level_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_pipeline_mgmt_level_check
              CHECK (pipeline_mgmt_level IS NULL
                     OR pipeline_mgmt_level BETWEEN 1 AND 4);
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'clients_nmls_status_check'
          ) THEN
            ALTER TABLE clients ADD CONSTRAINT clients_nmls_status_check
              CHECK (nmls_status IS NULL
                     OR nmls_status IN ('active', 'pending', 'not_filed'));
          END IF;
        END $$;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE clients
          DROP CONSTRAINT IF EXISTS clients_engagement_type_check,
          DROP CONSTRAINT IF EXISTS clients_alacarte_band_check,
          DROP CONSTRAINT IF EXISTS clients_pipeline_mgmt_model_check,
          DROP CONSTRAINT IF EXISTS clients_pipeline_mgmt_level_check,
          DROP CONSTRAINT IF EXISTS clients_nmls_status_check;
        ALTER TABLE clients
          DROP COLUMN IF EXISTS nmls_status,
          DROP COLUMN IF EXISTS pipeline_mgmt_level,
          DROP COLUMN IF EXISTS pipeline_mgmt_model,
          DROP COLUMN IF EXISTS alacarte_band,
          DROP COLUMN IF EXISTS engagement_type;
        """
    )
