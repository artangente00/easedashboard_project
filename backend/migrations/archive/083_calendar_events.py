"""Add calendar_events and microsoft_oauth_tokens tables

Revision ID: 083
Revises: 082
"""

revision = "083"
down_revision = "082"

from alembic import op


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS calendar_events (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id           UUID,
            client_id           UUID REFERENCES clients(id),
            title               TEXT NOT NULL,
            description         TEXT,
            event_type          TEXT NOT NULL DEFAULT 'custom',
            start_date          DATE NOT NULL,
            end_date            DATE,
            start_time          TIME,
            end_time            TIME,
            all_day             BOOLEAN NOT NULL DEFAULT TRUE,
            source              TEXT NOT NULL DEFAULT 'manual',
            source_entity_type  TEXT,
            source_entity_id    TEXT,
            microsoft_event_id  TEXT,
            state               TEXT,
            color               TEXT,
            location            TEXT,
            attendees           JSONB,
            online_meeting_url  TEXT,
            created_by          TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at          TIMESTAMPTZ
        );

        CREATE INDEX idx_calendar_events_tenant_dates
            ON calendar_events(tenant_id, start_date);
        CREATE INDEX idx_calendar_events_client
            ON calendar_events(client_id, start_date);
        CREATE INDEX idx_calendar_events_type
            ON calendar_events(event_type, start_date);
        CREATE INDEX idx_calendar_events_microsoft
            ON calendar_events(microsoft_event_id)
            WHERE microsoft_event_id IS NOT NULL;
        CREATE UNIQUE INDEX calendar_events_source_entity_uq
            ON calendar_events(source, source_entity_type, source_entity_id)
            WHERE deleted_at IS NULL AND source_entity_id IS NOT NULL;

        CREATE TABLE IF NOT EXISTS microsoft_oauth_tokens (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tenant_id           UUID NOT NULL,
            user_id             TEXT NOT NULL,
            access_token        TEXT NOT NULL,
            refresh_token       TEXT NOT NULL,
            expires_at          TIMESTAMPTZ NOT NULL,
            scope               TEXT,
            microsoft_user_id   TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE UNIQUE INDEX idx_microsoft_oauth_tenant_user
            ON microsoft_oauth_tokens(tenant_id, user_id);
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS microsoft_oauth_tokens CASCADE;")
    op.execute("DROP TABLE IF EXISTS calendar_events CASCADE;")
