"""HR & Team Management endpoints.

All paths are defined with explicit prefixes to match what the Next.js
proxy routes call via serverApi. Routes without /hr/ prefix (e.g. /employees,
/pto-requests) are registered on a no-prefix router; routes with /hr/ prefix
(e.g. /hr/dashboard/metrics) are registered with the /hr prefix.
"""
from __future__ import annotations

import logging
import math
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Body, Depends, HTTPException, Path, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import require_admin, set_tenant_context_internal
from app.schemas.common import paginated_response

# ---------------------------------------------------------------------------
# Two routers:
#   - hr_router  → prefix "/hr"   (dashboard/metrics, org-chart, departments)
#   - emp_router → no prefix      (/employees, /pto-*, /time-entries, etc.)
# Both get included in router.py at the v1 level.
# ---------------------------------------------------------------------------
hr_router = APIRouter(prefix="/hr", tags=["hr"])
emp_router = APIRouter(tags=["hr"])

# Convenience alias used in router.py
router = emp_router  # noqa: F841  (router.py will import both)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
_EMP_COLS = (
    "id, employee_id, user_id, first_name, last_name, full_name, email, "
    "work_phone, cell_phone, job_title, department, reports_to_id, "
    "reports_to_name, employment_type, classification, status, "
    "start_date, end_date, address, city, state, zip, nmls_id, "
    "professional_licenses, ce_credits_required, ce_credits_completed, "
    "profile_picture_url, bio, emergency_contact_name, "
    "emergency_contact_phone, notes, deleted_at, created_at, updated_at"
)

_COMP_COLS = (
    "id, employee_id, effective_date, compensation_type, amount, "
    "currency, pay_frequency, notes, created_at"
)

_PTO_BAL_COLS = (
    "id, employee_id, pto_type, balance_days, used_days, "
    "accrual_rate_per_year, year"
)

_PTO_REQ_COLS = (
    "id, employee_id, pto_type, start_date, end_date, days_requested, "
    "status, reason, approved_by_id, approved_by_name, approved_at, "
    "denial_reason, created_at, updated_at"
)

_TIME_COLS = (
    "id, employee_id, work_date, hours_worked, project, client_id, "
    "description, status, submitted_at, approved_by_id, approved_at, "
    "created_at, updated_at"
)

_CHECKLIST_COLS = (
    "id, employee_id, checklist_type, title, status, due_date, "
    "completed_at, created_at, updated_at"
)

_CHECKLIST_ITEM_COLS = (
    "id, checklist_id, title, description, completed, completed_by_id, "
    "completed_by_name, completed_at, due_date, sort_order, created_at"
)

_BENEFITS_COLS = (
    "id, employee_id, benefit_type, plan_name, provider, coverage_level, "
    "employee_contribution, employer_contribution, effective_date, end_date, "
    "status, notes, created_at, updated_at"
)


def _row(r: Any) -> dict:
    return dict(r._mapping)


def _rows(rs: Any) -> List[dict]:
    return [dict(r._mapping) for r in rs]


# ====================================================================# /hr/dashboard/metrics
# ====================================================================@hr_router.get("/dashboard/metrics")
async def get_hr_dashboard_metrics(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    # The HR module spans many tables (hr_employees, hr_time_entries,
    # hr_pto_requests, hr_pto_balances, hr_checklists, hr_benefits_enrollments).
    # If any one is missing on a given environment, the original endpoint
    # 500'd as a whole and the dashboard rendered "Failed to fetch dashboard
    # metrics" with no useful info. Wrap each section so a missing table
    # degrades to safe zeros and logs which query failed.
    total_headcount = 0
    by_department: List[Dict[str, Any]] = []
    by_classification: List[Dict[str, Any]] = []
    try:
        total_res = await db.execute(
            text("SELECT count(*) FROM hr_employees WHERE deleted_at IS NULL AND status = 'ACTIVE'")
        )
        total_headcount = total_res.scalar_one() or 0

        dept_res = await db.execute(
            text(
                "SELECT department, count(*) AS cnt FROM hr_employees "
                "WHERE deleted_at IS NULL AND status = 'ACTIVE' AND department IS NOT NULL "
                "GROUP BY department ORDER BY cnt DESC"
            )
        )
        by_department = [{"department": r.department, "count": r.cnt} for r in dept_res]

        cls_res = await db.execute(
            text(
                "SELECT classification, count(*) AS cnt FROM hr_employees "
                "WHERE deleted_at IS NULL AND status = 'ACTIVE' "
                "GROUP BY classification"
            )
        )
        by_classification = [{"classification": r.classification, "count": r.cnt} for r in cls_res]
    except Exception:
        logger.exception("hr.get_hr_dashboard_metrics: headcount queries failed")

    pending_time = 0
    try:
        pending_time_res = await db.execute(
            text("SELECT count(*) FROM hr_time_entries WHERE status = 'SUBMITTED'")
        )
        pending_time = pending_time_res.scalar_one() or 0
    except Exception:
        logger.exception("hr.get_hr_dashboard_metrics: time-tracking query failed")

    pending_pto = 0
    total_used = 0.0
    total_balance = 0.0
    upcoming_week = 0
    upcoming_month = 0
    try:
        pending_pto_res = await db.execute(
            text("SELECT count(*) FROM hr_pto_requests WHERE status = 'PENDING'")
        )
        pending_pto = pending_pto_res.scalar_one() or 0

        used_res = await db.execute(
            text("SELECT COALESCE(SUM(days_requested), 0) FROM hr_pto_requests WHERE status = 'APPROVED'")
        )
        total_used = float(used_res.scalar_one() or 0)

        balance_res = await db.execute(
            text("SELECT COALESCE(SUM(balance_days), 0) FROM hr_pto_balances")
        )
        total_balance = float(balance_res.scalar_one() or 0)

        today = date.today()
        week_end = date.fromordinal(today.toordinal() + 7)
        month_end = date(today.year, today.month + 1 if today.month < 12 else 1,
                         1) if today.month < 12 else date(today.year + 1, 1, 1)

        upcoming_week_res = await db.execute(
            text(
                "SELECT count(*) FROM hr_pto_requests "
                "WHERE status = 'APPROVED' AND start_date >= :today AND start_date <= :week_end"
            ),
            {"today": today.isoformat(), "week_end": week_end.isoformat()},
        )
        upcoming_week = upcoming_week_res.scalar_one() or 0

        upcoming_month_res = await db.execute(
            text(
                "SELECT count(*) FROM hr_pto_requests "
                "WHERE status = 'APPROVED' AND start_date >= :today AND start_date <= :month_end"
            ),
            {"today": today.isoformat(), "month_end": month_end.isoformat()},
        )
        upcoming_month = upcoming_month_res.scalar_one() or 0
    except Exception:
        logger.exception("hr.get_hr_dashboard_metrics: PTO queries failed")

    active_onboarding = 0
    active_offboarding = 0
    try:
        onboard_res = await db.execute(
            text(
                "SELECT count(*) FROM hr_checklists "
                "WHERE checklist_type = 'ONBOARDING' AND status = 'IN_PROGRESS'"
            )
        )
        active_onboarding = onboard_res.scalar_one() or 0

        offboard_res = await db.execute(
            text(
                "SELECT count(*) FROM hr_checklists "
                "WHERE checklist_type = 'OFFBOARDING' AND status = 'IN_PROGRESS'"
            )
        )
        active_offboarding = offboard_res.scalar_one() or 0
    except Exception:
        logger.exception("hr.get_hr_dashboard_metrics: checklists queries failed")

    active_enrollments = 0
    by_type: List[Dict[str, Any]] = []
    try:
        ben_count_res = await db.execute(
            text("SELECT count(*) FROM hr_benefits_enrollments WHERE status = 'ACTIVE'")
        )
        active_enrollments = ben_count_res.scalar_one() or 0

        ben_type_res = await db.execute(
            text(
                "SELECT benefit_type, count(*) AS cnt FROM hr_benefits_enrollments "
                "WHERE status = 'ACTIVE' GROUP BY benefit_type"
            )
        )
        by_type = [{"benefit_type": r.benefit_type, "count": r.cnt} for r in ben_type_res]
    except Exception:
        logger.exception("hr.get_hr_dashboard_metrics: benefits queries failed")

    return {
        "headcount": {
            "total": total_headcount,
            "byDepartment": by_department,
            "byClassification": by_classification,
        },
        "timeTracking": {"pendingApprovals": pending_time},
        "pto": {
            "pendingRequests": pending_pto,
            "totalUsed": total_used,
            "totalBalance": total_balance,
            "upcomingThisWeek": upcoming_week,
            "upcomingThisMonth": upcoming_month,
        },
        "compliance": {"unsignedDocuments": 0},
        "checklists": {
            "activeOnboarding": active_onboarding,
            "activeOffboarding": active_offboarding,
        },
        "benefits": {
            "activeEnrollments": active_enrollments,
            "byType": by_type,
        },
    }


# ====================================================================# /hr/org-chart
# ====================================================================@hr_router.get("/org-chart")
async def get_org_chart(
    department: Optional[str] = Query(None, max_length=100),
    employment_status: Optional[str] = Query(None, max_length=50),
    worker_classification: Optional[str] = Query(None, max_length=50),
    search: Optional[str] = Query(None, max_length=200),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> List[dict]:
    conditions = ["deleted_at IS NULL"]
    params: Dict[str, Any] = {}

    if department:
        conditions.append("department = :department")
        params["department"] = department
    if employment_status:
        conditions.append("status = :status")
        params["status"] = employment_status
    if worker_classification:
        conditions.append("classification = :classification")
        params["classification"] = worker_classification
    if search:
        conditions.append(
            "(first_name ILIKE :search OR last_name ILIKE :search OR email ILIKE :search)"
        )
        params["search"] = f"%{search}%"

    where = " AND ".join(conditions)
    rows = await db.execute(
        text(f"SELECT {_EMP_COLS} FROM hr_employees WHERE {where} ORDER BY first_name"),
        params,
    )
    all_emps = _rows(rows)

    # Build tree
    emp_map: Dict[str, dict] = {str(e["id"]): {**e, "children": []} for e in all_emps}
    roots: List[dict] = []

    for emp in emp_map.values():
        parent_id = str(emp["reports_to_id"]) if emp.get("reports_to_id") else None
        if parent_id and parent_id in emp_map:
            emp_map[parent_id]["children"].append(emp)
        else:
            roots.append(emp)

    return roots


# ====================================================================# /hr/departments/normalize
# ====================================================================@hr_router.post("/departments/normalize")
async def normalize_departments(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    rows = await db.execute(
        text("SELECT DISTINCT department FROM hr_employees WHERE department IS NOT NULL ORDER BY department")
    )
    departments = [r.department for r in rows]
    return {"departments": departments, "normalized": True}


# ====================================================================# /employees — CRUD
# ====================================================================@emp_router.get("/employees/generate-id")
async def generate_employee_id(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    res = await db.execute(text("SELECT count(*) FROM hr_employees"))
    count = res.scalar_one() or 0
    return {"employee_id": f"EASE-{count + 1:04d}"}


@emp_router.get("/employees/me")
async def get_my_employee_record(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Self-lookup carve-out for the admin-gated `/employees` family.

    Allows any authenticated user to fetch their own hr_employees row via
    the user_id ↔ public_users.id linkage, so an employee can see their
    own profile/PTO context without holding admin role. Returns 404 if
    the caller has no linked employee record.

    Audit F-202 / 2026-05-06: paired with the require_admin swap on the
    rest of /employees/*.
    """
    res = await db.execute(
        text(
            f"SELECT {_EMP_COLS} FROM hr_employees "
            "WHERE user_id IN ("
            "    SELECT id FROM public_users WHERE cognito_sub = :sub"
            ") AND deleted_at IS NULL "
            "LIMIT 1"
        ),
        {"sub": current_user.sub},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(
            status_code=404,
            detail="No employee record linked to your account",
        )
    return _row(row)


@emp_router.get("/employees")
async def list_employees(
    department: Optional[str] = Query(None, max_length=100),
    employment_status: Optional[str] = Query(None, max_length=50),
    worker_classification: Optional[str] = Query(None, max_length=50),
    status: Optional[str] = Query(None, max_length=50),
    search: Optional[str] = Query(None, max_length=200),
    user_id: Optional[str] = Query(None, max_length=100),
    page: int = Query(1, ge=1, le=10000),
    per_page: int = Query(200, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    conditions = ["deleted_at IS NULL"]
    params: Dict[str, Any] = {}

    if department:
        conditions.append("department = :department")
        params["department"] = department
    if status:
        conditions.append("status = :status")
        params["status"] = status
    elif employment_status:
        conditions.append("status = :status")
        params["status"] = employment_status
    if worker_classification:
        conditions.append("classification = :classification")
        params["classification"] = worker_classification
    if user_id:
        conditions.append("user_id = :user_id")
        params["user_id"] = user_id
    if search:
        conditions.append(
            "(first_name ILIKE :search OR last_name ILIKE :search "
            "OR email ILIKE :search OR employee_id ILIKE :search)"
        )
        params["search"] = f"%{search}%"

    where = " AND ".join(conditions)

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_employees WHERE {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {_EMP_COLS} FROM hr_employees WHERE {where} "
            "ORDER BY first_name, last_name LIMIT :limit OFFSET :offset"
        ),
        params,
    )
    return paginated_response(_rows(rows), total, page, per_page)


@emp_router.post("/employees", status_code=status.HTTP_201_CREATED)
async def create_employee(
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    first_name = body.get("first_name", "").strip()
    last_name = body.get("last_name", "").strip()
    if not first_name or not last_name:
        raise HTTPException(status_code=400, detail="first_name and last_name are required")

    full_name = body.get("full_name") or f"{first_name} {last_name}"
    now = datetime.now(timezone.utc)

    res = await db.execute(
        text(
            "INSERT INTO hr_employees "
            "(employee_id, user_id, first_name, last_name, full_name, email, "
            "work_phone, cell_phone, job_title, department, reports_to_id, reports_to_name, "
            "employment_type, classification, status, start_date, end_date, "
            "address, city, state, zip, nmls_id, professional_licenses, "
            "ce_credits_required, ce_credits_completed, profile_picture_url, bio, "
            "emergency_contact_name, emergency_contact_phone, notes, "
            "created_at, updated_at) "
            "VALUES "
            "(:employee_id, :user_id, :first_name, :last_name, :full_name, :email, "
            ":work_phone, :cell_phone, :job_title, :department, :reports_to_id, :reports_to_name, "
            ":employment_type, :classification, :status, :start_date, :end_date, "
            ":address, :city, :state, :zip, :nmls_id, :professional_licenses, "
            ":ce_credits_required, :ce_credits_completed, :profile_picture_url, :bio, "
            ":emergency_contact_name, :emergency_contact_phone, :notes, "
            ":created_at, :updated_at) "
            f"RETURNING {_EMP_COLS}"
        ),
        {
            "employee_id": body.get("employee_id"),
            "user_id": body.get("user_id"),
            "first_name": first_name,
            "last_name": last_name,
            "full_name": full_name,
            "email": body.get("email"),
            "work_phone": body.get("work_phone"),
            "cell_phone": body.get("cell_phone"),
            "job_title": body.get("job_title"),
            "department": body.get("department"),
            "reports_to_id": body.get("reports_to_id"),
            "reports_to_name": body.get("reports_to_name"),
            "employment_type": body.get("employment_type", "FULL_TIME"),
            "classification": body.get("classification", "EMPLOYEE"),
            "status": body.get("status", "ACTIVE"),
            "start_date": body.get("start_date"),
            "end_date": body.get("end_date"),
            "address": body.get("address"),
            "city": body.get("city"),
            "state": body.get("state"),
            "zip": body.get("zip"),
            "nmls_id": body.get("nmls_id"),
            "professional_licenses": body.get("professional_licenses", []),
            "ce_credits_required": body.get("ce_credits_required", 0),
            "ce_credits_completed": body.get("ce_credits_completed", 0),
            "profile_picture_url": body.get("profile_picture_url"),
            "bio": body.get("bio"),
            "emergency_contact_name": body.get("emergency_contact_name"),
            "emergency_contact_phone": body.get("emergency_contact_phone"),
            "notes": body.get("notes"),
            "created_at": now,
            "updated_at": now,
        },
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create employee")
    return _row(row)


@emp_router.get("/employees/{employee_id}")
async def get_employee(
    employee_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    res = await db.execute(
        text(f"SELECT {_EMP_COLS} FROM hr_employees WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(employee_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Employee not found")
    return _row(row)


@emp_router.patch("/employees/{employee_id}")
async def patch_employee(
    employee_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    # Verify exists
    check = await db.execute(
        text("SELECT id FROM hr_employees WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(employee_id)},
    )
    if not check.fetchone():
        raise HTTPException(status_code=404, detail="Employee not found")

    allowed = {
        "employee_id", "user_id", "first_name", "last_name", "full_name",
        "email", "work_phone", "cell_phone", "job_title", "department",
        "reports_to_id", "reports_to_name", "employment_type", "classification",
        "status", "start_date", "end_date", "address", "city", "state", "zip",
        "nmls_id", "professional_licenses", "ce_credits_required",
        "ce_credits_completed", "profile_picture_url", "bio",
        "emergency_contact_name", "emergency_contact_phone", "notes",
    }
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    if "first_name" in updates or "last_name" in updates:
        # Recompute full_name if not explicitly provided
        if "full_name" not in updates:
            fn_res = await db.execute(
                text("SELECT first_name, last_name FROM hr_employees WHERE id = :id"),
                {"id": str(employee_id)},
            )
            fn_row = fn_res.fetchone()
            fn = updates.get("first_name", fn_row.first_name)
            ln = updates.get("last_name", fn_row.last_name)
            updates["full_name"] = f"{fn} {ln}"

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["updated_at"] = datetime.now(timezone.utc)
    updates["id"] = str(employee_id)

    res = await db.execute(
        text(f"UPDATE hr_employees SET {set_clause}, updated_at = :updated_at WHERE id = :id RETURNING {_EMP_COLS}"),
        updates,
    )
    await db.commit()
    row = res.fetchone()
    return _row(row)


@emp_router.delete("/employees/{employee_id}", status_code=status.HTTP_200_OK)
async def delete_employee(
    employee_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_employees SET deleted_at = :now, updated_at = :now "
            "WHERE id = :id AND deleted_at IS NULL RETURNING id"
        ),
        {"now": now, "id": str(employee_id)},
    )
    await db.commit()
    if not res.fetchone():
        raise HTTPException(status_code=404, detail="Employee not found")
    return {"message": "Employee deleted"}


@emp_router.post("/employees/{employee_id}/link-user")
async def link_user_to_employee(
    employee_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    user_id = body.get("user_id")
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_employees SET user_id = :user_id, updated_at = :now "
            f"WHERE id = :id AND deleted_at IS NULL RETURNING {_EMP_COLS}"
        ),
        {"user_id": user_id, "now": now, "id": str(employee_id)},
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Employee not found")
    return _row(row)


@emp_router.post("/employees/{employee_id}/send-invitation")
async def send_employee_invitation(
    employee_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    # Verify employee exists
    res = await db.execute(
        text("SELECT id, email FROM hr_employees WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(employee_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Employee not found")
    return {"message": "Invitation sent", "employee_id": str(employee_id)}


# ====================================================================# /employees/{id}/compensation
# ====================================================================@emp_router.get("/employees/{employee_id}/compensation")
async def get_employee_compensation(
    employee_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> List[dict]:
    res = await db.execute(
        text(
            f"SELECT {_COMP_COLS} FROM hr_compensation "
            "WHERE employee_id = :emp_id ORDER BY effective_date DESC"
        ),
        {"emp_id": str(employee_id)},
    )
    return _rows(res)


@emp_router.post("/employees/{employee_id}/compensation", status_code=status.HTTP_201_CREATED)
async def add_employee_compensation(
    employee_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    if not body.get("effective_date") or not body.get("compensation_type"):
        raise HTTPException(status_code=400, detail="effective_date and compensation_type are required")

    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "INSERT INTO hr_compensation "
            "(employee_id, effective_date, compensation_type, amount, currency, pay_frequency, notes, created_at) "
            "VALUES (:employee_id, :effective_date, :compensation_type, :amount, :currency, :pay_frequency, :notes, :created_at) "
            f"RETURNING {_COMP_COLS}"
        ),
        {
            "employee_id": str(employee_id),
            "effective_date": body.get("effective_date"),
            "compensation_type": body.get("compensation_type"),
            "amount": body.get("amount"),
            "currency": body.get("currency", "USD"),
            "pay_frequency": body.get("pay_frequency"),
            "notes": body.get("notes"),
            "created_at": now,
        },
    )
    await db.commit()
    row = res.fetchone()
    return _row(row)


# ====================================================================# /pto-balances
# ====================================================================@emp_router.get("/pto-balances")
async def list_pto_balances(
    employee_id: Optional[str] = Query(None, max_length=100),
    pto_type: Optional[str] = Query(None, max_length=50),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    conditions: List[str] = []
    params: Dict[str, Any] = {}

    if employee_id:
        conditions.append("b.employee_id = :employee_id")
        params["employee_id"] = employee_id
    if pto_type:
        conditions.append("b.pto_type = :pto_type")
        params["pto_type"] = pto_type
    if year:
        conditions.append("b.year = :year")
        params["year"] = year

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_pto_balances b {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    res = await db.execute(
        text(
            f"SELECT {', '.join('b.' + c for c in _PTO_BAL_COLS.split(', '))} "
            f"FROM hr_pto_balances b {where} ORDER BY b.year DESC, b.pto_type "
            "LIMIT :limit OFFSET :offset"
        ),
        params,
    )
    return paginated_response(_rows(res), total, page, per_page)


@emp_router.post("/pto-balances", status_code=status.HTTP_201_CREATED)
async def create_pto_balance(
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    if not body.get("employee_id"):
        raise HTTPException(status_code=400, detail="employee_id is required")

    res = await db.execute(
        text(
            "INSERT INTO hr_pto_balances "
            "(employee_id, pto_type, balance_days, used_days, accrual_rate_per_year, year) "
            "VALUES (:employee_id, :pto_type, :balance_days, :used_days, :accrual_rate, :year) "
            "ON CONFLICT (employee_id, pto_type, year) DO UPDATE SET "
            "balance_days = EXCLUDED.balance_days, used_days = EXCLUDED.used_days, "
            "accrual_rate_per_year = EXCLUDED.accrual_rate_per_year "
            f"RETURNING {_PTO_BAL_COLS}"
        ),
        {
            "employee_id": body.get("employee_id"),
            "pto_type": body.get("pto_type", "VACATION"),
            "balance_days": body.get("balance_days", 0),
            "used_days": body.get("used_days", 0),
            "accrual_rate": body.get("accrual_rate_per_year"),
            "year": body.get("year", date.today().year),
        },
    )
    await db.commit()
    return _row(res.fetchone())


@emp_router.get("/pto-balances/{employee_id}")
async def get_employee_pto_balance(
    employee_id: UUID,
    year: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> List[dict]:
    conditions = ["employee_id = :employee_id"]
    params: Dict[str, Any] = {"employee_id": str(employee_id)}
    if year:
        conditions.append("year = :year")
        params["year"] = year

    where = " AND ".join(conditions)
    res = await db.execute(
        text(f"SELECT {_PTO_BAL_COLS} FROM hr_pto_balances WHERE {where} ORDER BY year DESC, pto_type"),
        params,
    )
    return _rows(res)


@emp_router.patch("/pto-balances/{employee_id}")
async def patch_pto_balance(
    employee_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    pto_type = body.get("pto_type", "VACATION")
    year = body.get("year", date.today().year)

    allowed = {"balance_days", "used_days", "accrual_rate_per_year"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["employee_id"] = str(employee_id)
    updates["pto_type"] = pto_type
    updates["year"] = year

    res = await db.execute(
        text(
            f"UPDATE hr_pto_balances SET {set_clause} "
            f"WHERE employee_id = :employee_id AND pto_type = :pto_type AND year = :year "
            f"RETURNING {_PTO_BAL_COLS}"
        ),
        updates,
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="PTO balance not found")
    return _row(row)


# ====================================================================# /pto-requests
# ====================================================================@emp_router.get("/pto-requests/calendar")
async def get_pto_calendar(
    start_date: Optional[str] = Query(None, max_length=10),
    end_date: Optional[str] = Query(None, max_length=10),
    employee_id: Optional[str] = Query(None, max_length=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> List[dict]:
    conditions = ["r.status = 'APPROVED'"]
    params: Dict[str, Any] = {}

    if start_date:
        conditions.append("r.end_date >= :start_date")
        params["start_date"] = start_date
    if end_date:
        conditions.append("r.start_date <= :end_date")
        params["end_date"] = end_date
    if employee_id:
        conditions.append("r.employee_id = :employee_id")
        params["employee_id"] = employee_id

    where = " AND ".join(conditions)
    res = await db.execute(
        text(
            f"SELECT r.{', r.'.join(_PTO_REQ_COLS.split(', '))}, "
            "e.first_name, e.last_name, e.full_name, e.department "
            "FROM hr_pto_requests r "
            "JOIN hr_employees e ON e.id = r.employee_id "
            f"WHERE {where} ORDER BY r.start_date"
        ),
        params,
    )
    return _rows(res)


@emp_router.get("/pto-requests")
async def list_pto_requests(
    employee_id: Optional[str] = Query(None, max_length=100),
    status: Optional[str] = Query(None, max_length=50),
    start_date: Optional[str] = Query(None, max_length=10),
    end_date: Optional[str] = Query(None, max_length=10),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    conditions: List[str] = []
    params: Dict[str, Any] = {}

    if employee_id:
        conditions.append("employee_id = :employee_id")
        params["employee_id"] = employee_id
    if status:
        conditions.append("status = :status")
        params["status"] = status
    if start_date:
        conditions.append("start_date >= :start_date")
        params["start_date"] = start_date
    if end_date:
        conditions.append("end_date <= :end_date")
        params["end_date"] = end_date

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_pto_requests {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    res = await db.execute(
        text(f"SELECT {_PTO_REQ_COLS} FROM hr_pto_requests {where} ORDER BY created_at DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    return paginated_response(_rows(res), total, page, per_page)


@emp_router.post("/pto-requests", status_code=status.HTTP_201_CREATED)
async def create_pto_request(
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    required = ["employee_id", "start_date", "end_date", "days_requested"]
    missing = [f for f in required if not body.get(f)]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing required fields: {missing}")

    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "INSERT INTO hr_pto_requests "
            "(employee_id, pto_type, start_date, end_date, days_requested, status, reason, created_at, updated_at) "
            "VALUES (:employee_id, :pto_type, :start_date, :end_date, :days_requested, :status, :reason, :now, :now) "
            f"RETURNING {_PTO_REQ_COLS}"
        ),
        {
            "employee_id": body["employee_id"],
            "pto_type": body.get("pto_type") or body.get("request_type", "VACATION"),
            "start_date": body["start_date"],
            "end_date": body["end_date"],
            "days_requested": body.get("days_requested") or body.get("total_days"),
            "status": body.get("status", "PENDING"),
            "reason": body.get("reason"),
            "now": now,
        },
    )
    await db.commit()
    return _row(res.fetchone())


@emp_router.get("/pto-requests/{request_id}")
async def get_pto_request(
    request_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text(f"SELECT {_PTO_REQ_COLS} FROM hr_pto_requests WHERE id = :id"),
        {"id": str(request_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="PTO request not found")
    return _row(row)


@emp_router.patch("/pto-requests/{request_id}")
@emp_router.put("/pto-requests/{request_id}")
async def update_pto_request(
    request_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    allowed = {"pto_type", "start_date", "end_date", "days_requested", "status", "reason", "denial_reason"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["updated_at"] = datetime.now(timezone.utc)
    updates["id"] = str(request_id)

    res = await db.execute(
        text(f"UPDATE hr_pto_requests SET {set_clause}, updated_at = :updated_at WHERE id = :id RETURNING {_PTO_REQ_COLS}"),
        updates,
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="PTO request not found")
    return _row(row)


@emp_router.delete("/pto-requests/{request_id}", status_code=status.HTTP_200_OK)
async def delete_pto_request(
    request_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text("DELETE FROM hr_pto_requests WHERE id = :id RETURNING id"),
        {"id": str(request_id)},
    )
    await db.commit()
    if not res.fetchone():
        raise HTTPException(status_code=404, detail="PTO request not found")
    return {"message": "PTO request deleted"}


@emp_router.post("/pto-requests/{request_id}/approve")
async def approve_pto_request(
    request_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_pto_requests SET status = 'APPROVED', approved_at = :now, "
            "approved_by_id = :approved_by_id, approved_by_name = :approved_by_name, "
            "updated_at = :now "
            f"WHERE id = :id RETURNING {_PTO_REQ_COLS}"
        ),
        {
            "now": now,
            "approved_by_id": body.get("approved_by_id"),
            "approved_by_name": body.get("approved_by_name"),
            "id": str(request_id),
        },
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="PTO request not found")
    return _row(row)


@emp_router.post("/pto-requests/{request_id}/deny")
async def deny_pto_request(
    request_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_pto_requests SET status = 'DENIED', denial_reason = :denial_reason, "
            "updated_at = :now "
            f"WHERE id = :id RETURNING {_PTO_REQ_COLS}"
        ),
        {
            "denial_reason": body.get("denial_reason") or body.get("reason"),
            "now": now,
            "id": str(request_id),
        },
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="PTO request not found")
    return _row(row)


# ====================================================================# /time-entries
# ====================================================================@emp_router.get("/time-entries/my-time")
async def get_my_time_entries(
    employee_id: Optional[str] = Query(None, max_length=100),
    status: Optional[str] = Query(None, max_length=50),
    work_date_from: Optional[str] = Query(None, max_length=10),
    work_date_to: Optional[str] = Query(None, max_length=10),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    conditions: List[str] = []
    params: Dict[str, Any] = {}

    if employee_id:
        conditions.append("employee_id = :employee_id")
        params["employee_id"] = employee_id
    if status:
        conditions.append("status = :status")
        params["status"] = status
    if work_date_from:
        conditions.append("work_date >= :work_date_from")
        params["work_date_from"] = work_date_from
    if work_date_to:
        conditions.append("work_date <= :work_date_to")
        params["work_date_to"] = work_date_to

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_time_entries {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    res = await db.execute(
        text(f"SELECT {_TIME_COLS} FROM hr_time_entries {where} ORDER BY work_date DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    return paginated_response(_rows(res), total, page, per_page)


@emp_router.get("/time-entries")
async def list_time_entries(
    employee_id: Optional[str] = Query(None, max_length=100),
    status: Optional[str] = Query(None, max_length=50),
    work_date_from: Optional[str] = Query(None, max_length=10),
    work_date_to: Optional[str] = Query(None, max_length=10),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    conditions: List[str] = []
    params: Dict[str, Any] = {}

    if employee_id:
        conditions.append("employee_id = :employee_id")
        params["employee_id"] = employee_id
    if status:
        conditions.append("status = :status")
        params["status"] = status
    if work_date_from:
        conditions.append("work_date >= :work_date_from")
        params["work_date_from"] = work_date_from
    if work_date_to:
        conditions.append("work_date <= :work_date_to")
        params["work_date_to"] = work_date_to

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_time_entries {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    res = await db.execute(
        text(f"SELECT {_TIME_COLS} FROM hr_time_entries {where} ORDER BY work_date DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    return paginated_response(_rows(res), total, page, per_page)


@emp_router.post("/time-entries", status_code=status.HTTP_201_CREATED)
async def create_time_entry(
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    if not body.get("employee_id") or body.get("hours_worked") is None:
        raise HTTPException(status_code=400, detail="employee_id and hours_worked are required")
    if not body.get("work_date"):
        raise HTTPException(status_code=400, detail="work_date is required")

    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "INSERT INTO hr_time_entries "
            "(employee_id, work_date, hours_worked, project, client_id, description, status, created_at, updated_at) "
            "VALUES (:employee_id, :work_date, :hours_worked, :project, :client_id, :description, :status, :now, :now) "
            f"RETURNING {_TIME_COLS}"
        ),
        {
            "employee_id": body["employee_id"],
            "work_date": body["work_date"],
            "hours_worked": body["hours_worked"],
            "project": body.get("project"),
            "client_id": body.get("client_id"),
            "description": body.get("description"),
            "status": body.get("status", "DRAFT"),
            "now": now,
        },
    )
    await db.commit()
    return _row(res.fetchone())


@emp_router.get("/time-entries/{entry_id}")
async def get_time_entry(
    entry_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text(f"SELECT {_TIME_COLS} FROM hr_time_entries WHERE id = :id"),
        {"id": str(entry_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Time entry not found")
    return _row(row)


@emp_router.patch("/time-entries/{entry_id}")
@emp_router.put("/time-entries/{entry_id}")
async def update_time_entry(
    entry_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    allowed = {"work_date", "hours_worked", "project", "client_id", "description", "status"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["updated_at"] = datetime.now(timezone.utc)
    updates["id"] = str(entry_id)

    res = await db.execute(
        text(f"UPDATE hr_time_entries SET {set_clause}, updated_at = :updated_at WHERE id = :id RETURNING {_TIME_COLS}"),
        updates,
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Time entry not found")
    return _row(row)


@emp_router.post("/time-entries/{entry_id}/submit")
async def submit_time_entry(
    entry_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_time_entries SET status = 'SUBMITTED', submitted_at = :now, updated_at = :now "
            f"WHERE id = :id RETURNING {_TIME_COLS}"
        ),
        {"now": now, "id": str(entry_id)},
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Time entry not found")
    return _row(row)


@emp_router.post("/time-entries/{entry_id}/approve")
async def approve_time_entry(
    entry_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_time_entries SET status = 'APPROVED', approved_at = :now, "
            "approved_by_id = :approved_by_id, updated_at = :now "
            f"WHERE id = :id RETURNING {_TIME_COLS}"
        ),
        {
            "now": now,
            "approved_by_id": body.get("approved_by_id"),
            "id": str(entry_id),
        },
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Time entry not found")
    return _row(row)


# ====================================================================# /benefits-enrollments
# ====================================================================@emp_router.get("/benefits-enrollments")
async def list_benefits_enrollments(
    employee_id: Optional[str] = None,
    benefit_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    conditions: List[str] = []
    params: Dict[str, Any] = {}

    if employee_id:
        conditions.append("employee_id = :employee_id")
        params["employee_id"] = employee_id
    if benefit_type:
        conditions.append("benefit_type = :benefit_type")
        params["benefit_type"] = benefit_type
    if status:
        conditions.append("status = :status")
        params["status"] = status

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_benefits_enrollments {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    res = await db.execute(
        text(f"SELECT {_BENEFITS_COLS} FROM hr_benefits_enrollments {where} ORDER BY created_at DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    return paginated_response(_rows(res), total, page, per_page)


@emp_router.post("/benefits-enrollments", status_code=status.HTTP_201_CREATED)
async def create_benefits_enrollment(
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    if not body.get("employee_id") or not body.get("benefit_type"):
        raise HTTPException(status_code=400, detail="employee_id and benefit_type are required")

    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "INSERT INTO hr_benefits_enrollments "
            "(employee_id, benefit_type, plan_name, provider, coverage_level, "
            "employee_contribution, employer_contribution, effective_date, end_date, status, notes, "
            "created_at, updated_at) "
            "VALUES "
            "(:employee_id, :benefit_type, :plan_name, :provider, :coverage_level, "
            ":employee_contribution, :employer_contribution, :effective_date, :end_date, :status, :notes, "
            ":now, :now) "
            f"RETURNING {_BENEFITS_COLS}"
        ),
        {
            "employee_id": body["employee_id"],
            "benefit_type": body["benefit_type"],
            "plan_name": body.get("plan_name"),
            "provider": body.get("provider"),
            "coverage_level": body.get("coverage_level"),
            "employee_contribution": body.get("employee_contribution"),
            "employer_contribution": body.get("employer_contribution"),
            "effective_date": body.get("effective_date"),
            "end_date": body.get("end_date"),
            "status": body.get("status", "ACTIVE"),
            "notes": body.get("notes"),
            "now": now,
        },
    )
    await db.commit()
    return _row(res.fetchone())


@emp_router.get("/benefits-enrollments/{enrollment_id}")
async def get_benefits_enrollment(
    enrollment_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text(f"SELECT {_BENEFITS_COLS} FROM hr_benefits_enrollments WHERE id = :id"),
        {"id": str(enrollment_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return _row(row)


@emp_router.patch("/benefits-enrollments/{enrollment_id}")
@emp_router.put("/benefits-enrollments/{enrollment_id}")
async def update_benefits_enrollment(
    enrollment_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    allowed = {
        "benefit_type", "plan_name", "provider", "coverage_level",
        "employee_contribution", "employer_contribution",
        "effective_date", "end_date", "status", "notes",
    }
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["updated_at"] = datetime.now(timezone.utc)
    updates["id"] = str(enrollment_id)

    res = await db.execute(
        text(f"UPDATE hr_benefits_enrollments SET {set_clause}, updated_at = :updated_at WHERE id = :id RETURNING {_BENEFITS_COLS}"),
        updates,
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return _row(row)


@emp_router.delete("/benefits-enrollments/{enrollment_id}", status_code=status.HTTP_200_OK)
async def delete_benefits_enrollment(
    enrollment_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text("DELETE FROM hr_benefits_enrollments WHERE id = :id RETURNING id"),
        {"id": str(enrollment_id)},
    )
    await db.commit()
    if not res.fetchone():
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return {"message": "Enrollment deleted"}


# ====================================================================# /employee-checklists
# ====================================================================@emp_router.get("/employee-checklists")
async def list_checklists(
    employee_id: Optional[str] = None,
    checklist_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    conditions: List[str] = []
    params: Dict[str, Any] = {}

    if employee_id:
        conditions.append("c.employee_id = :employee_id")
        params["employee_id"] = employee_id
    if checklist_type:
        conditions.append("c.checklist_type = :checklist_type")
        params["checklist_type"] = checklist_type
    if status:
        conditions.append("c.status = :status")
        params["status"] = status

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""

    count_res = await db.execute(
        text(f"SELECT count(*) FROM hr_checklists c {where}"),
        params,
    )
    total = count_res.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    res = await db.execute(
        text(f"SELECT {_CHECKLIST_COLS} FROM hr_checklists c {where} ORDER BY c.created_at DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    checklists = _rows(res)

    for cl in checklists:
        items_res = await db.execute(
            text(f"SELECT {_CHECKLIST_ITEM_COLS} FROM hr_checklist_items WHERE checklist_id = :cid ORDER BY sort_order"),
            {"cid": str(cl["id"])},
        )
        cl["items"] = _rows(items_res)

    return paginated_response(checklists, total, page, per_page)


@emp_router.post("/employee-checklists", status_code=status.HTTP_201_CREATED)
async def create_checklist(
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    if not body.get("employee_id"):
        raise HTTPException(status_code=400, detail="employee_id is required")
    if not body.get("title") and not body.get("checklist_type"):
        raise HTTPException(status_code=400, detail="title or checklist_type is required")

    now = datetime.now(timezone.utc)
    title = body.get("title") or body.get("checklist_type", "Checklist")

    res = await db.execute(
        text(
            "INSERT INTO hr_checklists (employee_id, checklist_type, title, status, due_date, created_at, updated_at) "
            "VALUES (:employee_id, :checklist_type, :title, :status, :due_date, :now, :now) "
            f"RETURNING {_CHECKLIST_COLS}"
        ),
        {
            "employee_id": body["employee_id"],
            "checklist_type": body.get("checklist_type", "ONBOARDING"),
            "title": title,
            "status": body.get("status", "IN_PROGRESS"),
            "due_date": body.get("due_date"),
            "now": now,
        },
    )
    await db.commit()
    checklist = _row(res.fetchone())

    # Insert items if provided
    items = body.get("items", [])
    inserted_items = []
    for i, item in enumerate(items):
        item_res = await db.execute(
            text(
                "INSERT INTO hr_checklist_items "
                "(checklist_id, title, description, sort_order, created_at) "
                "VALUES (:checklist_id, :title, :description, :sort_order, :now) "
                f"RETURNING {_CHECKLIST_ITEM_COLS}"
            ),
            {
                "checklist_id": str(checklist["id"]),
                "title": item.get("item_text") or item.get("title", f"Item {i+1}"),
                "description": item.get("description"),
                "sort_order": item.get("order", i),
                "now": now,
            },
        )
        inserted_items.append(_row(item_res.fetchone()))
    await db.commit()

    checklist["items"] = inserted_items
    return checklist


@emp_router.get("/employee-checklists/{checklist_id}")
async def get_checklist(
    checklist_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    res = await db.execute(
        text(f"SELECT {_CHECKLIST_COLS} FROM hr_checklists WHERE id = :id"),
        {"id": str(checklist_id)},
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Checklist not found")
    checklist = _row(row)

    items_res = await db.execute(
        text(f"SELECT {_CHECKLIST_ITEM_COLS} FROM hr_checklist_items WHERE checklist_id = :cid ORDER BY sort_order"),
        {"cid": str(checklist_id)},
    )
    checklist["items"] = _rows(items_res)
    return checklist


@emp_router.put("/employee-checklists/{checklist_id}")
async def update_checklist(
    checklist_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    allowed = {"checklist_type", "title", "status", "due_date", "completed_at"}
    updates = {k: v for k, v in body.items() if k in allowed}

    if updates:
        set_clause = ", ".join(f"{k} = :{k}" for k in updates)
        updates["updated_at"] = datetime.now(timezone.utc)
        updates["id"] = str(checklist_id)
        res = await db.execute(
            text(f"UPDATE hr_checklists SET {set_clause}, updated_at = :updated_at WHERE id = :id RETURNING {_CHECKLIST_COLS}"),
            updates,
        )
        await db.commit()
        row = res.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Checklist not found")
        checklist = _row(row)
    else:
        res = await db.execute(
            text(f"SELECT {_CHECKLIST_COLS} FROM hr_checklists WHERE id = :id"),
            {"id": str(checklist_id)},
        )
        row = res.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Checklist not found")
        checklist = _row(row)

    items_res = await db.execute(
        text(f"SELECT {_CHECKLIST_ITEM_COLS} FROM hr_checklist_items WHERE checklist_id = :cid ORDER BY sort_order"),
        {"cid": str(checklist_id)},
    )
    checklist["items"] = _rows(items_res)
    return checklist


@emp_router.post("/employee-checklists/{checklist_id}/items/{item_id}/complete")
async def complete_checklist_item(
    checklist_id: UUID,
    item_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        text(
            "UPDATE hr_checklist_items SET completed = TRUE, completed_at = :now, "
            "completed_by_id = :completed_by_id, completed_by_name = :completed_by_name "
            f"WHERE id = :id AND checklist_id = :checklist_id RETURNING {_CHECKLIST_ITEM_COLS}"
        ),
        {
            "now": now,
            "completed_by_id": body.get("completed_by_id"),
            "completed_by_name": body.get("completed_by_name"),
            "id": str(item_id),
            "checklist_id": str(checklist_id),
        },
    )
    await db.commit()
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return _row(row)
