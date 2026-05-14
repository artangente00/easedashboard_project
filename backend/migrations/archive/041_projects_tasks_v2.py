"""041 — Projects & Tasks v2 fields

Revision ID: 041
Revises: 040
Create Date: 2026-03-02
"""
from alembic import op

revision = "041"
down_revision = "040"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── Tasks: new fields ──────────────────────────────────────────────
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_task_id UUID REFERENCES tasks(id) ON DELETE CASCADE")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS depends_on_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS waiting_on TEXT DEFAULT 'EASE'")
    # waiting_on values: EASE, CLIENT, STATE, THIRD_PARTY
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_client_visible BOOLEAN DEFAULT FALSE")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(6,2)")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS actual_hours NUMERIC(6,2)")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS effort_score INTEGER DEFAULT 1")
    # effort: 1=XS, 2=S, 3=M, 5=L, 8=XL (fibonacci-ish)
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0")
    op.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS milestone_id UUID")

    # ── Task checklist items ───────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS task_checklist_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            completed BOOLEAN DEFAULT FALSE,
            completed_at TIMESTAMPTZ,
            completed_by_name TEXT,
            sort_order INTEGER DEFAULT 0,
            created_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # ── Task watchers ──────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS task_watchers (
            task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            user_id TEXT NOT NULL,
            user_name TEXT,
            added_at TIMESTAMPTZ DEFAULT now(),
            PRIMARY KEY (task_id, user_id)
        )
    """)

    # ── Task comments ─────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS task_comments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            author_id TEXT NOT NULL,
            author_name TEXT,
            content TEXT NOT NULL,
            mentions TEXT[] DEFAULT '{}',
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now(),
            deleted_at TIMESTAMPTZ
        )
    """)

    # ── Project milestones ────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS project_milestones (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            project_id UUID NOT NULL,
            client_id UUID,
            title TEXT NOT NULL,
            target_date DATE NOT NULL,
            achieved_at TIMESTAMPTZ,
            description TEXT,
            sort_order INTEGER DEFAULT 0,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # ── Projects table (create if not exists first) ───────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS projects (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL,
            description TEXT,
            client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
            project_type TEXT,
            status TEXT DEFAULT 'NOT_STARTED',
            start_date DATE,
            due_date DATE,
            owner_id TEXT,
            template_id UUID,
            computed_health TEXT,
            total_estimated_hours NUMERIC(8,2) DEFAULT 0,
            total_actual_hours NUMERIC(8,2) DEFAULT 0,
            milestone_count INTEGER DEFAULT 0,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_projects_deleted_at ON projects(deleted_at)")

    # ── Projects: new fields (idempotent — no-ops if table already had them) ──
    op.execute("ALTER TABLE projects ADD COLUMN IF NOT EXISTS computed_health TEXT")
    op.execute("ALTER TABLE projects ADD COLUMN IF NOT EXISTS total_estimated_hours NUMERIC(8,2) DEFAULT 0")
    op.execute("ALTER TABLE projects ADD COLUMN IF NOT EXISTS total_actual_hours NUMERIC(8,2) DEFAULT 0")
    op.execute("ALTER TABLE projects ADD COLUMN IF NOT EXISTS template_id UUID")
    op.execute("ALTER TABLE projects ADD COLUMN IF NOT EXISTS milestone_count INTEGER DEFAULT 0")

    # ── Project templates ─────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS project_templates (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL,
            description TEXT,
            project_type TEXT,
            category TEXT,
            estimated_days INTEGER,
            is_system BOOLEAN DEFAULT TRUE,
            created_by_id TEXT,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS template_tasks (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            template_id UUID NOT NULL REFERENCES project_templates(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            description TEXT,
            category TEXT,
            priority TEXT DEFAULT 'MEDIUM',
            sort_order INTEGER DEFAULT 0,
            day_offset INTEGER DEFAULT 0,
            estimated_hours NUMERIC(6,2),
            depends_on_index INTEGER,
            waiting_on TEXT DEFAULT 'EASE',
            is_client_visible BOOLEAN DEFAULT FALSE,
            checklist_items TEXT[] DEFAULT '{}'
        )
    """)

    # ── Automation rules ──────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS automation_rules (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL,
            description TEXT,
            trigger_event TEXT NOT NULL,
            trigger_conditions JSONB DEFAULT '{}',
            action_type TEXT NOT NULL,
            action_params JSONB DEFAULT '{}',
            is_active BOOLEAN DEFAULT TRUE,
            run_count INTEGER DEFAULT 0,
            last_run_at TIMESTAMPTZ,
            created_by_id TEXT,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # ── Saved views ───────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS saved_views (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id TEXT NOT NULL,
            name TEXT NOT NULL,
            view_type TEXT NOT NULL,
            filters JSONB DEFAULT '{}',
            sort_config JSONB DEFAULT '{}',
            is_default BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # ── Indexes ───────────────────────────────────────────────────────
    op.execute("CREATE INDEX IF NOT EXISTS idx_tasks_parent ON tasks(parent_task_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_tasks_depends_on ON tasks(depends_on_task_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_tasks_client_visible ON tasks(is_client_visible) WHERE is_client_visible = TRUE")
    op.execute("CREATE INDEX IF NOT EXISTS idx_task_checklist_task ON task_checklist_items(task_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_task_watchers_task ON task_watchers(task_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_task_watchers_user ON task_watchers(user_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_task_comments_task ON task_comments(task_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_project_milestones_project ON project_milestones(project_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_project_milestones_date ON project_milestones(target_date)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_template_tasks_template ON template_tasks(template_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_automation_rules_active ON automation_rules(is_active)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_saved_views_user ON saved_views(user_id)")


def downgrade() -> None:
    for t in ['saved_views', 'automation_rules', 'template_tasks', 'project_templates',
              'project_milestones', 'task_comments', 'task_watchers', 'task_checklist_items']:
        op.execute(f"DROP TABLE IF EXISTS {t}")
    for col in ['parent_task_id', 'depends_on_task_id', 'waiting_on', 'is_client_visible',
                'estimated_hours', 'actual_hours', 'effort_score', 'sort_order', 'milestone_id']:
        op.execute(f"ALTER TABLE tasks DROP COLUMN IF EXISTS {col}")
    for col in ['computed_health', 'total_estimated_hours', 'total_actual_hours', 'template_id', 'milestone_count']:
        op.execute(f"ALTER TABLE projects DROP COLUMN IF EXISTS {col}")
