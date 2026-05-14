export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// ── Workflow / metadata fields persisted via migration 118 ───────────
// Source of truth for camelCase ↔ snake_case mapping in both directions.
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

// camelCase view of any task row from the backend.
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
    parentTaskId: t.parentTaskId || t.parent_task_id || null,
    dependsOnTaskId: t.dependsOnTaskId || t.depends_on_task_id || null,
    isRecurring: t.isRecurring ?? t.is_recurring ?? false,
    recurrencePattern: t.recurrencePattern || t.recurrence_pattern || null,
    recurrenceDaysOfWeek: Array.isArray(t.recurrenceDaysOfWeek) ? t.recurrenceDaysOfWeek :
      Array.isArray(t.recurrence_days_of_week) ? t.recurrence_days_of_week : [],
    nextOccurrenceDate: t.nextOccurrenceDate || t.next_occurrence_date || null,
    createdAt: t.createdAt || t.created_at || null,
    updatedAt: t.updatedAt || t.updated_at || null,
    canEdit: t.canEdit ?? true,
    isClientVisible: t.isClientVisible ?? t.is_client_visible ?? false,
    estimatedHours: t.estimatedHours ?? t.estimated_hours ?? null,
    actualHours: t.actualHours ?? t.actual_hours ?? null,
  }
  for (const [camel, snake] of WORKFLOW_FIELDS) {
    out[camel] = (t as any)[camel] ?? (t as any)[snake] ?? null
  }
  return out
}

// camelCase POST/PATCH body → snake_case payload for FastAPI.
function camelToSnakePayload(body: any) {
  const payload: Record<string, any> = {
    title: (body.name ?? body.title ?? '').trim() || null,
    description: body.details ?? body.description ?? null,
    status: body.status ?? null,
    priority: body.priority ?? null,
    due_date: body.dueDate ?? body.due_date ?? null,
    assigned_to_id: body.assigneeId ?? body.assigned_to_id ?? null,
    project_id: body.projectId ?? body.project_id ?? null,
    parent_task_id: body.parentTaskId ?? body.parent_task_id ?? null,
    depends_on_task_id: body.dependsOnTaskId ?? body.depends_on_task_id ?? null,
    is_recurring: body.isRecurring ?? body.is_recurring ?? null,
    recurrence_pattern: body.recurrencePattern ?? body.recurrence_pattern ?? null,
    recurrence_interval: body.recurrenceInterval ?? body.recurrence_interval ?? null,
    recurrence_days_of_week: body.recurrenceDaysOfWeek ?? body.recurrence_days_of_week ?? null,
    recurrence_day_of_month: body.recurrenceDayOfMonth ?? body.recurrence_day_of_month ?? null,
    recurrence_end_date: body.recurrenceEndDate ?? body.recurrence_end_date ?? null,
    recurrence_end_after_occurrences: body.recurrenceEndAfterOccurrences ?? body.recurrence_end_after_occurrences ?? null,
    next_occurrence_date: body.nextOccurrenceDate ?? body.next_occurrence_date ?? null,
  }
  for (const [camel, snake] of WORKFLOW_FIELDS) {
    if (body[camel] !== undefined) payload[snake] = body[camel]
    else if (body[snake] !== undefined) payload[snake] = body[snake]
  }
  // Strip null/undefined so the backend dynamic INSERT/UPDATE only writes
  // the fields the caller actually provided. (The form sends nulls for
  // optional fields it didn't fill — letting them through would force NULL
  // overwrites on PATCH which is the wrong semantic for partial updates.)
  for (const k of Object.keys(payload)) {
    if (payload[k] === null || payload[k] === undefined) delete payload[k]
  }
  return payload
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId') || searchParams.get('client_id')
    const params: Record<string, string> = {
      per_page: searchParams.get('per_page') || '50',
      page: searchParams.get('page') || '1',
    }
    if (searchParams.get('tab')) params.tab = searchParams.get('tab')!
    if (searchParams.get('status')) params.status = searchParams.get('status')!
    if (searchParams.get('priority')) params.priority = searchParams.get('priority')!
    if (searchParams.get('assignee_id')) params.assignee_id = searchParams.get('assignee_id')!
    if (searchParams.get('due_date_from')) params.due_date_from = searchParams.get('due_date_from')!
    if (searchParams.get('due_date_to')) params.due_date_to = searchParams.get('due_date_to')!
    if (searchParams.get('parent_task_id')) params.parent_task_id = searchParams.get('parent_task_id')!
    if (searchParams.get('is_client_visible')) params.is_client_visible = searchParams.get('is_client_visible')!
    if (searchParams.get('search')) params.search = searchParams.get('search')!

    const path = clientId ? `/clients/${clientId}/tasks` : '/tasks'
    const raw = await serverApi.get<any>(path, params)

    if (Array.isArray(raw)) return NextResponse.json(raw.map(normalizeTask))
    if (raw?.items) return NextResponse.json({ ...raw, items: raw.items.map(normalizeTask) })
    return NextResponse.json(raw)
  } catch (e: any) {
    return NextResponse.json({ items: [], total: 0, error: e.message }, { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const clientId = body.clientId || body.client_id
    if (!clientId) {
      return NextResponse.json(
        { error: 'A client must be selected. Internal-only tasks are not yet supported by the backend.' },
        { status: 400 }
      )
    }
    const title = (body.name || body.title || '').trim()
    if (!title) return NextResponse.json({ error: 'Task name is required' }, { status: 400 })

    const payload = camelToSnakePayload(body)
    payload.client_id = clientId
    payload.title = title
    if (!payload.status) payload.status = 'pending'
    if (!payload.priority) payload.priority = 'medium'

    const created = await serverApi.post(`/clients/${clientId}/tasks`, payload)
    return NextResponse.json(normalizeTask(created), { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to create task' }, { status: 500 })
  }
}
