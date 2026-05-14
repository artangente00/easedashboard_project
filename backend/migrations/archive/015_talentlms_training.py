"""015 talentlms training integration

Revision ID: 015
Revises: 014
Create Date: 2026-03-01
"""
from alembic import op
import sqlalchemy as sa

revision = '015'
down_revision = '014'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE clients
        ADD COLUMN IF NOT EXISTS talentlms_branch_id INTEGER,
        ADD COLUMN IF NOT EXISTS talentlms_branch_name VARCHAR(255),
        ADD COLUMN IF NOT EXISTS talentlms_synced_at TIMESTAMPTZ
    """)
    op.execute("""
        ALTER TABLE mlo_persons
        ADD COLUMN IF NOT EXISTS talentlms_user_id INTEGER
    """)
    op.execute("""
        CREATE TABLE IF NOT EXISTS training_records (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id             UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            mlo_id                UUID REFERENCES mlo_persons(id) ON DELETE SET NULL,
            person_name           VARCHAR(255),
            person_email          VARCHAR(255),
            person_type           VARCHAR(50) DEFAULT 'MLO',
            talentlms_user_id     INTEGER,
            talentlms_course_id   INTEGER NOT NULL,
            course_name           VARCHAR(500) NOT NULL,
            course_code           VARCHAR(100),
            course_track          VARCHAR(50),
            training_year         INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
            status                VARCHAR(50) NOT NULL DEFAULT 'not_started',
            completion_percentage INTEGER DEFAULT 0,
            score                 NUMERIC(5,2),
            completed_at          TIMESTAMPTZ,
            enrolled_at           TIMESTAMPTZ,
            last_activity_at      TIMESTAMPTZ,
            is_overdue            BOOLEAN DEFAULT FALSE,
            due_date              DATE,
            obligation_id         UUID,
            raw_data              JSONB,
            synced_at             TIMESTAMPTZ DEFAULT NOW(),
            created_at            TIMESTAMPTZ DEFAULT NOW(),
            updated_at            TIMESTAMPTZ DEFAULT NOW(),
            deleted_at            TIMESTAMPTZ
        )
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_training_records_client_id
            ON training_records(client_id) WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_training_records_mlo_id
            ON training_records(mlo_id) WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_training_records_course_year
            ON training_records(client_id, training_year) WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_training_records_status
            ON training_records(client_id, status) WHERE deleted_at IS NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS idx_training_records_unique
            ON training_records(client_id, talentlms_user_id, talentlms_course_id, training_year)
            WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_clients_talentlms_branch
            ON clients(talentlms_branch_id) WHERE talentlms_branch_id IS NOT NULL;
    """)


def downgrade():
    op.execute("DROP TABLE IF EXISTS training_records CASCADE")
    op.execute("ALTER TABLE clients DROP COLUMN IF EXISTS talentlms_branch_id")
    op.execute("ALTER TABLE clients DROP COLUMN IF EXISTS talentlms_branch_name")
    op.execute("ALTER TABLE clients DROP COLUMN IF EXISTS talentlms_synced_at")
    op.execute("ALTER TABLE mlo_persons DROP COLUMN IF EXISTS talentlms_user_id")
