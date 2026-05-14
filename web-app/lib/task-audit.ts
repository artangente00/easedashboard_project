import type { TaskAuditAction } from '@/lib/types'
import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
interface AuditLogEntry {
  taskId: string
  action: TaskAuditAction
  fieldName?: string | null
  oldValue?: string | null
  newValue?: string | null
  actorId?: string | null
  actorName: string
  commentId?: string | null
  attachmentId?: string | null
}

export async function createAuditLog(entry: AuditLogEntry) {
  try {
    await prisma.taskAuditLog.create({
      data: {
        taskId: entry.taskId,
        action: entry.action,
        fieldName: entry.fieldName || null,
        oldValue: entry.oldValue || null,
        newValue: entry.newValue || null,
        actorId: entry.actorId || null,
        actorName: entry.actorName,
        commentId: entry.commentId || null,
        attachmentId: entry.attachmentId || null,
      },
    })
  } catch (error) {
    console.error('Error creating audit log:', error)
    // Don't throw - audit logging should not break the main operation
  }
}

export function formatValueForAudit(value: any): string {
  if (value === null || value === undefined) return 'None'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

export async function logTaskFieldChanges(
  taskId: string,
  oldTask: any,
  newData: any,
  actorId: string | null,
  actorName: string
) {
  const fieldsToTrack = [
    'name',
    'type',
    'status',
    'priority',
    'isBlocked',
    'details',
    'dueDate',
    'reminderAt',
    'assigneeId',
    'assigneeName',
    'requestedBy',
    'category',
    'tags',
    'clientImpact',
    'estimatedEffort',
    'requiresReview',
    'reviewerId',
    'reviewerName',
    'waitingOn',
    'waitingSince',
    'nextStep',
    'outcome',
    'resolutionLink',
  ]

  for (const field of fieldsToTrack) {
    const oldValue = oldTask[field]
    const newValue = newData[field]

    // Skip if field wasn't updated
    if (newValue === undefined) continue

    // Compare values
    let hasChanged = false
    if (Array.isArray(oldValue) && Array.isArray(newValue)) {
      hasChanged = JSON.stringify(oldValue.sort()) !== JSON.stringify(newValue.sort())
    } else if (oldValue instanceof Date && newValue) {
      hasChanged = oldValue.getTime() !== new Date(newValue).getTime()
    } else {
      hasChanged = oldValue !== newValue
    }

    if (hasChanged) {
      await createAuditLog({
        taskId,
        action: 'FIELD_UPDATED',
        fieldName: field,
        oldValue: formatValueForAudit(oldValue),
        newValue: formatValueForAudit(newValue),
        actorId,
        actorName,
      })
    }
  }

  // Special handling for status changes
  if (newData.status !== undefined && newData.status !== oldTask.status) {
    if (newData.status === 'DONE') {
      await createAuditLog({
        taskId,
        action: 'COMPLETED',
        actorId,
        actorName,
      })
    }
  }
}

