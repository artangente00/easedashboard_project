'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, ChevronRight, CheckCircle } from 'lucide-react'

interface Subtask {
  id: string
  name: string
  title?: string
  status: string
  priority?: string
  dueDate?: string | null
  due_date?: string | null
  assigneeName?: string | null
}

interface Props {
  taskId: string
  parentTask: {
    id: string
    clientId?: string | null
    projectId?: string | null
    serviceOrderId?: string | null
    isInternal?: boolean
    internalTaskType?: string | null
  }
  canEdit: boolean
  userId: string
  userName: string
  reloadKey?: number
  onChange?: () => void
  onSelectSubtask: (id: string) => void
}

const TERMINAL = new Set(['completed', 'cancelled', 'done'])
const isTerminal = (s?: string | null) => !!(s && TERMINAL.has(s.toLowerCase()))

function formatShortDate(s?: string | null) {
  if (!s) return ''
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function SubtasksPanel({ taskId, parentTask, canEdit, userId, userName, reloadKey, onChange, onSelectSubtask }: Props) {
  const [subs, setSubs] = useState<Subtask[]>([])
  const [loading, setLoading] = useState(true)
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/tasks?parent_task_id=${taskId}`)
      if (r.ok) {
        const data = await r.json()
        const list = Array.isArray(data) ? data : (data.items ?? [])
        setSubs(list)
      }
    } catch {}
    finally { setLoading(false) }
  }, [taskId])

  useEffect(() => { load() }, [load, reloadKey])

  const add = async () => {
    const name = newName.trim()
    if (!name) return
    if (!parentTask.clientId) {
      alert('Cannot add subtasks to internal-only tasks yet — backend requires client_id.')
      return
    }
    setAdding(true)
    try {
      const r = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          clientId: parentTask.clientId,
          projectId: parentTask.projectId ?? null,
          parentTaskId: taskId,
          status: 'pending',
          priority: 'medium',
          createdById: userId,
          createdByName: userName,
        }),
      })
      if (r.ok) {
        setNewName('')
        await load()
        onChange?.()
      }
    } finally { setAdding(false) }
  }

  const completed = subs.filter((s) => isTerminal(s.status)).length

  return (
    <div>
      {loading && subs.length === 0 ? (
        <div style={{ fontSize: 12, color: '#9CA3AF', padding: 8 }}>Loading…</div>
      ) : subs.length === 0 ? (
        <div style={{ fontSize: 12, color: '#9CA3AF', padding: '4px 0' }}>No subtasks yet.</div>
      ) : (
        <>
          <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 8 }}>
            {completed} of {subs.length} complete
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {subs.map((s) => {
              const done = isTerminal(s.status)
              const due = s.dueDate ?? s.due_date
              return (
                <button
                  key={s.id}
                  onClick={() => onSelectSubtask(s.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 8px',
                    background: 'transparent',
                    border: '1px solid transparent',
                    borderRadius: 4,
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#F9FAFB')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  {done ? (
                    <CheckCircle size={14} color="#16A34A" />
                  ) : (
                    <span style={{ width: 14, height: 14, borderRadius: 9999, border: '2px solid #D1D5DB', flexShrink: 0 }} />
                  )}
                  <span style={{
                    flex: 1,
                    fontSize: 13,
                    color: done ? '#9CA3AF' : '#111827',
                    textDecoration: done ? 'line-through' : 'none',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {s.name || s.title}
                  </span>
                  {due && (
                    <span style={{ fontSize: 11, color: '#6B7280', whiteSpace: 'nowrap' }}>
                      {formatShortDate(due)}
                    </span>
                  )}
                  <ChevronRight size={12} color="#9CA3AF" style={{ flexShrink: 0 }} />
                </button>
              )
            })}
          </div>
        </>
      )}

      {canEdit && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
            placeholder="Add a subtask…"
            disabled={adding}
            style={{
              flex: 1,
              padding: '6px 8px',
              border: '1px solid #E5E7EB',
              borderRadius: 4,
              fontSize: 13,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          <button
            onClick={add}
            disabled={adding || !newName.trim()}
            style={{
              padding: '6px 12px',
              background: newName.trim() ? '#035F9E' : '#E5E7EB',
              color: newName.trim() ? 'white' : '#9CA3AF',
              border: 'none',
              borderRadius: 4,
              fontSize: 12,
              fontWeight: 600,
              cursor: newName.trim() ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Plus size={12} /> Add
          </button>
        </div>
      )}
    </div>
  )
}
