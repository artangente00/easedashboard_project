'use client'

import { useEffect, useState, useRef, useImperativeHandle, forwardRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  X, Trash2, ExternalLink, AlertCircle, Send, ChevronDown, ChevronRight,
  Tag, AlertTriangle, Calendar, User, Clock, Plus,
} from 'lucide-react'
import TaskComments from '@/app/tasks/components/TaskComments'
import TaskAttachments from '@/app/tasks/components/TaskAttachments'
import RelatedTicketsCard from '@/components/tickets/RelatedTicketsCard'
import SendEmailModal from '@/components/tickets/SendEmailModal'
import TasksSplitPaneActivity from './TasksSplitPaneActivity'
import DescriptionEditor from './DescriptionEditor'
import SubtasksPanel from './SubtasksPanel'
import ChecklistPanel from './ChecklistPanel'
import WatchersPanel from './WatchersPanel'
import type { SplitPaneTask } from './types'
import {
  ChipButton,
  SelectPopover,
  DatePopover,
  TextPopover,
  TextareaPopover,
  TagsPopover,
  BooleanPopover,
} from './inlineEditors'

export interface TasksSplitPaneDetailHandle {
  focusComment: () => void
  /** Routes through the same required-field gate as clicking Status → Done. */
  markDone: () => void
}

interface Props {
  taskId: string
  initialTask?: SplitPaneTask | null
  scope: 'global' | 'client'
  userId: string
  userName: string
  isClientViewer: boolean
  onClose: () => void
  onTaskChanged: () => void
  onTaskDeleted: () => void
  /** Navigate the split-pane to a different task (e.g., clicking a subtask). */
  onNavigateToTask?: (id: string) => void
}

// ── Status / Priority / Waiting-On enum tables ────────────────────────────
// Storage is lowercase canonical form (matches backend state machine).
// Display labels are user-friendly. Aliases handle legacy mixed-case data.
const STATUS_OPTIONS = [
  { value: 'pending', label: 'Not Started', bg: '#F3F4F6', fg: '#1F2937' },
  { value: 'in_progress', label: 'In Progress', bg: '#DBEAFE', fg: '#1E40AF' },
  { value: 'waiting', label: 'Waiting', bg: '#FEF3C7', fg: '#92400E' },
  { value: 'completed', label: 'Done', bg: '#DCFCE7', fg: '#166534' },
  { value: 'cancelled', label: 'Cancelled', bg: '#F3F4F6', fg: '#4B5563' },
]

// Aliases map legacy display-form values → canonical storage form.
const STATUS_ALIASES: Record<string, string> = {
  'done': 'completed',
  'not_started': 'pending',
  'open': 'pending',
}

function canonicalStatus(s?: string | null): string {
  if (!s) return 'pending'
  const lower = s.toLowerCase()
  return STATUS_ALIASES[lower] ?? lower
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', bg: '#9CA3AF', fg: '#1F2937' },
  { value: 'medium', label: 'Medium', bg: '#3B82F6', fg: '#1F2937' },
  { value: 'high', label: 'High', bg: '#F97316', fg: '#9A3412' },
  { value: 'critical', label: 'Critical', bg: '#DC2626', fg: '#991B1B' },
]

const WAITING_ON_OPTIONS = [
  { value: 'NONE', label: 'Not waiting' },
  { value: 'CLIENT', label: 'Client' },
  { value: 'REGULATOR', label: 'Regulator' },
  { value: 'VENDOR', label: 'Vendor' },
  { value: 'INTERNAL', label: 'Internal team' },
]

const CATEGORY_OPTIONS = [
  { value: 'LICENSING', label: 'Licensing' },
  { value: 'AUDIT', label: 'Audit' },
  { value: 'POLICIES', label: 'Policies' },
  { value: 'EXAM', label: 'Exam' },
  { value: 'INTERNAL_OPS', label: 'Internal Ops' },
  { value: 'COMPLIANCE', label: 'Compliance' },
  { value: 'TRAINING', label: 'Training' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'HR', label: 'HR' },
  { value: 'OTHER', label: 'Other' },
]

const CLIENT_IMPACT_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
]

const ESTIMATED_EFFORT_OPTIONS = [
  { value: 'QUICK', label: 'Quick (< 1h)' },
  { value: 'SHORT', label: 'Short (< 1 day)' },
  { value: 'MEDIUM', label: 'Medium (1–3 days)' },
  { value: 'LONG', label: 'Long (week)' },
  { value: 'EXTENDED', label: 'Extended (multi-week)' },
]

const TYPE_OPTIONS = [
  { value: 'task', label: 'Task' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'document', label: 'Document' },
  { value: 'review', label: 'Review' },
  { value: 'audit', label: 'Audit' },
]

const TERMINAL_STATUSES = new Set(['completed', 'cancelled'])
const isTerminal = (status?: string | null) => !!(status && TERMINAL_STATUSES.has(canonicalStatus(status)))

function formatDate(s?: string | null): string {
  if (!s) return ''
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatDateTime(s?: string | null): string {
  if (!s) return ''
  return new Date(s).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function statusOption(value?: string | null) {
  if (!value) return STATUS_OPTIONS[0]
  return STATUS_OPTIONS.find((o) => o.value === canonicalStatus(value)) ?? STATUS_OPTIONS[0]
}

function priorityOption(value?: string | null) {
  if (!value) return PRIORITY_OPTIONS[1]
  return PRIORITY_OPTIONS.find((o) => o.value === value.toLowerCase()) ?? PRIORITY_OPTIONS[1]
}

function waitingOnOption(value?: string | null) {
  if (!value) return WAITING_ON_OPTIONS[0]
  return WAITING_ON_OPTIONS.find((o) => o.value === value.toUpperCase()) ?? WAITING_ON_OPTIONS[0]
}

const TasksSplitPaneDetail = forwardRef<TasksSplitPaneDetailHandle, Props>(function TasksSplitPaneDetail(
  { taskId, initialTask, scope, userId, userName, isClientViewer, onClose, onTaskChanged, onTaskDeleted, onNavigateToTask },
  ref
) {
  const router = useRouter()
  const [task, setTask] = useState<SplitPaneTask | null>(initialTask ?? null)
  const [loading, setLoading] = useState(!initialTask)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [recurrenceOpen, setRecurrenceOpen] = useState(false)
  // Bumping this triggers Activity to refetch (after PATCH or comment events).
  const [activityVersion, setActivityVersion] = useState(0)
  // Tabbed Activity/Comments card. Default to Comments — most-used.
  const [activityTab, setActivityTab] = useState<'comments' | 'activity'>('comments')
  const commentsRef = useRef<HTMLDivElement | null>(null)

  // Anchors for the inline-edit popovers (one ref per editable chip).
  const titleRef = useRef<HTMLHeadingElement | null>(null)
  const statusAnchor = useRef<HTMLButtonElement | null>(null)
  const priorityAnchor = useRef<HTMLButtonElement | null>(null)
  const dueAnchor = useRef<HTMLButtonElement | null>(null)
  const reminderAnchor = useRef<HTMLButtonElement | null>(null)
  const waitingOnAnchor = useRef<HTMLButtonElement | null>(null)
  const waitingSinceAnchor = useRef<HTMLButtonElement | null>(null)
  const typeAnchor = useRef<HTMLButtonElement | null>(null)
  const requestedByAnchor = useRef<HTMLButtonElement | null>(null)
  const categoryAnchor = useRef<HTMLButtonElement | null>(null)
  const tagsAnchor = useRef<HTMLButtonElement | null>(null)
  const clientImpactAnchor = useRef<HTMLButtonElement | null>(null)
  const estimatedEffortAnchor = useRef<HTMLButtonElement | null>(null)
  const requiresReviewAnchor = useRef<HTMLButtonElement | null>(null)
  const reviewerAnchor = useRef<HTMLButtonElement | null>(null)
  const nextStepAnchor = useRef<HTMLButtonElement | null>(null)
  const outcomeAnchor = useRef<HTMLButtonElement | null>(null)
  const resolutionAnchor = useRef<HTMLButtonElement | null>(null)
  type OpenKey =
    | 'status' | 'priority' | 'due' | 'reminder' | 'waitingOn' | 'waitingSince' | 'type'
    | 'requestedBy' | 'category' | 'tags' | 'clientImpact' | 'estimatedEffort'
    | 'requiresReview' | 'reviewer' | 'nextStep' | 'outcome' | 'resolution'
  const [open, setOpen] = useState<OpenKey | null>(null)

  useImperativeHandle(ref, () => ({
    focusComment: () => {
      setActivityTab('comments')
      // Wait a tick for the tab content to mount before focusing the textarea.
      setTimeout(() => {
        const el = commentsRef.current
        if (!el) return
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        const ta = el.querySelector('textarea, input[type="text"]') as HTMLElement | null
        ta?.focus()
      }, 0)
    },
    markDone: () => { void handleStatusChange('completed') },
  }))

  // Show row data immediately, then fetch full detail. AbortController on rapid clicks.
  useEffect(() => {
    if (initialTask && initialTask.id === taskId) setTask(initialTask)
  }, [initialTask, taskId])

  useEffect(() => {
    if (!taskId) return
    const ac = new AbortController()
    let cancelled = false
    setLoading(!initialTask || initialTask.id !== taskId)

    fetch(`/api/tasks/${taskId}`, { signal: ac.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return
        setTask(data)
        setLoading(false)
      })
      .catch((err) => { if (err?.name !== 'AbortError') setLoading(false) })

    return () => { cancelled = true; ac.abort() }
  }, [taskId, initialTask])

  const reload = useCallback(async () => {
    try {
      const r = await fetch(`/api/tasks/${taskId}`)
      if (r.ok) setTask(await r.json())
    } catch {}
  }, [taskId])

  // ── PATCH helper. Optimistic merge + revert on failure. ──────────────────
  const patch = useCallback(async (changes: Partial<SplitPaneTask>) => {
    if (!task) return false
    const prev = task
    // Optimistic update
    setTask({ ...task, ...changes } as SplitPaneTask)
    try {
      const r = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...changes,
          modifiedById: userId,
          modifiedByName: userName,
        }),
      })
      if (!r.ok) {
        setTask(prev)
        return false
      }
      const updated = await r.json()
      setTask(updated)
      setActivityVersion((v) => v + 1)
      onTaskChanged()
      return true
    } catch {
      setTask(prev)
      return false
    }
  }, [task, userId, userName, onTaskChanged])

  // ── Required-field gate when transitioning to Done ──────────────────────
  const handleStatusChange = useCallback(async (next: string) => {
    if (!task) return
    setValidationError(null)

    if (canonicalStatus(next) === 'completed') {
      const missing: string[] = []
      if (!task.outcome) missing.push('Outcome')
      if (!task.resolutionLink) missing.push('Resolution Link')
      if (missing.length > 0) {
        setValidationError(`Cannot mark as Done. Required first: ${missing.join(' + ')}.`)
        return
      }
      await patch({ status: next, completedAt: new Date().toISOString() } as any)
      return
    }

    await patch({ status: next })
  }, [task, patch])

  const handleDelete = async () => {
    if (!task || !confirm('Are you sure you want to delete this task?')) return
    setIsDeleting(true)
    try {
      const r = await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' })
      if (r.ok || r.status === 204) onTaskDeleted()
      else alert('Failed to delete task')
    } catch {
      alert('Failed to delete task')
    } finally {
      setIsDeleting(false)
    }
  }

  if (loading && !task) {
    return <div style={{ padding: 32, color: '#6B7280', fontSize: 13 }}>Loading task…</div>
  }
  if (!task) {
    return <div style={{ padding: 32, color: '#9CA3AF', fontSize: 13 }}>Task not found</div>
  }

  const canEdit = !isClientViewer && (task.canEdit ?? true)
  const status = statusOption(task.status)
  const priority = priorityOption(task.priority)
  const waitOn = waitingOnOption(task.waitingOn)
  const isWaiting = task.waitingOn && task.waitingOn.toUpperCase() !== 'NONE'

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
      {/* Header — title (click-to-edit) + close/email/delete */}
      <div
        style={{
          padding: '18px 24px 14px',
          borderBottom: '1px solid #E5E7EB',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2
            ref={titleRef}
            contentEditable={canEdit}
            suppressContentEditableWarning
            spellCheck={false}
            onBlur={(e) => {
              const next = (e.currentTarget.textContent || '').trim()
              if (next && next !== task.name) patch({ name: next } as any)
              else e.currentTarget.textContent = task.name
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); (e.currentTarget as HTMLElement).blur() }
              if (e.key === 'Escape') {
                e.preventDefault();
                (e.currentTarget as HTMLElement).textContent = task.name;
                (e.currentTarget as HTMLElement).blur()
              }
            }}
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              color: '#1B3A5C',
              lineHeight: 1.25,
              wordBreak: 'break-word',
              outline: 'none',
              borderRadius: 4,
              padding: '2px 4px',
              marginLeft: -4,
            }}
            onMouseEnter={(e) => { if (canEdit) e.currentTarget.style.background = '#F9FAFB' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
          >
            {task.name}
          </h2>
          <div style={{ marginTop: 6, fontSize: 12, color: '#6B7280', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {task.projectId && task.project && (
              <button onClick={() => router.push(`/projects/${task.project!.id}`)} style={linkBtn}>
                {task.project.name} <ExternalLink size={12} />
              </button>
            )}
            {task.clientName && (
              scope === 'global' && task.clientId ? (
                <button
                  onClick={() => router.push(`/clients/${task.clientId}?tab=tasks&taskId=${task.id}`)}
                  style={linkBtn}
                  title="Open client profile"
                >
                  {task.clientName} <ExternalLink size={12} />
                </button>
              ) : (
                <span>{task.clientName}</span>
              )
            )}
            {task.serviceOrderName && (
              <span style={{ color: '#6B7280' }}>· {task.serviceOrderName}</span>
            )}
            {task.category && (
              <span style={{ padding: '1px 8px', fontSize: 11, fontWeight: 500, borderRadius: 9999, background: '#F3F4F6', color: '#374151' }}>
                {task.category.replace(/_/g, ' ')}
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {canEdit && task.clientId && (
            <button onClick={() => setShowEmailModal(true)} title="Send email" style={iconBtn('#035F9E')}>
              <Send size={16} />
            </button>
          )}
          {canEdit && (
            <button onClick={handleDelete} disabled={isDeleting} title="Delete" style={{ ...iconBtn('#DC2626'), opacity: isDeleting ? 0.5 : 1 }}>
              <Trash2 size={16} />
            </button>
          )}
          <button onClick={onClose} title="Close (Esc)" style={iconBtn('#6B7280')}>
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Body — single scroll */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        {/* Top frame — chip row 1 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8, alignItems: 'center' }}>
          <ChipButton
            innerRef={statusAnchor}
            onClick={() => canEdit && setOpen('status')}
            bg={status.bg}
            fg={status.fg}
            disabled={!canEdit}
            ariaLabel="Change status"
          >
            {isTerminal(task.status) && <span style={{ color: '#16A34A' }}>✓</span>}
            {status.label} <ChevronDown size={12} />
          </ChipButton>

          <ChipButton
            innerRef={priorityAnchor}
            onClick={() => canEdit && setOpen('priority')}
            bg="#F3F4F6"
            fg="#1F2937"
            disabled={!canEdit}
            ariaLabel="Change priority"
          >
            <span style={{ width: 8, height: 8, borderRadius: 9999, background: priority.bg }} />
            {priority.label} <ChevronDown size={12} />
          </ChipButton>

          <ChipButton
            innerRef={dueAnchor}
            onClick={() => canEdit && setOpen('due')}
            outlined={!task.dueDate}
            bg="#EFF6FF"
            fg="#1D4ED8"
            disabled={!canEdit}
            ariaLabel="Change due date"
          >
            <Calendar size={12} /> {task.dueDate ? formatDate(task.dueDate) : 'Add due date'}
          </ChipButton>

          <ChipButton
            innerRef={requestedByAnchor /* re-purposed as assignee anchor below; use textPopover for assignee text */}
            onClick={() => {}}
            outlined
            disabled
          >
            <User size={12} /> {task.assigneeName || 'Unassigned'}
          </ChipButton>
        </div>

        {/* Top frame — chip row 2: Waiting On + Waiting Since (compliance-first) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, alignItems: 'center' }}>
          <ChipButton
            innerRef={waitingOnAnchor}
            onClick={() => canEdit && setOpen('waitingOn')}
            bg={isWaiting ? '#FEF3C7' : '#F3F4F6'}
            fg={isWaiting ? '#92400E' : '#6B7280'}
            disabled={!canEdit}
            ariaLabel="Change waiting on"
          >
            <Clock size={12} /> Waiting on: {waitOn.label} <ChevronDown size={12} />
          </ChipButton>
          {isWaiting && (
            <ChipButton
              innerRef={waitingSinceAnchor}
              onClick={() => canEdit && setOpen('waitingSince')}
              outlined={!task.waitingSince}
              bg="#FEF3C7"
              fg="#92400E"
              disabled={!canEdit}
              ariaLabel="Change waiting since"
            >
              {task.waitingSince ? `Since ${formatDate(task.waitingSince)}` : <><Plus size={11} /> Set waiting since</>}
            </ChipButton>
          )}
          <ChipButton
            innerRef={typeAnchor}
            onClick={() => canEdit && setOpen('type')}
            outlined={!task.taskType && !task.type}
            disabled={!canEdit}
            ariaLabel="Change type"
          >
            {(task.taskType || task.type) ? `Type: ${(task.taskType || task.type)?.replace(/_/g, ' ')}` : <><Plus size={11} /> Set type</>}
          </ChipButton>
        </div>

        {/* Validation error from required-field gate */}
        {validationError && (
          <div style={{ padding: 12, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={16} color="#DC2626" />
            <span style={{ fontSize: 13, color: '#991B1B' }}>{validationError}</span>
            <button onClick={() => setValidationError(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#991B1B', fontSize: 12 }}>Dismiss</button>
          </div>
        )}

        {/* Blocked banner */}
        {task.isBlocked && (
          <div style={{ padding: 12, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <AlertCircle size={16} color="#DC2626" />
              <span style={{ fontWeight: 600, color: '#991B1B', fontSize: 13 }}>Task is blocked</span>
            </div>
            {task.blockedReason && (
              <p style={{ margin: 0, fontSize: 13, color: '#7F1D1D' }}>{task.blockedReason}</p>
            )}
          </div>
        )}

        {/* Description — always-on inline editor (Notion-style).
            Click anywhere to start typing; debounced autosave on blur. */}
        <Section title="Description">
          <DescriptionEditor
            taskId={task.id}
            initial={task.details ?? ''}
            disabled={!canEdit}
            onSave={(v) => patch({ details: v || null } as any)}
          />
        </Section>

        {/* Workflow — collapsed by default; expand to view/edit metadata */}
        <Section title="Workflow Information" defaultOpen={false}>
          <Grid2>
            <FieldRow label="Requested By">
              <ChipButton
                innerRef={requestedByAnchor}
                onClick={() => canEdit && setOpen('requestedBy')}
                outlined={!task.requestedBy}
                disabled={!canEdit}
              >
                {task.requestedBy || <><Plus size={11} /> Add requester</>}
              </ChipButton>
            </FieldRow>

            <FieldRow label="Category">
              <ChipButton
                innerRef={categoryAnchor}
                onClick={() => canEdit && setOpen('category')}
                outlined={!task.category}
                disabled={!canEdit}
              >
                {task.category ? task.category.replace(/_/g, ' ') : <><Plus size={11} /> Pick category</>} <ChevronDown size={12} />
              </ChipButton>
            </FieldRow>

            <FieldRow label="Tags">
              <ChipButton
                innerRef={tagsAnchor}
                onClick={() => canEdit && setOpen('tags')}
                outlined={!task.tags || task.tags.length === 0}
                disabled={!canEdit}
              >
                {task.tags && task.tags.length > 0 ? (
                  <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                    {task.tags.slice(0, 3).map((t) => (
                      <span key={t} style={{ padding: '1px 6px', fontSize: 10, borderRadius: 9999, background: '#F3F4F6', color: '#374151' }}>{t}</span>
                    ))}
                    {task.tags.length > 3 && <span style={{ fontSize: 11, color: '#6B7280' }}>+{task.tags.length - 3}</span>}
                  </span>
                ) : (
                  <><Plus size={11} /> Add tags</>
                )}
              </ChipButton>
            </FieldRow>

            <FieldRow label="Client Impact">
              <ChipButton
                innerRef={clientImpactAnchor}
                onClick={() => canEdit && setOpen('clientImpact')}
                outlined={!task.clientImpact}
                disabled={!canEdit}
              >
                {task.clientImpact || <><Plus size={11} /> Set impact</>} <ChevronDown size={12} />
              </ChipButton>
            </FieldRow>

            <FieldRow label="Estimated Effort">
              <ChipButton
                innerRef={estimatedEffortAnchor}
                onClick={() => canEdit && setOpen('estimatedEffort')}
                outlined={!task.estimatedEffort}
                disabled={!canEdit}
              >
                {task.estimatedEffort || <><Plus size={11} /> Estimate effort</>} <ChevronDown size={12} />
              </ChipButton>
            </FieldRow>

            <FieldRow label="Requires Review">
              <ChipButton
                innerRef={requiresReviewAnchor}
                onClick={() => canEdit && setOpen('requiresReview')}
                outlined={task.requiresReview == null}
                disabled={!canEdit}
              >
                {task.requiresReview == null ? <><Plus size={11} /> Set</> : task.requiresReview ? 'Yes' : 'No'} <ChevronDown size={12} />
              </ChipButton>
            </FieldRow>

            <FieldRow label={
              <>
                Reviewer
                {task.requiresReview && !task.reviewerName && (
                  <AlertTriangle size={12} color="#F59E0B" style={{ marginLeft: 4, verticalAlign: '-2px' }} />
                )}
              </>
            }>
              <ChipButton
                innerRef={reviewerAnchor}
                onClick={() => canEdit && setOpen('reviewer')}
                outlined={!task.reviewerName}
                disabled={!canEdit}
              >
                {task.reviewerName || <><Plus size={11} /> Assign reviewer</>}
              </ChipButton>
            </FieldRow>

            <FieldRow label="Reminder">
              <ChipButton
                innerRef={reminderAnchor}
                onClick={() => canEdit && setOpen('reminder')}
                outlined={!task.reminderAt}
                disabled={!canEdit}
              >
                {task.reminderAt ? formatDate(task.reminderAt) : <><Plus size={11} /> Set reminder</>}
              </ChipButton>
            </FieldRow>

            {task.dependsOnTaskId && (
              <FieldRow label="Blocked By">
                <button
                  onClick={() => onNavigateToTask?.(task.dependsOnTaskId as string)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 8px', fontSize: 12, fontWeight: 500,
                    borderRadius: 9999, background: '#FEE2E2', color: '#991B1B',
                    border: 'none', cursor: 'pointer',
                  }}
                  title="Open the blocking task"
                >
                  Open task →
                </button>
              </FieldRow>
            )}
            {task.parentTaskId && (
              <FieldRow label="Parent task">
                <button
                  onClick={() => onNavigateToTask?.(task.parentTaskId as string)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 8px', fontSize: 12, fontWeight: 500,
                    borderRadius: 9999, background: '#DBEAFE', color: '#1D4ED8',
                    border: 'none', cursor: 'pointer',
                  }}
                  title="Open the parent task"
                >
                  Open parent →
                </button>
              </FieldRow>
            )}
          </Grid2>

          {/* Long-text fields stack below the grid */}
          <FullField
            label="Next Step"
            value={task.nextStep}
            placeholder="What's the next action?"
            anchor={nextStepAnchor}
            onClick={() => canEdit && setOpen('nextStep')}
            canEdit={canEdit}
          />
          <FullField
            label={
              <>
                Outcome
                {!task.outcome && canonicalStatus(task.status) === 'in_progress' && (
                  <span title="Required to mark Done" style={{ marginLeft: 4 }}>
                    <AlertTriangle size={12} color="#F59E0B" style={{ verticalAlign: '-2px' }} />
                  </span>
                )}
              </>
            }
            value={task.outcome}
            placeholder="Outcome (required to mark Done)"
            anchor={outcomeAnchor}
            onClick={() => canEdit && setOpen('outcome')}
            canEdit={canEdit}
          />
          <FullField
            label={
              <>
                Resolution Link
                {!task.resolutionLink && canonicalStatus(task.status) === 'in_progress' && (
                  <span title="Required to mark Done" style={{ marginLeft: 4 }}>
                    <AlertTriangle size={12} color="#F59E0B" style={{ verticalAlign: '-2px' }} />
                  </span>
                )}
              </>
            }
            value={task.resolutionLink}
            placeholder="Add resolution link (required to mark Done)"
            anchor={resolutionAnchor}
            onClick={() => canEdit && setOpen('resolution')}
            canEdit={canEdit}
            renderValue={(v) => <a href={v} target="_blank" rel="noreferrer" style={{ color: '#035F9E' }}>{v}</a>}
          />
        </Section>

        {/* Recurrence — collapsed unless recurring */}
        {task.isRecurring && (
          <Section title="Recurrence" defaultOpen={false}>
            <Grid2>
              <FieldRow label="Pattern"><span style={textVal}>{task.recurrencePattern || '—'}</span></FieldRow>
              <FieldRow label="Interval"><span style={textVal}>{task.recurrenceInterval ?? '—'}</span></FieldRow>
              {task.recurrenceDaysOfWeek && task.recurrenceDaysOfWeek.length > 0 && (
                <FieldRow label="Days of week"><span style={textVal}>{task.recurrenceDaysOfWeek.join(', ')}</span></FieldRow>
              )}
              {task.nextOccurrenceDate && (
                <FieldRow label="Next occurrence"><span style={textVal}>{formatDate(task.nextOccurrenceDate)}</span></FieldRow>
              )}
            </Grid2>
          </Section>
        )}

        {/* Subtasks — child tasks via parent_task_id */}
        <Section title="Subtasks" defaultOpen={false}>
          <SubtasksPanel
            taskId={task.id}
            parentTask={{
              id: task.id,
              clientId: task.clientId,
              projectId: task.projectId,
              serviceOrderId: task.serviceOrderId,
              isInternal: task.isInternal,
              internalTaskType: task.internalTaskType,
            }}
            canEdit={canEdit}
            userId={userId}
            userName={userName}
            reloadKey={activityVersion}
            onChange={() => setActivityVersion((v) => v + 1)}
            onSelectSubtask={(id) => onNavigateToTask?.(id)}
          />
        </Section>

        {/* Checklist — task-level checkable items (no separate task records) */}
        <Section title="Checklist" defaultOpen={false}>
          <ChecklistPanel
            taskId={task.id}
            canEdit={canEdit}
            userName={userName}
            reloadKey={activityVersion}
            onChange={() => setActivityVersion((v) => v + 1)}
          />
        </Section>

        {/* Watchers — users notified on changes */}
        <Section title="Watchers" defaultOpen={false}>
          <WatchersPanel
            taskId={task.id}
            canEdit={canEdit}
            currentUserId={userId}
            currentUserName={userName}
            reloadKey={activityVersion}
            onChange={() => setActivityVersion((v) => v + 1)}
          />
        </Section>

        {/* Related tickets */}
        {task.clientId && (
          <Section title="Related Tickets" defaultOpen={false}>
            <RelatedTicketsCard
              relatedType="task"
              relatedId={task.id}
              clientId={task.clientId}
              isReadOnly={isClientViewer}
            />
          </Section>
        )}

        {/* Activity / Comments — tabbed inside one card.
            Default tab: Comments (most-used); Activity is one click away. */}
        <div ref={commentsRef} style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, marginBottom: 16, overflow: 'hidden' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB' }}>
            {(['comments', 'activity'] as const).map((t) => {
              const isActive = activityTab === t
              return (
                <button
                  key={t}
                  onClick={() => setActivityTab(t)}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    background: isActive ? '#FFFFFF' : '#FAFBFC',
                    border: 'none',
                    borderBottom: isActive ? '2px solid #035F9E' : '2px solid transparent',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    color: isActive ? '#035F9E' : '#6B7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {t === 'comments' ? 'Comments' : 'Activity'}
                </button>
              )
            })}
          </div>
          <div style={{ padding: 16 }}>
            {activityTab === 'comments' ? (
              <TaskComments
                taskId={task.id}
                userId={userId}
                userName={userName}
                onUpdate={async () => { await reload(); setActivityVersion((v) => v + 1) }}
              />
            ) : (
              <TasksSplitPaneActivity taskId={task.id} reloadKey={activityVersion} />
            )}
          </div>
        </div>

        {/* Attachments */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, padding: 16, marginBottom: 16 }}>
          <TaskAttachments taskId={task.id} userId={userId} userName={userName} />
        </div>

        {/* Metadata */}
        <div style={{ fontSize: 11, color: '#9CA3AF', display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {task.createdAt && <span>Created {formatDateTime(task.createdAt)}{task.createdByName ? ` by ${task.createdByName}` : ''}</span>}
          {task.updatedAt && <span>Updated {formatDateTime(task.updatedAt)}{task.modifiedByName ? ` by ${task.modifiedByName}` : ''}</span>}
          {task.completedAt && <span>Completed {formatDateTime(task.completedAt)}</span>}
        </div>
      </div>

      {/* ── Inline edit popovers ──────────────────────────────────────────── */}
      <SelectPopover
        anchor={statusAnchor}
        open={open === 'status'}
        onClose={() => setOpen(null)}
        options={STATUS_OPTIONS}
        current={canonicalStatus(task.status)}
        onPick={handleStatusChange}
      />
      <SelectPopover
        anchor={priorityAnchor}
        open={open === 'priority'}
        onClose={() => setOpen(null)}
        options={PRIORITY_OPTIONS}
        current={task.priority?.toLowerCase()}
        onPick={(v) => patch({ priority: v } as any)}
      />
      <DatePopover
        anchor={dueAnchor}
        open={open === 'due'}
        onClose={() => setOpen(null)}
        value={task.dueDate ?? null}
        onChange={(v) => patch({ dueDate: v } as any)}
      />
      <DatePopover
        anchor={reminderAnchor}
        open={open === 'reminder'}
        onClose={() => setOpen(null)}
        value={task.reminderAt ?? null}
        onChange={(v) => patch({ reminderAt: v } as any)}
      />
      <SelectPopover
        anchor={waitingOnAnchor}
        open={open === 'waitingOn'}
        onClose={() => setOpen(null)}
        options={WAITING_ON_OPTIONS}
        current={(task.waitingOn || 'NONE').toUpperCase()}
        onPick={(v) => patch({ waitingOn: v } as any)}
      />
      <DatePopover
        anchor={waitingSinceAnchor}
        open={open === 'waitingSince'}
        onClose={() => setOpen(null)}
        value={task.waitingSince ?? null}
        onChange={(v) => patch({ waitingSince: v } as any)}
      />
      <SelectPopover
        anchor={typeAnchor}
        open={open === 'type'}
        onClose={() => setOpen(null)}
        options={TYPE_OPTIONS}
        current={(task.taskType || task.type)?.toLowerCase()}
        onPick={(v) => patch({ taskType: v } as any)}
      />
      <TextPopover
        anchor={requestedByAnchor}
        open={open === 'requestedBy'}
        onClose={() => setOpen(null)}
        value={task.requestedBy ?? null}
        placeholder="Person's name"
        onChange={(v) => patch({ requestedBy: v } as any)}
      />
      <SelectPopover
        anchor={categoryAnchor}
        open={open === 'category'}
        onClose={() => setOpen(null)}
        options={CATEGORY_OPTIONS}
        current={task.category ?? null}
        onPick={(v) => patch({ category: v } as any)}
      />
      <TagsPopover
        anchor={tagsAnchor}
        open={open === 'tags'}
        onClose={() => setOpen(null)}
        value={task.tags ?? null}
        onChange={(v) => patch({ tags: v } as any)}
      />
      <SelectPopover
        anchor={clientImpactAnchor}
        open={open === 'clientImpact'}
        onClose={() => setOpen(null)}
        options={CLIENT_IMPACT_OPTIONS}
        current={task.clientImpact ?? null}
        onPick={(v) => patch({ clientImpact: v } as any)}
      />
      <SelectPopover
        anchor={estimatedEffortAnchor}
        open={open === 'estimatedEffort'}
        onClose={() => setOpen(null)}
        options={ESTIMATED_EFFORT_OPTIONS}
        current={task.estimatedEffort ?? null}
        onPick={(v) => patch({ estimatedEffort: v } as any)}
      />
      <BooleanPopover
        anchor={requiresReviewAnchor}
        open={open === 'requiresReview'}
        onClose={() => setOpen(null)}
        value={task.requiresReview ?? null}
        onChange={(v) => patch({ requiresReview: v } as any)}
      />
      <TextPopover
        anchor={reviewerAnchor}
        open={open === 'reviewer'}
        onClose={() => setOpen(null)}
        value={task.reviewerName ?? null}
        placeholder="Reviewer name"
        onChange={(v) => patch({ reviewerName: v } as any)}
      />
      <TextareaPopover
        anchor={nextStepAnchor}
        open={open === 'nextStep'}
        onClose={() => setOpen(null)}
        value={task.nextStep ?? null}
        placeholder="What's the next action?"
        onChange={(v) => patch({ nextStep: v } as any)}
      />
      <TextareaPopover
        anchor={outcomeAnchor}
        open={open === 'outcome'}
        onClose={() => setOpen(null)}
        value={task.outcome ?? null}
        placeholder="Outcome / resolution"
        onChange={(v) => patch({ outcome: v } as any)}
      />
      <TextPopover
        anchor={resolutionAnchor}
        open={open === 'resolution'}
        onClose={() => setOpen(null)}
        value={task.resolutionLink ?? null}
        placeholder="https://…"
        onChange={(v) => patch({ resolutionLink: v } as any)}
      />
      {showEmailModal && task.clientId && (
        <SendEmailModal
          isOpen={showEmailModal}
          onClose={() => setShowEmailModal(false)}
          onSuccess={() => { reload() }}
          clientId={task.clientId}
          relatedType="task"
          relatedId={task.id}
          relatedName={task.name}
          defaultSubject={`Task: ${task.name}`}
          defaultBody={task.details ? `Regarding task: ${task.name}\n\n${task.details}` : `Regarding task: ${task.name}`}
        />
      )}
    </div>
  )
})

export default TasksSplitPaneDetail

// ── Style helpers ──────────────────────────────────────────────────────────
const linkBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '2px 8px',
  fontSize: 12,
  fontWeight: 500,
  borderRadius: 9999,
  background: '#DBEAFE',
  color: '#1D4ED8',
  border: 'none',
  cursor: 'pointer',
}

function iconBtn(color: string): React.CSSProperties {
  return {
    background: 'none',
    border: '1px solid #E5E7EB',
    cursor: 'pointer',
    padding: 6,
    borderRadius: 6,
    color,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }
}

const textVal: React.CSSProperties = { fontSize: 13, color: '#111827' }

function FieldRow({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div>{children}</div>
    </div>
  )
}

function Grid2({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, columnGap: 16 }}>
      {children}
    </div>
  )
}

interface FullFieldProps {
  label: React.ReactNode
  value: string | null | undefined
  placeholder: string
  anchor: React.RefObject<HTMLButtonElement>
  onClick: () => void
  canEdit: boolean
  renderValue?: (v: string) => React.ReactNode
}

function FullField({ label, value, placeholder, anchor, onClick, canEdit, renderValue }: FullFieldProps) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
        {label}
      </div>
      <button
        ref={anchor}
        onClick={onClick}
        disabled={!canEdit}
        style={{
          display: 'block',
          width: '100%',
          padding: '8px 10px',
          background: value ? '#FFFFFF' : '#FAFBFC',
          border: '1px dashed ' + (value ? '#E5E7EB' : '#D1D5DB'),
          borderRadius: 4,
          fontSize: 13,
          color: value ? '#111827' : '#9CA3AF',
          textAlign: 'left',
          cursor: canEdit ? 'text' : 'default',
          whiteSpace: 'pre-wrap',
          fontFamily: 'inherit',
        }}
      >
        {value ? (renderValue ? renderValue(value) : value) : placeholder}
      </button>
    </div>
  )
}

interface SectionProps {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

function Section({ title, children, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div style={{ marginBottom: 18, border: '1px solid #F1F2F4', borderRadius: 6, overflow: 'hidden' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          padding: '10px 12px',
          background: '#FAFBFC',
          border: 'none',
          borderBottom: open ? '1px solid #F1F2F4' : 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          fontWeight: 600,
          color: '#1B3A5C',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          textAlign: 'left',
        }}
      >
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        {title}
      </button>
      {open && <div style={{ padding: 12 }}>{children}</div>}
    </div>
  )
}
