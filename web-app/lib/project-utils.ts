/**
 * Utility functions for Projects module
 */

/**
 * Generate a URL-friendly slug from a project name
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, '') // Remove leading/trailing hyphens
}

/**
 * Get initials from a full name
 */
export function getInitials(name: string | null | undefined): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase()
  return (parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)).toUpperCase()
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return 'No date'
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return 'Invalid date'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * Format date with time
 */
export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return 'No date'
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return 'Invalid date'
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Get relative time string (e.g., "2 days ago")
 */
export function formatRelativeTime(date: Date | string | null | undefined): string {
  if (!date) return 'Never'
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return 'Invalid date'
  
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)
  
  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  
  return formatDate(d)
}

/**
 * Calculate days until due date (negative if overdue)
 */
export function daysUntilDue(dueDate: Date | string | null | undefined): number | null {
  if (!dueDate) return null
  const d = typeof dueDate === 'string' ? new Date(dueDate) : dueDate
  if (isNaN(d.getTime())) return null
  
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  
  const diffMs = d.getTime() - now.getTime()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

/**
 * Check if a date is overdue
 */
export function isOverdue(dueDate: Date | string | null | undefined, completedAt?: Date | string | null): boolean {
  if (!dueDate || completedAt) return false
  const days = daysUntilDue(dueDate)
  return days !== null && days < 0
}

/**
 * Check if a date is due within N days
 */
export function isDueWithinDays(dueDate: Date | string | null | undefined, days: number): boolean {
  if (!dueDate) return false
  const daysUntil = daysUntilDue(dueDate)
  return daysUntil !== null && daysUntil >= 0 && daysUntil <= days
}

// ============================================
// Task Hierarchy & Workflow Utilities
// ============================================

export interface ProjectTask {
  id: string
  name: string
  type: string
  status: string
  priority: string
  isBlocked: boolean
  dueDate?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  parentTaskId?: string | null
  order?: number
  phase?: string | null
  category?: string | null
  completedAt?: string | null
  createdAt?: string | null
  waitingOn?: string
  waitingSince?: string | null
  requiresReview?: boolean
  reviewerId?: string | null
  reviewerName?: string | null
  subtasks?: ProjectTask[]
}

export interface TaskTree extends ProjectTask {
  subtasks: TaskTree[]
  subtaskCount: number
  completedSubtaskCount: number
}

export interface WorkflowGroup {
  phase: string | null
  name: string
  tasks: TaskTree[]
  taskCount: number
  completedCount: number
}

/**
 * Build nested task hierarchy from flat list
 */
export function buildTaskHierarchy(tasks: ProjectTask[]): TaskTree[] {
  // Create a map of all tasks by ID
  const taskMap = new Map<string, TaskTree>()
  const rootTasks: TaskTree[] = []

  // First pass: create all task nodes
  tasks.forEach(task => {
    const subtasks = tasks.filter(t => t.parentTaskId === task.id)
    const completedSubtasks = subtasks.filter(t => t.status === 'DONE')
    
    taskMap.set(task.id, {
      ...task,
      subtasks: [],
      subtaskCount: subtasks.length,
      completedSubtaskCount: completedSubtasks.length,
    })
  })

  // Second pass: build hierarchy
  tasks.forEach(task => {
    const node = taskMap.get(task.id)!
    
    if (task.parentTaskId) {
      const parent = taskMap.get(task.parentTaskId)
      if (parent) {
        parent.subtasks.push(node)
      } else {
        // Parent not found, treat as root
        rootTasks.push(node)
      }
    } else {
      rootTasks.push(node)
    }
  })

  // Sort by order field, then by name
  const sortTasks = (tasks: TaskTree[]) => {
    tasks.sort((a, b) => {
      const orderA = a.order ?? 0
      const orderB = b.order ?? 0
      if (orderA !== orderB) return orderA - orderB
      return a.name.localeCompare(b.name)
    })
    tasks.forEach(task => {
      if (task.subtasks.length > 0) {
        sortTasks(task.subtasks)
      }
    })
  }

  sortTasks(rootTasks)
  return rootTasks
}

/**
 * Organize tasks by workflow phases/milestones
 */
export function organizeTasksByWorkflow(tasks: ProjectTask[], milestones: ProjectTask[]): WorkflowGroup[] {
  const hierarchy = buildTaskHierarchy(tasks)
  const groups = new Map<string, WorkflowGroup>()

  // Add milestones as separate groups
  milestones.forEach(milestone => {
    const milestoneNode = hierarchy.find(t => t.id === milestone.id)
    if (milestoneNode) {
      groups.set(`milestone-${milestone.id}`, {
        phase: `milestone-${milestone.id}`,
        name: milestone.name,
        tasks: milestoneNode.subtasks || [],
        taskCount: milestoneNode.subtaskCount || 0,
        completedCount: milestoneNode.completedSubtaskCount || 0,
      })
    }
  })

  // Group remaining tasks by phase
  hierarchy.forEach(task => {
    // Skip if it's a milestone (already handled)
    if (task.type === 'MILESTONE') return
    
    // Skip if it's a subtask of a milestone
    if (task.parentTaskId && milestones.some(m => m.id === task.parentTaskId)) return

    const phase = task.phase || task.category || 'Uncategorized'
    if (!groups.has(phase)) {
      groups.set(phase, {
        phase: task.phase || null,
        name: phase,
        tasks: [],
        taskCount: 0,
        completedCount: 0,
      })
    }

    const group = groups.get(phase)!
    group.tasks.push(task)
    group.taskCount++
    if (task.status === 'DONE') {
      group.completedCount++
    }
  })

  // Convert to array and sort
  return Array.from(groups.values()).sort((a, b) => {
    // Milestones first
    if (a.phase?.startsWith('milestone-') && !b.phase?.startsWith('milestone-')) return -1
    if (!a.phase?.startsWith('milestone-') && b.phase?.startsWith('milestone-')) return 1
    return a.name.localeCompare(b.name)
  })
}

/**
 * Calculate parent task progress from children
 */
export function calculateSubtaskProgress(parentTask: ProjectTask, allTasks: ProjectTask[]): number {
  const subtasks = allTasks.filter(t => t.parentTaskId === parentTask.id)
  if (subtasks.length === 0) {
    // If no subtasks, use parent's own status
    if (parentTask.status === 'DONE') return 100
    if (parentTask.status === 'IN_PROGRESS') return 50
    return 0
  }

  return calculateProgressFromTasks(subtasks)
}

/**
 * Calculate progress from tasks (handles nested tasks)
 */
export function calculateProgressFromTasks(tasks: ProjectTask[]): number {
  if (!tasks || tasks.length === 0) return 0

  // Filter out subtasks - only count top-level tasks
  const topLevelTasks = tasks.filter(t => !t?.parentTaskId)
  
  if (topLevelTasks.length === 0) {
    // If all tasks are subtasks, calculate from all
    const completed = tasks.filter(t => t?.status === 'DONE').length
    const inProgress = tasks.filter(t => t?.status === 'IN_PROGRESS').length
    const total = tasks.length
    if (total === 0) return 0
    return Math.round(((completed * 100) + (inProgress * 50)) / total)
  }

  // Calculate from top-level tasks, using subtask progress for parents
  let totalProgress = 0
  topLevelTasks.forEach(task => {
    if (!task) return
    
    if (task.status === 'DONE') {
      totalProgress += 100
    } else if (task.status === 'IN_PROGRESS') {
      // Check if it has subtasks
      const subtasks = tasks.filter(t => t?.parentTaskId === task.id)
      if (subtasks.length > 0) {
        totalProgress += calculateSubtaskProgress(task, tasks)
      } else {
        totalProgress += 50
      }
    } else {
      // Check if it has subtasks even if not in progress
      const subtasks = tasks.filter(t => t?.parentTaskId === task.id)
      if (subtasks.length > 0) {
        totalProgress += calculateSubtaskProgress(task, tasks)
      }
    }
  })

  if (topLevelTasks.length === 0) return 0
  return Math.round(totalProgress / topLevelTasks.length)
}

/**
 * Calculate expected progress based on timeline
 */
export function calculateExpectedProgress(project: {
  startDate?: string | null
  dueDate?: string | null
  completedAt?: string | null
}): number {
  if (!project.startDate || !project.dueDate || project.completedAt) {
    return 0
  }

  const now = new Date()
  const start = new Date(project.startDate)
  const due = new Date(project.dueDate)

  if (now < start) return 0
  if (now >= due) return 100

  const totalMs = due.getTime() - start.getTime()
  const elapsedMs = now.getTime() - start.getTime()

  return Math.min(100, Math.round((elapsedMs / totalMs) * 100))
}

/**
 * Calculate project health status
 */
export function calculateHealthStatus(
  project: {
    progressPercent?: number | null
    startDate?: string | null
    dueDate?: string | null
    lastProgressUpdateAt?: string | null
  },
  tasks: ProjectTask[]
): 'ON_TRACK' | 'AT_RISK' | 'OFF_TRACK' {
  if (!project) return 'ON_TRACK'
  
  const expectedProgress = calculateExpectedProgress(project)
  const currentProgress = project.progressPercent ?? 0
  const progressGap = currentProgress - expectedProgress

  const overdueTasks = (tasks || []).filter(t => {
    if (!t || !t.dueDate || t.status === 'DONE' || t.status === 'CANCELLED') return false
    return isOverdue(t.dueDate)
  })

  const blockedTasks = (tasks || []).filter(t => t && (t.isBlocked || (t.waitingOn && t.waitingOn !== 'NONE')))

  const now = new Date()
  const lastUpdate = project.lastProgressUpdateAt ? new Date(project.lastProgressUpdateAt) : null
  const noActivityDays = lastUpdate
    ? Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24))
    : 999

  // OFF_TRACK criteria
  if (progressGap < -20 || overdueTasks.length > 2 || noActivityDays > 7) {
    return 'OFF_TRACK'
  }

  // AT_RISK criteria
  if (progressGap < -10 || overdueTasks.length > 0 || blockedTasks.length > 1 || noActivityDays > 3) {
    return 'AT_RISK'
  }

  return 'ON_TRACK'
}

/**
 * Get waiting on summary grouped by type
 */
export interface WaitingOnSummary {
  type: string
  count: number
  oldestWaiting: number // days
}

export function getWaitingOnSummary(tasks: ProjectTask[]): WaitingOnSummary[] {
  const waitingTasks = tasks.filter(t => t.waitingOn && t.waitingOn !== 'NONE' && t.status !== 'DONE')
  const grouped = new Map<string, { count: number; oldestDate: Date | null }>()

  waitingTasks.forEach(task => {
    if (!task.waitingOn || task.waitingOn === 'NONE') return

    const waitingSince = task.waitingSince ? new Date(task.waitingSince) : new Date(task.createdAt || Date.now())
    
    if (!grouped.has(task.waitingOn)) {
      grouped.set(task.waitingOn, { count: 0, oldestDate: waitingSince })
    }

    const group = grouped.get(task.waitingOn)!
    group.count++
    if (waitingSince < group.oldestDate!) {
      group.oldestDate = waitingSince
    }
  })

  const now = new Date()
  return Array.from(grouped.entries()).map(([type, data]) => ({
    type,
    count: data.count,
    oldestWaiting: data.oldestDate
      ? Math.floor((now.getTime() - data.oldestDate.getTime()) / (1000 * 60 * 60 * 24))
      : 0,
  }))
}

/**
 * Get task assignments summary
 */
export interface AssignmentSummary {
  assigneeName: string
  totalTasks: number
  overdueTasks: number
  completedTasks: number
}

export function getTaskAssignments(tasks: ProjectTask[]): AssignmentSummary[] {
  const assignments = new Map<string, AssignmentSummary>()

  tasks.forEach(task => {
    const assignee = task.assigneeName || 'Unassigned'
    
    if (!assignments.has(assignee)) {
      assignments.set(assignee, {
        assigneeName: assignee,
        totalTasks: 0,
        overdueTasks: 0,
        completedTasks: 0,
      })
    }

    const summary = assignments.get(assignee)!
    summary.totalTasks++

    if (task.status === 'DONE') {
      summary.completedTasks++
    } else if (task.dueDate && isOverdue(task.dueDate)) {
      summary.overdueTasks++
    }
  })

  return Array.from(assignments.values()).sort((a, b) => {
    if (a.assigneeName === 'Unassigned') return 1
    if (b.assigneeName === 'Unassigned') return -1
    return a.assigneeName.localeCompare(b.assigneeName)
  })
}
