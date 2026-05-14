"""042 — Seed standard project templates

Revision ID: 042
Revises: 041
Create Date: 2026-03-02
"""
from alembic import op
from sqlalchemy import text
import uuid

revision = "042"
down_revision = "041"
branch_labels = None
depends_on = None

TEMPLATES = [
    {
        "name": "New State Company License",
        "category": "LICENSING",
        "estimated_days": 45,
        "tasks": [
            ("Gather formation & good standing documents", "EASE", 0, 2, False),
            ("Complete NMLS state application", "EASE", 1, 4, False),
            ("Coordinate surety bond", "EASE", 3, 3, False),
            ("Submit state checklist to client for review", "CLIENT", 7, 1, True),
            ("Client approves checklist", "CLIENT", 8, 1, True),
            ("Submit application to state regulator", "EASE", 10, 2, False),
            ("Monitor application status", "STATE", 14, 0.5, False),
            ("Respond to state deficiencies (if any)", "EASE", 21, 3, False),
            ("License approved — update NMLS record", "EASE", 44, 1, False),
        ]
    },
    {
        "name": "Annual Compliance Audit Prep",
        "category": "AUDIT",
        "estimated_days": 30,
        "tasks": [
            ("Pull prior year audit findings", "EASE", 0, 1, False),
            ("Request current policy documents from client", "CLIENT", 1, 0.5, True),
            ("Review and update policies", "EASE", 5, 4, False),
            ("Client reviews updated policies", "CLIENT", 10, 1, True),
            ("Conduct internal compliance walkthrough", "EASE", 14, 3, False),
            ("Prepare audit readiness report", "EASE", 20, 2, False),
            ("Deliver report to client", "EASE", 25, 0.5, True),
            ("Client acknowledges receipt", "CLIENT", 26, 0.5, True),
        ]
    },
    {
        "name": "MCR / State Filing",
        "category": "FILINGS",
        "estimated_days": 14,
        "tasks": [
            ("Request financial data from client", "CLIENT", 0, 0.5, True),
            ("Client provides loan volume data", "CLIENT", 1, 1, True),
            ("Prepare MCR filing draft", "EASE", 3, 2, False),
            ("Client reviews and confirms data", "CLIENT", 7, 0.5, True),
            ("Submit MCR through NMLS", "EASE", 9, 1, False),
            ("Confirm submission accepted", "EASE", 10, 0.5, False),
        ]
    },
    {
        "name": "New Company Onboarding",
        "category": "ONBOARDING",
        "estimated_days": 21,
        "tasks": [
            ("Kickoff call — gather company details", "EASE", 0, 1, True),
            ("Obtain formation documents & EIN", "CLIENT", 1, 0.5, True),
            ("Set up NMLS company record", "EASE", 3, 2, False),
            ("Enroll in TalentLMS (training platform)", "EASE", 5, 1, False),
            ("Deliver policies & procedures package", "EASE", 7, 3, False),
            ("Client reviews and signs policies", "CLIENT", 10, 0.5, True),
            ("Configure compliance calendar", "EASE", 12, 1, False),
            ("First compliance huddle scheduled", "EASE", 14, 0.5, True),
            ("Onboarding complete — transition to active", "EASE", 21, 0.5, False),
        ]
    },
    {
        "name": "Regulatory Exam Preparation",
        "category": "EXAM",
        "estimated_days": 30,
        "tasks": [
            ("Receive exam notification — log exam dates", "EASE", 0, 0.5, False),
            ("Request exam scope from regulator", "STATE", 0, 0.5, False),
            ("Gather required documents per scope", "EASE", 2, 4, False),
            ("Client provides supporting docs", "CLIENT", 3, 2, True),
            ("Conduct pre-exam internal review", "EASE", 7, 3, False),
            ("Prepare management response templates", "EASE", 14, 2, False),
            ("Submit initial document package to examiner", "EASE", 15, 1, False),
            ("Respond to examiner follow-up questions", "EASE", 20, 2, False),
            ("Prepare draft response to findings", "EASE", 25, 3, False),
            ("Client approves final response", "CLIENT", 28, 1, True),
            ("Submit final response to regulator", "EASE", 29, 1, False),
        ]
    },
    {
        "name": "Policies & Procedures Package",
        "category": "POLICIES",
        "estimated_days": 14,
        "tasks": [
            ("Identify applicable policies for client", "EASE", 0, 1, False),
            ("Draft / customize policy templates", "EASE", 1, 4, False),
            ("Internal review of policies", "EASE", 5, 1, False),
            ("Send draft policies to client", "CLIENT", 7, 0.5, True),
            ("Client feedback incorporated", "CLIENT", 9, 1, True),
            ("Final policies delivered", "EASE", 12, 0.5, True),
            ("Client acknowledges receipt", "CLIENT", 13, 0.5, True),
        ]
    },
    {
        "name": "BSA/AML Audit",
        "category": "AUDIT",
        "estimated_days": 21,
        "tasks": [
            ("Request BSA policy and SAR log from client", "CLIENT", 0, 0.5, True),
            ("Review BSA/AML policy", "EASE", 2, 2, False),
            ("Review SAR filing history", "EASE", 3, 1, False),
            ("OFAC screening test", "EASE", 5, 1, False),
            ("Transaction monitoring review", "EASE", 7, 2, False),
            ("Employee training verification", "EASE", 9, 1, False),
            ("Draft BSA audit findings report", "EASE", 14, 3, False),
            ("Client reviews findings", "CLIENT", 17, 1, True),
            ("Finalize and deliver BSA audit report", "EASE", 20, 0.5, True),
        ]
    },
    {
        "name": "Marketing Review",
        "category": "MARKETING",
        "estimated_days": 10,
        "tasks": [
            ("Client submits marketing materials for review", "CLIENT", 0, 0.5, True),
            ("Review website compliance", "EASE", 1, 2, False),
            ("Review social media profiles", "EASE", 2, 1, False),
            ("Review print / digital ads", "EASE", 2, 1, False),
            ("Compile marketing review findings", "EASE", 5, 1, False),
            ("Deliver findings and recommendations", "EASE", 7, 0.5, True),
            ("Client implements corrections", "CLIENT", 8, 0.5, True),
        ]
    },
]


def upgrade() -> None:
    conn = op.get_bind()
    for tmpl in TEMPLATES:
        tid = str(uuid.uuid4())
        conn.execute(
            text("""INSERT INTO project_templates (id, name, category, estimated_days, is_system, created_at, updated_at)
               VALUES (:id, :name, :category, :days, true, now(), now())
               ON CONFLICT DO NOTHING"""),
            {"id": tid, "name": tmpl["name"], "category": tmpl["category"], "days": tmpl["estimated_days"]}
        )
        for i, (title, waiting_on, day_offset, est_hours, client_visible) in enumerate(tmpl["tasks"]):
            conn.execute(
                text("""INSERT INTO template_tasks (id, template_id, title, sort_order, day_offset, estimated_hours, waiting_on, is_client_visible)
                   VALUES (:id, :tid, :title, :sort, :day, :hours, :wo, :cv)
                   ON CONFLICT DO NOTHING"""),
                {"id": str(uuid.uuid4()), "tid": tid, "title": title, "sort": i,
                 "day": day_offset, "hours": est_hours, "wo": waiting_on, "cv": client_visible}
            )


def downgrade() -> None:
    op.execute("DELETE FROM template_tasks WHERE template_id IN (SELECT id FROM project_templates WHERE is_system = true)")
    op.execute("DELETE FROM project_templates WHERE is_system = true")
