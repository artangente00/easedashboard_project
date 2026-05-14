'use client'

import { useState, useEffect } from 'react'
import { ChevronDown, ChevronRight, User, Clock, AlertCircle, Loader2 } from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface Task {
  id: string
  title: string
  due_date?: string
  status?: string
  priority?: string
  assignee_name?: string
  assigneeName?: string
  estimated_hours?: number
  estimatedHours?: number
  client_name?: string
  clientName?: string
}

interface AssigneeGroup {
  name: string
  initials: string
  tasks: Task[]
  totalHours: number
  expanded: boolean
}

// ── Utility ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => (w[0] ?? '').toUpperCase())
    .join('')
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function isOverdue(iso?: string): boolean {
  if (!iso) return false
  return new Date(iso) < new Date()
}

type CapacityLevel = 'low' | 'medium' | 'high'

function capacityLevel(hours: number): CapacityLevel {
  if (hours > 20) return 'high'
  if (hours >= 10) return 'medium'
  return 'low'
}

function capacityColor(level: CapacityLevel): string {
  if (level === 'high')   return '#DC3545'
  if (level === 'medium') return '#16A34A'
  return '#035F9E'
}

function capacityBgColor(level: CapacityLevel): string {
  if (level === 'high')   return '#FEF2F2'
  if (level === 'medium') return '#ECFDF5'
  return '#EFF6FF'
}

function capacityLabel(level: CapacityLevel): string {
  if (level === 'high')   return 'Over capacity'
  if (level === 'medium') return 'On track'
  return 'Available'
}

const MAX_CAPACITY_HOURS = 40

// ── Sub-components ────────────────────────────────────────────────────────────

function CapacityBar({ hours }: { hours: number }) {
  const level  = capacityLevel(hours)
  const pct    = Math.min(100, (hours / MAX_CAPACITY_HOURS) * 100)
  const color  = capacityColor(level)
  const bgCol  = capacityBgColor(level)

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: '#E5E7EB', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: color,
          borderRadius: 4,
          transition: 'width 0.4s ease',
        }} />
      </div>
      <span style={{
        fontSize: 11,
        fontWeight: 600,
        color,
        background: bgCol,
        padding: '1px 7px',
        borderRadius: 10,
        whiteSpace: 'nowrap',
      }}>
        {capacityLabel(level)}
      </span>
    </div>
  )
}

function TaskRow({ task }: { task: Task }) {
  const overdue = isOverdue(task.due_date)
  const client  = task.clientName || task.client_name

  const priorityColor: Record<string, string> = {
    HIGH: '#DC3545', URGENT: '#DC3545',
    MEDIUM: '#F97316',
    LOW: '#16A34A',
  }
  const pColor = priorityColor[(task.priority || '').toUpperCase()] || '#9CA3AF'

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '7px 12px',
      borderRadius: 6,
      background: '#FAFAFA',
      border: '1px solid #F3F4F6',
      marginBottom: 4,
    }}>
      <div style={{
        width: 8, height: 8, borderRadius: '50%',
        background: pColor, flexShrink: 0,
      }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {task.title}
        </div>
        {client && (
          <div style={{ fontSize: 11, color: '#9CA3AF' }}>{client}</div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {task.estimated_hours || task.estimatedHours ? (
          <span style={{ fontSize: 11, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 2 }}>
            <Clock size={10} />
            {task.estimated_hours || task.estimatedHours}h
          </span>
        ) : null}
        <span style={{
          fontSize: 11,
          color: overdue ? '#DC3545' : '#6B7280',
          fontWeight: overdue ? 600 : 400,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}>
          {overdue && <AlertCircle size={10} />}
          {formatDate(task.due_date)}
        </span>
      </div>
    </div>
  )
}

function AssigneeRow({
  group,
  onToggle,
}: {
  group: AssigneeGroup
  onToggle: () => void
}) {
  const level = capacityLevel(group.totalHours)
  const color = capacityColor(level)
  const top5  = [...group.tasks]
    .sort((a, b) => {
      if (!a.due_date && !b.due_date) return 0
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
    })
    .slice(0, 5)

  return (
    <div style={{
      background: 'white',
      border: '1px solid #E5E7EB',
      borderRadius: 10,
      overflow: 'hidden',
      marginBottom: 10,
    }}>
      {/* Assignee header row */}
      <div
        onClick={onToggle}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 16px',
          cursor: 'pointer',
          userSelect: 'none',
          transition: 'background 0.1s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#FAFAFA' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'white' }}
      >
        {/* Avatar */}
        <div style={{
          width: 36, height: 36,
          borderRadius: '50%',
          background: '#1B3A5C',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 700,
          flexShrink: 0,
        }}>
          {group.initials}
        </div>

        {/* Name + capacity bar */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{group.name}</span>
            <span style={{ fontSize: 11, color: '#9CA3AF' }}>{group.tasks.length} open task{group.tasks.length !== 1 ? 's' : ''}</span>
          </div>
          <CapacityBar hours={group.totalHours} />
        </div>

        {/* Hours + chevron */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 16, fontWeight: 800, color }}>{group.totalHours}h</div>
            <div style={{ fontSize: 10, color: '#9CA3AF' }}>est. hours</div>
          </div>
          {group.expanded
            ? <ChevronDown size={16} style={{ color: '#9CA3AF' }} />
            : <ChevronRight size={16} style={{ color: '#9CA3AF' }} />
          }
        </div>
      </div>

      {/* Task list */}
      {group.expanded && (
        <div style={{ padding: '4px 16px 12px' }}>
          {top5.length === 0 ? (
            <div style={{ fontSize: 12, color: '#9CA3AF', padding: '8px 0' }}>No tasks</div>
          ) : (
            <>
              {top5.map(t => <TaskRow key={t.id} task={t} />)}
              {group.tasks.length > 5 && (
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 6, textAlign: 'right' }}>
                  +{group.tasks.length - 5} more tasks
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function WorkloadView() {
  const [groups, setGroups] = useState<AssigneeGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedAll, setExpandedAll] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        setLoading(true)
        const res = await fetch('/api/tasks?tab=all-open&per_page=500')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const tasks: Task[] = Array.isArray(data) ? data : (data.items || [])

        const grouped: Record<string, Task[]> = {}
        for (const task of tasks) {
          const name = task.assigneeName || task.assignee_name || 'Unassigned'
          if (!grouped[name]) grouped[name] = []
          grouped[name].push(task)
        }

        const result: AssigneeGroup[] = Object.entries(grouped)
          .map(([name, tasks]) => ({
            name,
            initials: name === 'Unassigned' ? '?' : getInitials(name),
            tasks,
            totalHours: tasks.reduce((sum, t) => sum + (t.estimated_hours || t.estimatedHours || 0), 0),
            expanded: false,
          }))
          .sort((a, b) => b.totalHours - a.totalHours)

        setGroups(result)
      } catch (e: any) {
        setError(e.message || 'Failed to load workload data')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const toggleGroup = (name: string) => {
    setGroups(prev => prev.map(g => g.name === name ? { ...g, expanded: !g.expanded } : g))
  }

  const toggleAll = () => {
    const next = !expandedAll
    setExpandedAll(next)
    setGroups(prev => prev.map(g => ({ ...g, expanded: next })))
  }

  const totalTasks = groups.reduce((s, g) => s + g.tasks.length, 0)
  const totalHours = groups.reduce((s, g) => s + g.totalHours, 0)
  const overCapacity = groups.filter(g => capacityLevel(g.totalHours) === 'high').length

  return (
    <div style={{ padding: '20px 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1B3A5C', margin: 0 }}>Team Workload</h2>
          <p style={{ fontSize: 12, color: '#9CA3AF', margin: '2px 0 0' }}>Open task distribution by assignee</p>
        </div>
        {!loading && groups.length > 0 && (
          <button
            onClick={toggleAll}
            style={{
              fontSize: 12, fontWeight: 600,
              color: '#035F9E', background: 'transparent',
              border: '1px solid #DBEAFE', borderRadius: 6,
              padding: '5px 12px', cursor: 'pointer',
            }}
          >
            {expandedAll ? 'Collapse All' : 'Expand All'}
          </button>
        )}
      </div>

      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: '#9CA3AF', gap: 10 }}>
          <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ fontSize: 14 }}>Loading workload data…</span>
        </div>
      )}

      {!loading && error && (
        <div style={{ padding: '20px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, color: '#DC3545', fontSize: 13 }}>
          <AlertCircle size={14} style={{ display: 'inline', marginRight: 6 }} />
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Summary bar */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            {[
              { label: 'Team Members', value: groups.length, color: '#035F9E' },
              { label: 'Open Tasks',   value: totalTasks,    color: '#1B3A5C' },
              { label: 'Total Est. Hours', value: `${totalHours}h`, color: '#2E75B6' },
              { label: 'Over Capacity', value: overCapacity, color: '#DC3545' },
            ].map(stat => (
              <div key={stat.label} style={{
                flex: '1 1 120px',
                background: 'white',
                border: '1px solid #E5E7EB',
                borderRadius: 8,
                padding: '10px 14px',
              }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: stat.color }}>{stat.value}</div>
                <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 500 }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Assignee rows */}
          {groups.length === 0 ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: '#9CA3AF' }}>
              <User size={32} style={{ margin: '0 auto 10px', opacity: 0.3, display: 'block' }} />
              <p style={{ fontSize: 14 }}>No open tasks found</p>
            </div>
          ) : (
            groups.map(group => (
              <AssigneeRow
                key={group.name}
                group={group}
                onToggle={() => toggleGroup(group.name)}
              />
            ))
          )}
        </>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
