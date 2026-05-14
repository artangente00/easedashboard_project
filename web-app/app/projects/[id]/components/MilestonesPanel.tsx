'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Check, Trash2, X } from 'lucide-react'

// ─── Design Tokens ────────────────────────────────────────────────────────────
const NAVY  = '#1B3A5C'
const BLUE  = '#035F9E'
const GREEN = '#16A34A'
const RED   = '#DC3545'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Milestone {
  id: string
  title: string
  targetDate: string
  achievedAt?: string | null
  status: 'UPCOMING' | 'ACHIEVED' | 'OVERDUE'
}

interface MilestonesPanelProps {
  projectId: string
}

// ─── Status helpers ───────────────────────────────────────────────────────────
function milestoneStatus(m: { targetDate: string; achievedAt?: string | null }): 'UPCOMING' | 'ACHIEVED' | 'OVERDUE' {
  if (m.achievedAt) return 'ACHIEVED'
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return new Date(m.targetDate) < now ? 'OVERDUE' : 'UPCOMING'
}

function statusColor(status: 'UPCOMING' | 'ACHIEVED' | 'OVERDUE'): string {
  switch (status) {
    case 'ACHIEVED': return GREEN
    case 'OVERDUE':  return RED
    default:         return NAVY
  }
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ─── Timeline Dot ─────────────────────────────────────────────────────────────
function TimelineDot({ status }: { status: 'UPCOMING' | 'ACHIEVED' | 'OVERDUE' }) {
  const color = statusColor(status)
  return (
    <div style={{
      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
      background: status === 'ACHIEVED' ? GREEN : '#fff',
      border: `2px solid ${color}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1, position: 'relative'
    }}>
      {status === 'ACHIEVED' && <Check size={14} color="#fff" strokeWidth={3} />}
      {status === 'OVERDUE' && <span style={{ color: RED, fontSize: 13, fontWeight: 800 }}>!</span>}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MilestonesPanel({ projectId }: MilestonesPanelProps) {
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDate, setNewDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return d.toISOString().split('T')[0]
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [achievingId, setAchievingId] = useState<string | null>(null)

  // ─── Fetch ──────────────────────────────────────────────────────────────────
  const fetchMilestones = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`)
      if (res.ok) {
        const data = await res.json()
        const raw: any[] = Array.isArray(data) ? data : (data.milestones || data.data || [])
        setMilestones(raw.map(m => ({ ...m, status: milestoneStatus(m) })))
      }
    } catch (e) {
      console.error('Milestones fetch error', e)
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => { fetchMilestones() }, [fetchMilestones])

  // ─── Add ─────────────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!newTitle.trim()) { setError('Title is required.'); return }
    if (!newDate) { setError('Date is required.'); return }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim(), targetDate: newDate }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Failed to add milestone')
      }
      setNewTitle('')
      setNewDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0])
      setShowAddForm(false)
      await fetchMilestones()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ─── Mark Achieved ─────────────────────────────────────────────────────────
  const handleAchieve = async (id: string) => {
    setAchievingId(id)
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievedAt: new Date().toISOString() }),
      })
      if (res.ok) await fetchMilestones()
    } catch (e) {
      console.error('Achieve milestone error', e)
    } finally {
      setAchievingId(null)
    }
  }

  // ─── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this milestone?')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones/${id}`, { method: 'DELETE' })
      if (res.ok) await fetchMilestones()
    } catch (e) {
      console.error('Delete milestone error', e)
    } finally {
      setDeletingId(null)
    }
  }

  // ─── Sorted milestones ──────────────────────────────────────────────────────
  const sorted = [...milestones].sort((a, b) => {
    if (a.status === 'ACHIEVED' && b.status !== 'ACHIEVED') return 1
    if (b.status === 'ACHIEVED' && a.status !== 'ACHIEVED') return -1
    return new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime()
  })

  return (
    <div style={{
      background: '#fff', borderRadius: 12, border: '1px solid #E5E7EB',
      padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: NAVY }}>Milestones</h2>
        <button
          onClick={() => { setShowAddForm(f => !f); setError(null) }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 14px', borderRadius: 8, border: 'none',
            background: showAddForm ? '#F3F4F6' : BLUE, color: showAddForm ? '#374151' : '#fff',
            fontWeight: 600, fontSize: 12, cursor: 'pointer'
          }}
        >
          {showAddForm ? <><X size={12} /> Cancel</> : <><Plus size={12} /> Add Milestone</>}
        </button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div style={{
          background: '#F9FAFB', borderRadius: 10, padding: '14px 16px',
          marginBottom: 16, border: '1px solid #E5E7EB'
        }}>
          {error && (
            <div style={{ padding: '8px 12px', borderRadius: 6, background: '#FEE2E2', color: RED, fontSize: 12, marginBottom: 10 }}>
              {error}
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="e.g. Submit state application"
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                style={{
                  width: '100%', padding: '8px 10px', borderRadius: 7, boxSizing: 'border-box',
                  border: '1px solid #D1D5DB', fontSize: 13, color: '#111827'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Target Date</label>
              <input
                type="date"
                value={newDate}
                onChange={e => setNewDate(e.target.value)}
                style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #D1D5DB', fontSize: 13, color: '#111827' }}
              />
            </div>
            <button
              onClick={handleAdd}
              disabled={saving}
              style={{
                padding: '8px 16px', borderRadius: 7, border: 'none',
                background: saving ? '#9CA3AF' : NAVY, color: '#fff',
                fontWeight: 600, fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap'
              }}
            >
              {saving ? 'Saving…' : 'Add'}
            </button>
          </div>
        </div>
      )}

      {/* Timeline */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#9CA3AF', fontSize: 13 }}>Loading…</div>
      ) : sorted.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#9CA3AF', fontSize: 13 }}>
          No milestones yet. Add one to track key dates.
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          {/* Vertical line */}
          <div style={{
            position: 'absolute', left: 13, top: 14, bottom: 14,
            width: 2, background: '#E5E7EB', zIndex: 0
          }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {sorted.map((milestone, idx) => {
              const status = milestone.status
              const color = statusColor(status)
              const isLast = idx === sorted.length - 1
              return (
                <div key={milestone.id} style={{ display: 'flex', gap: 16, alignItems: 'flex-start', paddingBottom: isLast ? 0 : 20 }}>
                  <TimelineDot status={status} />
                  <div style={{
                    flex: 1, background: status === 'OVERDUE' ? '#FFF5F5' : status === 'ACHIEVED' ? '#F0FDF4' : '#F9FAFB',
                    borderRadius: 10, padding: '10px 14px', border: `1px solid ${color}22`,
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                  }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: status === 'ACHIEVED' ? '#374151' : NAVY }}>
                        {milestone.title}
                      </div>
                      <div style={{ fontSize: 11, color, fontWeight: 500, marginTop: 2 }}>
                        {status === 'ACHIEVED'
                          ? `✓ Achieved ${milestone.achievedAt ? formatDate(milestone.achievedAt) : ''}`
                          : status === 'OVERDUE'
                          ? `⚠ Was due ${formatDate(milestone.targetDate)}`
                          : `Target: ${formatDate(milestone.targetDate)}`
                        }
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {status !== 'ACHIEVED' && (
                        <button
                          onClick={() => handleAchieve(milestone.id)}
                          disabled={achievingId === milestone.id}
                          title="Mark achieved"
                          style={{
                            padding: '5px 8px', borderRadius: 6, border: `1px solid ${GREEN}`,
                            background: '#fff', color: GREEN, cursor: 'pointer', display: 'flex', alignItems: 'center'
                          }}
                        >
                          <Check size={13} strokeWidth={3} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(milestone.id)}
                        disabled={deletingId === milestone.id}
                        title="Delete"
                        style={{
                          padding: '5px 8px', borderRadius: 6, border: `1px solid #E5E7EB`,
                          background: '#fff', color: '#9CA3AF', cursor: 'pointer', display: 'flex', alignItems: 'center'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
