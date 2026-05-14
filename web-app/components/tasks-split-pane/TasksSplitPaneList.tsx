'use client'

import { CheckCircle, RotateCcw } from 'lucide-react'
import Avatar from '@/components/Avatar'
import type { SplitPaneTask } from './types'

interface Props {
  tasks: SplitPaneTask[]
  loading?: boolean
  selectedTaskId: string | null
  showClientColumn: boolean
  onSelect: (task: SplitPaneTask) => void
  rowRefs?: React.MutableRefObject<Record<string, HTMLDivElement | null>>
}

// Lookup keyed by canonical (lowercase) status. Display labels live alongside.
const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  pending: { bg: '#F3F4F6', fg: '#1F2937', label: 'Not Started' },
  in_progress: { bg: '#DBEAFE', fg: '#1E40AF', label: 'In Progress' },
  waiting: { bg: '#FEF3C7', fg: '#92400E', label: 'Waiting' },
  blocked: { bg: '#FEE2E2', fg: '#991B1B', label: 'Blocked' },
  completed: { bg: '#DCFCE7', fg: '#166534', label: 'Done' },
  cancelled: { bg: '#F3F4F6', fg: '#4B5563', label: 'Cancelled' },
  ready_for_billing: { bg: '#F3E8FF', fg: '#6B21A8', label: 'Ready for Billing' },
  invoice_created: { bg: '#E0E7FF', fg: '#3730A3', label: 'Invoice Created' },
  invoice_sent: { bg: '#CFFAFE', fg: '#155E75', label: 'Invoice Sent' },
  payment_pending: { bg: '#FFEDD5', fg: '#9A3412', label: 'Payment Pending' },
  paid_closed: { bg: '#DCFCE7', fg: '#166534', label: 'Paid / Closed' },
  disputed_adjustment_needed: { bg: '#FEE2E2', fg: '#991B1B', label: 'Disputed' },
  internal_review_hold: { bg: '#FEF9C3', fg: '#713F12', label: 'On Hold' },
}

// Aliases: legacy display-form values (DONE / NOT_STARTED) → canonical.
const STATUS_ALIASES: Record<string, string> = {
  done: 'completed',
  not_started: 'pending',
  open: 'pending',
}

function canonicalStatus(s?: string | null): string {
  if (!s) return 'pending'
  const lower = s.toLowerCase()
  return STATUS_ALIASES[lower] ?? lower
}

const PRIORITY_DOT: Record<string, string> = {
  CRITICAL: '#DC2626',
  HIGH: '#F97316',
  MEDIUM: '#3B82F6',
  LOW: '#9CA3AF',
}

const TERMINAL_STATUSES = new Set(['completed', 'cancelled'])

function isTerminal(status?: string | null): boolean {
  if (!status) return false
  return TERMINAL_STATUSES.has(canonicalStatus(status))
}

function isOverdue(due?: string | null): boolean {
  if (!due) return false
  const d = new Date(due)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return d < today
}

function formatShortDate(s?: string | null): string {
  if (!s) return ''
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function statusDisplay(status: string): { bg: string; fg: string; label: string } {
  const key = canonicalStatus(status)
  const found = STATUS_STYLE[key]
  if (found) return found
  return { bg: '#F3F4F6', fg: '#1F2937', label: status.replace(/_/g, ' ') }
}

export default function TasksSplitPaneList({
  tasks,
  loading,
  selectedTaskId,
  showClientColumn,
  onSelect,
  rowRefs,
}: Props) {
  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: '#6B7280', fontSize: 13 }}>
        Loading tasks…
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div style={{ padding: '48px 16px', textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
        No tasks
      </div>
    )
  }

  return (
    <div role="listbox" aria-label="Tasks" style={{ height: '100%', overflowY: 'auto' }}>
      {tasks.map((task) => {
        const isSelected = task.id === selectedTaskId
        const status = statusDisplay(task.status)
        const overdue = isOverdue(task.dueDate) && !isTerminal(task.status)
        const priorityDot = PRIORITY_DOT[(task.priority || '').toUpperCase()] ?? '#9CA3AF'

        return (
          <div
            key={task.id}
            role="option"
            aria-selected={isSelected}
            ref={(el) => { if (rowRefs) rowRefs.current[task.id] = el }}
            onClick={() => onSelect(task)}
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid #F1F2F4',
              cursor: 'pointer',
              background: isSelected ? '#EFF6FF' : '#FFFFFF',
              borderLeft: isSelected ? '3px solid #035F9E' : '3px solid transparent',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              transition: 'background 0.08s ease',
            }}
            onMouseEnter={(e) => {
              if (!isSelected) e.currentTarget.style.background = '#FAFBFC'
            }}
            onMouseLeave={(e) => {
              if (!isSelected) e.currentTarget.style.background = '#FFFFFF'
            }}
          >
            {/* Top row: priority dot + name + recurring + completion-status check */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                title={task.priority}
                style={{
                  flexShrink: 0,
                  width: 8,
                  height: 8,
                  borderRadius: 9999,
                  background: priorityDot,
                }}
              />
              <div
                style={{
                  flex: 1,
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#111827',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {task.name}
              </div>
              {task.isRecurring && (
                <RotateCcw size={12} color="#6366F1" style={{ flexShrink: 0 }} />
              )}
              {/* Visual status badge — green check shown ONLY when task is complete.
                  Not a button: per Option A, completion is a status transition, not
                  a per-row CTA. Click the row → Status chip → "Done" instead. */}
              {canonicalStatus(task.status) === 'completed' && (
                <span title="Completed" style={{ flexShrink: 0, color: '#16A34A', display: 'flex', alignItems: 'center' }}>
                  <CheckCircle size={14} />
                </span>
              )}
            </div>

            {/* Client name (when global scope) */}
            {showClientColumn && task.clientName && (
              <div
                style={{
                  fontSize: 12,
                  color: '#6B7280',
                  paddingLeft: 16,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {task.clientName}
              </div>
            )}

            {/* Description (truncates with ellipsis on narrow, wraps on wider) */}
            {task.details && (
              <div
                style={{
                  fontSize: 12,
                  color: '#6B7280',
                  paddingLeft: 16,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  lineHeight: 1.4,
                }}
              >
                {task.details}
              </div>
            )}

            {/* Bottom row: status pill + Due Date label + assignee */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#6B7280', paddingLeft: 16 }}>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 9999,
                  background: status.bg,
                  color: status.fg,
                  fontWeight: 500,
                  fontSize: 10,
                  whiteSpace: 'nowrap',
                }}
              >
                {status.label}
              </span>
              {task.dueDate && (
                <span style={{ color: overdue ? '#DC2626' : '#6B7280', whiteSpace: 'nowrap' }}>
                  <span style={{ color: '#9CA3AF' }}>Due Date: </span>
                  {formatShortDate(task.dueDate)}
                </span>
              )}
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
                {task.assigneeName ? (
                  <>
                    <Avatar name={task.assigneeName} size="sm" />
                    <span style={{ fontSize: 11, color: '#6B7280', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {task.assigneeName}
                    </span>
                  </>
                ) : (
                  <span style={{ fontSize: 11, color: '#9CA3AF', fontStyle: 'italic' }}>Unassigned</span>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
