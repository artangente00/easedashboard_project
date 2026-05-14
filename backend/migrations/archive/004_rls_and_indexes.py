"""Add RLS policies and client_id indexes

Revision ID: 004
Revises: None (first Python-based migration; prior versions are raw SQL)
Create Date: 2026-02-27
"""
from alembic import op
import sqlalchemy as sa

revision = '004'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── Indexes on client_id (prevent full table scans) ──────────────
    tables_with_client_id = [
        'tickets', 'tasks', 'projects', 'documents', 'company_licenses',
        'mlo_state_licenses', 'mcr_filings', 'state_filings', 'loan_audits',
        'consumer_complaints', 'suspicious_activity_reports',
        'exam_remediations', 'exam_findings', 'exam_milestones',
        'compliance_huddle_agenda_topics', 'compliance_huddle_action_items',
        'client_contacts', 'client_notes', 'client_credentials',
        'client_dbas', 'client_branches', 'client_services',
        'registered_agents', 'team_members', 'client_branding',
        'client_documents',
    ]
    for table in tables_with_client_id:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.columns
                           WHERE table_name='{table}' AND column_name='client_id')
                AND NOT EXISTS (SELECT 1 FROM pg_indexes
                               WHERE tablename='{table}' AND indexname='idx_{table}_client_id')
                THEN
                    CREATE INDEX idx_{table}_client_id ON {table}(client_id);
                END IF;
            END $$;
        """)

    # Index created_at on high-volume tables
    for table in ['tickets', 'tasks', 'projects', 'documents', 'mcr_filings',
                  'loan_audits', 'client_documents']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.columns
                           WHERE table_name='{table}' AND column_name='created_at')
                AND NOT EXISTS (SELECT 1 FROM pg_indexes
                               WHERE tablename='{table}' AND indexname='idx_{table}_created_at')
                THEN
                    CREATE INDEX idx_{table}_created_at ON {table}(created_at DESC);
                END IF;
            END $$;
        """)

    # ── RLS on core tables ───────────────────────────────────────────
    # Uses two session variables set by FastAPI before any query:
    #   app.current_client_id  — UUID of client being accessed (or empty string)
    #   app.is_ease_team       — 'true' if user is EASE internal team member

    rls_tables = [
        'tickets', 'tasks', 'projects', 'documents', 'company_licenses',
        'mlo_state_licenses', 'mcr_filings', 'state_filings', 'loan_audits',
        'consumer_complaints', 'suspicious_activity_reports',
        'client_contacts', 'client_notes', 'client_credentials',
        'client_dbas', 'client_branches', 'client_services',
        'registered_agents', 'team_members', 'client_documents',
    ]

    for table in rls_tables:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}')
                AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='{table}' AND column_name='client_id')
                THEN
                    ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
                    ALTER TABLE {table} FORCE ROW LEVEL SECURITY;

                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    CREATE POLICY tenant_isolation ON {table}
                        USING (
                            current_setting('app.is_ease_team', true) = 'true'
                            OR client_id::text = current_setting('app.current_client_id', true)
                        );
                END IF;
            END $$;
        """)

    # clients table — special: ease team sees all, client users see only their own row
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='clients') THEN
                ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
                ALTER TABLE clients FORCE ROW LEVEL SECURITY;
                DROP POLICY IF EXISTS tenant_isolation ON clients;
                CREATE POLICY tenant_isolation ON clients
                    USING (
                        current_setting('app.is_ease_team', true) = 'true'
                        OR id::text = current_setting('app.current_client_id', true)
                    );
            END IF;
        END $$;
    """)

    # public_users — EASE internal table; RLS skipped (no client_id or sub column).
    # Access control is enforced at the application layer via Cognito group membership.
    # All authenticated EASE team members can read the users table.
    pass  # public_users RLS: deferred


def downgrade() -> None:
    # Disable RLS (don't drop indexes — they're safe to keep)
    all_rls_tables = [
        'tickets', 'tasks', 'projects', 'documents', 'company_licenses',
        'mlo_state_licenses', 'mcr_filings', 'state_filings', 'loan_audits',
        'consumer_complaints', 'suspicious_activity_reports',
        'client_contacts', 'client_notes', 'client_credentials',
        'client_dbas', 'client_branches', 'client_services',
        'registered_agents', 'team_members', 'client_documents',
        'clients', 'public_users',
    ]
    for table in all_rls_tables:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}')
                AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='{table}' AND column_name='client_id')
                THEN
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                END IF;
            END $$;
        """)
