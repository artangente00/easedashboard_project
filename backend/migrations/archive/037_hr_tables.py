"""037 — HR & Team Management tables

Revision ID: 037
Revises: 036
Create Date: 2026-03-02
"""
from alembic import op

revision = "037"
down_revision = "036"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # HR Employees (EASE internal team)
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_employees (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id TEXT UNIQUE,
            user_id TEXT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            full_name TEXT,
            email TEXT,
            work_phone TEXT,
            cell_phone TEXT,
            job_title TEXT,
            department TEXT,
            reports_to_id UUID REFERENCES hr_employees(id),
            reports_to_name TEXT,
            employment_type TEXT DEFAULT 'FULL_TIME',
            classification TEXT DEFAULT 'EMPLOYEE',
            status TEXT DEFAULT 'ACTIVE',
            start_date DATE,
            end_date DATE,
            address TEXT,
            city TEXT,
            state TEXT,
            zip TEXT,
            nmls_id TEXT,
            professional_licenses TEXT[] DEFAULT '{}',
            ce_credits_required INTEGER DEFAULT 0,
            ce_credits_completed INTEGER DEFAULT 0,
            profile_picture_url TEXT,
            bio TEXT,
            emergency_contact_name TEXT,
            emergency_contact_phone TEXT,
            notes TEXT,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # Compensation history
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_compensation (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
            effective_date DATE NOT NULL,
            compensation_type TEXT NOT NULL,
            amount NUMERIC(10,2),
            currency TEXT DEFAULT 'USD',
            pay_frequency TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # PTO balances
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_pto_balances (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
            pto_type TEXT NOT NULL DEFAULT 'VACATION',
            balance_days NUMERIC(5,2) DEFAULT 0,
            used_days NUMERIC(5,2) DEFAULT 0,
            accrual_rate_per_year NUMERIC(5,2),
            year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now())::INTEGER,
            UNIQUE(employee_id, pto_type, year)
        )
    """)

    # PTO requests
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_pto_requests (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
            pto_type TEXT NOT NULL DEFAULT 'VACATION',
            start_date DATE NOT NULL,
            end_date DATE NOT NULL,
            days_requested NUMERIC(5,2) NOT NULL,
            status TEXT DEFAULT 'PENDING',
            reason TEXT,
            approved_by_id UUID,
            approved_by_name TEXT,
            approved_at TIMESTAMPTZ,
            denial_reason TEXT,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # Time entries
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_time_entries (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
            work_date DATE NOT NULL,
            hours_worked NUMERIC(5,2) NOT NULL,
            project TEXT,
            client_id TEXT,
            description TEXT,
            status TEXT DEFAULT 'DRAFT',
            submitted_at TIMESTAMPTZ,
            approved_by_id UUID,
            approved_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # Onboarding/offboarding checklists
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_checklists (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
            checklist_type TEXT NOT NULL DEFAULT 'ONBOARDING',
            title TEXT NOT NULL,
            status TEXT DEFAULT 'IN_PROGRESS',
            due_date DATE,
            completed_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_checklist_items (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            checklist_id UUID NOT NULL REFERENCES hr_checklists(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            description TEXT,
            completed BOOLEAN DEFAULT FALSE,
            completed_by_id TEXT,
            completed_by_name TEXT,
            completed_at TIMESTAMPTZ,
            due_date DATE,
            sort_order INTEGER DEFAULT 0,
            created_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # Benefits enrollments
    op.execute("""
        CREATE TABLE IF NOT EXISTS hr_benefits_enrollments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
            benefit_type TEXT NOT NULL,
            plan_name TEXT,
            provider TEXT,
            coverage_level TEXT,
            employee_contribution NUMERIC(10,2),
            employer_contribution NUMERIC(10,2),
            effective_date DATE,
            end_date DATE,
            status TEXT DEFAULT 'ACTIVE',
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT now(),
            updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # Indexes
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_hr_employees_dept ON hr_employees(department);
        CREATE INDEX IF NOT EXISTS idx_hr_employees_status ON hr_employees(status);
        CREATE INDEX IF NOT EXISTS idx_hr_employees_deleted ON hr_employees(deleted_at);
        CREATE INDEX IF NOT EXISTS idx_hr_pto_requests_employee ON hr_pto_requests(employee_id);
        CREATE INDEX IF NOT EXISTS idx_hr_pto_requests_status ON hr_pto_requests(status);
        CREATE INDEX IF NOT EXISTS idx_hr_pto_requests_dates ON hr_pto_requests(start_date, end_date);
        CREATE INDEX IF NOT EXISTS idx_hr_time_entries_employee ON hr_time_entries(employee_id);
        CREATE INDEX IF NOT EXISTS idx_hr_time_entries_date ON hr_time_entries(work_date);
        CREATE INDEX IF NOT EXISTS idx_hr_time_entries_status ON hr_time_entries(status);
        CREATE INDEX IF NOT EXISTS idx_hr_checklists_employee ON hr_checklists(employee_id);
        CREATE INDEX IF NOT EXISTS idx_hr_benefits_employee ON hr_benefits_enrollments(employee_id);
    """)


def downgrade() -> None:
    for t in ['hr_benefits_enrollments', 'hr_checklist_items', 'hr_checklists',
              'hr_time_entries', 'hr_pto_requests', 'hr_pto_balances',
              'hr_compensation', 'hr_employees']:
        op.execute(f"DROP TABLE IF EXISTS {t}")
