'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, FileText } from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

type FilingStatus = 'filed' | 'pending' | 'overdue' | 'not_started' | string

interface Filing {
  id: string
  filing_type?: string
  filing_source?: 'MCR' | 'State' | string
  state?: string
  due_date?: string
  status?: FilingStatus
  filed_date?: string
  assigned_to?: string
  period?: string
  year?: number | string
  created_at?: string
  description?: string
}

interface Props {
  clientId: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(d?: string) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return d
  }
}

function daysUntil(d?: string) {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

function getYear(f: Filing): string {
  if (f.year) return String(f.year)
  if (f.due_date) return String(new Date(f.due_date).getFullYear())
  if (f.filed_date) return String(new Date(f.filed_date).getFullYear())
  return String(new Date().getFullYear())
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status?: FilingStatus }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    filed:       { bg: '#D1FAE5', color: '#28A745', label: 'Filed' },
    pending:     { bg: '#FEF3C7', color: '#D97706', label: 'Pending' },
    overdue:     { bg: '#FEE2E2', color: '#DC3545', label: 'Overdue' },
    not_started: { bg: '#F3F4F6', color: '#6B7280', label: 'Not Started' },
  }
  const s = map[status || 'not_started'] || { bg: '#F3F4F6', color: '#6B7280', label: status || 'Unknown' }
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 11,
      fontWeight: 600,
      backgroundColor: s.bg,
      color: s.color,
      whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  )
}

// ─── Source Badge ─────────────────────────────────────────────────────────────

function SourceBadge({ source }: { source?: string }) {
  const isMCR = source === 'MCR'
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 7px',
      borderRadius: 3,
      fontSize: 11,
      fontWeight: 600,
      background: isMCR ? '#EDE9FE' : '#E0F2FE',
      color: isMCR ? '#7C3AED' : '#0369A1',
    }}>
      {source || 'Unknown'}
    </span>
  )
}

// ─── Due Date Cell ────────────────────────────────────────────────────────────

function DueDateCell({ date, status }: { date?: string; status?: FilingStatus }) {
  if (!date) return <span style={{ color: '#9CA3AF', fontSize: 12 }}>—</span>
  const d = daysUntil(date)
  let color = '#6B7280'
  if (status === 'overdue' || (d !== null && d < 0)) color = '#DC3545'
  else if (d !== null && d <= 30) color = '#F5A623'
  else if (d !== null && d <= 90) color = '#D97706'
  return (
    <div>
      <div style={{ fontSize: 12, color, fontWeight: d !== null && d <= 30 ? 600 : 400 }}>{fmtDate(date)}</div>
      {d !== null && d <= 90 && status !== 'filed' && (
        <div style={{ fontSize: 11, color }}>
          {d < 0 ? `${Math.abs(d)}d overdue` : `${d}d left`}
        </div>
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CCCFilings({ clientId }: Props) {
  const [filings, setFilings] = useState<Filing[]>([])
  const [loading, setLoading] = useState(true)
  const [filterSource, setFilterSource] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterYear, setFilterYear] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/clients/${clientId}/filings`)
      const d = await r.json()
      const items: Filing[] = Array.isArray(d) ? d : (d.items || [])
      // Sort by due_date ascending (soonest first)
      items.sort((a, b) => {
        const da = a.due_date ? new Date(a.due_date).getTime() : Infinity
        const db = b.due_date ? new Date(b.due_date).getTime() : Infinity
        return da - db
      })
      setFilings(items)
    } catch {
      setFilings([])
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  // Build year options
  const allYears = [...new Set(filings.map(getYear))].sort().reverse()

  // Filter
  const filtered = filings.filter(f => {
    if (filterSource && f.filing_source !== filterSource) return false
    if (filterStatus && f.status !== filterStatus) return false
    if (filterYear && getYear(f) !== filterYear) return false
    return true
  })

  const selectStyle: React.CSSProperties = {
    padding: '5px 10px',
    fontSize: 12,
    border: '1px solid #E5E7EB',
    borderRadius: 4,
    color: '#374151',
    background: '#fff',
    cursor: 'pointer',
    outline: 'none',
  }

  const thStyle: React.CSSProperties = {
    padding: '8px 12px',
    fontSize: 11,
    fontWeight: 600,
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    textAlign: 'left',
    borderBottom: '1px solid #E5E7EB',
    whiteSpace: 'nowrap',
    background: '#F9FAFB',
  }

  const tdStyle: React.CSSProperties = {
    padding: '10px 12px',
    fontSize: 12,
    color: '#374151',
    borderBottom: '1px solid #F3F4F6',
    verticalAlign: 'middle',
  }

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px', borderBottom: '1px solid #E5E7EB', background: '#fff',
        flexWrap: 'wrap', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <FileText size={14} style={{ color: '#4BACC6' }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#1B3A5C' }}>MCR &amp; State Filings</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select style={selectStyle} value={filterSource} onChange={e => setFilterSource(e.target.value)}>
            <option value="">All Sources</option>
            <option value="MCR">MCR</option>
            <option value="State">State</option>
          </select>
          <select style={selectStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="filed">Filed</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="not_started">Not Started</option>
          </select>
          {allYears.length > 0 && (
            <select style={selectStyle} value={filterYear} onChange={e => setFilterYear(e.target.value)}>
              <option value="">All Years</option>
              {allYears.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
          <button
            onClick={load}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
              borderRadius: 4, background: '#fff', color: '#6B7280', cursor: 'pointer',
            }}
          >
            <RefreshCw size={11} /> Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, color: '#9CA3AF', fontSize: 13 }}>
          <RefreshCw size={14} style={{ marginRight: 8 }} />
          Loading filings...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: '#F0FDFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <FileText size={22} style={{ color: '#4BACC6' }} />
            </div>
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>
            {filings.length === 0 ? 'No filings found' : 'No filings match your filters'}
          </p>
          <p style={{ fontSize: 12, color: '#9CA3AF', maxWidth: 360, margin: '0 auto' }}>
            {filings.length === 0
              ? 'MCR and state filings will appear here once configured.'
              : 'Try clearing filters to see all filings.'}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['Filing Type', 'Source', 'State', 'Due Date', 'Status', 'Filed Date', 'Assigned To'].map(col => (
                  <th key={col} style={thStyle}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((f, i) => (
                <tr
                  key={f.id || i}
                  style={{ background: '#fff', transition: 'background 0.15s', cursor: 'default' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F9FAFB' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#fff' }}
                >
                  <td style={{ ...tdStyle, fontWeight: 500, color: '#1B3A5C', maxWidth: 200 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {f.filing_type || 'Filing'}
                    </div>
                    {f.period && (
                      <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 1 }}>{f.period}</div>
                    )}
                  </td>
                  <td style={tdStyle}>
                    <SourceBadge source={f.filing_source} />
                  </td>
                  <td style={tdStyle}>{f.state || '—'}</td>
                  <td style={tdStyle}>
                    <DueDateCell date={f.due_date} status={f.status} />
                  </td>
                  <td style={tdStyle}>
                    <StatusBadge status={f.status} />
                  </td>
                  <td style={{ ...tdStyle, color: '#6B7280' }}>{fmtDate(f.filed_date)}</td>
                  <td style={{ ...tdStyle, color: '#6B7280' }}>{f.assigned_to || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Footer */}
          <div style={{
            padding: '8px 16px', borderTop: '1px solid #F3F4F6',
            fontSize: 11, color: '#9CA3AF', background: '#FAFAFA',
          }}>
            {filtered.length} filing{filtered.length !== 1 ? 's' : ''}
            {(filterSource || filterStatus || filterYear) && ` (filtered from ${filings.length})`}
            {' · '}Sorted by due date (soonest first)
          </div>
        </div>
      )}
    </div>
  )
}
