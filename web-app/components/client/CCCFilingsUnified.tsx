'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, FileText, Calendar, Building2, Search } from 'lucide-react'
import { api } from '@/lib/api-client'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Filing {
  id: string
  filing_type?: string
  state?: string
  state_code?: string
  due_date?: string
  status?: string
  filed_date?: string
  is_late?: boolean
  confirmation_number?: string
  notes?: string
  license_type?: string
  license_name?: string
  entity_name?: string
  year?: number | string
  quarter?: number
  period_id?: string
  filing_fee?: number
  owner_user_id?: string
  created_at?: string
}

interface FilingsData {
  mcr: Filing[]
  state_specific: Filing[]
  sos: Filing[]
  totals: { mcr: number; state_specific: number; sos: number }
}

interface Props {
  clientId: string
}

type SubTab = 'mcr' | 'state_specific' | 'sos'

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

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status?: string }) {
  const s = status?.toLowerCase() || 'unknown'
  const map: Record<string, { bg: string; color: string; label: string }> = {
    filed:                   { bg: '#D1FAE5', color: '#28A745', label: 'Filed' },
    accepted:                { bg: '#D1FAE5', color: '#28A745', label: 'Accepted' },
    complete:                { bg: '#D1FAE5', color: '#28A745', label: 'Complete' },
    completed:               { bg: '#D1FAE5', color: '#28A745', label: 'Completed' },
    filed_pending_acceptance: { bg: '#FEF3C7', color: '#D97706', label: 'Filed — Pending' },
    pending:                 { bg: '#FEF3C7', color: '#D97706', label: 'Pending' },
    in_progress:             { bg: '#DBEAFE', color: '#2563EB', label: 'In Progress' },
    awaiting_client_confirmation: { bg: '#FEF3C7', color: '#D97706', label: 'Awaiting Client' },
    overdue:                 { bg: '#FEE2E2', color: '#DC3545', label: 'Overdue' },
    rejected:                { bg: '#FEE2E2', color: '#DC3545', label: 'Rejected' },
    not_started:             { bg: '#F3F4F6', color: '#6B7280', label: 'Not Started' },
    incomplete:              { bg: '#F3F4F6', color: '#6B7280', label: 'Incomplete' },
  }
  const cfg = map[s] || { bg: '#F3F4F6', color: '#6B7280', label: status || 'Unknown' }
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 600, backgroundColor: cfg.bg, color: cfg.color, whiteSpace: 'nowrap',
    }}>
      {cfg.label}
    </span>
  )
}

// ─── Due Date Cell ────────────────────────────────────────────────────────────

function DueDateCell({ date, status }: { date?: string; status?: string }) {
  if (!date) return <span style={{ color: '#9CA3AF', fontSize: 12 }}>—</span>
  const d = daysUntil(date)
  const s = status?.toLowerCase() || ''
  const isDone = ['filed', 'accepted', 'complete', 'completed'].includes(s)
  let color = '#6B7280'
  if (!isDone) {
    if (s === 'overdue' || (d !== null && d < 0)) color = '#DC3545'
    else if (d !== null && d <= 30) color = '#F5A623'
    else if (d !== null && d <= 90) color = '#D97706'
  }
  return (
    <div>
      <div style={{ fontSize: 12, color, fontWeight: d !== null && d <= 30 && !isDone ? 600 : 400 }}>{fmtDate(date)}</div>
      {d !== null && d <= 90 && !isDone && (
        <div style={{ fontSize: 11, color }}>
          {d < 0 ? `${Math.abs(d)}d overdue` : `${d}d left`}
        </div>
      )}
    </div>
  )
}

// ─── Sub-tab config ───────────────────────────────────────────────────────────

const SUB_TABS: { key: SubTab; label: string; icon: React.ReactNode }[] = [
  { key: 'mcr', label: 'Mortgage Call Reports', icon: <FileText size={13} /> },
  { key: 'state_specific', label: 'State-Specific Filings', icon: <Calendar size={13} /> },
  { key: 'sos', label: 'Secretary of State', icon: <Building2 size={13} /> },
]

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CCCFilingsUnified({ clientId }: Props) {
  const [data, setData] = useState<FilingsData>({ mcr: [], state_specific: [], sos: [], totals: { mcr: 0, state_specific: 0, sos: 0 } })
  const [loading, setLoading] = useState(true)
  const [subTab, setSubTab] = useState<SubTab>('mcr')
  const [filterStatus, setFilterStatus] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get<FilingsData>(`/clients/${clientId}/filings-unified`)
      setData(r)
    } catch {
      setData({ mcr: [], state_specific: [], sos: [], totals: { mcr: 0, state_specific: 0, sos: 0 } })
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  const items = data[subTab] || []
  const filtered = items.filter(f => {
    if (filterStatus && (f.status || '').toLowerCase() !== filterStatus) return false
    if (search) {
      const q = search.toLowerCase()
      const searchable = [f.filing_type, f.state, f.state_code, f.license_type, f.license_name, f.entity_name, f.confirmation_number].filter(Boolean).join(' ').toLowerCase()
      if (!searchable.includes(q)) return false
    }
    return true
  })

  // KPI counts
  const allItems = [...data.mcr, ...data.state_specific, ...data.sos]
  const overdue = allItems.filter(f => {
    const s = (f.status || '').toLowerCase()
    if (s === 'overdue') return true
    const d = daysUntil(f.due_date)
    return d !== null && d < 0 && !['filed', 'accepted', 'complete', 'completed'].includes(s)
  }).length
  const dueSoon = allItems.filter(f => {
    const d = daysUntil(f.due_date)
    const s = (f.status || '').toLowerCase()
    return d !== null && d >= 0 && d <= 30 && !['filed', 'accepted', 'complete', 'completed'].includes(s)
  }).length

  const thStyle: React.CSSProperties = {
    padding: '8px 12px', fontSize: 11, fontWeight: 600, color: '#6B7280',
    textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'left',
    borderBottom: '1px solid #E5E7EB', whiteSpace: 'nowrap', background: '#F9FAFB',
  }
  const tdStyle: React.CSSProperties = {
    padding: '10px 12px', fontSize: 12, color: '#374151',
    borderBottom: '1px solid #F3F4F6', verticalAlign: 'middle',
  }
  const selectStyle: React.CSSProperties = {
    padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
    borderRadius: 4, color: '#374151', background: '#fff', cursor: 'pointer', outline: 'none',
  }

  const columns = subTab === 'mcr'
    ? ['Filing Type', 'State', 'Quarter / Year', 'Due Date', 'Status', 'Filed Date', 'Confirmation #']
    : subTab === 'state_specific'
    ? ['Filing / Report', 'License', 'Due Date', 'Status', 'Filed Date', 'Confirmation #']
    : ['Event', 'Entity', 'State', 'Due Date', 'Status', 'Completed', 'Fee']

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* KPI Strip */}
      <div style={{
        display: 'flex', gap: 16, padding: '12px 16px', borderBottom: '1px solid #E5E7EB',
        background: '#FAFBFC', flexWrap: 'wrap',
      }}>
        {[
          { label: 'Total Filings', value: allItems.length, color: '#1B3A5C' },
          { label: 'Overdue', value: overdue, color: overdue > 0 ? '#DC3545' : '#6B7280' },
          { label: 'Due ≤ 30 Days', value: dueSoon, color: dueSoon > 0 ? '#D97706' : '#6B7280' },
          { label: 'MCR', value: data.totals.mcr, color: '#7C3AED' },
          { label: 'State', value: data.totals.state_specific, color: '#0369A1' },
          { label: 'SoS', value: data.totals.sos, color: '#047857' },
        ].map(k => (
          <div key={k.label} style={{ minWidth: 80 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: k.color }}>{k.value}</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Sub-tabs */}
      <div style={{
        display: 'flex', gap: 0, borderBottom: '1px solid #E5E7EB', background: '#fff',
      }}>
        {SUB_TABS.map(st => (
          <button
            key={st.key}
            onClick={() => setSubTab(st.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '10px 16px', fontSize: 12, fontWeight: subTab === st.key ? 600 : 400,
              color: subTab === st.key ? '#1B3A5C' : '#6B7280',
              background: subTab === st.key ? '#fff' : 'transparent',
              borderBottom: subTab === st.key ? '2px solid #4BACC6' : '2px solid transparent',
              border: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none',
              cursor: 'pointer', transition: 'all 0.15s',
            }}
          >
            {st.icon}
            {st.label}
            <span style={{
              fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 10,
              background: subTab === st.key ? '#E0F7FA' : '#F3F4F6',
              color: subTab === st.key ? '#0E7490' : '#9CA3AF',
            }}>
              {data.totals[st.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 16px', borderBottom: '1px solid #E5E7EB', background: '#fff',
        flexWrap: 'wrap', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, maxWidth: 260 }}>
          <Search size={13} style={{ color: '#9CA3AF' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search filings..."
            style={{
              flex: 1, padding: '5px 8px', fontSize: 12, border: '1px solid #E5E7EB',
              borderRadius: 4, outline: 'none', color: '#374151',
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select style={selectStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="filed">Filed</option>
            <option value="accepted">Accepted</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="overdue">Overdue</option>
            <option value="not_started">Not Started</option>
            <option value="incomplete">Incomplete</option>
          </select>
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
          <RefreshCw size={14} style={{ marginRight: 8 }} /> Loading filings...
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
            {items.length === 0 ? 'No filings in this category' : 'No filings match your filters'}
          </p>
          <p style={{ fontSize: 12, color: '#9CA3AF', maxWidth: 360, margin: '0 auto' }}>
            {items.length === 0
              ? `${SUB_TABS.find(s => s.key === subTab)?.label} filings will appear here once tracked.`
              : 'Try clearing filters to see all filings.'}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {columns.map(col => <th key={col} style={thStyle}>{col}</th>)}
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
                  {subTab === 'mcr' && <>
                    <td style={{ ...tdStyle, fontWeight: 500, color: '#1B3A5C' }}>{f.filing_type || f.license_type || '—'}</td>
                    <td style={tdStyle}>{f.state || f.state_code || '—'}</td>
                    <td style={tdStyle}>{f.quarter ? `Q${f.quarter} ${f.year || ''}` : (f.year || '—')}</td>
                    <td style={tdStyle}><DueDateCell date={f.due_date} status={f.status} /></td>
                    <td style={tdStyle}><StatusBadge status={f.status} /></td>
                    <td style={{ ...tdStyle, color: '#6B7280' }}>{fmtDate(f.filed_date)}</td>
                    <td style={{ ...tdStyle, color: '#6B7280', fontSize: 11 }}>{f.confirmation_number || '—'}</td>
                  </>}
                  {subTab === 'state_specific' && <>
                    <td style={{ ...tdStyle, fontWeight: 500, color: '#1B3A5C', maxWidth: 220 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {f.filing_type || '—'}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: '#6B7280', maxWidth: 180 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {f.license_name || '—'}
                      </div>
                    </td>
                    <td style={tdStyle}><DueDateCell date={f.due_date} status={f.status} /></td>
                    <td style={tdStyle}><StatusBadge status={f.status} /></td>
                    <td style={{ ...tdStyle, color: '#6B7280' }}>{fmtDate(f.filed_date)}</td>
                    <td style={{ ...tdStyle, color: '#6B7280', fontSize: 11 }}>{f.confirmation_number || '—'}</td>
                  </>}
                  {subTab === 'sos' && <>
                    <td style={{ ...tdStyle, fontWeight: 500, color: '#1B3A5C', maxWidth: 220 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {f.filing_type || '—'}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: '#6B7280' }}>{f.entity_name || '—'}</td>
                    <td style={tdStyle}>{f.state || '—'}</td>
                    <td style={tdStyle}><DueDateCell date={f.due_date} status={f.status} /></td>
                    <td style={tdStyle}><StatusBadge status={f.status} /></td>
                    <td style={{ ...tdStyle, color: '#6B7280' }}>{fmtDate(f.filed_date)}</td>
                    <td style={{ ...tdStyle, color: '#6B7280' }}>{f.filing_fee ? `$${Number(f.filing_fee).toFixed(2)}` : '—'}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{
            padding: '8px 16px', borderTop: '1px solid #F3F4F6',
            fontSize: 11, color: '#9CA3AF', background: '#FAFAFA',
          }}>
            {filtered.length} filing{filtered.length !== 1 ? 's' : ''}
            {(filterStatus || search) && ` (filtered from ${items.length})`}
            {' · '}Sorted by due date
          </div>
        </div>
      )}
    </div>
  )
}
