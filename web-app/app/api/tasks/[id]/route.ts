export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

const WORKFLOW_FIELDS: Array<[string, string]> = [
  ['taskType', 'task_type'],
  ['reminderAt', 'reminder_at'],
  ['isBlocked', 'is_blocked'],
  ['blockedReason', 'blocked_reason'],
  ['isInternal', 'is_internal'],
  ['internalTaskType', 'internal_task_type'],
  ['serviceType', 'service_type'],
  ['requestedBy', 'requested_by'],
  ['category', 'category'],
  ['tags', 'tags'],
  ['clientImpact', 'client_impact'],
  ['estimatedEffort', 'estimated_effort'],
  ['requiresReview', 'requires_review'],
  ['reviewerId', 'reviewer_id'],
  ['reviewerName', 'reviewer_name'],
  ['waitingOn', 'waiting_on'],
  ['waitingSince', 'waiting_since'],
  ['nextStep', 'next_step'],
  ['outcome', 'outcome'],
  ['resolutionLink', 'resolution_link'],
  ['createdById', 'created_by_id'],
  ['createdByName', 'created_by_name'],
  ['modifiedById', 'modified_by_id'],
  ['modifiedByName', 'modified_by_name'],
  ['completedAt', 'completed_at'],
  ['assigneeName', 'assignee_name'],
  ['serviceOrderId', 'service_order_id'],
]

function normalizeTask(t: any) {
  if (!t || typeof t !== 'object') return t
  const out: any = {
    ...t,
    name: t.name || t.title || '',
    title: t.title || t.name || '',
    details: t.details ?? t.description ?? null,
    description: t.description ?? t.details ?? null,
    dueDate: t.dueDate || t.due_date || null,
    assigneeId: t.assigneeId || t.assigned_to_id || null,
    clientId: t.clientId || t.client_id || null,
    clientName: t.clientName || t.client_name || null,
    projectId: t.projectId || t.project_id || null,
    projectName: t.projectName || t.project_name || null,
    serviceOrderName: t.serviceOrderName || t.service_order_name || null,
    parentTaskId: t.parentTaskId || t.parent_task_id || null,
    dependsOnTaskId: t.dependsOnTaskId || t.depends_on_task_id || null,
    isRecurring: t.isRecurring ?? t.is_recurring ?? false,
    recurrencePattern: t.recurrencePattern || t.recurrence_pattern || null,
    createdAt: t.createdAt || t.created_at || null,
    updatedAt: t.updatedAt || t.updated_at || null,
    canEdit: t.canEdit ?? true,
  }
  for (const [camel, snake] of WORKFLOW_FIELDS) {
    out[camel] = (t as any)[camel] ?? (t as any)[snake] ?? null
  }
  return out
}

function camelToSnakePayload(body: any) {
  const payload: Record<string, any> = {
    title: body.name !== undefined || body.title !== undefined
      ? (body.name ?? body.title ?? '').toString().trim() || null
      : undefined,
    description: body.details !== undefined ? body.details : (body.description !== undefined ? body.description : undefined),
    status: body.status,
    priority: body.priority,
    due_date: body.dueDate ?? body.due_date,
    assigned_to_id: body.assigneeId ?? body.assigned_to_id,
    project_id: body.projectId ?? body.project_id,
    parent_task_id: body.parentTaskId ?? body.parent_task_id,
    depends_on_task_id: body.dependsOnTaskId ?? body.depends_on_task_id,
    is_recurring: body.isRecurring ?? body.is_recurring,
    recurrence_pattern: body.recurrencePattern ?? body.recurrence_pattern,
    recurrence_interval: body.recurrenceInterval ?? body.recurrence_interval,
    recurrence_days_of_week: body.recurrenceDaysOfWeek ?? body.recurrence_days_of_week,
    recurrence_day_of_month: body.recurrenceDayOfMonth ?? body.recurrence_day_of_month,
    recurrence_end_date: body.recurrenceEndDate ?? body.recurrence_end_date,
    recurrence_end_after_occurrences: body.recurrenceEndAfterOccurrences ?? body.recurrence_end_after_occurrences,
    next_occurrence_date: body.nextOccurrenceDate ?? body.next_occurrence_date,
  }
  for (const [camel, snake] of WORKFLOW_FIELDS) {
    if (body[camel] !== undefined) payload[snake] = body[camel]
    else if (body[snake] !== undefined) payload[snake] = body[snake]
  }
  for (const k of Object.keys(payload)) {
    if (payload[k] === undefined) delete payload[k]
  }
  return payload
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const data = await serverApi.get(`/tasks/${id}`)
    return NextResponse.json(normalizeTask(data))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const payload = camelToSnakePayload(body)
    const data = await serverApi.patch(`/tasks/${id}`, payload)
    return NextResponse.json(normalizeTask(data))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const payload = camelToSnakePayload(body)
    const data = await serverApi.put(`/tasks/${id}`, payload)
    return NextResponse.json(normalizeTask(data))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    // Backend returns 204 No Content; serverApi resolves to undefined.
    // NextResponse.json(undefined) throws "Value is not JSON serializable",
    // so return an explicit success body or pass-through 204.
    await serverApi.delete(`/tasks/${id}`)
    return NextResponse.json({ deleted: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
