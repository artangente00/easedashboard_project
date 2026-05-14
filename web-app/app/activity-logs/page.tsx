'use client'

import { useState, useEffect, useCallback } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import {
  Activity, Search, Filter, Download, ChevronLeft, ChevronRight,
  FileText, Shield, Users, Building2, AlertTriangle,
  CheckCircle, Edit3, Trash2, Plus, LogIn, Upload, Eye
} from 'lucide-react'

interface AuditEntry {
  id: string
  action: string
  entity_type: string
  entity_id: string | null
  user_id: string | null
  user_name: string | null
  user_email: string | null
  client_id: string | null
  client_name: string | null
  ip_address: string | null
  details: any
  created_at: string
}

interface ActivityResponse {
  items: AuditEntry[]
  total: number
  page: number
  per_page: number
  total_pages: number
  client_names?: string[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function actionColor(action: string): string {
  if (action === 'create') return '#16A34A'
  if (action === 'delete') return '#DC3545'
  if (action === 'update' || action === 'patch') return '#035F9E'
  if (action === 'login') return '#2E75B6'
  if (action === 'upload') return '#F97316'
  return '#6B7280'
}

function actionLabel(action: string): string {
  const map: Record<string, string> = {
    create: 'Created', update: 'Updated', delete: 'Deleted',
    patch: 'Updated', login: 'Login', logout: 'Logout',
    upload: 'Upload', sync: 'Sync', status_change: 'Status Changed',
  }
  return map[action] || action.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function entityLabel(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function fmt(ts: string): string {
  return new Date(ts).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function ActionBadge({ action }: { action: string }) {
  const color = actionColor(action)
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 700, color, background: color + '18',
    }}>
      {actionLabel(action)}
    </span>
  )
}

function EntityBadge({ type }: { type: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 500, color: '#1B3A5C', background: '#EFF6FF',
    }}>
      {entityLabel(type)}
    </span>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ActivityLogsPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [clientNames, setClientNames] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterClient, setFilterClient] = useState('')
  const [filterEntityType, setFilterEntityType] = useState('')
  const [filterAction, setFilterAction] = useState('')
  const [dateRange, setDateRange] = useState('30')
  const [expanded, setExpanded] = useState<string | null>(null)
  const PER_PAGE = 50

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('per_page', String(PER_PAGE))
      if (search) params.set('search', search)
      if (filterClient) params.set('client_id', filterClient)
      if (filterEntityType) params.set('entity_type', filterEntityType)
      if (filterAction) params.set('action', filterAction)
      if (dateRange) {
        const end = new Date()
        const start = new Date()
        start.setDate(start.getDate() - parseInt(dateRange))
        params.set('date_from', start.toISOString())
        params.set('date_to', end.toISOString())
      }
      const res = await fetch(`/api/activity?${params.toString()}`)
      const data: ActivityResponse = await res.json()
      setEntries(data.items || [])
      setTotal(data.total || 0)
      setTotalPages(data.total_pages || 0)
      if (data.client_names) setClientNames(data.client_names)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [page, search, filterClient, filterEntityType, filterAction, dateRange])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [search, filterClient, filterEntityType, filterAction, dateRange])

  // Excel export
  const handleExport = async () => {
    const ExcelJS = (await import('exceljs')).default
    const wb = new ExcelJS.Workbook()
    wb.creator = 'EASE Compliance Advisors'
    const ws = wb.addWorksheet('Activity Log')
    ws.columns = [
      { header: 'Timestamp', key: 'created_at', width: 22 },
      { header: 'User', key: 'user_name', width: 22 },
      { header: 'User Email', key: 'user_email', width: 28 },
      { header: 'Client', key: 'client_name', width: 24 },
      { header: 'Action', key: 'action', width: 16 },
      { header: 'Entity Type', key: 'entity_type', width: 24 },
      { header: 'Entity ID', key: 'entity_id', width: 36 },
      { header: 'IP Address', key: 'ip_address', width: 16 },
      { header: 'Details', key: 'details', width: 60 },
    ]
    const headerRow = ws.getRow(1)
    headerRow.eachCell(cell => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B3A5C' } }
      cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 10 }
      cell.alignment = { vertical: 'middle' }
    })
    headerRow.height = 28
    entries.forEach((e, idx) => {
      const row = ws.addRow({
        created_at: fmt(e.created_at),
        user_name: e.user_name || e.user_id || '—',
        user_email: e.user_email || '—',
        client_name: e.client_name || '—',
        action: actionLabel(e.action),
        entity_type: entityLabel(e.entity_type),
        entity_id: e.entity_id || '—',
        ip_address: e.ip_address || '—',
        details: e.details ? JSON.stringify(e.details) : '—',
      })
      if (idx % 2 === 1) {
        row.eachCell(cell => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } }
        })
      }
      row.height = 18
    })
    ws.views = [{ state: 'frozen', ySplit: 1 }]
    const buf = await wb.xlsx.writeBuffer()
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Activity-Log-${new Date().toISOString().split('T')[0]}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Unique entity types from current entries for filter
  const entityTypes = Array.from(new Set(entries.map(e => e.entity_type))).sort()
  const actions = ['create', 'update', 'delete', 'patch', 'login', 'logout', 'upload', 'sync', 'status_change']

  const exportButton = (
    <button onClick={handleExport} style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '8px 16px', borderRadius: 6,
      background: '#1B3A5C', color: '#fff',
      border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
    }}>
      <Download size={14} /> Export Excel
    </button>
  )

  return (
    <Layout>
      <div style={{ fontFamily: 'Inter, system-ui, sans-serif', color: '#1B3A5C', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

        <Header title="Activity Log" subtitle={`Immutable audit trail — all EASE platform activity${total > 0 ? ` · ${total.toLocaleString()} entries` : ''}`} actions={exportButton} />

        {/* Filters */}
        <div style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', padding: '12px 24px', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Search */}
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search user, client, action..."
                style={{ width: '100%', paddingLeft: 30, height: 32, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, boxSizing: 'border-box', background: '#fff' }}
              />
            </div>

            {/* Client filter */}
            <select value={filterClient} onChange={e => setFilterClient(e.target.value)}
              style={{ height: 32, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, padding: '0 8px', background: '#fff', minWidth: 160 }}>
              <option value="">All Clients</option>
              {clientNames.map(n => <option key={n} value={n}>{n}</option>)}
            </select>

            {/* Action filter */}
            <select value={filterAction} onChange={e => setFilterAction(e.target.value)}
              style={{ height: 32, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, padding: '0 8px', background: '#fff' }}>
              <option value="">All Actions</option>
              {actions.map(a => <option key={a} value={a}>{actionLabel(a)}</option>)}
            </select>

            {/* Entity type filter */}
            <select value={filterEntityType} onChange={e => setFilterEntityType(e.target.value)}
              style={{ height: 32, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, padding: '0 8px', background: '#fff' }}>
              <option value="">All Types</option>
              {entityTypes.map(t => <option key={t} value={t}>{entityLabel(t)}</option>)}
            </select>

            {/* Date range */}
            <select value={dateRange} onChange={e => setDateRange(e.target.value)}
              style={{ height: 32, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, padding: '0 8px', background: '#fff' }}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="365">Last year</option>
              <option value="">All time</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 48, color: '#9CA3AF' }}>Loading...</div>
          ) : entries.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, color: '#9CA3AF' }}>
              <Activity size={40} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.3 }} />
              No activity log entries found
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginTop: 16 }}>
              <thead>
                <tr style={{ background: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
                  {['Timestamp', 'User', 'Client', 'Action', 'Entity', 'Details'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => (
                  <>
                    <tr
                      key={entry.id}
                      onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                      style={{
                        borderBottom: '1px solid #F3F4F6',
                        background: idx % 2 === 1 ? '#FAFAFA' : '#fff',
                        cursor: entry.details ? 'pointer' : 'default',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#EFF6FF')}
                      onMouseLeave={e => (e.currentTarget.style.background = idx % 2 === 1 ? '#FAFAFA' : '#fff')}
                    >
                      <td style={{ padding: '8px 12px', whiteSpace: 'nowrap', color: '#6B7280' }}>{fmt(entry.created_at)}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <div style={{ fontWeight: 600 }}>{entry.user_name || '—'}</div>
                        {entry.user_email && <div style={{ fontSize: 10, color: '#9CA3AF' }}>{entry.user_email}</div>}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        {entry.client_name
                          ? <span style={{ fontWeight: 500 }}>{entry.client_name}</span>
                          : <span style={{ color: '#9CA3AF' }}>—</span>}
                      </td>
                      <td style={{ padding: '8px 12px' }}><ActionBadge action={entry.action} /></td>
                      <td style={{ padding: '8px 12px' }}><EntityBadge type={entry.entity_type} /></td>
                      <td style={{ padding: '8px 12px', color: '#9CA3AF', fontSize: 11 }}>
                        {entry.details
                          ? <span style={{ color: '#035F9E', cursor: 'pointer' }}>{expanded === entry.id ? 'Hide' : 'View'} details</span>
                          : '—'}
                      </td>
                    </tr>
                    {expanded === entry.id && entry.details && (
                      <tr key={entry.id + '-details'} style={{ background: '#F0F9FF', borderBottom: '1px solid #BFDBFE' }}>
                        <td colSpan={6} style={{ padding: '8px 24px 12px' }}>
                          <pre style={{ fontSize: 11, color: '#1E40AF', margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                            {JSON.stringify(entry.details, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 20 }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', borderRadius: 6, border: '1px solid #D1D5DB', background: page === 1 ? '#F9FAFB' : '#fff', cursor: page === 1 ? 'not-allowed' : 'pointer', fontSize: 12 }}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span style={{ fontSize: 12, color: '#6B7280' }}>
                Page {page} of {totalPages} ({total.toLocaleString()} entries)
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', borderRadius: 6, border: '1px solid #D1D5DB', background: page === totalPages ? '#F9FAFB' : '#fff', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontSize: 12 }}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
