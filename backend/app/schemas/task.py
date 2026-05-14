from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


# ── Workflow / metadata fields added in migration 118 ────────────────────
# Mixin so we can compose into Create/Update/Response without duplication.
class _TaskWorkflowFields(BaseModel):
    task_type: Optional[str] = None
    reminder_at: Optional[datetime] = None
    is_blocked: Optional[bool] = None
    blocked_reason: Optional[str] = None
    is_internal: Optional[bool] = None
    internal_task_type: Optional[str] = None
    service_type: Optional[str] = None
    requested_by: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    client_impact: Optional[str] = None
    estimated_effort: Optional[str] = None
    requires_review: Optional[bool] = None
    reviewer_id: Optional[UUID] = None
    reviewer_name: Optional[str] = None
    waiting_since: Optional[date] = None
    next_step: Optional[str] = None
    outcome: Optional[str] = None
    resolution_link: Optional[str] = None
    created_by_id: Optional[UUID] = None
    created_by_name: Optional[str] = None
    modified_by_id: Optional[UUID] = None
    modified_by_name: Optional[str] = None
    completed_at: Optional[datetime] = None
    assignee_name: Optional[str] = None
    # `waiting_on` already existed pre-migration; declare so updates pass through.
    waiting_on: Optional[str] = None


class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: Optional[str] = "pending"
    priority: Optional[str] = "medium"
    due_date: Optional[date] = None
    assigned_to_id: Optional[UUID] = None


class TaskCreate(TaskBase, _TaskWorkflowFields):
    client_id: UUID
    project_id: Optional[UUID] = None
    service_order_id: Optional[UUID] = None
    parent_task_id: Optional[UUID] = None
    depends_on_task_id: Optional[UUID] = None
    # Recurrence fields
    is_recurring: Optional[bool] = None
    recurrence_pattern: Optional[str] = None
    recurrence_interval: Optional[int] = None
    recurrence_days_of_week: Optional[List[str]] = None
    recurrence_day_of_month: Optional[int] = None
    recurrence_end_date: Optional[date] = None
    recurrence_end_after_occurrences: Optional[int] = None
    next_occurrence_date: Optional[date] = None


class TaskUpdate(_TaskWorkflowFields):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[date] = None
    assigned_to_id: Optional[UUID] = None
    project_id: Optional[UUID] = None
    service_order_id: Optional[UUID] = None
    parent_task_id: Optional[UUID] = None
    depends_on_task_id: Optional[UUID] = None
    # Recurrence fields
    is_recurring: Optional[bool] = None
    recurrence_pattern: Optional[str] = None
    recurrence_interval: Optional[int] = None
    recurrence_days_of_week: Optional[List[str]] = None
    recurrence_day_of_month: Optional[int] = None
    recurrence_end_date: Optional[date] = None
    recurrence_end_after_occurrences: Optional[int] = None
    next_occurrence_date: Optional[date] = None


class TaskResponse(TaskBase, _TaskWorkflowFields):
    id: UUID
    client_id: UUID
    project_id: Optional[UUID] = None
    service_order_id: Optional[UUID] = None
    parent_task_id: Optional[UUID] = None
    depends_on_task_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime
    # Recurrence fields
    is_recurring: Optional[bool] = None
    recurrence_pattern: Optional[str] = None
    recurrence_interval: Optional[int] = None
    recurrence_days_of_week: Optional[List[str]] = None
    recurrence_day_of_month: Optional[int] = None
    recurrence_end_date: Optional[date] = None
    recurrence_end_after_occurrences: Optional[int] = None
    recurrence_parent_id: Optional[UUID] = None
    recurrence_instance_date: Optional[date] = None
    next_occurrence_date: Optional[date] = None

    model_config = ConfigDict(from_attributes=True)
