'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  ListFilter, MessageSquare, Edit3, Plus, Trash2, AtSign,
} from 'lucide-react'

interface ActivityItem {
  id: string
  type: 'field_change' | 'comment' | 'create' | 'delete' | string
  actor: { id: string | null; name: string | null }
  timestamp: string | null
  details: Record<string, any>
}

interface ActivityResponse {
  items: ActivityItem[]
  total: number
}

type FilterMode = 'all' | 'changes' | 'comments'

interface Props {
  taskId: string
  // Bumping this triggers a refetch — parent passes a counter that increments
  // after PATCH or comment POST, so the feed stays current without polling.
  reloadKey?: number
}

// Field-name display labels for prettier audit rendering.
const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  title: 'Title',
  status: 'Status',
  priority: 'Priority',
  due_date: 'Due Date',
  dueDate: 'Due Date',
  assigned_to_id: 'Assignee',
  assigneeId: 'Assignee',
  assignee_name: 'Assignee',
  assigneeName: 'Assignee',
  details: 'Description',
  description: 'Description',
  is_blocked: 'Blocked',
  isBlocked: 'Blocked',
  blocked_reason: 'Blocked Reason',
  blockedReason: 'Blocked Reason',
  outcome: 'Outcome',
  next_step: 'Next Step',
  nextStep: 'Next Step',
  resolution_link: 'Resolution Link',
  resolutionLink: 'Resolution Link',
  reminder_at: 'Reminder',
  reminderAt: 'Reminder',
  category: 'Category',
  client_impact: 'Client Impact',
  clientImpact: 'Client Impact',
  estimated_effort: 'Estimated Effort',
  estimatedEffort: 'Estimated Effort',
  requires_review: 'Requires Review',
  requiresReview: 'Requires Review',
  reviewer_id: 'Reviewer',
  reviewerId: 'Reviewer',
  reviewer_name: 'Reviewer',
  reviewerName: 'Reviewer',
  waiting_on: 'Waiting On',
  waitingOn: 'Waiting On',
  waiting_since: 'Waiting Since',
  waitingSince: 'Waiting Since',
  requested_by: 'Requested By',
  requestedBy: 'Requested By',
  tags: 'Tags',
  task_type: 'Type',
  taskType: 'Type',
  type: 'Type',
  completed_at: 'Completed At',
  completedAt: 'Completed At',
}

// Status / priority value formatting for human-readable diffs.
function formatValue(field: string, v: any): string {
  if (v == null || v === '') return '—'
  const s = String(v)
  if (field.includes('status') || field === 'status') {
    const labels: Record<string, string> = {
      pending: 'Not Started',
      in_progress: 'In Progress',
      waiting: 'Waiting',
      completed: 'Done',
      cancelled: 'Cancelled',
    }
    return labels[s.toLowerCase()] ?? s.replace(/_/g, ' ')
  }
  if (Array.isArray(v)) return v.join(', ')
  if (s.match(/^\d{4}-\d{2}-\d{2}/)) {
    try { return new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return s }
  }
  return s.replace(/_/g, ' ')
}

function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function relativeTime(ts: string | null): string {
  if (!ts) return ''
  const d = new Date(ts)
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function dayBucket(ts: string | null): string {
  if (!ts) return 'Unknown'
  const d = new Date(ts)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today.getTime() - 86400000)
  const dDate = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  if (dDate.getTime() === today.getTime()) return 'Today'
  if (dDate.getTime() === yesterday.getTime()) return 'Yesterday'
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
}

// Coalesce same-user-same-type entries within 60 seconds — reduces noise when
// a single PATCH from the UI generates multiple field changes that should
// read as one event.
function coalesce(items: ActivityItem[]): ActivityItem[] {
  if (items.length <= 1) return items
  const out: ActivityItem[] = []
  for (const item of items) {
    const last = out[out.length - 1]
    if (
      last &&
      last.type === 'field_change' &&
      item.type === 'field_change' &&
      last.actor.id && last.actor.id === item.actor.id &&
      last.timestamp && item.timestamp &&
      Math.abs(new Date(last.timestamp).getTime() - new Date(item.timestamp).getTime()) < 60_000
    ) {
      // Merge change sets
      const lastChanges = last.details?.changes ?? {}
      const itemChanges = item.details?.changes ?? {}
      last.details = { changes: { ...itemChanges, ...lastChanges } } // existing wins on conflict
      continue
    }
    out.push({ ...item, details: { ...item.details } })
  }
  return out
}

export default function TasksSplitPaneActivity({ taskId, reloadKey }: Props) {
  const [items, setItems] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterMode>('all')

  const load = useCallback(async () => {
    if (!taskId) return
    setLoading(true)
    try {
      const r = await fetch(`/api/tasks/${taskId}/activity`)
      if (r.ok) {
        const data: ActivityResponse = await r.json()
        setItems(data.items || [])
      }
    } catch {}
    finally { setLoading(false) }
  }, [taskId])

  useEffect(() => { load() }, [load, reloadKey])

  const filtered = items.filter((i) => {
    if (filter === 'all') return true
    if (filter === 'changes') return i.type === 'field_change' || i.type === 'create' || i.type === 'delete'
    if (filter === 'comments') return i.type === 'comment'
    return true
  })

  const merged = coalesce(filtered)

  // Group by day bucket
  const groups: Array<{ bucket: string; items: ActivityItem[] }> = []
  for (const item of merged) {
    const b = dayBucket(item.timestamp)
    const last = groups[groups.length - 1]
    if (last && last.bucket === b) last.items.push(item)
    else groups.push({ bucket: b, items: [item] })
  }

  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1B3A5C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Activity
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <ListFilter size={12} color="#9CA3AF" />
          {(['all', 'changes', 'comments'] as FilterMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setFilter(m)}
              style={{
                padding: '3px 10px',
                borderRadius: 9999,
                border: 'none',
                fontSize: 11,
                fontWeight: 500,
                cursor: 'pointer',
                background: filter === m ? '#EFF6FF' : 'transparent',
                color: filter === m ? '#1D4ED8' : '#6B7280',
              }}
            >
              {m === 'all' ? 'All' : m === 'changes' ? 'Field changes' : 'Comments'}
            </button>
          ))}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div style={{ padding: 16, color: '#9CA3AF', fontSize: 12, textAlign: 'center' }}>Loading activity…</div>
      ) : merged.length === 0 ? (
        <div style={{ padding: 16, color: '#9CA3AF', fontSize: 12, textAlign: 'center' }}>No activity yet</div>
      ) : (
        <div>
          {groups.map((g) => (
            <div key={g.bucket} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                {g.bucket}
              </div>
              <div style={{ borderLeft: '2px solid #F1F2F4', paddingLeft: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {g.items.map((item) => (
                  <ActivityRow key={item.id} item={item} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ActivityRow({ item }: { item: ActivityItem }) {
  const time = relativeTime(item.timestamp)
  const actor = item.actor.name || 'Someone'

  if (item.type === 'comment') {
    const content = item.details.content || ''
    const edited = item.details.edited
    return (
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <ActivityHeader icon={<MessageSquare size={12} color="#3B82F6" />} actor={actor} time={time}>
          posted a comment{edited ? ' (edited)' : ''}
        </ActivityHeader>
        <div
          style={{
            background: '#F9FAFB',
            border: '1px solid #F1F2F4',
            borderRadius: 4,
            padding: '8px 10px',
            fontSize: 12,
            color: '#111827',
            whiteSpace: 'pre-wrap',
          }}
        >
          <CommentBody content={content} />
        </div>
      </div>
    )
  }

  if (item.type === 'create') {
    return (
      <ActivityHeader icon={<Plus size={12} color="#16A34A" />} actor={actor} time={time}>
        created the task
      </ActivityHeader>
    )
  }

  if (item.type === 'delete') {
    return (
      <ActivityHeader icon={<Trash2 size={12} color="#DC2626" />} actor={actor} time={time}>
        deleted the task
      </ActivityHeader>
    )
  }

  // field_change (also handles legacy "update" rows)
  const changes = item.details?.changes ?? {}
  const fieldNames = Object.keys(changes)

  // Legacy (pre-PR 149) entries don't have a `changes` map — they have the
  // raw patch payload at the top level. Render those by listing the
  // field names without before/after values.
  const legacyFields = fieldNames.length === 0
    ? Object.keys(item.details || {}).filter((k) => k !== 'changes' && !['modifiedById', 'modifiedByName', 'modified_by_id', 'modified_by_name'].includes(k))
    : []

  if (fieldNames.length === 0 && legacyFields.length === 0) {
    return (
      <ActivityHeader icon={<Edit3 size={12} color="#6B7280" />} actor={actor} time={time}>
        updated the task
      </ActivityHeader>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <ActivityHeader icon={<Edit3 size={12} color="#6B7280" />} actor={actor} time={time}>
        {fieldNames.length > 0
          ? <>updated {fieldNames.length === 1 ? fieldLabel(fieldNames[0]) : `${fieldNames.length} fields`}</>
          : <>updated {legacyFields.length === 1 ? fieldLabel(legacyFields[0]) : `${legacyFields.length} fields`}</>
        }
      </ActivityHeader>
      {fieldNames.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: '#6B7280', marginLeft: 18 }}>
          {fieldNames.map((f) => (
            <div key={f}>
              <span style={{ color: '#374151', fontWeight: 500 }}>{fieldLabel(f)}:</span>{' '}
              <span style={{ textDecoration: 'line-through', color: '#9CA3AF' }}>{formatValue(f, changes[f]?.old)}</span>
              <span style={{ margin: '0 4px' }}>→</span>
              <span style={{ color: '#111827' }}>{formatValue(f, changes[f]?.new)}</span>
            </div>
          ))}
        </div>
      )}
      {legacyFields.length > 0 && (
        <div style={{ fontSize: 11, color: '#9CA3AF', marginLeft: 18, fontStyle: 'italic' }}>
          {legacyFields.map(fieldLabel).join(', ')}
        </div>
      )}
    </div>
  )
}

function ActivityHeader({ icon, actor, time, children }: { icon: React.ReactNode; actor: string; time: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
      <span style={{ display: 'flex', alignItems: 'center' }}>{icon}</span>
      <span style={{ fontWeight: 600, color: '#111827' }}>{actor}</span>
      <span style={{ color: '#6B7280' }}>{children}</span>
      <span style={{ color: '#9CA3AF', fontSize: 11, marginLeft: 'auto' }}>{time}</span>
    </div>
  )
}

function CommentBody({ content }: { content: string }) {
  // Highlight @mentions
  const parts = content.split(/(@\w+)/g)
  return (
    <span>
      {parts.map((p, i) => p.startsWith('@') ? (
        <span key={i} style={{ color: '#1D4ED8', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 1 }}>
          <AtSign size={10} />{p.slice(1)}
        </span>
      ) : <span key={i}>{p}</span>)}
    </span>
  )
}
