'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Shield, FileText, CheckCircle, AlertTriangle, Activity, Search, Download } from 'lucide-react'
import { api } from '@/lib/api-client'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ActivityEvent {
  id: string
  timestamp?: string
  event_type?: string
  action?: string
  description?: string
  state?: string
  performed_by?: string
  details?: Record<string, any>
  source?: string
}

interface Props {
  clientId: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtTimestamp(d?: string) {
  if (!d) return '—'
  try {
    const dt = new Date(d)
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' + dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  } catch {
    return d
  }
}

function fmtDate(d?: string) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return d
  }
}

function getEventIcon(type?: string, action?: string) {
  const t = (type || '').toLowerCase()
  const a = (action || '').toLowerCase()
  if (t === 'obligation' || a === 'completed') return { icon: CheckCircle, color: '#28A745', bg: '#D1FAE5' }
  if (t === 'cascade' || t === 'automation') return { icon: Activity, color: '#7C3AED', bg: '#EDE9FE' }
  if (t === 'filing' || t.includes('filing')) return { icon: FileText, color: '#0369A1', bg: '#E0F2FE' }
  if (a === 'overdue' || a === 'rejected') return { icon: AlertTriangle, color: '#DC3545', bg: '#FEE2E2' }
  return { icon: Shield, color: '#4BACC6', bg: '#E0F7FA' }
}

function getSourceLabel(source?: string) {
  const map: Record<string, string> = {
    audit_log: 'Audit',
    obligation_fulfillment: 'Obligation',
    cascade_trigger: 'Cascade',
    license_event: 'Filing/Event',
  }
  return map[source || ''] || source || 'System'
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CCCActivityLog({ clientId }: Props) {
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (filterType) params.event_type = filterType
      const r = await api.get<{ items: ActivityEvent[]; total: number }>(
        `/clients/${clientId}/activity-log`,
        params,
      )
      setEvents(r.items || [])
      setTotal(r.total || 0)
    } catch {
      setEvents([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [clientId, filterType])

  useEffect(() => { load() }, [load])

  const filtered = search
    ? events.filter(e => {
        const q = search.toLowerCase()
        return [e.description, e.event_type, e.action, e.performed_by, e.state]
          .filter(Boolean).join(' ').toLowerCase().includes(q)
      })
    : events

  // Export to CSV
  const handleExport = () => {
    const headers = ['Timestamp', 'Type', 'Action', 'Description', 'State', 'Performed By', 'Source']
    const rows = filtered.map(e => [
      e.timestamp || '', e.event_type || '', e.action || '',
      e.description || '', e.state || '', e.performed_by || '', getSourceLabel(e.source),
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${(c || '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `activity-log-${clientId}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const selectStyle: React.CSSProperties = {
    padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
    borderRadius: 4, color: '#374151', background: '#fff', cursor: 'pointer', outline: 'none',
  }

  // Group by date
  const grouped: Record<string, ActivityEvent[]> = {}
  for (const e of filtered) {
    const dateKey = e.timestamp ? fmtDate(e.timestamp) : 'Unknown'
    if (!grouped[dateKey]) grouped[dateKey] = []
    grouped[dateKey].push(e)
  }

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 16px', borderBottom: '1px solid #E5E7EB', background: '#fff',
        flexWrap: 'wrap', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Activity size={14} style={{ color: '#4BACC6' }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#1B3A5C' }}>Activity Log</span>
          <span style={{ fontSize: 11, color: '#9CA3AF', marginLeft: 4 }}>{total} events</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Search size={13} style={{ color: '#9CA3AF' }} />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search events..."
              style={{
                padding: '5px 8px', fontSize: 12, border: '1px solid #E5E7EB',
                borderRadius: 4, outline: 'none', color: '#374151', width: 160,
              }}
            />
          </div>
          <select style={selectStyle} value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">All Types</option>
            <option value="obligation">Obligations</option>
            <option value="filing">Filings</option>
            <option value="cascade">Cascade Actions</option>
            <option value="license">Licenses</option>
          </select>
          <button onClick={handleExport} title="Export CSV" style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
            borderRadius: 4, background: '#fff', color: '#6B7280', cursor: 'pointer',
          }}>
            <Download size={11} /> Export
          </button>
          <button onClick={load} style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
            borderRadius: 4, background: '#fff', color: '#6B7280', cursor: 'pointer',
          }}>
            <RefreshCw size={11} /> Refresh
          </button>
        </div>
      </div>

      {/* Timeline */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, color: '#9CA3AF', fontSize: 13 }}>
          <RefreshCw size={14} style={{ marginRight: 8 }} /> Loading activity...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#F0FDFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={22} style={{ color: '#4BACC6' }} />
            </div>
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>No activity found</p>
          <p style={{ fontSize: 12, color: '#9CA3AF', maxWidth: 360, margin: '0 auto' }}>
            Licensing events, obligation completions, and compliance actions will appear here.
          </p>
        </div>
      ) : (
        <div style={{ padding: '12px 16px' }}>
          {Object.entries(grouped).map(([dateLabel, dayEvents]) => (
            <div key={dateLabel} style={{ marginBottom: 16 }}>
              {/* Date header */}
              <div style={{
                fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase',
                letterSpacing: '0.05em', marginBottom: 8, paddingBottom: 4,
                borderBottom: '1px solid #F3F4F6',
              }}>
                {dateLabel}
              </div>
              {/* Events */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {dayEvents.map((e, i) => {
                  const { icon: Icon, color, bg } = getEventIcon(e.event_type, e.action)
                  return (
                    <div
                      key={e.id || i}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 10,
                        padding: '8px 10px', borderRadius: 6,
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={ev => { (ev.currentTarget as HTMLElement).style.background = '#F9FAFB' }}
                      onMouseLeave={ev => { (ev.currentTarget as HTMLElement).style.background = 'transparent' }}
                    >
                      {/* Icon */}
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%', background: bg,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        marginTop: 1,
                      }}>
                        <Icon size={14} style={{ color }} />
                      </div>
                      {/* Content */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 12, fontWeight: 500, color: '#1B3A5C' }}>
                            {e.description || `${e.action || ''} ${e.event_type || ''}`}
                          </span>
                          {e.state && (
                            <span style={{
                              fontSize: 10, fontWeight: 600, padding: '1px 5px', borderRadius: 3,
                              background: '#E9ECEF', color: '#495057', letterSpacing: '0.5px',
                            }}>
                              {e.state}
                            </span>
                          )}
                          <span style={{
                            fontSize: 10, fontWeight: 500, padding: '1px 5px', borderRadius: 3,
                            background: bg, color,
                          }}>
                            {getSourceLabel(e.source)}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>
                          {fmtTimestamp(e.timestamp)} · {e.performed_by || 'System'}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          {/* Footer */}
          <div style={{
            padding: '8px 0', fontSize: 11, color: '#9CA3AF', textAlign: 'center',
            borderTop: '1px solid #F3F4F6', marginTop: 8,
          }}>
            Showing {filtered.length} of {total} events
          </div>
        </div>
      )}
    </div>
  )
}
