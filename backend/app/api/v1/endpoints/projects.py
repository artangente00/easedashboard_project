from __future__ import annotations

import logging
import math
import uuid as _uuid
from typing import Any, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate
from app.services import audit_service
from app.services import notification_service

logger = logging.getLogger(__name__)

# ── Explicit column list for projects (no SELECT *) ──────────────────────────
_PROJECT_COLS = (
    "id, name, slug, client_id, is_internal, project_type, status, priority, "
    "health_status, due_date, start_date, progress_percent, project_owner_id, "
    "project_owner_name, created_by_id, created_by_name, last_modified_by_id, "
    "last_modified_by_name, member_ids, member_names, linked_service_order_ids, "
    "service_order_id, service_order_type, service_order_name, tags, archived, "
    "risk_level, risk_summary, project_details, project_notes, description, "
    "target_end_date, completed_at, created_at, updated_at, deleted_at, "
    "computed_health, total_estimated_hours, total_actual_hours, "
    "template_id, milestone_count"
)

# ── Global (cross-client) projects router ────────────────────────────────────
global_projects_router = APIRouter(prefix="/projects", tags=["projects"])


@global_projects_router.get("")
async def list_all_projects(
    tab: str = Query("all"),
    user_id: str = Query(None),
    client_id: str = Query(None),
    status_filter: str = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=500),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # app.is_ease_team='true' is set by set_tenant_context_internal for service-key calls.
    # RLS USING clause grants full access when is_ease_team='true' — no BYPASSRLS needed.

    conditions = ["deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if client_id:
        conditions.append("client_id = :client_id")
        params["client_id"] = client_id
    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter
    if search:
        conditions.append("(name ILIKE :search OR description ILIKE :search)")
        params["search"] = f"%{search}%"
    if tab == "my-projects" and user_id:
        conditions.append("(project_owner_id = :uid OR created_by_id = :uid)")
        params["uid"] = user_id
    elif tab == "completed":
        conditions.append("status = 'COMPLETED'")
    elif tab == "my-projects-week" and user_id:
        conditions.append("(project_owner_id = :uid OR created_by_id = :uid)")
        conditions.append("due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'")
        params["uid"] = user_id

    where = " AND ".join(conditions)
    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            "SELECT id, name, slug, client_id, is_internal, project_type, status, priority, "
            "health_status, due_date, start_date, progress_percent, project_owner_id, "
            "project_owner_name, created_by_id, service_order_name, tags, archived, "
            "created_at, updated_at, computed_health "
            f"FROM projects WHERE {where} ORDER BY updated_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    projects = [dict(r._mapping) for r in rows]

    # Attach task counts
    if projects:
        ids = [str(p["id"]) for p in projects]
        placeholders = ",".join(f":id{i}" for i in range(len(ids)))
        id_params = {f"id{i}": ids[i] for i in range(len(ids))}
        counts = await db.execute(
            text(
                "SELECT project_id, "
                "COUNT(*) FILTER (WHERE status NOT IN ('completed','cancelled')) AS open_count, "
                "COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status NOT IN ('completed','cancelled')) AS overdue_count "
                f"FROM tasks WHERE project_id IN ({placeholders}) AND deleted_at IS NULL GROUP BY project_id"
            ),
            id_params,
        )
        count_map = {
            str(r.project_id): {"open": r.open_count, "overdue": r.overdue_count}
            for r in counts
        }
        for p in projects:
            p["task_counts"] = count_map.get(str(p["id"]), {"open": 0, "overdue": 0})

    return projects


@global_projects_router.get("/stats")
async def get_global_project_stats(
    user_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    row = await db.execute(text("""
        SELECT
            COUNT(*) FILTER (WHERE status IN ('IN_PROGRESS','NOT_STARTED') AND deleted_at IS NULL) AS in_progress,
            COUNT(*) FILTER (WHERE health_status = 'OFF_TRACK' AND deleted_at IS NULL) AS off_track,
            COUNT(*) FILTER (WHERE due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days' AND deleted_at IS NULL) AS due_this_week,
            COALESCE(ROUND(AVG(progress_percent) FILTER (WHERE deleted_at IS NULL)), 0) AS avg_completion
        FROM projects
    """))
    r = row.first()
    return {
        "inProgress": r.in_progress,
        "offTrack": r.off_track,
        "dueThisWeek": r.due_this_week,
        "avgCompletion": int(r.avg_completion),
    }


# ── Client-scoped projects router ─────────────────────────────────────────────
router = APIRouter(prefix="/clients/{client_id}/projects", tags=["projects"])


@router.get("", response_model=PaginatedResponse[ProjectResponse])
async def list_projects(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM projects WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {_PROJECT_COLS} "
            f"FROM projects WHERE {where} "
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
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


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    client_id: UUID,
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            f"SELECT {_PROJECT_COLS} "
            "FROM projects "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(project_id), "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return dict(row._mapping)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    client_id: UUID,
    data: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    values["client_id"] = str(client_id)

    # Convert date objects to strings for SQL
    for key in ("start_date", "target_end_date"):
        if key in values and values[key]:
            values[key] = str(values[key])

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO projects (id, {columns}, created_at, updated_at) "
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) "
            f"RETURNING {_PROJECT_COLS}"
        ),
        values,
    )
    row = result.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="project",
        entity_id=row._mapping["id"],
        user_id=UUID(current_user.sub),
    )
    return dict(row._mapping)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    client_id: UUID,
    project_id: UUID,
    data: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_project(client_id, project_id, db, current_user)

    for key in ("start_date", "target_end_date"):
        if key in values and values[key]:
            values[key] = str(values[key])

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(project_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE projects SET {set_clause}, updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            f"RETURNING {_PROJECT_COLS}"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="project",
        entity_id=project_id,
        user_id=UUID(current_user.sub),
    )
    return dict(row._mapping)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    client_id: UUID,
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "UPDATE projects SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(project_id), "client_id": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="project",
        entity_id=project_id,
        user_id=UUID(current_user.sub),
    )


# ═══════════════════════════════════════════════════════════════════════════════
# PROJECT ACTIVITIES (comments + decisions + events)
# ═══════════════════════════════════════════════════════════════════════════════


class ActivityCreate(BaseModel):
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    type: str
    summary: str
    details: Optional[str] = None
    mentions: Optional[List[str]] = None


def _activity_row_to_dict(row: Any) -> dict:
    """Normalise an activity row to the camelCase shape the frontend expects."""
    m = dict(row._mapping)
    return {
        "id": m["id"],
        "projectId": m["project_id"],
        "actorId": m["actor_id"],
        "actorName": m["actor_name"],
        "type": m["type"],
        "summary": m["summary"],
        "details": m["details"],
        "mentions": m.get("mentions") or [],
        "createdAt": m["created_at"].isoformat() if m.get("created_at") else None,
    }


@global_projects_router.get("/{project_id}/activities")
async def list_project_activities(
    project_id: UUID,
    type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List activities (comments, decisions, events) for a project."""
    conditions = ['"projectId" = :project_id']
    params: dict = {"project_id": str(project_id)}
    if type:
        conditions.append("type = :type")
        params["type"] = type
    where = " AND ".join(conditions)
    result = await db.execute(
        text(f"""
            SELECT id, "projectId" AS project_id, "actorId" AS actor_id,
                   "actorName" AS actor_name, type, summary, details, mentions,
                   "createdAt" AS created_at
            FROM "ProjectActivity"
            WHERE {where}
            ORDER BY "createdAt" DESC
        """),
        params,
    )
    return [_activity_row_to_dict(r) for r in result.fetchall()]


@global_projects_router.post("/{project_id}/activities", status_code=status.HTTP_201_CREATED)
async def create_project_activity(
    project_id: UUID,
    data: ActivityCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create an activity entry on a project. COMMENT types fire notifications."""
    activity_id = str(_uuid.uuid4())
    actor_id = data.actor_id or current_user.sub
    actor_name = data.actor_name or "System"
    mentions = data.mentions or []

    result = await db.execute(
        text("""
            INSERT INTO "ProjectActivity"
                (id, "projectId", "actorId", "actorName", type, summary, details, mentions)
            VALUES
                (:id, :project_id, :actor_id, :actor_name, :type, :summary, :details, :mentions)
            RETURNING id, "projectId" AS project_id, "actorId" AS actor_id,
                      "actorName" AS actor_name, type, summary, details, mentions,
                      "createdAt" AS created_at
        """),
        {
            "id": activity_id,
            "project_id": str(project_id),
            "actor_id": actor_id,
            "actor_name": actor_name,
            "type": data.type,
            "summary": data.summary,
            "details": data.details,
            "mentions": mentions,
        },
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to insert activity")

    # Notify on COMMENT activities
    if data.type == "COMMENT":
        try:
            project_row = await db.execute(
                text("""
                    SELECT name, "projectOwnerId" AS owner_id,
                           "memberIds" AS member_ids, "clientName" AS client_name
                    FROM "Project" WHERE id = :id
                """),
                {"id": str(project_id)},
            )
            p = project_row.mappings().first()
            if p:
                await notification_service.notify_project_comment(
                    db,
                    project_id=str(project_id),
                    project_name=p.get("name") or "Project",
                    comment_body=(data.details or data.summary or ""),
                    author_id=actor_id,
                    author_name=actor_name,
                    owner_id=str(p["owner_id"]) if p.get("owner_id") else None,
                    member_ids=list(p.get("member_ids") or []),
                    mentions=mentions,
                    client_name=p.get("client_name"),
                )
        except Exception:
            logger.warning(
                "notify_project_comment failed for project %s", project_id, exc_info=True
            )

    return _activity_row_to_dict(row)
