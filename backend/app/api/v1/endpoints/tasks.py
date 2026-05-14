from __future__ import annotations

import calendar
import logging
import math
from datetime import date, timedelta
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.schemas.task import TaskCreate, TaskResponse, TaskUpdate
from app.services import audit_service
from app.services import notification_service
from app.services import service_order_task_sync

logger = logging.getLogger(__name__)

# ── Task status state machine ────────────────────────────────────────
TASK_TRANSITIONS = {
    "pending": ["open", "in_progress", "blocked", "waiting", "cancelled", "completed"],
    "open": ["in_progress", "blocked", "waiting", "cancelled", "completed"],
    "in_progress": ["blocked", "waiting", "completed", "cancelled"],
    "blocked": ["in_progress", "waiting", "cancelled", "completed"],
    "waiting": ["in_progress", "blocked", "cancelled", "completed"],
    "completed": ["in_progress"],  # allow re-open
    "cancelled": ["in_progress", "open"],  # allow un-cancel
}

# Frontend uses display labels (e.g. "DONE", "NOT_STARTED"); backend storage
# is the historical lowercase form. Map both directions in one canonical set.
_STATUS_ALIASES = {
    "done": "completed",
    "not_started": "pending",
}

# ── Recurrence columns selected in all queries ────────────────────────
RECURRENCE_COLS = (
    "is_recurring, recurrence_pattern, recurrence_interval, recurrence_days_of_week, "
    "recurrence_day_of_month, recurrence_end_date, recurrence_end_after_occurrences, "
    "recurrence_parent_id, recurrence_instance_date, next_occurrence_date"
)

# ── Workflow / metadata columns added in migration 118 ────────────────
WORKFLOW_COLS = (
    "task_type, reminder_at, is_blocked, blocked_reason, is_internal, "
    "internal_task_type, service_type, requested_by, category, tags, "
    "client_impact, estimated_effort, requires_review, reviewer_id, reviewer_name, "
    "waiting_on, waiting_since, next_step, outcome, resolution_link, "
    "created_by_id, created_by_name, modified_by_id, modified_by_name, "
    "completed_at, assignee_name"
)

BASE_COLS = (
    "id, client_id, project_id, title, description, status, priority, due_date, "
    "assigned_to_id, service_order_id, created_at, updated_at, deleted_at, "
    + RECURRENCE_COLS + ", " + WORKFLOW_COLS
)


def _canonical_status(s: str | None) -> str:
    if not s:
        return ""
    s = s.lower().strip()
    return _STATUS_ALIASES.get(s, s)


def _build_audit_details(old_row: Any, patch_payload: dict[str, Any]) -> dict[str, Any]:
    """Build a structured audit `details` payload with before/after values for
    each changed field. The activity feed renders these as 'Tim · Set Status
    from In Progress to Done'.

    Falls back gracefully: fields with no old value (e.g. just-created tasks)
    show only the new value. Fields whose value is unchanged are omitted.
    """
    changes: dict[str, dict[str, Any]] = {}
    for k, new_v in patch_payload.items():
        if k in {"modifiedById", "modifiedByName", "modified_by_id", "modified_by_name", "createdById", "createdByName"}:
            continue
        old_v = old_row.get(k) if old_row is not None else None
        if old_v == new_v:
            continue
        changes[k] = {"old": _stringify(old_v), "new": _stringify(new_v)}
    return {"changes": changes}


def _actor_name(current_user: Any) -> str | None:
    """Best-effort display name for the audit log so the activity feed
    shows 'Tim Pfund' instead of 'Someone'. Tries: explicit `name` claim
    from the Cognito JWT → `given_name family_name` → email local part.
    """
    claims = getattr(current_user, "claims", {}) or {}
    name = claims.get("name")
    if name:
        return name
    given = claims.get("given_name")
    family = claims.get("family_name")
    if given or family:
        return " ".join(p for p in [given, family] if p).strip() or None
    email = getattr(current_user, "email", None)
    if email:
        # Show 'tim.pfund' from 'tim.pfund@easeca.com' — better than nothing.
        return email.split("@")[0].replace(".", " ").replace("_", " ").title()
    return None


def _stringify(v: Any) -> Any:
    """JSON-safe stringification for audit-log values (UUIDs, datetimes, lists)."""
    if v is None:
        return None
    if isinstance(v, (str, int, float, bool)):
        return v
    if isinstance(v, list):
        return [str(x) if not isinstance(x, (str, int, float, bool)) else x for x in v]
    return str(v)


def _enforce_completion_required_fields(old_row: Any, new_values: dict[str, Any], new_status: str) -> None:
    """Defense-in-depth: cannot transition to 'completed' without Outcome and
    Resolution Link populated. Backend enforcement so the API can't be used to
    bypass the UI gate (frontend validation banner in TasksSplitPaneDetail).

    `old_row` is the SELECTed row from the DB (may have NULL outcome/resolution_link
    before this PATCH). `new_values` is the patch payload — if the patch sets
    those fields too, that counts as filled. """
    if _canonical_status(new_status) != "completed":
        return
    outcome = new_values.get("outcome")
    if outcome is None and old_row is not None:
        outcome = old_row.get("outcome")
    resolution = new_values.get("resolution_link")
    if resolution is None and old_row is not None:
        resolution = old_row.get("resolution_link")
    missing = []
    if not outcome:
        missing.append("outcome")
    if not resolution:
        missing.append("resolution_link")
    if missing:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Cannot mark task as completed without these required fields: "
                f"{', '.join(missing)}."
            ),
        )


def validate_task_transition(current: str, new: str):
    cur = _canonical_status(current)
    nxt = _canonical_status(new)
    # If the current state is unknown to the state machine (legacy / mixed-case
    # historical data), don't block — just let it through. The state machine
    # is here to prevent illegal transitions, not to refuse rows we can't
    # categorize.
    if cur not in TASK_TRANSITIONS:
        return
    allowed = TASK_TRANSITIONS.get(cur, [])
    if nxt not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid status transition: {current} → {new}. Allowed: {allowed}",
        )


def compute_next_occurrence(
    pattern: str, interval: int, current_date: date, days_of_week: list = None
) -> date:
    """Compute the next occurrence date based on recurrence pattern and interval."""
    if pattern == "DAILY":
        return current_date + timedelta(days=interval)
    elif pattern == "WEEKLY":
        return current_date + timedelta(weeks=interval)
    elif pattern == "BIWEEKLY":
        return current_date + timedelta(weeks=2)
    elif pattern == "MONTHLY":
        month = current_date.month - 1 + interval
        year = current_date.year + month // 12
        month = month % 12 + 1
        day = min(current_date.day, calendar.monthrange(year, month)[1])
        return date(year, month, day)
    elif pattern == "QUARTERLY":
        month = current_date.month - 1 + 3
        year = current_date.year + month // 12
        month = month % 12 + 1
        day = min(current_date.day, calendar.monthrange(year, month)[1])
        return date(year, month, day)
    elif pattern == "ANNUALLY":
        try:
            return date(current_date.year + 1, current_date.month, current_date.day)
        except ValueError:
            return date(current_date.year + 1, current_date.month, 28)
    # CUSTOM or fallback
    return current_date + timedelta(days=interval or 7)


router = APIRouter(prefix="/clients/{client_id}/tasks", tags=["tasks"])

# Top-level tasks router for cross-client queries
global_tasks_router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("")
async def list_tasks(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = None,
    assigned_to_id: Optional[UUID] = None,
    parent_task_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["t.client_id = :client_id", "t.deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        conditions.append("t.status = :status")
        params["status"] = status_filter
    if priority:
        conditions.append("t.priority = :priority")
        params["priority"] = priority
    if assigned_to_id:
        conditions.append("t.assigned_to_id = :assigned_to_id")
        params["assigned_to_id"] = str(assigned_to_id)
    if parent_task_id:
        conditions.append("t.parent_task_id = :parent_task_id")
        params["parent_task_id"] = str(parent_task_id)

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM tasks t WHERE {where}"),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            "SELECT t.*, c.name AS client_name, p.name AS project_name "  # noqa: S608
            "  FROM tasks t "
            "  LEFT JOIN clients  c ON c.id = t.client_id "
            "  LEFT JOIN projects p ON p.id = t.project_id "
            f" WHERE {where} "
            " ORDER BY t.created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return PaginatedResponse(
        items=[dict(r._mapping) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    client_id: UUID,
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            f"SELECT {BASE_COLS} "
            "FROM tasks "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(task_id), "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    return dict(row._mapping)


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    client_id: UUID,
    data: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    values["client_id"] = str(client_id)
    if "assigned_to_id" in values and values["assigned_to_id"]:
        values["assigned_to_id"] = str(values["assigned_to_id"])
    if "project_id" in values and values["project_id"]:
        values["project_id"] = str(values["project_id"])

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO tasks (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) RETURNING *"
        ),
        values,
    )
    row = result.first()
    try:
        await audit_service.log_activity(
            db,
            action="create",
            entity_type="task",
            entity_id=row._mapping["id"],
            user_id=UUID(current_user.sub),
            user_name=_actor_name(current_user),
            user_email=getattr(current_user, 'email', None),
            details=data.model_dump(exclude_unset=True),
        )
    except Exception:
        logger.warning("Audit log failed for task create %s", row._mapping["id"], exc_info=True)

    new_row = dict(row._mapping)
    if new_row.get("assigned_to_id"):
        try:
            await notification_service.notify_task_assigned(
                db,
                task_id=str(new_row["id"]),
                task_title=new_row.get("title") or "Task",
                assignee_user_id=str(new_row["assigned_to_id"]),
                assigning_user_id=current_user.sub,
                due_date=str(new_row["due_date"]) if new_row.get("due_date") else None,
            )
        except Exception:
            logger.warning("notify_task_assigned failed for task %s", new_row["id"], exc_info=True)
    return new_row


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    client_id: UUID,
    task_id: UUID,
    data: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_task(client_id, task_id, db, current_user)

    # Capture full pre-update row — used for state-machine validation, the
    # required-field gate on completion, and before/after diff in the audit
    # log (so the activity feed can render meaningful field changes).
    new_status = values.get("status")
    assignee_in_patch = "assigned_to_id" in values
    old_assigned_to_id: str | None = None
    old_full: dict[str, Any] | None = None
    old_row_q = await db.execute(
        text("SELECT * FROM tasks WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"),
        {"id": str(task_id), "client_id": str(client_id)},
    )
    _old = old_row_q.mappings().first()
    if _old:
        old_full = dict(_old)
        if new_status and _old["status"] != new_status:
            validate_task_transition(_old["status"], new_status)
        old_assigned_to_id = str(_old["assigned_to_id"]) if _old["assigned_to_id"] else None
    if new_status:
        _enforce_completion_required_fields(old_full, values, new_status)

    if "assigned_to_id" in values and values["assigned_to_id"]:
        values["assigned_to_id"] = str(values["assigned_to_id"])

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(task_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE tasks SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        await audit_service.log_activity(
            db,
            action="update",
            entity_type="task",
            entity_id=task_id,
            user_id=UUID(current_user.sub),
            user_name=_actor_name(current_user),
            user_email=getattr(current_user, 'email', None),
            details=_build_audit_details(old_full, data.model_dump(exclude_unset=True)),
        )
    except Exception:
        logger.warning("Audit log failed for task update %s", task_id, exc_info=True)

    # ── ERA-403: Sync task status → linked service order ─────────────
    if new_status:
        await service_order_task_sync.sync_task_status_to_order(db, str(task_id), new_status)
        await db.commit()

    updated = dict(row._mapping)
    if assignee_in_patch:
        new_assignee = updated.get("assigned_to_id")
        new_assignee_str = str(new_assignee) if new_assignee else None
        if new_assignee_str and new_assignee_str != old_assigned_to_id:
            try:
                await notification_service.notify_task_assigned(
                    db,
                    task_id=str(updated["id"]),
                    task_title=updated.get("title") or "Task",
                    assignee_user_id=new_assignee_str,
                    assigning_user_id=current_user.sub,
                    due_date=str(updated["due_date"]) if updated.get("due_date") else None,
                )
            except Exception:
                logger.warning("notify_task_assigned failed for task %s", task_id, exc_info=True)

    return updated


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    client_id: UUID,
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "UPDATE tasks SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(task_id), "client_id": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        await audit_service.log_activity(
            db,
            action="delete",
            entity_type="task",
            entity_id=task_id,
            user_id=UUID(current_user.sub),
            user_name=_actor_name(current_user),
            user_email=getattr(current_user, 'email', None),
        )
    except Exception:
        logger.warning("Audit log failed for task delete %s", task_id, exc_info=True)


@router.post("/{task_id}/generate-next-occurrence", response_model=TaskResponse)
async def generate_next_occurrence(
    client_id: UUID,
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Generate the next task instance in a recurring series."""
    # Read the parent task
    result = await db.execute(
        text(
            f"SELECT {BASE_COLS} "
            "FROM tasks "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(task_id), "client_id": str(client_id)},
    )
    parent = result.mappings().first()
    if not parent:
        raise HTTPException(status_code=404, detail="Task not found")
    if not parent["is_recurring"]:
        raise HTTPException(status_code=422, detail="Task is not recurring")

    pattern = parent["recurrence_pattern"] or "WEEKLY"
    interval = parent["recurrence_interval"] or 1
    base_date = parent["next_occurrence_date"] or parent["due_date"] or date.today()
    days_of_week = parent["recurrence_days_of_week"]

    next_date = compute_next_occurrence(pattern, interval, base_date, days_of_week)

    # Check end conditions
    end_date = parent["recurrence_end_date"]
    if end_date and next_date > end_date:
        raise HTTPException(status_code=422, detail="Recurrence series has ended (end date reached)")

    # Build new task insert
    new_task_values: dict[str, Any] = {
        "client_id": str(client_id),
        "title": parent["title"],
        "description": parent["description"],
        "status": "pending",
        "priority": parent["priority"],
        "due_date": next_date.isoformat(),
        "assigned_to_id": str(parent["assigned_to_id"]) if parent["assigned_to_id"] else None,
        "is_recurring": True,
        "recurrence_pattern": pattern,
        "recurrence_interval": interval,
        "recurrence_days_of_week": days_of_week,
        "recurrence_day_of_month": parent["recurrence_day_of_month"],
        "recurrence_end_date": parent["recurrence_end_date"].isoformat() if parent["recurrence_end_date"] else None,
        "recurrence_end_after_occurrences": parent["recurrence_end_after_occurrences"],
        "recurrence_parent_id": str(task_id),
        "recurrence_instance_date": next_date.isoformat(),
        "next_occurrence_date": compute_next_occurrence(pattern, interval, next_date, days_of_week).isoformat(),
    }
    # Remove None values so they don't end up as explicit NULLs in the placeholders
    new_task_values = {k: v for k, v in new_task_values.items() if v is not None}

    columns = ", ".join(new_task_values.keys())
    placeholders = ", ".join(f":{k}" for k in new_task_values.keys())

    insert_result = await db.execute(
        text(
            f"INSERT INTO tasks (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) RETURNING *"
        ),
        new_task_values,
    )
    new_row = insert_result.first()

    # Update parent's next_occurrence_date
    await db.execute(
        text(
            "UPDATE tasks SET next_occurrence_date = :next_date, updated_at = now() "
            "WHERE id = :id"
        ),
        {"next_date": next_date.isoformat(), "id": str(task_id)},
    )

    try:
        await audit_service.log_activity(
            db,
            action="create",
            entity_type="task",
            entity_id=new_row._mapping["id"],
            user_id=UUID(current_user.sub),
            user_name=_actor_name(current_user),
            user_email=getattr(current_user, 'email', None),
            details={"generated_from": str(task_id), "occurrence_date": next_date.isoformat()},
        )
    except Exception:
        logger.warning("Audit log failed for task occurrence create", exc_info=True)

    return dict(new_row._mapping)


@global_tasks_router.get("")
async def list_all_tasks(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = None,
    assigned_to_id: Optional[UUID] = None,
    parent_task_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["t.deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if status_filter:
        conditions.append("t.status = :status")
        params["status"] = status_filter
    if priority:
        conditions.append("t.priority = :priority")
        params["priority"] = priority
    if assigned_to_id:
        conditions.append("t.assigned_to_id = :assigned_to_id")
        params["assigned_to_id"] = str(assigned_to_id)
    if parent_task_id:
        conditions.append("t.parent_task_id = :parent_task_id")
        params["parent_task_id"] = str(parent_task_id)

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM tasks t WHERE {where}"),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            "SELECT t.*, c.name AS client_name, p.name AS project_name "  # noqa: S608
            "  FROM tasks t "
            "  LEFT JOIN clients  c ON c.id = t.client_id "
            "  LEFT JOIN projects p ON p.id = t.project_id "
            f" WHERE {where} "
            " ORDER BY t.created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return PaginatedResponse(
        items=[dict(r._mapping) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


@router.get("/stats")
async def get_task_stats(
    client_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    """Return task statistics."""
    where = "deleted_at IS NULL"
    params: dict = {}
    if client_id:
        where += " AND client_id = :client_id"
        params["client_id"] = str(client_id)
    row = await db.execute(
        text(
            "SELECT "
            "COUNT(*) FILTER (WHERE status IN ('open','pending','in_progress')) AS open_count, "
            "COUNT(*) FILTER (WHERE status = 'completed' AND updated_at > now() - interval '7 days') AS completed_last_7, "
            "COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status NOT IN ('completed','cancelled')) AS overdue_count, "
            "COUNT(*) AS total "
            "FROM tasks WHERE " + where
        ),
        params,
    )
    r = row.first()
    return {
        "openTasks": r.open_count if r else 0,
        "completedLast7Days": r.completed_last_7 if r else 0,
        "overdueTasks": r.overdue_count if r else 0,
        "totalTasks": r.total if r else 0,
    }


# ── Global task-detail endpoints (no client_id in path) ───────────────────
# The Next.js /api/tasks/[id] proxy doesn't know the client_id, so we expose
# GET/PATCH/DELETE on /tasks/{task_id} that look up the task purely by id
# and reuse the same logic as the client-scoped variants.


@global_tasks_router.get("/{task_id}")
async def get_task_global(
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    # Note: not response_model=TaskResponse so we can include the joined
    # client_name / project_name fields the detail page needs.
    result = await db.execute(
        text(
            """
            SELECT t.*,
                   c.name AS client_name,
                   p.name AS project_name
              FROM tasks t
              LEFT JOIN clients  c ON c.id = t.client_id
              LEFT JOIN projects p ON p.id = t.project_id
             WHERE t.id = :id AND t.deleted_at IS NULL
            """
        ),
        {"id": str(task_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    return dict(row._mapping)


@global_tasks_router.patch("/{task_id}", response_model=TaskResponse)
async def update_task_global(
    task_id: UUID,
    data: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_task_global(task_id, db, current_user)

    new_status = values.get("status")
    assignee_in_patch = "assigned_to_id" in values
    old_assigned_to_id: str | None = None
    old_full: dict[str, Any] | None = None
    old_row_q = await db.execute(
        text("SELECT * FROM tasks WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(task_id)},
    )
    _old = old_row_q.mappings().first()
    if _old:
        old_full = dict(_old)
        if new_status and _old["status"] != new_status:
            validate_task_transition(_old["status"], new_status)
        old_assigned_to_id = str(_old["assigned_to_id"]) if _old["assigned_to_id"] else None
    if new_status:
        _enforce_completion_required_fields(old_full, values, new_status)

    if "assigned_to_id" in values and values["assigned_to_id"]:
        values["assigned_to_id"] = str(values["assigned_to_id"])

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(task_id)

    result = await db.execute(
        text(
            f"UPDATE tasks SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        await audit_service.log_activity(
            db,
            action="update",
            entity_type="task",
            entity_id=task_id,
            user_id=UUID(current_user.sub),
            user_name=_actor_name(current_user),
            user_email=getattr(current_user, 'email', None),
            details=_build_audit_details(old_full, data.model_dump(exclude_unset=True)),
        )
    except Exception:
        logger.warning("Audit log failed for task update %s", task_id, exc_info=True)

    if new_status:
        await service_order_task_sync.sync_task_status_to_order(db, str(task_id), new_status)

    updated = dict(row._mapping)
    if assignee_in_patch:
        new_assignee = updated.get("assigned_to_id")
        new_assignee_str = str(new_assignee) if new_assignee else None
        if new_assignee_str and new_assignee_str != old_assigned_to_id:
            try:
                await notification_service.notify_task_assigned(
                    db,
                    task_id=str(task_id),
                    task_title=updated.get("title") or "Task",
                    assignee_user_id=new_assignee_str,
                    assigning_user_id=current_user.sub,
                    due_date=str(updated["due_date"]) if updated.get("due_date") else None,
                )
            except Exception:
                logger.warning("notify_task_assigned failed for task %s", task_id, exc_info=True)

    await db.commit()
    return updated


@global_tasks_router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task_global(
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "UPDATE tasks SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(task_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        await audit_service.log_activity(
            db,
            action="delete",
            entity_type="task",
            entity_id=task_id,
            user_id=UUID(current_user.sub),
            user_name=_actor_name(current_user),
            user_email=getattr(current_user, 'email', None),
            details={},
        )
    except Exception:
        logger.warning("Audit log failed for task delete %s", task_id, exc_info=True)
    await db.commit()


# ── Activity feed: merged audit + comments timeline ─────────────────────
@global_tasks_router.get("/{task_id}/activity")
async def get_task_activity(
    task_id: UUID,
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Unified chronological feed for a task: audit-log events
    (field changes, create, delete, status transitions) + comments.
    Newest first. The frontend day-groups and filters; we just merge.
    """
    audits = await db.execute(
        text(
            """
            SELECT id, action, user_id, user_name, details, created_at
              FROM audit_log_entries
             WHERE entity_type = 'task' AND entity_id = :task_id
             ORDER BY created_at DESC
             LIMIT :limit
            """
        ),
        {"task_id": str(task_id), "limit": limit},
    )
    audit_items = [
        {
            "id": f"audit_{r._mapping['id']}",
            "type": "field_change" if r._mapping["action"] == "update" else r._mapping["action"],
            "actor": {
                "id": r._mapping["user_id"],
                "name": r._mapping["user_name"],
            },
            "timestamp": r._mapping["created_at"].isoformat() if r._mapping["created_at"] else None,
            "details": r._mapping["details"] or {},
        }
        for r in audits
    ]

    comments = await db.execute(
        text(
            """
            SELECT id, author_id, author_name, content, mentions, created_at, updated_at
              FROM task_comments
             WHERE task_id = :task_id AND deleted_at IS NULL
             ORDER BY created_at DESC
             LIMIT :limit
            """
        ),
        {"task_id": str(task_id), "limit": limit},
    )
    comment_items = [
        {
            "id": f"comment_{r._mapping['id']}",
            "type": "comment",
            "actor": {
                "id": r._mapping["author_id"],
                "name": r._mapping["author_name"],
            },
            "timestamp": r._mapping["created_at"].isoformat() if r._mapping["created_at"] else None,
            "details": {
                "content": r._mapping["content"],
                "mentions": list(r._mapping["mentions"] or []),
                "edited": (
                    r._mapping["updated_at"]
                    and r._mapping["created_at"]
                    and r._mapping["updated_at"] > r._mapping["created_at"]
                ),
            },
        }
        for r in comments
    ]

    merged = audit_items + comment_items
    merged.sort(key=lambda x: x["timestamp"] or "", reverse=True)
    return {"items": merged[:limit], "total": len(merged)}
