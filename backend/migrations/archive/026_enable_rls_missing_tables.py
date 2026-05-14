"""Enable RLS on tables missing row-level security + safety indexes

Revision ID: 026
Revises: 025
Create Date: 2026-03-02
"""
from alembic import op

revision = "026"
down_revision = "025"
branch_labels = None
depends_on = None

# Only tables confirmed to exist in production DB
TABLES = [
    "training_records",
    "mlo_persons",
    "mlo_state_licenses",
    "compliance_alerts",
    "compliance_alert_recipients",
    "compliance_alert_templates",
    "client_documents",
    "examinations",
    "obligations",
    "obligation_fulfillments",
    "corrective_actions",
    "assessments",
    "nmls_import_log",
    "nmls_license_items",
    "lms_training_sync_log",
    "tasks",
    "tickets",
    "triage_items",
]


def _policy(t):
    pname = "ease_team_all_{}".format(t)
    return (
        "DO $guard$ BEGIN "
        "IF NOT EXISTS ("
        "SELECT 1 FROM pg_policies "
        "WHERE schemaname='public' AND tablename='{}' AND policyname='{}'"
        ") THEN "
        "EXECUTE 'CREATE POLICY {} ON {} FOR ALL TO PUBLIC "
        "USING (current_setting(''app.is_ease_team'', true) = ''true'')'; "
        "END IF; END $guard$"
    ).format(t, pname, pname, t)


def upgrade():
    # Part A: Enable RLS
    for t in TABLES:
        op.execute("ALTER TABLE IF EXISTS {} ENABLE ROW LEVEL SECURITY".format(t))
        op.execute("ALTER TABLE IF EXISTS {} FORCE ROW LEVEL SECURITY".format(t))

    # Part B: EASE-team bypass policies
    for t in TABLES:
        op.execute(_policy(t))

    # Part C: FK safety indexes
    pairs = [
        ("training_records",            "client_id"),
        ("mlo_persons",                 "client_id"),
        ("mlo_state_licenses",          "mlo_person_id"),
        ("nmls_license_items",          "client_id"),
        ("obligations",                 "client_id"),
        ("examinations",                "client_id"),
        ("corrective_actions",          "client_id"),
        ("client_documents",            "client_id"),
        ("compliance_alert_recipients", "client_id"),
        ("compliance_alert_recipients", "alert_id"),
        ("tasks",                       "client_id"),
        ("tickets",                     "client_id"),
        ("triage_items",                "client_id"),
    ]
    for table, col in pairs:
        op.execute("CREATE INDEX IF NOT EXISTS idx_{}_{} ON {}({})".format(
            table, col, table, col))


def downgrade():
    pass
