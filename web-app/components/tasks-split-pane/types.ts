// Shared task shape used by the split-pane components.
// Loose superset that matches the inline interfaces in TasksPageClient.tsx and TasksView.tsx,
// plus the workflow / metadata fields persisted via migration 118.
export interface SplitPaneTask {
  id: string
  name: string
  type?: string
  status: string
  priority: string
  details?: string | null
  description?: string | null
  dueDate?: string | null
  reminderAt?: string | null
  completedAt?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  createdAt?: string
  updatedAt?: string
  projectId?: string | null
  clientId?: string | null
  clientName?: string | null
  serviceOrderId?: string | null
  serviceOrderName?: string | null
  isInternal?: boolean
  internalTaskType?: string | null
  serviceType?: string | null
  taskType?: string | null
  category?: string | null
  canEdit?: boolean
  // Recurrence
  isRecurring?: boolean | null
  recurrencePattern?: string | null
  recurrenceDaysOfWeek?: string[] | null
  recurrenceInterval?: number | null
  nextOccurrenceDate?: string | null
  parentTaskId?: string | null
  dependsOnTaskId?: string | null
  // Workflow / metadata (migration 118)
  isBlocked?: boolean
  blockedReason?: string | null
  requestedBy?: string | null
  tags?: string[] | null
  clientImpact?: string | null
  estimatedEffort?: string | null
  requiresReview?: boolean | null
  reviewerId?: string | null
  reviewerName?: string | null
  waitingOn?: string | null
  waitingSince?: string | null
  nextStep?: string | null
  outcome?: string | null
  resolutionLink?: string | null
  createdById?: string | null
  createdByName?: string | null
  modifiedById?: string | null
  modifiedByName?: string | null
  project?: {
    id: string
    name: string
    slug: string
    clientName?: string | null
  } | null
}

export type SplitPaneScope = 'global' | 'client'
