'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2 } from 'lucide-react'

interface ChecklistItem {
  id: string
  title: string
  completed: boolean
  sort_order?: number
  completed_by_name?: string | null
}

interface Props {
  taskId: string
  canEdit: boolean
  userName: string
  reloadKey?: number
  onChange?: () => void
}

export default function ChecklistPanel({ taskId, canEdit, userName, reloadKey, onChange }: Props) {
  const [items, setItems] = useState<ChecklistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState('')
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/tasks/${taskId}/checklist`)
      if (r.ok) {
        const data = await r.json()
        const list = Array.isArray(data) ? data : (data.items ?? [])
        list.sort((a: ChecklistItem, b: ChecklistItem) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        setItems(list)
      }
    } catch {}
    finally { setLoading(false) }
  }, [taskId])

  useEffect(() => { load() }, [load, reloadKey])

  const add = async () => {
    const title = newTitle.trim()
    if (!title) return
    setAdding(true)
    try {
      const r = await fetch(`/api/tasks/${taskId}/checklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, sort_order: items.length }),
      })
      if (r.ok) {
        setNewTitle('')
        await load()
        onChange?.()
      }
    } finally { setAdding(false) }
  }

  const toggle = async (item: ChecklistItem) => {
    // Optimistic
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, completed: !i.completed } : i))
    try {
      const r = await fetch(`/api/tasks/${taskId}/checklist/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !item.completed, completed_by_name: userName }),
      })
      if (!r.ok) await load() // revert via reload
      else onChange?.()
    } catch { await load() }
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this checklist item?')) return
    setItems((prev) => prev.filter((i) => i.id !== id))
    try {
      await fetch(`/api/tasks/${taskId}/checklist/${id}`, { method: 'DELETE' })
      onChange?.()
    } catch { await load() }
  }

  const completedCount = items.filter((i) => i.completed).length

  return (
    <div>
      {loading && items.length === 0 ? (
        <div style={{ fontSize: 12, color: '#9CA3AF', padding: 8 }}>Loading…</div>
      ) : items.length === 0 ? (
        <div style={{ fontSize: 12, color: '#9CA3AF', padding: '4px 0' }}>No checklist items yet.</div>
      ) : (
        <>
          <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 8 }}>
            {completedCount} of {items.length} complete
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {items.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                <input
                  type="checkbox"
                  checked={item.completed}
                  disabled={!canEdit}
                  onChange={() => toggle(item)}
                  style={{ width: 14, height: 14, cursor: canEdit ? 'pointer' : 'default' }}
                />
                <span
                  style={{
                    flex: 1,
                    fontSize: 13,
                    color: item.completed ? '#9CA3AF' : '#111827',
                    textDecoration: item.completed ? 'line-through' : 'none',
                  }}
                >
                  {item.title}
                </span>
                {canEdit && (
                  <button
                    onClick={() => remove(item.id)}
                    title="Remove"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 2, display: 'flex', alignItems: 'center' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#DC2626')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#9CA3AF')}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {canEdit && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
            placeholder="Add a checklist item…"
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
            disabled={adding || !newTitle.trim()}
            style={{
              padding: '6px 12px',
              background: newTitle.trim() ? '#035F9E' : '#E5E7EB',
              color: newTitle.trim() ? 'white' : '#9CA3AF',
              border: 'none',
              borderRadius: 4,
              fontSize: 12,
              fontWeight: 600,
              cursor: newTitle.trim() ? 'pointer' : 'default',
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
