"""Tasks v2 — Extended endpoints for Projects & Tasks v2.

Covers:
  - Task checklist items (CRUD)
  - Task watchers (CRUD)
  - Task comments (CRUD, soft-delete)
  - Project milestones (CRUD)
  - Project templates (list, get, apply)
  - Bulk task operations
  - Saved views
  - Automation rules
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import notification_service

import logging
logger = logging.getLogger(__name__)

router = APIRouter(tags=["tasks-v2"])


# ═══════════════════════════════════════════════════════════════════════════════
# PYDANTIC BODIES
# ═══════════════════════════════════════════════════════════════════════════════

class ChecklistItemCreate(BaseModel):
    title: str
    sort_order: int = 0


class ChecklistItemUpdate(BaseModel):
    title: Optional[str] = None
    completed: Optional[bool] = None
    sort_order: Optional[int] = None
    completed_by_name: Optional[str] = None


class WatcherAdd(BaseModel):
    user_id: str
    user_name: Optional[str] = None


class CommentCreate(BaseModel):
    author_id: str
    author_name: Optional[str] = None
    content: str
    mentions: List[str] = []


class CommentUpdate(BaseModel):
    content: str
    mentions: Optional[List[str]] = None


class MilestoneCreate(BaseModel):
    title: str
    target_date: date
    description: Optional[str] = None
    sort_order: int = 0
    client_id: Optional[UUID] = None


class MilestoneUpdate(BaseModel):
    title: Optional[str] = None
    target_date: Optional[date] = None
    description: Optional[str] = None
    sort_order: Optional[int] = None
    achieved_at: Optional[str] = None


class TemplateApply(BaseModel):
    client_id: UUID
    project_name: str
    start_date: date


class BulkTaskAction(BaseModel):
    task_ids: List[str]
    action: str  # assign | status | priority | due_date
    value: str


class SavedViewCreate(BaseModel):
    name: str
    view_type: str
    filters: dict = {}
    sort_config: dict = {}
    is_default: bool = False


class AutomationRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    trigger_event: str
    trigger_conditions: dict = {}
    action_type: str
    action_params: dict = {}
    is_active: bool = True


class AutomationRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    trigger_event: Optional[str] = None
    trigger_conditions: Optional[dict] = None
    action_type: Optional[str] = None
    action_params: Optional[dict] = None
    is_active: Optional[bool] = None


# ═══════════════════════════════════════════════════════════════════════════════
# CHECKLIST ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/tasks/{task_id}/checklist")
async def list_checklist_items(
    task_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    params = {"task_id": str(task_id)}
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM task_checklist_items WHERE task_id = :task_id"),
        params,
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, task_id, title, completed, completed_at, completed_by_name, "
            "sort_order, created_at "
            "FROM task_checklist_items WHERE task_id = :task_id "
            "ORDER BY sort_order ASC, created_at ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/tasks/{task_id}/checklist", status_code=status.HTTP_201_CREATED)
async def add_checklist_item(
    task_id: UUID,
    data: ChecklistItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "INSERT INTO task_checklist_items (task_id, title, sort_order, created_at) "
            "VALUES (:task_id, :title, :sort_order, now()) "
            "RETURNING id, task_id, title, completed, completed_at, completed_by_name, sort_order, created_at"
        ),
        {"task_id": str(task_id), "title": data.title, "sort_order": data.sort_order},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create checklist item")
    return dict(row._mapping)


@router.patch("/tasks/{task_id}/checklist/{item_id}")
async def update_checklist_item(
    task_id: UUID,
    item_id: UUID,
    data: ChecklistItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Auto-set completed_at when marking complete
    if values.get("completed") is True:
        values["completed_at"] = "now()"
    elif values.get("completed") is False:
        values["completed_at"] = None

    # Build SET clause — handle now() literal separately
    set_parts = []
    params: dict[str, Any] = {"item_id": str(item_id), "task_id": str(task_id)}
    for k, v in values.items():
        if k == "completed_at" and v == "now()":
            set_parts.append(f"{k} = now()")
        else:
            set_parts.append(f"{k} = :{k}")
            params[k] = v

    set_clause = ", ".join(set_parts)

    result = await db.execute(
        text(
            f"UPDATE task_checklist_items SET {set_clause} "
            "WHERE id = :item_id AND task_id = :task_id "
            "RETURNING id, task_id, title, completed, completed_at, completed_by_name, sort_order, created_at"
        ),
        params,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return dict(row._mapping)


@router.delete("/tasks/{task_id}/checklist/{item_id}", status_code=status.HTTP_200_OK)
async def delete_checklist_item(
    task_id: UUID,
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "DELETE FROM task_checklist_items WHERE id = :item_id AND task_id = :task_id"
        ),
        {"item_id": str(item_id), "task_id": str(task_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return {"deleted": True}


# ═══════════════════════════════════════════════════════════════════════════════
# WATCHERS ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/tasks/{task_id}/watchers")
async def list_watchers(
    task_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    params = {"task_id": str(task_id)}
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM task_watchers WHERE task_id = :task_id"),
        params,
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT task_id, user_id, user_name, added_at "
            "FROM task_watchers WHERE task_id = :task_id "
            "ORDER BY added_at ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/tasks/{task_id}/watchers", status_code=status.HTTP_201_CREATED)
async def add_watcher(
    task_id: UUID,
    data: WatcherAdd,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "INSERT INTO task_watchers (task_id, user_id, user_name, added_at) "
            "VALUES (:task_id, :user_id, :user_name, now()) "
            "ON CONFLICT (task_id, user_id) DO UPDATE SET user_name = EXCLUDED.user_name "
            "RETURNING task_id, user_id, user_name, added_at"
        ),
        {"task_id": str(task_id), "user_id": data.user_id, "user_name": data.user_name},
    )
    row = result.first()
    return dict(row._mapping)


@router.delete("/tasks/{task_id}/watchers/{user_id}", status_code=status.HTTP_200_OK)
async def remove_watcher(
    task_id: UUID,
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "DELETE FROM task_watchers WHERE task_id = :task_id AND user_id = :user_id"
        ),
        {"task_id": str(task_id), "user_id": user_id},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Watcher not found")
    return {"removed": True}


# ═══════════════════════════════════════════════════════════════════════════════
# COMMENTS ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/tasks/{task_id}/comments")
async def list_comments(
    task_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    params = {"task_id": str(task_id)}
    count_result = await db.execute(
        text(
            "SELECT COUNT(*) FROM task_comments "
            "WHERE task_id = :task_id AND deleted_at IS NULL"
        ),
        params,
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, task_id, author_id, author_name, content, mentions, "
            "created_at, updated_at "
            "FROM task_comments "
            "WHERE task_id = :task_id AND deleted_at IS NULL "
            "ORDER BY created_at ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/tasks/{task_id}/comments", status_code=status.HTTP_201_CREATED)
async def create_comment(
    task_id: UUID,
    data: CommentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "INSERT INTO task_comments "
            "(task_id, author_id, author_name, content, mentions, created_at, updated_at) "
            "VALUES (:task_id, :author_id, :author_name, :content, :mentions, now(), now()) "
            "RETURNING id, task_id, author_id, author_name, content, mentions, created_at, updated_at"
        ),
        {
            "task_id": str(task_id),
            "author_id": data.author_id,
            "author_name": data.author_name,
            "content": data.content,
            "mentions": data.mentions,
        },
    )
    row = result.first()
    comment_row = dict(row._mapping)

    try:
        task_row = await db.execute(
            text("SELECT title, assigned_to_id FROM tasks WHERE id = :id AND deleted_at IS NULL"),
            {"id": str(task_id)},
        )
        t = task_row.mappings().first()
        if t:
            await notification_service.notify_task_comment(
                db,
                task_id=str(task_id),
                task_title=t.get("title") or "Task",
                comment_content=data.content,
                author_id=data.author_id,
                author_name=data.author_name,
                mentions=data.mentions or [],
                task_assignee_id=str(t["assigned_to_id"]) if t["assigned_to_id"] else None,
            )
    except Exception:
        logger.warning("notify_task_comment failed for task %s", task_id, exc_info=True)

    return comment_row


@router.patch("/tasks/{task_id}/comments/{comment_id}")
async def update_comment(
    task_id: UUID,
    comment_id: UUID,
    data: CommentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Update own comment. Only the author (as identified by JWT) may edit."""
    params: dict = {
        "content": data.content,
        "comment_id": str(comment_id),
        "task_id": str(task_id),
        "actor_id": current_user.sub,
    }
    if data.mentions is not None:
        params["mentions"] = data.mentions
        set_clause = "content = :content, mentions = :mentions, updated_at = now()"
    else:
        set_clause = "content = :content, updated_at = now()"

    result = await db.execute(
        text(
            f"UPDATE task_comments SET {set_clause} "
            "WHERE id = :comment_id AND task_id = :task_id "
            "  AND author_id = :actor_id AND deleted_at IS NULL "
            "RETURNING id, task_id, author_id, author_name, content, mentions, created_at, updated_at"
        ),
        params,
    )
    row = result.first()
    if not row:
        raise HTTPException(
            status_code=404,
            detail="Comment not found or you are not the author",
        )
    return dict(row._mapping)


@router.delete("/tasks/{task_id}/comments/{comment_id}", status_code=status.HTTP_200_OK)
async def delete_comment(
    task_id: UUID,
    comment_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Soft-delete a comment. The author can always delete their own.
    Super-admins can delete any comment (moderation / cleanup of orphaned
    test data / former-employee posts). Edits remain author-only — we
    don't want admins rewriting words attributed to someone else.
    """
    is_admin = bool(getattr(current_user, "is_super_admin", False))
    if is_admin:
        result = await db.execute(
            text(
                "UPDATE task_comments SET deleted_at = now() "
                "WHERE id = :comment_id AND task_id = :task_id "
                "  AND deleted_at IS NULL"
            ),
            {"comment_id": str(comment_id), "task_id": str(task_id)},
        )
    else:
        result = await db.execute(
            text(
                "UPDATE task_comments SET deleted_at = now() "
                "WHERE id = :comment_id AND task_id = :task_id "
                "  AND author_id = :actor_id AND deleted_at IS NULL"
            ),
            {
                "comment_id": str(comment_id),
                "task_id": str(task_id),
                "actor_id": current_user.sub,
            },
        )
    if result.rowcount == 0:
        raise HTTPException(
            status_code=404,
            detail="Comment not found"
            + ("" if is_admin else " or you are not the author"),
        )
    return {"deleted": True}


# ═══════════════════════════════════════════════════════════════════════════════
# ATTACHMENTS ENDPOINTS (migration 119)
# ═══════════════════════════════════════════════════════════════════════════════

class AttachmentCreate(BaseModel):
    file_name: str
    file_url: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    uploaded_by_id: Optional[str] = None
    uploaded_by_name: Optional[str] = None


@router.get("/tasks/{task_id}/attachments")
async def list_attachments(
    task_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    params = {"task_id": str(task_id)}
    count_result = await db.execute(
        text(
            "SELECT COUNT(*) FROM task_attachments "
            "WHERE task_id = :task_id AND deleted_at IS NULL"
        ),
        params,
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, task_id, file_name, file_url, file_size, mime_type, "
            "       uploaded_by_id, uploaded_by_name, created_at "
            "  FROM task_attachments "
            " WHERE task_id = :task_id AND deleted_at IS NULL "
            " ORDER BY created_at DESC "
            " LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/tasks/{task_id}/attachments", status_code=status.HTTP_201_CREATED)
async def create_attachment(
    task_id: UUID,
    data: AttachmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Verify the task exists (not soft-deleted)
    exists = await db.execute(
        text("SELECT 1 FROM tasks WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(task_id)},
    )
    if not exists.first():
        raise HTTPException(status_code=404, detail="Task not found")

    result = await db.execute(
        text(
            "INSERT INTO task_attachments "
            "  (task_id, file_name, file_url, file_size, mime_type, "
            "   uploaded_by_id, uploaded_by_name, created_at) "
            "VALUES (:task_id, :file_name, :file_url, :file_size, :mime_type, "
            "        :uploaded_by_id, :uploaded_by_name, now()) "
            "RETURNING id, task_id, file_name, file_url, file_size, mime_type, "
            "          uploaded_by_id, uploaded_by_name, created_at"
        ),
        {
            "task_id": str(task_id),
            "file_name": data.file_name,
            "file_url": data.file_url,
            "file_size": data.file_size,
            "mime_type": data.mime_type,
            "uploaded_by_id": data.uploaded_by_id,
            "uploaded_by_name": data.uploaded_by_name or current_user.email or None,
        },
    )
    row = result.first()
    await db.commit()
    return dict(row._mapping)


@router.delete("/tasks/{task_id}/attachments/{attachment_id}", status_code=status.HTTP_200_OK)
async def delete_attachment(
    task_id: UUID,
    attachment_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "UPDATE task_attachments SET deleted_at = now() "
            "WHERE id = :id AND task_id = :task_id AND deleted_at IS NULL"
        ),
        {"id": str(attachment_id), "task_id": str(task_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Attachment not found")
    await db.commit()
    return {"deleted": True}


# ═══════════════════════════════════════════════════════════════════════════════
# MILESTONES ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/projects/{project_id}/milestones")
async def list_milestones(
    project_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    params = {"project_id": str(project_id)}
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM project_milestones WHERE project_id = :project_id"),
        params,
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, project_id, client_id, title, target_date, achieved_at, "
            "description, sort_order, created_at, updated_at "
            "FROM project_milestones WHERE project_id = :project_id "
            "ORDER BY sort_order ASC, target_date ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/projects/{project_id}/milestones", status_code=status.HTTP_201_CREATED)
async def create_milestone(
    project_id: UUID,
    data: MilestoneCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(
        text(
            "INSERT INTO project_milestones "
            "(project_id, client_id, title, target_date, description, sort_order, created_at, updated_at) "
            "VALUES (:project_id, :client_id, :title, :target_date, :description, :sort_order, now(), now()) "
            "RETURNING id, project_id, client_id, title, target_date, achieved_at, "
            "description, sort_order, created_at, updated_at"
        ),
        {
            "project_id": str(project_id),
            "client_id": str(data.client_id) if data.client_id else None,
            "title": data.title,
            "target_date": str(data.target_date),
            "description": data.description,
            "sort_order": data.sort_order,
        },
    )
    row = result.first()
    return dict(row._mapping)


@router.patch("/projects/{project_id}/milestones/{milestone_id}")
async def update_milestone(
    project_id: UUID,
    milestone_id: UUID,
    data: MilestoneUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "target_date" in values and values["target_date"]:
        values["target_date"] = str(values["target_date"])

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["milestone_id"] = str(milestone_id)
    values["project_id"] = str(project_id)

    result = await db.execute(
        text(
            f"UPDATE project_milestones SET {set_clause}, updated_at = now() "
            "WHERE id = :milestone_id AND project_id = :project_id "
            "RETURNING id, project_id, client_id, title, target_date, achieved_at, "
            "description, sort_order, created_at, updated_at"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return dict(row._mapping)


@router.delete("/projects/{project_id}/milestones/{milestone_id}", status_code=status.HTTP_200_OK)
async def delete_milestone(
    project_id: UUID,
    milestone_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete project milestones")
    result = await db.execute(
        text(
            "DELETE FROM project_milestones "
            "WHERE id = :milestone_id AND project_id = :project_id"
        ),
        {"milestone_id": str(milestone_id), "project_id": str(project_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return {"deleted": True}


# ═══════════════════════════════════════════════════════════════════════════════
# TEMPLATES ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/project-templates")
async def list_templates(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM project_templates"),
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, name, description, project_type, category, estimated_days, "
            "is_system, created_by_id, created_at, updated_at "
            "FROM project_templates ORDER BY is_system DESC, category ASC, name ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.get("/project-templates/{template_id}")
async def get_template(
    template_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    tmpl_result = await db.execute(
        text(
            "SELECT id, name, description, project_type, category, estimated_days, "
            "is_system, created_by_id, created_at, updated_at "
            "FROM project_templates WHERE id = :id"
        ),
        {"id": str(template_id)},
    )
    tmpl = tmpl_result.first()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    tasks_result = await db.execute(
        text(
            "SELECT id, template_id, title, description, category, priority, "
            "sort_order, day_offset, estimated_hours, depends_on_index, "
            "waiting_on, is_client_visible, checklist_items "
            "FROM template_tasks WHERE template_id = :tid ORDER BY sort_order ASC"
        ),
        {"tid": str(template_id)},
    )
    template_data = dict(tmpl._mapping)
    template_data["tasks"] = [dict(r._mapping) for r in tasks_result]
    return template_data


@router.post("/project-templates/{template_id}/apply", status_code=status.HTTP_201_CREATED)
async def apply_template(
    template_id: UUID,
    data: TemplateApply,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create a new project and tasks from a template."""
    # Fetch the template
    tmpl_result = await db.execute(
        text(
            "SELECT id, name, category, estimated_days "
            "FROM project_templates WHERE id = :id"
        ),
        {"id": str(template_id)},
    )
    tmpl = tmpl_result.first()
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    # Create the project
    due_date = data.start_date + timedelta(days=tmpl.estimated_days or 30)
    proj_result = await db.execute(
        text(
            "INSERT INTO projects "
            "(id, name, client_id, project_type, status, start_date, due_date, "
            "template_id, created_at, updated_at) "
            "VALUES (gen_random_uuid(), :name, :client_id, :project_type, 'NOT_STARTED', "
            ":start_date, :due_date, :template_id, now(), now()) "
            "RETURNING id, name, client_id, project_type, status, start_date, due_date, "
            "template_id, created_at, updated_at"
        ),
        {
            "name": data.project_name,
            "client_id": str(data.client_id),
            "project_type": tmpl.category,
            "start_date": str(data.start_date),
            "due_date": str(due_date),
            "template_id": str(template_id),
        },
    )
    project = proj_result.first()
    if not project:
        raise HTTPException(status_code=500, detail="Failed to create project")

    project_id = str(project._mapping["id"])

    # Fetch template tasks
    tasks_result = await db.execute(
        text(
            "SELECT title, description, priority, sort_order, day_offset, "
            "estimated_hours, waiting_on, is_client_visible "
            "FROM template_tasks WHERE template_id = :tid ORDER BY sort_order ASC"
        ),
        {"tid": str(template_id)},
    )
    template_tasks = tasks_result.fetchall()

    # Insert project tasks
    for tt in template_tasks:
        task_due = data.start_date + timedelta(days=tt.day_offset or 0)
        await db.execute(
            text(
                "INSERT INTO tasks "
                "(id, client_id, project_id, title, description, status, priority, "
                "due_date, waiting_on, is_client_visible, estimated_hours, "
                "sort_order, created_at, updated_at) "
                "VALUES (gen_random_uuid(), :client_id, :project_id, :title, :description, "
                "'NOT_STARTED', :priority, :due_date, :waiting_on, :is_client_visible, "
                ":estimated_hours, :sort_order, now(), now())"
            ),
            {
                "client_id": str(data.client_id),
                "project_id": project_id,
                "title": tt.title,
                "description": tt.description,
                "priority": tt.priority or "MEDIUM",
                "due_date": str(task_due),
                "waiting_on": tt.waiting_on or "EASE",
                "is_client_visible": tt.is_client_visible or False,
                "estimated_hours": tt.estimated_hours,
                "sort_order": tt.sort_order or 0,
            },
        )

    return dict(project._mapping)


# ═══════════════════════════════════════════════════════════════════════════════
# BULK TASK OPERATIONS
# ═══════════════════════════════════════════════════════════════════════════════

_BULK_ALLOWED_ACTIONS = {"assign", "status", "priority", "due_date"}
_BULK_COLUMN_MAP = {
    "assign": "assigned_to_id",
    "status": "status",
    "priority": "priority",
    "due_date": "due_date",
}


@router.post("/tasks/bulk")
async def bulk_task_action(
    data: BulkTaskAction,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    if not data.task_ids:
        return {"updated": 0}
    if data.action not in _BULK_ALLOWED_ACTIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid action '{data.action}'. Allowed: {sorted(_BULK_ALLOWED_ACTIONS)}",
        )

    column = _BULK_COLUMN_MAP[data.action]
    placeholders = ",".join(f":tid{i}" for i in range(len(data.task_ids)))
    params: dict[str, Any] = {f"tid{i}": data.task_ids[i] for i in range(len(data.task_ids))}
    params["val"] = data.value

    result = await db.execute(
        text(
            f"UPDATE tasks SET {column} = :val, updated_at = now() "
            f"WHERE id IN ({placeholders}) AND deleted_at IS NULL"
        ),
        params,
    )
    return {"updated": result.rowcount}


# ═══════════════════════════════════════════════════════════════════════════════
# SAVED VIEWS ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/saved-views")
async def list_saved_views(
    view_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    user_id = x_user_id or getattr(current_user, "sub", None)
    if not user_id:
        raise HTTPException(status_code=400, detail="User ID required (X-User-Id header or auth context)")

    conditions = ["user_id = :user_id"]
    params: dict[str, Any] = {"user_id": user_id}

    if view_type:
        conditions.append("view_type = :view_type")
        params["view_type"] = view_type

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM saved_views WHERE {where}"),
        params,
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, user_id, name, view_type, filters, sort_config, is_default, created_at "
            f"FROM saved_views WHERE {where} ORDER BY is_default DESC, name ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/saved-views", status_code=status.HTTP_201_CREATED)
async def create_saved_view(
    data: SavedViewCreate,
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    user_id = x_user_id or getattr(current_user, "sub", None)
    if not user_id:
        raise HTTPException(status_code=400, detail="User ID required")

    result = await db.execute(
        text(
            "INSERT INTO saved_views (user_id, name, view_type, filters, sort_config, is_default, created_at) "
            "VALUES (:user_id, :name, :view_type, :filters::jsonb, :sort_config::jsonb, :is_default, now()) "
            "RETURNING id, user_id, name, view_type, filters, sort_config, is_default, created_at"
        ),
        {
            "user_id": user_id,
            "name": data.name,
            "view_type": data.view_type,
            "filters": str(data.filters).replace("'", '"'),
            "sort_config": str(data.sort_config).replace("'", '"'),
            "is_default": data.is_default,
        },
    )
    row = result.first()
    return dict(row._mapping)


@router.delete("/saved-views/{view_id}", status_code=status.HTTP_200_OK)
async def delete_saved_view(
    view_id: UUID,
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    user_id = x_user_id or getattr(current_user, "sub", None)
    params: dict[str, Any] = {"view_id": str(view_id)}
    condition = "id = :view_id"
    if user_id:
        condition += " AND user_id = :user_id"
        params["user_id"] = user_id

    result = await db.execute(
        text(f"DELETE FROM saved_views WHERE {condition}"),
        params,
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="View not found")
    return {"deleted": True}


# ═══════════════════════════════════════════════════════════════════════════════
# AUTOMATION RULES ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/automation-rules")
async def list_automation_rules(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(
        text("SELECT COUNT(*) FROM automation_rules"),
    )
    total = count_result.scalar() or 0

    rows = await db.execute(
        text(
            "SELECT id, name, description, trigger_event, trigger_conditions, "
            "action_type, action_params, is_active, run_count, last_run_at, "
            "created_by_id, created_at, updated_at "
            "FROM automation_rules ORDER BY is_active DESC, name ASC "
            "LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    return paginated_response([dict(r._mapping) for r in rows], total, page, per_page)


@router.post("/automation-rules", status_code=status.HTTP_201_CREATED)
async def create_automation_rule(
    data: AutomationRuleCreate,
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    user_id = x_user_id or getattr(current_user, "sub", None)

    result = await db.execute(
        text(
            "INSERT INTO automation_rules "
            "(name, description, trigger_event, trigger_conditions, action_type, action_params, "
            "is_active, created_by_id, created_at, updated_at) "
            "VALUES (:name, :description, :trigger_event, :trigger_conditions::jsonb, "
            ":action_type, :action_params::jsonb, :is_active, :created_by_id, now(), now()) "
            "RETURNING id, name, description, trigger_event, trigger_conditions, "
            "action_type, action_params, is_active, run_count, last_run_at, "
            "created_by_id, created_at, updated_at"
        ),
        {
            "name": data.name,
            "description": data.description,
            "trigger_event": data.trigger_event,
            "trigger_conditions": str(data.trigger_conditions).replace("'", '"'),
            "action_type": data.action_type,
            "action_params": str(data.action_params).replace("'", '"'),
            "is_active": data.is_active,
            "created_by_id": user_id,
        },
    )
    row = result.first()
    return dict(row._mapping)


@router.patch("/automation-rules/{rule_id}")
async def update_automation_rule(
    rule_id: UUID,
    data: AutomationRuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_parts = []
    params: dict[str, Any] = {"rule_id": str(rule_id)}
    for k, v in values.items():
        if k in ("trigger_conditions", "action_params"):
            set_parts.append(f"{k} = :{k}::jsonb")
            params[k] = str(v).replace("'", '"')
        else:
            set_parts.append(f"{k} = :{k}")
            params[k] = v

    set_clause = ", ".join(set_parts)

    result = await db.execute(
        text(
            f"UPDATE automation_rules SET {set_clause}, updated_at = now() "
            "WHERE id = :rule_id "
            "RETURNING id, name, description, trigger_event, trigger_conditions, "
            "action_type, action_params, is_active, run_count, last_run_at, "
            "created_by_id, created_at, updated_at"
        ),
        params,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Automation rule not found")
    return dict(row._mapping)


@router.delete("/automation-rules/{rule_id}", status_code=status.HTTP_200_OK)
async def delete_automation_rule(
    rule_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete automation rules")
    result = await db.execute(
        text("DELETE FROM automation_rules WHERE id = :rule_id"),
        {"rule_id": str(rule_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Automation rule not found")
    return {"deleted": True}
