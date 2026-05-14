"""102 — Enable RLS on the invitations table.

Pattern matches migration 026 (ease_team_all_<table>) and adds a second policy
that allows SELECT/UPDATE of a single row when the session variable
`app.invitation_token_access` equals the row's token.

The admin-facing endpoints set `app.is_ease_team='true'` via the existing
tenant middleware — they fall under `ease_team_all_invitations`.

The public endpoints (`GET /invitations/token/{token}` and
`POST /invitations/accept`) do NOT set tenant context, so they would otherwise
be blocked by RLS. Those endpoints set `app.invitation_token_access` to the
token from the URL before querying, which restricts the session's visibility
to exactly that one row. Token entropy is 256 bits (secrets.token_urlsafe(32)),
so brute force is infeasible — RLS just enforces that even a bug in the
endpoint code cannot leak other rows.

Revision ID: 102
Revises: 101
"""
from alembic import op


revision = "102"
down_revision = "101"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Enable + force RLS so even the table owner is subject to policies.
    op.execute("ALTER TABLE IF EXISTS invitations ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE IF EXISTS invitations FORCE ROW LEVEL SECURITY")

    # Policy 1: EASE team members (tenant middleware sets this) have full access.
    op.execute(
        """
        DO $guard$ BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname='public'
              AND tablename='invitations'
              AND policyname='ease_team_all_invitations'
          ) THEN
            EXECUTE $policy$
              CREATE POLICY ease_team_all_invitations ON invitations
              FOR ALL TO PUBLIC
              USING (current_setting('app.is_ease_team', true) = 'true')
              WITH CHECK (current_setting('app.is_ease_team', true) = 'true')
            $policy$;
          END IF;
        END $guard$
        """
    )

    # Policy 2: public validate-token endpoint can SELECT the one row
    # whose token matches the session-set app.invitation_token_access.
    op.execute(
        """
        DO $guard$ BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname='public'
              AND tablename='invitations'
              AND policyname='invitations_token_select'
          ) THEN
            EXECUTE $policy$
              CREATE POLICY invitations_token_select ON invitations
              FOR SELECT TO PUBLIC
              USING (
                current_setting('app.invitation_token_access', true) IS NOT NULL
                AND current_setting('app.invitation_token_access', true) <> ''
                AND token = current_setting('app.invitation_token_access', true)
              )
            $policy$;
          END IF;
        END $guard$
        """
    )

    # Policy 3: public accept endpoint can UPDATE that same row
    # (to mark it accepted), scoped to the matching token.
    op.execute(
        """
        DO $guard$ BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname='public'
              AND tablename='invitations'
              AND policyname='invitations_token_update'
          ) THEN
            EXECUTE $policy$
              CREATE POLICY invitations_token_update ON invitations
              FOR UPDATE TO PUBLIC
              USING (
                current_setting('app.invitation_token_access', true) IS NOT NULL
                AND current_setting('app.invitation_token_access', true) <> ''
                AND token = current_setting('app.invitation_token_access', true)
              )
              WITH CHECK (
                token = current_setting('app.invitation_token_access', true)
              )
            $policy$;
          END IF;
        END $guard$
        """
    )


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS invitations_token_update ON invitations")
    op.execute("DROP POLICY IF EXISTS invitations_token_select ON invitations")
    op.execute("DROP POLICY IF EXISTS ease_team_all_invitations ON invitations")
    op.execute("ALTER TABLE IF EXISTS invitations DISABLE ROW LEVEL SECURITY")
