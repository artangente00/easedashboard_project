"""012 — Client Portal: user table extensions, portal RLS, invitation flow,
hidden-field views, and email_threads / support_tickets tables.

Revision ID: 012
Revises: 011
"""
from alembic import op
import sqlalchemy as sa

revision = '012'
down_revision = '011'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ── 1. Extend public_users for client portal ──────────────────────────────
    conn.execute(sa.text("""
        DO $$ BEGIN
            ALTER TABLE public_users
                ADD COLUMN IF NOT EXISTS portal_tier       TEXT DEFAULT 'none',
                ADD COLUMN IF NOT EXISTS invited_by        UUID REFERENCES public_users(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS last_login_at     TIMESTAMPTZ,
                ADD COLUMN IF NOT EXISTS invitation_token  TEXT,
                ADD COLUMN IF NOT EXISTS invitation_sent_at TIMESTAMPTZ,
                ADD COLUMN IF NOT EXISTS invitation_accepted_at TIMESTAMPTZ;
        END $$;

        -- Extend role enum to include client portal roles if not already present
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_type t
                JOIN pg_enum e ON e.enumtypid = t.oid
                WHERE t.typname = 'user_role' AND e.enumlabel = 'client_admin'
            ) THEN
                -- role is TEXT, not enum in this schema — just note for documentation
                NULL;
            END IF;
        END $$;

        CREATE INDEX IF NOT EXISTS idx_public_users_cognito_sub ON public_users(cognito_sub);
        CREATE INDEX IF NOT EXISTS idx_public_users_client_id   ON public_users(client_id);
        CREATE INDEX IF NOT EXISTS idx_public_users_email       ON public_users(email);
    """))

    # ── 2. email_threads + email_messages ────────────────────────────────────
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS email_threads (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            subject         TEXT NOT NULL,
            thread_type     TEXT DEFAULT 'general',  -- general, licensing, compliance, billing
            status          TEXT DEFAULT 'open',      -- open, resolved, archived
            created_by      UUID REFERENCES public_users(id) ON DELETE SET NULL,
            assigned_to     UUID REFERENCES public_users(id) ON DELETE SET NULL,
            last_message_at TIMESTAMPTZ,
            is_internal     BOOLEAN DEFAULT TRUE,    -- FALSE = visible to client portal
            created_at      TIMESTAMPTZ DEFAULT NOW(),
            updated_at      TIMESTAMPTZ DEFAULT NOW(),
            deleted_at      TIMESTAMPTZ
        );
        CREATE INDEX IF NOT EXISTS idx_email_threads_client_id ON email_threads(client_id);

        CREATE TABLE IF NOT EXISTS email_messages (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            thread_id   UUID NOT NULL REFERENCES email_threads(id) ON DELETE CASCADE,
            client_id   UUID NOT NULL,
            sender_id   UUID REFERENCES public_users(id) ON DELETE SET NULL,
            sender_type TEXT DEFAULT 'ease_team',   -- ease_team, client_admin, client_viewer, system
            body        TEXT NOT NULL,
            attachments JSONB DEFAULT '[]',
            is_read     BOOLEAN DEFAULT FALSE,
            created_at  TIMESTAMPTZ DEFAULT NOW(),
            deleted_at  TIMESTAMPTZ
        );
        CREATE INDEX IF NOT EXISTS idx_email_messages_thread_id ON email_messages(thread_id);
        CREATE INDEX IF NOT EXISTS idx_email_messages_client_id ON email_messages(client_id);
    """))

    # ── 3. support_tickets (client-facing) ───────────────────────────────────
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS support_tickets (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            submitted_by    UUID REFERENCES public_users(id) ON DELETE SET NULL,
            assigned_to     UUID REFERENCES public_users(id) ON DELETE SET NULL,
            title           TEXT NOT NULL,
            description     TEXT,
            category        TEXT DEFAULT 'general',
            priority        TEXT DEFAULT 'medium',   -- low, medium, high, critical
            status          TEXT DEFAULT 'open',     -- open, in_progress, waiting_on_client, resolved, closed
            sla_hours       INTEGER DEFAULT 24,
            sla_due_at      TIMESTAMPTZ,
            resolved_at     TIMESTAMPTZ,
            client_visible  BOOLEAN DEFAULT TRUE,
            internal_notes  TEXT,
            created_at      TIMESTAMPTZ DEFAULT NOW(),
            updated_at      TIMESTAMPTZ DEFAULT NOW(),
            deleted_at      TIMESTAMPTZ
        );
        CREATE INDEX IF NOT EXISTS idx_support_tickets_client_id  ON support_tickets(client_id);
        CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to ON support_tickets(assigned_to);
        CREATE INDEX IF NOT EXISTS idx_support_tickets_status      ON support_tickets(status);

        CREATE TABLE IF NOT EXISTS support_ticket_comments (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            ticket_id   UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
            author_id   UUID REFERENCES public_users(id) ON DELETE SET NULL,
            author_type TEXT DEFAULT 'ease_team',
            body        TEXT NOT NULL,
            is_internal BOOLEAN DEFAULT FALSE,   -- internal=TRUE hidden from client portal
            created_at  TIMESTAMPTZ DEFAULT NOW(),
            deleted_at  TIMESTAMPTZ
        );
        CREATE INDEX IF NOT EXISTS idx_support_ticket_comments_ticket ON support_ticket_comments(ticket_id);
    """))

    # ── 4. client_invitations (dedicated invite tracking) ────────────────────
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS client_invitations (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            invited_by      UUID REFERENCES public_users(id) ON DELETE SET NULL,
            email           TEXT NOT NULL,
            role            TEXT NOT NULL DEFAULT 'client_viewer',
            token           TEXT NOT NULL UNIQUE,
            status          TEXT DEFAULT 'pending',   -- pending, accepted, expired, revoked
            expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
            accepted_at     TIMESTAMPTZ,
            created_at      TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_client_invitations_client_id ON client_invitations(client_id);
        CREATE INDEX IF NOT EXISTS idx_client_invitations_token     ON client_invitations(token);
        CREATE INDEX IF NOT EXISTS idx_client_invitations_email     ON client_invitations(email);
    """))

    # ── 5. proof_of_value_reports ────────────────────────────────────────────
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS proof_of_value_reports (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            period_start    DATE NOT NULL,
            period_end      DATE NOT NULL,
            status          TEXT DEFAULT 'draft',   -- draft, review, delivered
            content         JSONB DEFAULT '{}',     -- structured report data
            delivered_at    TIMESTAMPTZ,
            generated_by    UUID REFERENCES public_users(id) ON DELETE SET NULL,
            created_at      TIMESTAMPTZ DEFAULT NOW(),
            updated_at      TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_pov_reports_client_id ON proof_of_value_reports(client_id);
    """))

    # ── 6. RLS policies for new tables ───────────────────────────────────────
    conn.execute(sa.text("""
        ALTER TABLE email_threads         ENABLE ROW LEVEL SECURITY;
        ALTER TABLE email_messages        ENABLE ROW LEVEL SECURITY;
        ALTER TABLE support_tickets       ENABLE ROW LEVEL SECURITY;
        ALTER TABLE support_ticket_comments ENABLE ROW LEVEL SECURITY;
        ALTER TABLE client_invitations    ENABLE ROW LEVEL SECURITY;
        ALTER TABLE proof_of_value_reports ENABLE ROW LEVEL SECURITY;

        -- EASE team: full access to everything
        DROP POLICY IF EXISTS ease_team_email_threads ON email_threads;
        CREATE POLICY ease_team_email_threads ON email_threads
            USING (current_setting('app.is_ease_team', true) = 'true');

        DROP POLICY IF EXISTS ease_team_email_messages ON email_messages;
        CREATE POLICY ease_team_email_messages ON email_messages
            USING (current_setting('app.is_ease_team', true) = 'true');

        DROP POLICY IF EXISTS ease_team_support_tickets ON support_tickets;
        CREATE POLICY ease_team_support_tickets ON support_tickets
            USING (current_setting('app.is_ease_team', true) = 'true');

        DROP POLICY IF EXISTS ease_team_support_comments ON support_ticket_comments;
        CREATE POLICY ease_team_support_comments ON support_ticket_comments
            USING (current_setting('app.is_ease_team', true) = 'true');

        DROP POLICY IF EXISTS ease_team_invitations ON client_invitations;
        CREATE POLICY ease_team_invitations ON client_invitations
            USING (current_setting('app.is_ease_team', true) = 'true');

        DROP POLICY IF EXISTS ease_team_pov ON proof_of_value_reports;
        CREATE POLICY ease_team_pov ON proof_of_value_reports
            USING (current_setting('app.is_ease_team', true) = 'true');

        -- Client portal: own company + visibility rules
        DROP POLICY IF EXISTS client_portal_email_threads ON email_threads;
        CREATE POLICY client_portal_email_threads ON email_threads
            USING (
                current_setting('app.is_client_portal', true) = 'true'
                AND client_id::text = current_setting('app.current_client_id', true)
                AND is_internal = FALSE
            );

        DROP POLICY IF EXISTS client_portal_email_messages ON email_messages;
        CREATE POLICY client_portal_email_messages ON email_messages
            USING (
                current_setting('app.is_client_portal', true) = 'true'
                AND client_id::text = current_setting('app.current_client_id', true)
            );

        DROP POLICY IF EXISTS client_portal_support_tickets ON support_tickets;
        CREATE POLICY client_portal_support_tickets ON support_tickets
            USING (
                current_setting('app.is_client_portal', true) = 'true'
                AND client_id::text = current_setting('app.current_client_id', true)
                AND client_visible = TRUE
            );

        DROP POLICY IF EXISTS client_portal_support_comments ON support_ticket_comments;
        CREATE POLICY client_portal_support_comments ON support_ticket_comments
            USING (
                current_setting('app.is_client_portal', true) = 'true'
                AND is_internal = FALSE
            );

        DROP POLICY IF EXISTS client_portal_pov ON proof_of_value_reports;
        CREATE POLICY client_portal_pov ON proof_of_value_reports
            USING (
                current_setting('app.is_client_portal', true) = 'true'
                AND client_id::text = current_setting('app.current_client_id', true)
                AND status = 'delivered'
            );
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(sa.text("""
        DROP TABLE IF EXISTS support_ticket_comments CASCADE;
        DROP TABLE IF EXISTS support_tickets CASCADE;
        DROP TABLE IF EXISTS email_messages CASCADE;
        DROP TABLE IF EXISTS email_threads CASCADE;
        DROP TABLE IF EXISTS client_invitations CASCADE;
        DROP TABLE IF EXISTS proof_of_value_reports CASCADE;
    """))
