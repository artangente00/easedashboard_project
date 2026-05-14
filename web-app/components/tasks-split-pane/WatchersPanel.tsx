'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, X } from 'lucide-react'
import Avatar from '@/components/Avatar'

interface Watcher {
  user_id: string
  user_name?: string | null
}

interface Props {
  taskId: string
  canEdit: boolean
  currentUserId: string
  currentUserName: string
  reloadKey?: number
  onChange?: () => void
}

export default function WatchersPanel({ taskId, canEdit, currentUserId, currentUserName, reloadKey, onChange }: Props) {
  const [watchers, setWatchers] = useState<Watcher[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/tasks/${taskId}/watchers`)
      if (r.ok) {
        const data = await r.json()
        const list = Array.isArray(data) ? data : (data.items ?? [])
        setWatchers(list)
      }
    } catch {}
    finally { setLoading(false) }
  }, [taskId])

  useEffect(() => { load() }, [load, reloadKey])

  const isWatching = watchers.some((w) => w.user_id === currentUserId)

  const watch = async () => {
    if (isWatching) return
    setAdding(true)
    try {
      const r = await fetch(`/api/tasks/${taskId}/watchers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUserId, user_name: currentUserName }),
      })
      if (r.ok) {
        await load()
        onChange?.()
      }
    } finally { setAdding(false) }
  }

  const unwatch = async (userId: string) => {
    setWatchers((prev) => prev.filter((w) => w.user_id !== userId))
    try {
      await fetch(`/api/tasks/${taskId}/watchers/${userId}`, { method: 'DELETE' })
      onChange?.()
    } catch { await load() }
  }

  return (
    <div>
      {loading && watchers.length === 0 ? (
        <div style={{ fontSize: 12, color: '#9CA3AF', padding: 8 }}>Loading…</div>
      ) : watchers.length === 0 ? (
        <div style={{ fontSize: 12, color: '#9CA3AF', padding: '4px 0' }}>No watchers.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {watchers.map((w) => (
            <div key={w.user_id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar name={w.user_name || w.user_id} size="sm" />
              <span style={{ flex: 1, fontSize: 13, color: '#111827' }}>{w.user_name || w.user_id}</span>
              {canEdit && (
                <button
                  onClick={() => unwatch(w.user_id)}
                  title="Remove watcher"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 2, display: 'flex', alignItems: 'center' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#DC2626')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#9CA3AF')}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canEdit && !isWatching && (
        <button
          onClick={watch}
          disabled={adding}
          style={{
            marginTop: 8,
            padding: '6px 10px',
            background: '#FFFFFF',
            border: '1px dashed #D1D5DB',
            borderRadius: 4,
            fontSize: 12,
            color: '#6B7280',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Plus size={12} /> Watch this task
        </button>
      )}
      {isWatching && canEdit && (
        <div style={{ marginTop: 8, fontSize: 11, color: '#6B7280', fontStyle: 'italic' }}>
          You are watching this task.
        </div>
      )}
    </div>
  )
}
