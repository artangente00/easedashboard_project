'use client'

import { useState, useEffect } from 'react'
import { CheckSquare, Clock, AlertCircle, Building2, Loader2, ExternalLink } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface ClientTask {
  id: string
  title: string
  description?: string
  due_date?: string
  status?: string
  priority?: string
  waiting_on?: string
  is_client_visible?: boolean
  client_name?: string
  clientName?: string
  assignee_name?: string
  assigneeName?: string
}

type WaitingOn = 'CLIENT' | 'EASE' | 'STATE' | 'OTHER'

interface TaskGroup {
  waitingOn: WaitingOn
  label: string
  tasks: ClientTask[]
}

// ── Utility ──────────────────────────────────────────────────────────────────

function classifyWaitingOn(task: ClientTask): WaitingOn {
  const raw = (task.waiting_on || '').toUpperCase()
  if (raw.includes('CLIENT')) return 'CLIENT'
  if (raw.includes('EASE') || raw.includes('INTERNAL')) return 'EASE'
  if (raw.includes('STATE') || raw.includes('THIRD')) return 'STATE'
  return 'OTHER'
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isOverdue(iso?: string): boolean {
  if (!iso) return false
  return new Date(iso) < new Date()
}

// ── Group config ──────────────────────────────────────────────────────────────

const GROUP_CONFIG: Record<WaitingOn, {
  label: string
  headerColor: string
  headerBg: string
  borderColor: string
  dotColor: string
  icon: React.ReactNode
  emptyMsg: string
}> = {
  CLIENT: {
    label: 'Action Required from You',
    headerColor: '#DC3545',
    headerBg: '#FEF2F2',
    borderColor: '#FECACA',
    dotColor: '#DC3545',
    icon: <AlertCircle size={16} />,
    emptyMsg: 'No actions required from you right now.',
  },
  EASE: {
    label: 'In Progress by EASE',
    headerColor: '#035F9E',
    headerBg: '#EFF6FF',
    borderColor: '#DBEAFE',
    dotColor: '#035F9E',
    icon: <Clock size={16} />,
    emptyMsg: 'No tasks currently in progress by EASE.',
  },
  STATE: {
    label: 'Waiting on State / Third Party',
    headerColor: '#6B7280',
    headerBg: '#F3F4F6',
    borderColor: '#E5E7EB',
    dotColor: '#9CA3AF',
    icon: <Building2 size={16} />,
    emptyMsg: 'No tasks waiting on state or third parties.',
  },
  OTHER: {
    label: 'Other',
    headerColor: '#6B7280',
    headerBg: '#F9FAFB',
    borderColor: '#E5E7EB',
    dotColor: '#9CA3AF',
    icon: <CheckSquare size={16} />,
    emptyMsg: 'No other tasks.',
  },
}

const GROUP_ORDER: WaitingOn[] = ['CLIENT', 'EASE', 'STATE', 'OTHER']

// ── TaskCard ──────────────────────────────────────────────────────────────────

function TaskCard({ task, dotColor }: { task: ClientTask; dotColor: string }) {
  const overdue = isOverdue(task.due_date)
  const priorityColors: Record<string, string> = {
    URGENT: '#DC3545', HIGH: '#DC3545', MEDIUM: '#F5A623', LOW: '#28A745',
  }
  const pColor = priorityColors[(task.priority || '').toUpperCase()] || '#9CA3AF'

  return (
    <div style={{
      background: 'white',
      border: '1px solid #E5E7EB',
      borderRadius: 8,
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 8,
    }}>
      {/* Status dot */}
      <div style={{
        width: 10, height: 10,
        borderRadius: '50%',
        background: dotColor,
        flexShrink: 0,
        marginTop: 4,
      }} />

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 3 }}>
          {task.title}
        </div>
        {task.description && (
          <p style={{ fontSize: 12, color: '#6B7280', margin: '0 0 6px', lineHeight: 1.4 }}>
            {task.description}
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {task.due_date && (
            <span style={{
              fontSize: 12,
              color: overdue ? '#DC3545' : '#6B7280',
              fontWeight: overdue ? 600 : 400,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
            }}>
              {overdue && <AlertCircle size={11} />}
              Due: {formatDate(task.due_date)}
            </span>
          )}
          {task.priority && (
            <span style={{
              fontSize: 11,
              fontWeight: 600,
              color: pColor,
              background: `${pColor}15`,
              padding: '1px 7px',
              borderRadius: 10,
            }}>
              {task.priority}
            </span>
          )}
          {task.status && (
            <span style={{
              fontSize: 11,
              fontWeight: 500,
              color: '#4B5563',
              background: '#F3F4F6',
              padding: '1px 7px',
              borderRadius: 10,
            }}>
              {task.status.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Group section ─────────────────────────────────────────────────────────────

function TaskGroupSection({ group }: { group: TaskGroup }) {
  const cfg = GROUP_CONFIG[group.waitingOn]
  if (!cfg) return null

  return (
    <div style={{
      border: `1px solid ${cfg.borderColor}`,
      borderRadius: 10,
      overflow: 'hidden',
      marginBottom: 16,
    }}>
      {/* Section header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '12px 16px',
        background: cfg.headerBg,
        borderBottom: `1px solid ${cfg.borderColor}`,
      }}>
        <span style={{ color: cfg.headerColor, display: 'flex', alignItems: 'center' }}>
          {cfg.icon}
        </span>
        <span style={{ fontSize: 14, fontWeight: 700, color: cfg.headerColor }}>
          {cfg.label}
        </span>
        <span style={{
          marginLeft: 'auto',
          fontSize: 12,
          fontWeight: 700,
          color: cfg.headerColor,
          background: 'white',
          padding: '1px 8px',
          borderRadius: 10,
          border: `1px solid ${cfg.borderColor}`,
        }}>
          {group.tasks.length}
        </span>
      </div>

      {/* Tasks */}
      <div style={{ padding: '12px 16px' }}>
        {group.tasks.length === 0 ? (
          <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0, fontStyle: 'italic' }}>
            {cfg.emptyMsg}
          </p>
        ) : (
          group.tasks.map(task => (
            <TaskCard key={task.id} task={task} dotColor={cfg.dotColor} />
          ))
        )}
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

interface ClientTaskPortalProps {
  clientId: string
}

export default function ClientTaskPortal({ clientId }: ClientTaskPortalProps) {
  const [tasks, setTasks] = useState<ClientTask[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!clientId) return
    ;(async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/tasks?client_id=${clientId}&is_client_visible=true`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const items: ClientTask[] = Array.isArray(data) ? data : (data.items || [])
        setTasks(items)
      } catch (e: any) {
        setError(e.message || 'Failed to load tasks')
      } finally {
        setLoading(false)
      }
    })()
  }, [clientId])

  // Group tasks
  const grouped: Map<WaitingOn, ClientTask[]> = new Map(GROUP_ORDER.map(k => [k, []]))
  for (const task of tasks) {
    const key = classifyWaitingOn(task)
    const arr = grouped.get(key)
    if (arr) arr.push(task)
  }

  const groups: TaskGroup[] = GROUP_ORDER
    .map(key => ({ waitingOn: key, label: GROUP_CONFIG[key].label, tasks: grouped.get(key) || [] }))
    .filter(g => g.waitingOn !== 'OTHER' || g.tasks.length > 0) // hide empty OTHER section

  const actionRequired = grouped.get('CLIENT')?.length || 0
  const totalVisible   = tasks.length

  return (
    <div style={{ padding: '20px 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckSquare size={18} style={{ color: '#035F9E' }} />
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1B3A5C', margin: 0 }}>
              Client Tasks
            </h2>
          </div>
          {!loading && (
            <p style={{ fontSize: 12, color: '#9CA3AF', margin: '2px 0 0' }}>
              {totalVisible} visible task{totalVisible !== 1 ? 's' : ''}
              {actionRequired > 0 && (
                <span style={{ color: '#DC3545', fontWeight: 600 }}>
                  {' · '}{actionRequired} action{actionRequired !== 1 ? 's' : ''} required from you
                </span>
              )}
            </p>
          )}
        </div>
        {actionRequired > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 14px',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: 20,
            fontSize: 13,
            fontWeight: 700,
            color: '#DC3545',
          }}>
            <AlertCircle size={14} />
            {actionRequired} action{actionRequired !== 1 ? 's' : ''} needed
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: '#9CA3AF', gap: 10 }}>
          <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ fontSize: 14 }}>Loading tasks…</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div style={{ padding: 16, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, color: '#DC3545', fontSize: 13 }}>
          <AlertCircle size={14} style={{ display: 'inline', marginRight: 6 }} />
          {error}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && tasks.length === 0 && (
        <div style={{ padding: '50px 0', textAlign: 'center', color: '#9CA3AF' }}>
          <CheckSquare size={36} style={{ margin: '0 auto 12px', opacity: 0.25, display: 'block' }} />
          <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px' }}>No tasks to display</p>
          <p style={{ fontSize: 12, margin: 0 }}>No client-visible tasks found for this client</p>
        </div>
      )}

      {/* Groups */}
      {!loading && !error && tasks.length > 0 && (
        <div>
          {groups.map(group => (
            <TaskGroupSection key={group.waitingOn} group={group} />
          ))}
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
