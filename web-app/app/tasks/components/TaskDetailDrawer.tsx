'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  X, ExternalLink, Edit, Trash2, CheckCircle, Clock,
  AlertCircle, Calendar, User, Flag, Building2, FileText,
  Play, Pause, CheckSquare, RotateCcw, ChevronDown, ChevronRight,
  Plus, Eye, EyeOff, Users, Trash,
} from 'lucide-react'
import TaskAttachments from './TaskAttachments'
import TaskAuditLog from './TaskAuditLog'
import RecurrencePicker, { type RecurrenceConfig } from '@/components/tasks/RecurrencePicker'

// EASE Design Tokens
const NAVY = '#1B3A5C'
const BLUE = '#035F9E'
const TEAL = '#2E75B6'
const GREEN = '#16A34A'
const ORANGE = '#F97316'
const RED = '#DC3545'

// ─── Sub-types ───────────────────────────────────────────────────────────────

interface Subtask {
  id: string
  name: string
  status: string
  assigneeName?: string | null
  dueDate?: string | null
}

interface ChecklistItem {
  id: string
  text: string
  completed: boolean
}

interface Watcher {
  id: string
  name: string
}

interface Comment {
  id: string
  authorName: string
  authorId: string
  content: string
  createdAt: string
}

interface Task {
  id: string
  name: string
  type: string
  status: string
  priority: string
  isBlocked: boolean
  blockedReason?: string | null
  details?: string | null
  dueDate?: string | null
  reminderAt?: string | null
  completedAt?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  createdAt: string
  updatedAt: string
  projectId?: string | null
  clientId?: string | null
  clientName?: string | null
  serviceOrderId?: string | null
  serviceOrderName?: string | null
  isInternal?: boolean
  internalTaskType?: string | null
  requestedBy?: string | null
  category?: string | null
  tags?: string[]
  clientImpact?: string | null
  estimatedEffort?: string | null
  requiresReview?: boolean
  reviewerId?: string | null
  reviewerName?: string | null
  waitingOn?: string
  waitingSince?: string | null
  nextStep?: string | null
  outcome?: string | null
  resolutionLink?: string | null
  project?: {
    id: string
    name: string
    slug: string
    clientName?: string | null
  } | null
  // Recurrence
  isRecurring?: boolean | null
  recurrencePattern?: string | null
  recurrenceInterval?: number | null
  recurrenceDaysOfWeek?: string[] | null
  recurrenceDayOfMonth?: number | null
  recurrenceEndDate?: string | null
  recurrenceEndAfterOccurrences?: number | null
  recurrenceParentId?: string | null
  nextOccurrenceDate?: string | null
  // Enhanced fields
  parent_task_id?: string | null
  depends_on_task_id?: string | null
  client_visible?: boolean
  effort?: string | null
  estimated_hours?: number | null
  actual_hours?: number | null
}

interface UserRecord {
  id: string
  username?: string
  email?: string
  first_name?: string
  last_name?: string
}

interface TaskDetailDrawerProps {
  task: Task
  onClose: () => void
  onUpdate: () => Promise<void>
  onEdit: () => void
  onDelete: () => Promise<void>
  userId: string
  userName: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function formatRelative(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function CommentContent({ content }: { content: string }) {
  const parts = content.split(/(@\w+)/g)
  return (
    <span>
      {parts.map((part, i) =>
        part.startsWith('@') ? (
          <span key={i} style={{ color: BLUE, fontWeight: 600 }}>
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function TaskDetailDrawer({
  task: initialTask,
  onClose,
  onUpdate,
  onEdit,
  onDelete,
  userId,
  userName,
}: TaskDetailDrawerProps) {
  const router = useRouter()
  const [task, setTask] = useState(initialTask)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [users, setUsers] = useState<UserRecord[]>([])
  const [showAssigneePicker, setShowAssigneePicker] = useState(false)
  const [showStatusPicker, setShowStatusPicker] = useState(false)
  const [showPriorityPicker, setShowPriorityPicker] = useState(false)

  // Subtasks
  const [subtasksOpen, setSubtasksOpen] = useState(true)
  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [newSubtaskName, setNewSubtaskName] = useState('')
  const [loadingSubtasks, setLoadingSubtasks] = useState(false)

  // Checklist
  const [checklistOpen, setChecklistOpen] = useState(true)
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [newChecklistItem, setNewChecklistItem] = useState('')
  const [loadingChecklist, setLoadingChecklist] = useState(false)

  // Watchers
  const [watchers, setWatchers] = useState<Watcher[]>([])
  const [showWatcherInput, setShowWatcherInput] = useState(false)
  const [watcherInput, setWatcherInput] = useState('')

  // Comments
  const [commentsOpen, setCommentsOpen] = useState(true)
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [postingComment, setPostingComment] = useState(false)

  // Blocking task (depends_on)
  const [blockingTaskName, setBlockingTaskName] = useState<string | null>(null)

  // Recurrence
  const taskToRecurrenceConfig = (t: typeof initialTask): RecurrenceConfig | null => {
    if (!t.isRecurring) return null
    return {
      isRecurring: true,
      pattern: (t.recurrencePattern as RecurrenceConfig['pattern']) || 'WEEKLY',
      interval: t.recurrenceInterval ?? 1,
      daysOfWeek: t.recurrenceDaysOfWeek ?? [],
      dayOfMonth: t.recurrenceDayOfMonth ?? undefined,
      endType: t.recurrenceEndDate
        ? 'on_date'
        : t.recurrenceEndAfterOccurrences
        ? 'after_occurrences'
        : 'never',
      endDate: t.recurrenceEndDate ?? undefined,
      endAfterOccurrences: t.recurrenceEndAfterOccurrences ?? undefined,
    }
  }
  const [recurrenceConfig, setRecurrenceConfig] = useState<RecurrenceConfig | null>(() =>
    taskToRecurrenceConfig(initialTask)
  )

  useEffect(() => {
    setTask(initialTask)
    setRecurrenceConfig(taskToRecurrenceConfig(initialTask))
    fetchUsers()
    fetchSubtasks(initialTask.id)
    fetchChecklist(initialTask.id)
    fetchWatchers(initialTask.id)
    fetchComments(initialTask.id)
    if (initialTask.depends_on_task_id) {
      fetchBlockingTask(initialTask.depends_on_task_id)
    } else {
      setBlockingTaskName(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTask])

  // ─── Fetch helpers ──────────────────────────────────────────────────────────

  const fetchUsers = async () => {
    try {
      const r = await fetch('/api/users')
      if (r.ok) setUsers(await r.json())
    } catch {}
  }

  const fetchSubtasks = async (id: string) => {
    setLoadingSubtasks(true)
    try {
      const r = await fetch(`/api/tasks?parent_task_id=${id}`)
      if (r.ok) {
        const data = await r.json()
        setSubtasks(Array.isArray(data) ? data : [])
      }
    } catch {}
    setLoadingSubtasks(false)
  }

  const fetchChecklist = async (id: string) => {
    setLoadingChecklist(true)
    try {
      const r = await fetch(`/api/tasks/${id}/checklist`)
      if (r.ok) {
        const data = await r.json()
        setChecklist(Array.isArray(data) ? data : [])
      }
    } catch {}
    setLoadingChecklist(false)
  }

  const fetchWatchers = async (id: string) => {
    try {
      const r = await fetch(`/api/tasks/${id}/watchers`)
      if (r.ok) {
        const data = await r.json()
        setWatchers(Array.isArray(data) ? data : [])
      }
    } catch {}
  }

  const fetchComments = async (id: string) => {
    try {
      const r = await fetch(`/api/tasks/${id}/comments`)
      if (r.ok) {
        const data = await r.json()
        setComments(Array.isArray(data) ? data : [])
      }
    } catch {}
  }

  const fetchBlockingTask = async (blockingId: string) => {
    try {
      const r = await fetch(`/api/tasks/${blockingId}`)
      if (r.ok) {
        const data = await r.json()
        setBlockingTaskName(data.name)
      }
    } catch {}
  }

  // ─── Subtask handlers ───────────────────────────────────────────────────────

  const handleAddSubtask = async () => {
    if (!newSubtaskName.trim()) return
    try {
      const r = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSubtaskName.trim(),
          parent_task_id: task.id,
          status: 'NOT_STARTED',
          priority: 'MEDIUM',
          type: task.type,
          modifiedById: userId,
          modifiedByName: userName,
        }),
      })
      if (r.ok) {
        setNewSubtaskName('')
        await fetchSubtasks(task.id)
      }
    } catch {}
  }

  const handleToggleSubtask = async (subtask: Subtask) => {
    const newStatus = subtask.status === 'DONE' ? 'NOT_STARTED' : 'DONE'
    try {
      const r = await fetch(`/api/tasks/${subtask.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, modifiedById: userId, modifiedByName: userName }),
      })
      if (r.ok) await fetchSubtasks(task.id)
    } catch {}
  }

  // ─── Checklist handlers ─────────────────────────────────────────────────────

  const handleAddChecklistItem = async () => {
    if (!newChecklistItem.trim()) return
    try {
      const r = await fetch(`/api/tasks/${task.id}/checklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newChecklistItem.trim() }),
      })
      if (r.ok) {
        setNewChecklistItem('')
        await fetchChecklist(task.id)
      }
    } catch {}
  }

  const handleToggleChecklistItem = async (item: ChecklistItem) => {
    try {
      const r = await fetch(`/api/tasks/${task.id}/checklist/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !item.completed }),
      })
      if (r.ok) await fetchChecklist(task.id)
    } catch {}
  }

  const handleDeleteChecklistItem = async (itemId: string) => {
    try {
      const r = await fetch(`/api/tasks/${task.id}/checklist/${itemId}`, { method: 'DELETE' })
      if (r.ok) await fetchChecklist(task.id)
    } catch {}
  }

  // ─── Watcher handlers ───────────────────────────────────────────────────────

  const handleAddWatcher = async () => {
    if (!watcherInput.trim()) return
    try {
      const r = await fetch(`/api/tasks/${task.id}/watchers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: watcherInput.trim() }),
      })
      if (r.ok) {
        setWatcherInput('')
        setShowWatcherInput(false)
        await fetchWatchers(task.id)
      }
    } catch {}
  }

  const handleRemoveWatcher = async (watcherId: string) => {
    try {
      const r = await fetch(`/api/tasks/${task.id}/watchers/${watcherId}`, { method: 'DELETE' })
      if (r.ok) await fetchWatchers(task.id)
    } catch {}
  }

  // ─── Comment handlers ───────────────────────────────────────────────────────

  const handlePostComment = async () => {
    if (!newComment.trim()) return
    setPostingComment(true)
    try {
      const r = await fetch(`/api/tasks/${task.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment.trim(), authorId: userId, authorName: userName }),
      })
      if (r.ok) {
        setNewComment('')
        await fetchComments(task.id)
      }
    } catch {}
    setPostingComment(false)
  }

  // ─── Core task update ───────────────────────────────────────────────────────

  const handleUpdate = async (updates: Partial<Task>) => {
    setIsUpdating(true)
    try {
      const r = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, modifiedById: userId, modifiedByName: userName }),
      })
      if (r.ok) {
        const updated = await r.json()
        setTask(updated)
        await onUpdate()
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess('Task updated successfully')
      }
    } catch {
      alert('Failed to update task')
    }
    setIsUpdating(false)
  }

  const handleStatusChange = async (s: string) => {
    await handleUpdate({ status: s } as Partial<Task>)
    setShowStatusPicker(false)
  }
  const handlePriorityChange = async (p: string) => {
    await handleUpdate({ priority: p } as Partial<Task>)
    setShowPriorityPicker(false)
  }
  const handleAssigneeChange = async (assigneeId: string | null, assigneeName: string | null) => {
    await handleUpdate({ assigneeId, assigneeName } as Partial<Task>)
    setShowAssigneePicker(false)
  }
  const handleDueDateChange = async (dueDate: string | null) => handleUpdate({ dueDate } as Partial<Task>)

  const handleRecurrenceChange = async (config: RecurrenceConfig | null) => {
    setRecurrenceConfig(config)
    await handleUpdate({
      isRecurring: config?.isRecurring ?? false,
      recurrencePattern: config?.pattern ?? null,
      recurrenceInterval: config?.interval ?? null,
      recurrenceDaysOfWeek: config?.daysOfWeek ?? null,
      recurrenceDayOfMonth: config?.dayOfMonth ?? null,
      recurrenceEndDate: config?.endDate ?? null,
      recurrenceEndAfterOccurrences: config?.endAfterOccurrences ?? null,
    } as Partial<Task>)
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this task?')) return
    setIsDeleting(true)
    try {
      await onDelete()
      onClose()
    } catch {
      alert('Failed to delete task')
    }
    setIsDeleting(false)
  }

  // ─── Display helpers ────────────────────────────────────────────────────────

  const formatDate = (dateString: string | null | undefined, includeTime = false): string => {
    if (!dateString) return 'Not set'
    const date = new Date(dateString)
    if (includeTime) {
      return date.toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
      })
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const isOverdue = (d: string | null | undefined) => {
    if (!d) return false
    const due = new Date(d)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    return due < today && task.status !== 'DONE' && task.status !== 'CANCELLED'
  }

  const isDueSoon = (d: string | null | undefined) => {
    if (!d) return false
    const due = new Date(d)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const soon = new Date(today); soon.setDate(soon.getDate() + 3)
    return due >= today && due <= soon && task.status !== 'DONE' && task.status !== 'CANCELLED'
  }

  const getUserName = (u: UserRecord) =>
    u.first_name && u.last_name ? `${u.first_name} ${u.last_name}` : u.username || u.email || 'Unknown'

  // Status / priority config
  const baseStatusOptions = [
    { value: 'NOT_STARTED', label: 'Not Started', icon: Clock },
    { value: 'IN_PROGRESS', label: 'In Progress', icon: Play },
    { value: 'WAITING', label: 'Waiting', icon: Pause },
    { value: 'DONE', label: 'Done', icon: CheckCircle },
    { value: 'CANCELLED', label: 'Cancelled', icon: X },
  ]
  const complianceBillingStatusOptions = [
    { value: 'READY_FOR_BILLING', label: 'Ready for Billing', icon: Clock },
    { value: 'INVOICE_CREATED', label: 'Invoice Created', icon: Clock },
    { value: 'INVOICE_SENT', label: 'Invoice Sent', icon: Clock },
    { value: 'PAYMENT_PENDING', label: 'Payment Pending', icon: Clock },
    { value: 'PAID_CLOSED', label: 'Paid / Closed', icon: CheckCircle },
    { value: 'DISPUTED_ADJUSTMENT_NEEDED', label: 'Disputed / Adjustment Needed', icon: X },
    { value: 'INTERNAL_REVIEW_HOLD', label: 'Internal Review / Hold', icon: Pause },
  ]
  const statusOptions =
    task?.isInternal && task?.internalTaskType === 'COMPLIANCE_OPERATIONS'
      ? [...baseStatusOptions, ...complianceBillingStatusOptions]
      : baseStatusOptions

  const priorityOptions = [
    { value: 'LOW', label: 'Low' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'HIGH', label: 'High' },
    { value: 'CRITICAL', label: 'Critical' },
  ]

  const effortOptions = [
    { label: 'XS', value: 'XS', points: 1 },
    { label: 'S', value: 'S', points: 2 },
    { label: 'M', value: 'M', points: 3 },
    { label: 'L', value: 'L', points: 5 },
    { label: 'XL', value: 'XL', points: 8 },
  ]

  const waitingOnOptions = [
    { value: 'NONE', label: 'None' },
    { value: 'EASE', label: 'EASE' },
    { value: 'CLIENT', label: 'CLIENT' },
    { value: 'STATE', label: 'STATE' },
    { value: 'THIRD_PARTY', label: 'THIRD PARTY' },
  ]

  const overdue = isOverdue(task.dueDate)
  const dueSoon = isDueSoon(task.dueDate)
  const completedSubtasks = subtasks.filter((s) => s.status === 'DONE').length
  const completedChecklist = checklist.filter((c) => c.completed).length

  const getStatusBgColor = (status: string) => {
    const map: Record<string, string> = {
      NOT_STARTED: '#F3F4F6', IN_PROGRESS: '#DBEAFE', WAITING: '#FEF3C7', DONE: '#D1FAE5',
      CANCELLED: '#F3F4F6', READY_FOR_BILLING: '#EDE9FE', INVOICE_CREATED: '#E0E7FF',
      INVOICE_SENT: '#CFFAFE', PAYMENT_PENDING: '#FFEDD5', PAID_CLOSED: '#D1FAE5',
      DISPUTED_ADJUSTMENT_NEEDED: '#FEE2E2', INTERNAL_REVIEW_HOLD: '#FEF9C3',
    }
    return map[status] || '#F3F4F6'
  }

  const getStatusTextColor = (status: string) => {
    const map: Record<string, string> = {
      NOT_STARTED: '#374151', IN_PROGRESS: '#1D4ED8', WAITING: '#92400E', DONE: '#065F46',
      CANCELLED: '#6B7280', READY_FOR_BILLING: '#5B21B6', INVOICE_CREATED: '#3730A3',
      INVOICE_SENT: '#0E7490', PAYMENT_PENDING: '#C2410C', PAID_CLOSED: '#065F46',
      DISPUTED_ADJUSTMENT_NEEDED: '#991B1B', INTERNAL_REVIEW_HOLD: '#713F12',
    }
    return map[status] || '#374151'
  }

  const getWaitingOnColor = (v: string) =>
    v === 'EASE' ? { bg: '#DBEAFE', text: BLUE } :
    v === 'CLIENT' ? { bg: '#FEF3C7', text: '#D97706' } :
    v === 'STATE' ? { bg: '#EDE9FE', text: '#7C3AED' } :
    { bg: '#F3F4F6', text: '#6B7280' }

  // ─── Render ─────────────────────────────────────────
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex' }}>
      {/* ── Drawer panel ── */}
      <div style={{ marginLeft: 'auto', width: '100%', maxWidth: '768px', backgroundColor: 'white', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', height: '100%', overflowY: 'auto' }}>
        <div style={{ padding: '24px' }}>

          {/* F) Dependency / "Blocked by" banner */}
          {task.depends_on_task_id && blockingTaskName && (
            <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: '#FEF3C7', border: `2px solid ${ORANGE}`, borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle style={{ width: '16px', height: '16px', color: '#D97706', flexShrink: 0 }} />
              <span style={{ fontSize: '14px', color: '#92400E', fontWeight: 700 }}>Blocked by:</span>
              <span style={{ fontSize: '14px', color: '#92400E' }}>{blockingTaskName}</span>
            </div>
          )}

          {/* ── Header ── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: '26px', fontWeight: 700, color: NAVY, marginBottom: '8px', margin: '0 0 8px 0' }}>{task.name}</h2>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', fontSize: '14px' }}>
                    {task.projectId && task.project ? (
                      <button onClick={() => { router.push(`/projects/${task.project!.id}`); onClose() }} style={{ color: BLUE, display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <Building2 style={{ width: '16px', height: '16px' }} />
                        {task.project.name}
                        <ExternalLink style={{ width: '12px', height: '12px' }} />
                      </button>
                    ) : task.clientId ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#4B5563' }}>
                        <User style={{ width: '16px', height: '16px' }} />
                        <span style={{ fontWeight: 600 }}>{task.clientName || 'Unknown Client'}</span>
                        {task.serviceOrderName && <span style={{ marginLeft: '4px' }}>{task.serviceOrderName}</span>}
                      </div>
                    ) : task.isInternal ? (
                      <div style={{ color: '#4B5563' }}>Internal: {task.internalTaskType ? task.internalTaskType.replace(/_/g, ' ') : 'Other'}</div>
                    ) : null}
                  </div>
                </div>
                {/* Priority badge */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <button
                    onClick={() => setShowPriorityPicker(!showPriorityPicker)}
                    style={{
                      padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '14px',
                      display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                      border: '2px solid',
                      ...(task.priority === 'CRITICAL' ? { backgroundColor: '#FEF2F2', borderColor: '#FECACA', color: '#991B1B' } :
                          task.priority === 'HIGH' ? { backgroundColor: '#FFF7ED', borderColor: '#FDBA74', color: '#9A3412' } :
                          task.priority === 'MEDIUM' ? { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', color: '#1D4ED8' } :
                          { backgroundColor: '#F9FAFB', borderColor: '#D1D5DB', color: '#1F2937' }),
                    }}
                  >
                    <Flag style={{ width: '16px', height: '16px' }} />
                    {task.priority}
                  </button>
                  {showPriorityPicker && (
                    <div style={{ position: 'absolute', right: 0, marginTop: '8px', width: '160px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', border: '1px solid #E5E7EB', zIndex: 20 }}>
                      {priorityOptions.map((opt) => (
                        <button key={opt.value} onClick={() => handlePriorityChange(opt.value)} style={{ width: '100%', textAlign: 'left', padding: '8px 16px', background: task.priority === opt.value ? '#EFF6FF' : 'none', border: 'none', cursor: 'pointer', fontSize: '14px' }}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '8px' }}>
              <button onClick={onEdit} style={{ padding: '8px', color: '#4B5563', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '8px' }} title="Edit"><Edit style={{ width: '20px', height: '20px' }} /></button>
              <button onClick={handleDelete} disabled={isDeleting} style={{ padding: '8px', color: RED, background: 'none', border: 'none', cursor: 'pointer', borderRadius: '8px', opacity: isDeleting ? 0.5 : 1 }} title="Delete"><Trash2 style={{ width: '20px', height: '20px' }} /></button>
              <button onClick={onClose} style={{ padding: '8px', color: '#9CA3AF', background: 'none', border: 'none', cursor: 'pointer' }}><X style={{ width: '24px', height: '24px' }} /></button>
            </div>
          </div>

          {/* Quick actions */}
          {task.status !== 'DONE' && task.status !== 'CANCELLED' && (
            <div style={{ marginBottom: '24px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {task.status === 'NOT_STARTED' && (
                <button onClick={() => handleStatusChange('IN_PROGRESS')} disabled={isUpdating} style={{ padding: '8px 16px', backgroundColor: BLUE, color: 'white', borderRadius: '8px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', border: 'none', cursor: 'pointer', opacity: isUpdating ? 0.5 : 1 }}>
                  <Play style={{ width: '16px', height: '16px' }} /> Start Work
                </button>
              )}
              <button onClick={() => handleStatusChange('DONE')} disabled={isUpdating} style={{ padding: '8px 16px', backgroundColor: GREEN, color: 'white', borderRadius: '8px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', border: 'none', cursor: 'pointer', opacity: isUpdating ? 0.5 : 1 }}>
                <CheckSquare style={{ width: '16px', height: '16px' }} /> Mark as Done
              </button>
            </div>
          )}

          {/* ── Status / Due / Assignee / Type grid ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
            {/* Status */}
            <div style={{ position: 'relative' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Status</label>
              <button
                onClick={() => setShowStatusPicker(!showStatusPicker)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', fontWeight: 500, textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '2px solid transparent', cursor: 'pointer', backgroundColor: getStatusBgColor(task.status), color: getStatusTextColor(task.status), boxSizing: 'border-box' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {(() => { const opt = statusOptions.find((s) => s.value === task.status); const Icon = opt?.icon; return Icon ? <Icon style={{ width: '14px', height: '14px' }} /> : null })()}
                  <span style={{ fontSize: '13px' }}>{statusOptions.find((s) => s.value === task.status)?.label || task.status.replace(/_/g, ' ')}</span>
                </div>
                <ChevronDown style={{ width: '14px', height: '14px', opacity: 0.6 }} />
              </button>
              {showStatusPicker && (
                <div style={{ position: 'absolute', zIndex: 20, marginTop: '4px', width: '100%', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', border: '1px solid #E5E7EB', maxHeight: '260px', overflowY: 'auto' }}>
                  {statusOptions.map((opt) => {
                    const Icon = opt.icon
                    return (
                      <button key={opt.value} onClick={() => handleStatusChange(opt.value)} style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: task.status === opt.value ? '#EFF6FF' : 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                        <Icon style={{ width: '14px', height: '14px' }} /> {opt.label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Due Date */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Due Date</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="date"
                  value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
                  onChange={(e) => handleDueDateChange(e.target.value || null)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: `2px solid ${overdue ? '#FECACA' : dueSoon ? '#FDE68A' : '#D1D5DB'}`, backgroundColor: overdue ? '#FEF2F2' : dueSoon ? '#FFFBEB' : 'white', color: '#111827', boxSizing: 'border-box', fontSize: '13px' }}
                />
                {overdue && <div style={{ position: 'absolute', top: '-20px', right: 0, display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: RED, fontWeight: 600 }}><AlertCircle style={{ width: '11px', height: '11px' }} /> Overdue</div>}
                {dueSoon && !overdue && <div style={{ position: 'absolute', top: '-20px', right: 0, display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: ORANGE, fontWeight: 600 }}><Clock style={{ width: '11px', height: '11px' }} /> Due Soon</div>}
              </div>
            </div>

            {/* Assignee */}
            <div style={{ position: 'relative' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Assignee</label>
              <button onClick={() => setShowAssigneePicker(!showAssigneePicker)} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '2px solid #D1D5DB', backgroundColor: 'white', color: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: '13px', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <User style={{ width: '14px', height: '14px', color: '#9CA3AF' }} />
                  {task.assigneeName || 'Unassigned'}
                </div>
                <ChevronDown style={{ width: '14px', height: '14px', color: '#9CA3AF' }} />
              </button>
              {showAssigneePicker && (
                <div style={{ position: 'absolute', zIndex: 20, marginTop: '4px', width: '100%', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', border: '1px solid #E5E7EB', maxHeight: '240px', overflowY: 'auto' }}>
                  <button onClick={() => handleAssigneeChange(null, null)} style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: !task.assigneeId ? '#EFF6FF' : 'none', border: 'none', cursor: 'pointer', fontSize: '13px' }}>Unassigned</button>
                  {users.map((u) => (
                    <button key={u.id} onClick={() => handleAssigneeChange(u.id, getUserName(u))} style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: task.assigneeId === u.id ? '#EFF6FF' : 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <User style={{ width: '14px', height: '14px', color: '#9CA3AF' }} />
                      {getUserName(u)}
                      {u.email && <span style={{ fontSize: '11px', color: '#9CA3AF', marginLeft: 'auto' }}>{u.email}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Type */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Type</label>
              <div style={{ padding: '10px 14px', borderRadius: '8px', border: '2px solid #E5E7EB', backgroundColor: '#F9FAFB', fontSize: '13px', color: '#111827' }}>{task.type}</div>
            </div>

            {/* Recurrence */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                <RotateCcw style={{ width: '13px', height: '13px', color: '#6366F1' }} /> Recurrence
              </label>
              <RecurrencePicker value={recurrenceConfig} onChange={handleRecurrenceChange} />
            </div>
          </div>

          {/* ── E) New Metadata Fields ── */}
          <div style={{ marginBottom: '24px', padding: '16px', backgroundColor: '#F8FAFC', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: NAVY, marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 16px 0' }}>Task Metadata</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

              {/* Waiting On */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Waiting On</label>
                <select
                  value={task.waitingOn || 'NONE'}
                  onChange={(e) => handleUpdate({ waitingOn: e.target.value } as Partial<Task>)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: 'white', fontSize: '13px', cursor: 'pointer', boxSizing: 'border-box' }}
                >
                  {waitingOnOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                {task.waitingOn && task.waitingOn !== 'NONE' && (
                  <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '9999px', fontSize: '11px', fontWeight: 700, backgroundColor: getWaitingOnColor(task.waitingOn).bg, color: getWaitingOnColor(task.waitingOn).text }}>
                      {task.waitingOn}
                    </span>
                    {task.waitingSince && <span style={{ fontSize: '11px', color: '#6B7280' }}>Since: {formatDate(task.waitingSince)}</span>}
                  </div>
                )}
              </div>

              {/* Client Visible toggle */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Client Visible</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    onClick={() => handleUpdate({ client_visible: !task.client_visible } as Partial<Task>)}
                    style={{ position: 'relative', width: '44px', height: '24px', borderRadius: '9999px', backgroundColor: task.client_visible ? GREEN : '#D1D5DB', border: 'none', cursor: 'pointer', transition: 'background-color 0.2s', flexShrink: 0 }}
                  >
                    <span style={{ position: 'absolute', top: '2px', left: task.client_visible ? '22px' : '2px', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.2)', transition: 'left 0.2s' }} />
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {task.client_visible ? <Eye style={{ width: '14px', height: '14px', color: GREEN }} /> : <EyeOff style={{ width: '14px', height: '14px', color: '#9CA3AF' }} />}
                    <span style={{ fontSize: '12px', color: task.client_visible ? GREEN : '#6B7280', fontWeight: 600 }}>{task.client_visible ? 'Visible' : 'Internal'}</span>
                  </div>
                </div>
              </div>

              {/* Effort segmented control */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Effort (Story Points)</label>
                <div style={{ display: 'flex', gap: '4px', backgroundColor: '#E5E7EB', borderRadius: '8px', padding: '3px' }}>
                  {effortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleUpdate({ effort: opt.value } as Partial<Task>)}
                      title={`${opt.points} points`}
                      style={{ flex: 1, padding: '6px 0', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '12px', backgroundColor: task.effort === opt.value ? NAVY : 'transparent', color: task.effort === opt.value ? 'white' : '#374151', transition: 'all 0.15s' }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {task.effort && <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '4px' }}>{effortOptions.find((o) => o.value === task.effort)?.points} story points</div>}
              </div>

              {/* Estimated Hours */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Estimated Hours</label>
                <input
                  type="number" min={0} step={0.5}
                  value={task.estimated_hours ?? ''}
                  onChange={(e) => handleUpdate({ estimated_hours: e.target.value ? parseFloat(e.target.value) : null } as Partial<Task>)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: 'white', fontSize: '13px', boxSizing: 'border-box' }}
                  placeholder="0.0"
                />
              </div>

              {/* Actual Hours */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Actual Hours</label>
                <input
                  type="number" min={0} step={0.5}
                  value={task.actual_hours ?? ''}
                  onChange={(e) => handleUpdate({ actual_hours: e.target.value ? parseFloat(e.target.value) : null } as Partial<Task>)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: 'white', fontSize: '13px', boxSizing: 'border-box' }}
                  placeholder="0.0"
                />
              </div>

              {/* Depends On (read-only) */}
              {task.depends_on_task_id && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Depends On</label>
                  <div style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #FED7AA', backgroundColor: '#FFF7ED', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertCircle style={{ width: '14px', height: '14px', color: ORANGE, flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', color: '#92400E' }}>{blockingTaskName || 'Loading...'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Blocked status */}
          {task.isBlocked && (
            <div style={{ marginBottom: '24px', padding: '16px', backgroundColor: '#FEF2F2', border: `2px solid #FECACA`, borderRadius: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <AlertCircle style={{ width: '18px', height: '18px', color: RED }} />
                <span style={{ fontWeight: 700, color: '#991B1B', fontSize: '14px' }}>Task is Blocked</span>
              </div>
              {task.blockedReason && <p style={{ fontSize: '14px', color: '#B91C1C', paddingLeft: '26px', margin: 0 }}>{task.blockedReason}</p>}
            </div>
          )}

          {/* Details */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>Details</label>
            <div style={{ padding: '16px', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E7EB', minHeight: '80px' }}>
              <p style={{ fontSize: '14px', color: '#111827', whiteSpace: 'pre-wrap', margin: 0 }}>{task.details || 'No details provided'}</p>
            </div>
          </div>

          {/* ── A) SUBTASKS ── */}
          <div style={{ marginBottom: '20px', border: '1px solid #E5E7EB', borderRadius: '12px', overflow: 'hidden' }}>
            <button
              onClick={() => setSubtasksOpen(!subtasksOpen)}
              style={{ width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', border: 'none', cursor: 'pointer', borderBottom: subtasksOpen ? '1px solid #E5E7EB' : 'none' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {subtasksOpen ? <ChevronDown style={{ width: '15px', height: '15px' }} /> : <ChevronRight style={{ width: '15px', height: '15px' }} />}
                <span style={{ fontWeight: 700, color: NAVY, fontSize: '14px' }}>Subtasks</span>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>({completedSubtasks}/{subtasks.length})</span>
              </div>
              {subtasks.length > 0 && (
                <div style={{ width: '72px', height: '5px', backgroundColor: '#E5E7EB', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: '9999px', backgroundColor: GREEN, width: `${subtasks.length > 0 ? (completedSubtasks / subtasks.length) * 100 : 0}%` }} />
                </div>
              )}
            </button>
            {subtasksOpen && (
              <div style={{ padding: '12px 16px' }}>
                {loadingSubtasks ? (
                  <div style={{ textAlign: 'center', padding: '12px', color: '#6B7280', fontSize: '13px' }}>Loading…</div>
                ) : subtasks.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '10px', color: '#9CA3AF', fontSize: '13px' }}>No subtasks yet</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '8px' }}>
                    {subtasks.map((st) => (
                      <div key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '8px', backgroundColor: '#F9FAFB' }}>
                        <input type="checkbox" checked={st.status === 'DONE'} onChange={() => handleToggleSubtask(st)} style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: GREEN }} />
                        <span style={{ flex: 1, fontSize: '13px', color: st.status === 'DONE' ? '#9CA3AF' : '#111827', textDecoration: st.status === 'DONE' ? 'line-through' : 'none' }}>{st.name}</span>
                        {st.assigneeName && (
                          <div title={st.assigneeName} style={{ width: '22px', height: '22px', borderRadius: '50%', backgroundColor: TEAL, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 700, flexShrink: 0 }}>
                            {getInitials(st.assigneeName)}
                          </div>
                        )}
                        {st.dueDate && (
                          <span style={{ fontSize: '10px', padding: '2px 5px', borderRadius: '4px', backgroundColor: '#E5E7EB', color: '#6B7280', flexShrink: 0 }}>
                            {new Date(st.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {/* Progress */}
                {subtasks.length > 0 && (
                  <div style={{ marginBottom: '8px' }}>
                    <div style={{ height: '6px', backgroundColor: '#E5E7EB', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', borderRadius: '9999px', backgroundColor: GREEN, width: `${(completedSubtasks / subtasks.length) * 100}%`, transition: 'width 0.3s' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                      <span style={{ fontSize: '11px', color: completedSubtasks === subtasks.length ? GREEN : '#6B7280', fontWeight: 600 }}>{completedSubtasks}/{subtasks.length} complete</span>
                    </div>
                  </div>
                )}
                {/* Add subtask input */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text" value={newSubtaskName}
                    onChange={(e) => setNewSubtaskName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddSubtask() }}
                    placeholder="Add subtask… (Enter to save)"
                    style={{ flex: 1, padding: '7px 10px', borderRadius: '7px', border: '1px solid #D1D5DB', fontSize: '13px', outline: 'none' }}
                  />
                  <button onClick={handleAddSubtask} style={{ padding: '7px 12px', backgroundColor: NAVY, color: 'white', borderRadius: '7px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700 }}>
                    <Plus style={{ width: '13px', height: '13px' }} /> Add
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── B) CHECKLIST ── */}
          <div style={{ marginBottom: '20px', border: '1px solid #E5E7EB', borderRadius: '12px', overflow: 'hidden' }}>
            <button
              onClick={() => setChecklistOpen(!checklistOpen)}
              style={{ width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', border: 'none', cursor: 'pointer', borderBottom: checklistOpen ? '1px solid #E5E7EB' : 'none' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {checklistOpen ? <ChevronDown style={{ width: '15px', height: '15px' }} /> : <ChevronRight style={{ width: '15px', height: '15px' }} />}
                <span style={{ fontWeight: 700, color: NAVY, fontSize: '14px' }}>Checklist</span>
                {checklist.length > 0 && <span style={{ fontSize: '12px', color: '#6B7280' }}>{completedChecklist}/{checklist.length} complete</span>}
              </div>
              {checklist.length > 0 && (
                <div style={{ width: '72px', height: '5px', backgroundColor: '#E5E7EB', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: '9999px', backgroundColor: TEAL, width: `${checklist.length > 0 ? (completedChecklist / checklist.length) * 100 : 0}%` }} />
                </div>
              )}
            </button>
            {checklistOpen && (
              <div style={{ padding: '12px 16px' }}>
                {loadingChecklist ? (
                  <div style={{ textAlign: 'center', padding: '10px', color: '#6B7280', fontSize: '13px' }}>Loading…</div>
                ) : checklist.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '10px', color: '#9CA3AF', fontSize: '13px' }}>No checklist items yet</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px' }}>
                    {checklist.map((item) => (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 8px', borderRadius: '6px', backgroundColor: item.completed ? '#F0FDF4' : 'transparent' }}>
                        <input type="checkbox" checked={item.completed} onChange={() => handleToggleChecklistItem(item)} style={{ width: '14px', height: '14px', cursor: 'pointer', accentColor: TEAL }} />
                        <span style={{ flex: 1, fontSize: '13px', color: item.completed ? '#9CA3AF' : '#111827', textDecoration: item.completed ? 'line-through' : 'none' }}>{item.text}</span>
                        <button onClick={() => handleDeleteChecklistItem(item.id)} style={{ padding: '2px', background: 'none', border: 'none', cursor: 'pointer', color: RED, opacity: 0.6 }} title="Delete item">
                          <Trash style={{ width: '13px', height: '13px' }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text" value={newChecklistItem}
                    onChange={(e) => setNewChecklistItem(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddChecklistItem() }}
                    placeholder="Add item… (Enter to save)"
                    style={{ flex: 1, padding: '7px 10px', borderRadius: '7px', border: '1px solid #D1D5DB', fontSize: '13px', outline: 'none' }}
                  />
                  <button onClick={handleAddChecklistItem} style={{ padding: '7px 12px', backgroundColor: TEAL, color: 'white', borderRadius: '7px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700 }}>
                    <Plus style={{ width: '13px', height: '13px' }} /> Add
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── C) WATCHERS ── */}
          <div style={{ marginBottom: '20px', padding: '14px 16px', border: '1px solid #E5E7EB', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users style={{ width: '15px', height: '15px', color: NAVY }} />
                <span style={{ fontWeight: 700, color: NAVY, fontSize: '14px' }}>Watchers</span>
                <span style={{ fontSize: '12px', color: '#6B7280' }}>({watchers.length})</span>
              </div>
              <button onClick={() => setShowWatcherInput(!showWatcherInput)} style={{ padding: '4px 10px', backgroundColor: '#F0F9FF', color: TEAL, border: `1px solid ${TEAL}`, borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Plus style={{ width: '11px', height: '11px' }} /> Add Watcher
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              {watchers.map((w) => (
                <button
                  key={w.id} onClick={() => handleRemoveWatcher(w.id)}
                  title={`${w.name} — click to remove`}
                  style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: NAVY, color: 'white', border: '2px solid white', boxShadow: '0 0 0 1px #E5E7EB', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 700 }}
                >
                  {getInitials(w.name)}
                </button>
              ))}
              {watchers.length === 0 && !showWatcherInput && <span style={{ fontSize: '13px', color: '#9CA3AF' }}>No watchers yet</span>}
            </div>
            {showWatcherInput && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <input
                  type="text" value={watcherInput} autoFocus
                  onChange={(e) => setWatcherInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddWatcher() }}
                  placeholder="Watcher name…"
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '13px', outline: 'none' }}
                />
                <button onClick={handleAddWatcher} style={{ padding: '6px 12px', backgroundColor: TEAL, color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 700 }}>Add</button>
                <button onClick={() => { setShowWatcherInput(false); setWatcherInput('') }} style={{ padding: '6px 8px', backgroundColor: '#F3F4F6', color: '#374151', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>Cancel</button>
              </div>
            )}
          </div>

          {/* Workflow Section */}
          <div style={{ marginBottom: '24px', paddingTop: '24px', borderTop: '1px solid #E5E7EB' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#111827', marginBottom: '16px' }}>Workflow Information</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {task.requestedBy && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Requested By</label>
                  <p style={{ fontSize: '14px', color: '#111827', margin: 0 }}>{task.requestedBy}</p>
                </div>
              )}
              {task.category && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Category</label>
                  <span style={{ padding: '3px 8px', fontSize: '12px', fontWeight: 600, borderRadius: '9999px', backgroundColor: '#DBEAFE', color: '#1E40AF' }}>{task.category.replace(/_/g, ' ')}</span>
                </div>
              )}
              {task.tags && task.tags.length > 0 && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Tags</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {task.tags.map((tag, idx) => <span key={idx} style={{ padding: '3px 8px', backgroundColor: '#F3F4F6', color: '#1F2937', borderRadius: '4px', fontSize: '13px' }}>{tag}</span>)}
                  </div>
                </div>
              )}
              {task.clientImpact && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Client Impact</label>
                  <span style={{ padding: '3px 8px', fontSize: '12px', fontWeight: 600, borderRadius: '9999px', backgroundColor: task.clientImpact === 'HIGH' ? '#FEF2F2' : task.clientImpact === 'MEDIUM' ? '#FFFBEB' : '#F3F4F6', color: task.clientImpact === 'HIGH' ? '#991B1B' : task.clientImpact === 'MEDIUM' ? '#92400E' : '#1F2937' }}>{task.clientImpact}</span>
                </div>
              )}
              {task.estimatedEffort && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Estimated Effort</label>
                  <p style={{ fontSize: '14px', color: '#111827', margin: 0 }}>{task.estimatedEffort.replace(/_/g, ' ')}</p>
                </div>
              )}
              {task.requiresReview && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Requires Review</label>
                  <span style={{ padding: '3px 8px', fontSize: '12px', fontWeight: 600, borderRadius: '9999px', backgroundColor: '#FEF3C7', color: '#92400E' }}>Yes</span>
                </div>
              )}
              {task.reviewerName && (
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Reviewer</label>
                  <p style={{ fontSize: '14px', color: '#111827', margin: 0 }}>{task.reviewerName}</p>
                </div>
              )}
            </div>
            {task.nextStep && (
              <div style={{ marginTop: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Next Step</label>
                <div style={{ padding: '10px 12px', backgroundColor: '#EFF6FF', borderRadius: '8px', border: '1px solid #BFDBFE' }}>
                  <p style={{ fontSize: '14px', color: '#111827', whiteSpace: 'pre-wrap', margin: 0 }}>{task.nextStep}</p>
                </div>
              </div>
            )}
            {(task.outcome || task.resolutionLink) && (
              <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {task.outcome && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Outcome / Resolution</label>
                    <div style={{ padding: '10px 12px', backgroundColor: '#F0FDF4', borderRadius: '8px', border: '1px solid #BBF7D0' }}>
                      <p style={{ fontSize: '14px', color: '#111827', whiteSpace: 'pre-wrap', margin: 0 }}>{task.outcome}</p>
                    </div>
                  </div>
                )}
                {task.resolutionLink && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>Resolution Link</label>
                    <a href={task.resolutionLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: '14px', color: BLUE, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {task.resolutionLink} <ExternalLink style={{ width: '12px', height: '12px' }} />
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Attachments */}
          <div style={{ marginBottom: '24px', paddingTop: '24px', borderTop: '1px solid #E5E7EB' }}>
            <TaskAttachments
              taskId={task.id} userId={userId} userName={userName}
              onUpdate={async () => {
                await onUpdate()
                const r = await fetch(`/api/tasks/${task.id}`)
                if (r.ok) setTask(await r.json())
              }}
            />
          </div>

          {/* ── D) COMMENTS ── */}
          <div style={{ marginBottom: '24px', paddingTop: '24px', borderTop: '1px solid #E5E7EB' }}>
            <button
              onClick={() => setCommentsOpen(!commentsOpen)}
              style={{ width: '100%', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              {commentsOpen ? <ChevronDown style={{ width: '15px', height: '15px' }} /> : <ChevronRight style={{ width: '15px', height: '15px' }} />}
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0 }}>Comments</h3>
              {comments.length > 0 && <span style={{ fontSize: '13px', color: '#6B7280' }}>({comments.length})</span>}
            </button>
            {commentsOpen && (
              <>
                {comments.length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#9CA3AF', textAlign: 'center', padding: '12px', margin: 0 }}>No comments yet. Be the first!</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '16px' }}>
                    {comments.map((c) => (
                      <div key={c.id} style={{ display: 'flex', gap: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: NAVY, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, flexShrink: 0 }}>
                          {getInitials(c.authorName)}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 600, fontSize: '13px', color: '#111827' }}>{c.authorName}</span>
                            <span style={{ fontSize: '11px', color: '#9CA3AF' }}>{formatRelative(c.createdAt)}</span>
                          </div>
                          <div style={{ padding: '10px 12px', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '13px', color: '#374151', lineHeight: 1.6 }}>
                            <CommentContent content={c.content} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: TEAL, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, flexShrink: 0 }}>
                    {getInitials(userName)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Add a comment… Use @name to mention someone"
                      rows={3}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '13px', resize: 'vertical', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.5 }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                      <button
                        onClick={handlePostComment} disabled={postingComment || !newComment.trim()}
                        style={{ padding: '8px 18px', backgroundColor: BLUE, color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '13px', opacity: postingComment || !newComment.trim() ? 0.5 : 1 }}
                      >
                        {postingComment ? 'Posting…' : 'Post'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Audit Log */}
          <div style={{ marginBottom: '24px' }}>
            <TaskAuditLog taskId={task.id} />
          </div>

          {/* Metadata */}
          <div style={{ paddingTop: '24px', borderTop: '1px solid #E5E7EB' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '12px' }}>Metadata</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6B7280' }}>Created:</span>
                <span style={{ color: '#111827', fontWeight: 500 }}>{formatDate(task.createdAt, true)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6B7280' }}>Last Updated:</span>
                <span style={{ color: '#111827', fontWeight: 500 }}>{formatDate(task.updatedAt, true)}</span>
              </div>
              {task.completedAt && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6B7280' }}>Completed:</span>
                  <span style={{ color: '#111827', fontWeight: 500 }}>{formatDate(task.completedAt, true)}</span>
                </div>
              )}
              {task.reminderAt && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6B7280' }}>Reminder:</span>
                  <span style={{ color: '#111827', fontWeight: 500 }}>{formatDate(task.reminderAt, true)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ marginTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {task.projectId && task.project && (
              <button onClick={() => { router.push(`/projects/${task.project!.id}`); onClose() }} style={{ padding: '8px 16px', backgroundColor: BLUE, color: 'white', borderRadius: '8px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px', border: 'none', cursor: 'pointer' }}>
                <ExternalLink style={{ width: '16px', height: '16px' }} /> Open Project
              </button>
            )}
            {task.clientId && (
              <button onClick={() => { router.push(`/clients/${task.clientId}`); onClose() }} style={{ padding: '8px 16px', backgroundColor: '#4B5563', color: 'white', borderRadius: '8px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px', border: 'none', cursor: 'pointer' }}>
                <User style={{ width: '16px', height: '16px' }} /> View Client
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Click outside to close pickers */}
      {(showAssigneePicker || showStatusPicker || showPriorityPicker) && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => { setShowAssigneePicker(false); setShowStatusPicker(false); setShowPriorityPicker(false) }} />
      )}
      <div style={{ flex: 1 }} onClick={onClose} />
    </div>
  )
}
