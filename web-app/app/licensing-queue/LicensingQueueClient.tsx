'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Search, X, ChevronRight, ExternalLink, Clock, AlertCircle, CheckCircle2, Loader2, RefreshCw, FileText } from 'lucide-react'
import Header from '@/components/Header'

// ─── Design Tokens ────────────────────────────────────────────────────────────
const T = {
  navy: '#1B3A5C',
  blue: '#035F9E',
  teal: '#2E75B6',
  green: '#16A34A',
  orange: '#F97316',
  red: '#DC3545',
  amber: '#D97706',
  bg: '#FAFBFC',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
}

// ─── Types ────────────────────────────────────────────────────────────────────
type OrderType = 'MLO' | 'COMPANY'

interface UnifiedOrder {
  id: string
  order_type: OrderType
  clientId: string
  clientName: string
  referenceNumber?: string
  state: string
  licenseType: string
  assignedTo: string | null
  status: string
  createdAt: string
  dueDate: string | null
  completionPct: number
  // MLO-specific
  loanOfficerName?: string
  loanOfficerNmlsId?: string
  // Company-specific
  licenseName?: string
}

type TabId = 'all' | 'mlo' | 'company' | 'pending' | 'in-progress' | 'complete'

const TABS: { id: TabId; label: string }[] = [
  { id: 'all', label: 'All Orders' },
  { id: 'mlo', label: 'MLO Orders' },
  { id: 'company', label: 'Company Orders' },
  { id: 'pending', label: 'Pending' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'complete', label: 'Complete' },
]

const PENDING_STATUSES = ['New', 'Pending', 'SUBMITTED', 'PENDING', 'Not Submitted', 'Not Ordered']
const IN_PROGRESS_STATUSES = ['In Progress', 'Awaiting LO', 'Awaiting State', 'Deficiency', 'App in Progress', 'Ordered', 'State Conditions Pending', 'IN_PROGRESS', 'PROCESSING']
const COMPLETE_STATUSES = ['Approved', 'Closed', 'Received', 'COMPLETE', 'CLOSED', 'No Action/Same License', 'Approved-Inactive']

// ─── Helpers ──────────────────────────────────────────────────────────────────
function parseMloOrders(raw: any[]): UnifiedOrder[] {
  return raw.map((o: any) => ({
    id: o.id,
    order_type: 'MLO',
    clientId: o.clientId || o.client_id || '',
    clientName: o.clientName || o.client_name || '',
    referenceNumber: o.id?.slice(0, 8)?.toUpperCase(),
    state: o.stateCode || o.state_code || o.state || '',
    licenseType: o.orderType || o.order_type || 'MLO License',
    assignedTo: o.easeOwner || o.ease_owner || null,
    status: o.overallStatus || o.overall_status || o.status || '',
    createdAt: o.createdAt || o.created_at || o.updatedAt || o.updated_at || '',
    dueDate: o.dueDate || o.due_date || null,
    completionPct: o.completionPct ?? o.completion_pct ?? 0,
    loanOfficerName: o.loanOfficerName || o.loan_officer_name || '',
    loanOfficerNmlsId: o.loanOfficerNmlsId || o.loan_officer_nmls_id || '',
  }))
}

function parseCompanyOrders(raw: any[]): UnifiedOrder[] {
  return raw.map((o: any) => ({
    id: o.id,
    order_type: 'COMPANY',
    clientId: o.clientId || o.client_id || '',
    clientName: o.clientName || o.client_name || '',
    referenceNumber: o.id?.slice(0, 8)?.toUpperCase(),
    state: o.state || o.stateCode || '',
    licenseType: o.licenseName || o.license_name || o.orderType || 'Company License',
    assignedTo: o.easeOwner || o.ease_owner || null,
    status: o.overallStatus || o.overall_status || o.status || '',
    createdAt: o.createdAt || o.created_at || o.updatedAt || o.updated_at || '',
    dueDate: o.dueDate || o.due_date || null,
    completionPct: o.completionPct ?? o.completion_pct ?? o.completionPercent ?? 0,
    licenseName: o.licenseName || o.license_name || '',
  }))
}

function formatDate(d: string | null | undefined): string {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return '—'
  }
}

function daysUntil(d: string | null | undefined): number | null {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function OrderTypeBadge({ type }: { type: OrderType }) {
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 11,
      fontWeight: 600,
      background: type === 'MLO' ? '#DBEAFE' : '#1B3A5C',
      color: type === 'MLO' ? T.blue : '#FFFFFF',
      letterSpacing: '0.02em',
    }}>
      {type}
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  let bg = '#F1F5F9', color = T.textSecondary
  if (COMPLETE_STATUSES.includes(status)) { bg = '#DCFCE7'; color = '#166534' }
  else if (IN_PROGRESS_STATUSES.includes(status)) { bg = '#DBEAFE'; color = '#1D4ED8' }
  else if (PENDING_STATUSES.includes(status)) { bg = '#FEF3C7'; color = '#92400E' }
  if (status === 'Deficiency' || status === 'Not Submitted' || status === 'Outstanding Items') { bg = '#FEE2E2'; color = '#991B1B' }
  return (
    <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 12, fontSize: 11, fontWeight: 500, background: bg, color }}>
      {status || '—'}
    </span>
  )
}

function DueDateCell({ dueDate }: { dueDate: string | null }) {
  const days = daysUntil(dueDate)
  let color = T.textSecondary
  if (days !== null && days < 0) color = T.red
  else if (days !== null && days <= 14) color = T.amber
  return (
    <span style={{ fontSize: 12, color }}>
      {dueDate ? formatDate(dueDate) : '—'}
      {days !== null && days <= 14 && days >= 0 && <span style={{ marginLeft: 4, fontWeight: 600 }}>({days}d)</span>}
      {days !== null && days < 0 && <span style={{ marginLeft: 4, fontWeight: 600 }}>(overdue)</span>}
    </span>
  )
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string; icon?: React.ReactNode }) {
  return (
    <div style={{
      background: T.surface,
      border: `1px solid ${T.border}`,
      borderRadius: 8,
      padding: '20px 24px',
      minWidth: 160,
      flex: 1,
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </div>
      <div style={{ fontSize: 36, fontWeight: 700, color: T.navy, marginTop: 8, lineHeight: 1 }}>{value}</div>
    </div>
  )
}

// ─── Slide-out Detail Panel ───────────────────────────────────────────────────
function DetailPanel({ order, onClose }: { order: UnifiedOrder; onClose: () => void }) {
  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.25)', zIndex: 49 }} />
      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: 520,
        background: T.surface, boxShadow: '-4px 0 24px rgba(0,0,0,0.12)',
        borderLeft: `1px solid ${T.border}`, zIndex: 50, display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${T.border}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <OrderTypeBadge type={order.order_type} />
              <StatusBadge status={order.status} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: T.textPrimary, margin: 0 }}>
              {order.clientName}
            </h2>
            <p style={{ fontSize: 12, color: T.textMuted, margin: '2px 0 0' }}>
              {order.state} · {order.licenseType}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.textMuted, padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {/* Key Details */}
          <section style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, color: T.textMuted, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>Order Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                ['Reference #', order.referenceNumber || order.id?.slice(0, 8).toUpperCase()],
                ['Order Type', order.order_type === 'MLO' ? 'MLO Licensing' : 'Company Licensing'],
                ['State', order.state],
                ['License Type', order.licenseType],
                ['Assigned To', order.assignedTo || 'Unassigned'],
                ['Created', formatDate(order.createdAt)],
                ['Due Date', order.dueDate ? formatDate(order.dueDate) : 'Not set'],
                ['Completion', `${order.completionPct}%`],
                ...(order.loanOfficerName ? [['Loan Officer', order.loanOfficerName]] : []),
                ...(order.loanOfficerNmlsId ? [['LO NMLS ID', order.loanOfficerNmlsId]] : []),
              ].map(([label, val]) => (
                <div key={label} style={{ background: T.bg, borderRadius: 6, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 600, color: T.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>{label}</div>
                  <div style={{ fontSize: 13, color: T.textPrimary, fontWeight: 500 }}>{val || '—'}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Completion bar */}
          <section style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, color: T.textMuted, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>Progress</h3>
            <div style={{ background: '#E5E7EB', borderRadius: 6, height: 10, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${order.completionPct}%`, background: order.completionPct === 100 ? T.green : T.blue, borderRadius: 6, transition: 'width 0.3s' }} />
            </div>
            <div style={{ fontSize: 12, color: T.textSecondary, marginTop: 6, textAlign: 'right' }}>{order.completionPct}% complete</div>
          </section>

          {/* Status note */}
          <section style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, color: T.textMuted, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>Status Activity</h3>
            <div style={{ background: T.bg, borderRadius: 8, padding: 14, border: `1px solid ${T.border}` }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: T.blue + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FileText size={13} color={T.blue} />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: T.textPrimary }}>Status: {order.status}</div>
                  <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>Last updated {formatDate(order.createdAt)}</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: `1px solid ${T.border}`, display: 'flex', gap: 10 }}>
          <a
            href={`/clients/${order.clientId}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 6, background: T.navy, color: '#FFF', fontSize: 13, fontWeight: 500, textDecoration: 'none' }}
          >
            <ExternalLink size={13} />
            Open Client Profile
          </a>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 6, background: '#F1F5F9', border: `1px solid ${T.border}`, fontSize: 13, color: T.textSecondary, cursor: 'pointer', fontWeight: 500 }}>
            Close
          </button>
        </div>
      </div>
    </>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function LicensingQueueClient() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const presetClientId = searchParams?.get('client_id') || ''

  const [mloOrders, setMloOrders] = useState<UnifiedOrder[]>([])
  const [companyOrders, setCompanyOrders] = useState<UnifiedOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabId>('all')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<UnifiedOrder | null>(null)
  const [clientFilter, setClientFilter] = useState(presetClientId)
  const [refreshKey, setRefreshKey] = useState(0)

  // Fetch both order sources in parallel
  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (clientFilter) params.append('clientId', clientFilter)

      const [mloRes, companyRes] = await Promise.all([
        fetch(`/api/mlo-licensing-orders/all?${params.toString()}`),
        fetch(`/api/company-licensing-orders/all?${params.toString()}`),
      ])

      const mloData = mloRes.ok ? await mloRes.json() : { orders: [] }
      const companyData = companyRes.ok ? await companyRes.json() : { orders: [] }

      setMloOrders(parseMloOrders(Array.isArray(mloData) ? mloData : (mloData.orders ?? [])))
      setCompanyOrders(parseCompanyOrders(Array.isArray(companyData) ? companyData : (companyData.orders ?? [])))
    } catch (e: any) {
      setError(e.message || 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [clientFilter, refreshKey])

  useEffect(() => { loadData() }, [loadData])

  // Update client filter when URL param changes
  useEffect(() => {
    if (presetClientId) setClientFilter(presetClientId)
  }, [presetClientId])

  // All orders merged + sorted by createdAt DESC
  const allOrders = useMemo(() => {
    return [...mloOrders, ...companyOrders].sort((a, b) => {
      if (!a.createdAt) return 1
      if (!b.createdAt) return -1
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [mloOrders, companyOrders])

  // Tab filter
  const tabFiltered = useMemo(() => {
    switch (activeTab) {
      case 'mlo': return allOrders.filter(o => o.order_type === 'MLO')
      case 'company': return allOrders.filter(o => o.order_type === 'COMPANY')
      case 'pending': return allOrders.filter(o => PENDING_STATUSES.includes(o.status))
      case 'in-progress': return allOrders.filter(o => IN_PROGRESS_STATUSES.includes(o.status))
      case 'complete': return allOrders.filter(o => COMPLETE_STATUSES.includes(o.status))
      default: return allOrders
    }
  }, [allOrders, activeTab])

  // Search filter
  const displayed = useMemo(() => {
    if (!search.trim()) return tabFiltered
    const q = search.toLowerCase()
    return tabFiltered.filter(o =>
      o.clientName.toLowerCase().includes(q) ||
      o.state.toLowerCase().includes(q) ||
      o.licenseType.toLowerCase().includes(q) ||
      (o.assignedTo || '').toLowerCase().includes(q) ||
      (o.loanOfficerName || '').toLowerCase().includes(q) ||
      o.status.toLowerCase().includes(q)
    )
  }, [tabFiltered, search])

  // Summary stats (always from allOrders)
  const totalActive = allOrders.filter(o => !COMPLETE_STATUSES.includes(o.status)).length
  const pendingCount = allOrders.filter(o => PENDING_STATUSES.includes(o.status)).length
  const inProgressCount = allOrders.filter(o => IN_PROGRESS_STATUSES.includes(o.status)).length
  const dueThisWeek = allOrders.filter(o => {
    const d = daysUntil(o.dueDate)
    return d !== null && d >= 0 && d <= 7
  }).length

  const clearClientFilter = () => {
    setClientFilter('')
    // Clear url param too
    router.replace('/licensing-queue')
  }

  const licensingQueueActions = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {clientFilter && (
        <button onClick={clearClientFilter} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 6, background: '#FEF3C7', border: '1px solid #FDE68A', color: '#92400E', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
          <X size={13} />
          Clear client filter
        </button>
      )}
      <button
        onClick={() => setRefreshKey(k => k + 1)}
        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 6, background: T.navy, color: '#FFF', fontSize: 13, fontWeight: 500, cursor: 'pointer', border: 'none' }}
      >
        <RefreshCw size={13} />
        Refresh
      </button>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <Header title="Licensing Queue" subtitle="Unified view of MLO and company licensing orders" actions={licensingQueueActions} />

      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px', background: '#FAFBFC' }}>
      {/* Summary cards */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 22, flexWrap: 'wrap' }}>
        <SummaryCard label="Total Active" value={totalActive} color={T.navy} icon={<FileText size={18} />} />
        <SummaryCard label="Pending Review" value={pendingCount} color={T.amber} icon={<Clock size={18} />} />
        <SummaryCard label="In Progress" value={inProgressCount} color={T.blue} icon={<AlertCircle size={18} />} />
        <SummaryCard label="Due This Week" value={dueThisWeek} color={dueThisWeek > 0 ? T.red : T.green} icon={<CheckCircle2 size={18} />} />
      </div>

      {/* Main content card */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, overflow: 'hidden' }}>
        {/* Tab bar + search */}
        <div style={{ borderBottom: `1px solid ${T.border}`, padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 0 }}>
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '13px 16px',
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? `2px solid ${T.blue}` : '2px solid transparent',
                  color: activeTab === tab.id ? T.blue : T.textSecondary,
                  fontWeight: activeTab === tab.id ? 600 : 400,
                  fontSize: 13,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'color 0.15s',
                  marginBottom: -1,
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: T.textMuted }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search orders..."
                style={{
                  paddingLeft: 32, paddingRight: 10, paddingTop: 7, paddingBottom: 7,
                  border: `1px solid ${T.border}`, borderRadius: 7, fontSize: 13,
                  color: T.textPrimary, outline: 'none', width: 220, background: T.bg,
                }}
              />
            </div>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 12, color: T.textSecondary }}>
            <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ fontSize: 14 }}>Loading orders...</span>
          </div>
        ) : error ? (
          <div style={{ padding: 40, textAlign: 'center', color: T.red, fontSize: 13 }}>
            <AlertCircle size={20} style={{ marginBottom: 8 }} />
            <div>{error}</div>
          </div>
        ) : displayed.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: T.textMuted, fontSize: 14 }}>
            No orders found
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
              <thead>
                <tr style={{ background: T.bg }}>
                  {['Type', 'Client', 'Ref #', 'State', 'License Type', 'Assigned To', 'Status', 'Created', 'Due Date', ''].map(col => (
                    <th key={col} style={{
                      padding: '10px 14px', textAlign: 'left', fontSize: 10, fontWeight: 700,
                      color: T.textMuted, letterSpacing: '0.07em', textTransform: 'uppercase',
                      borderBottom: `1px solid ${T.border}`, whiteSpace: 'nowrap',
                    }}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayed.map((order, i) => (
                  <tr
                    key={order.id}
                    style={{
                      background: i % 2 === 0 ? T.surface : '#FAFBFC',
                      borderBottom: `1px solid ${T.border}`,
                      transition: 'background 0.1s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#EEF4FF')}
                    onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? T.surface : '#FAFBFC')}
                  >
                    {/* Type */}
                    <td style={{ padding: '11px 14px', whiteSpace: 'nowrap' }}>
                      <OrderTypeBadge type={order.order_type} />
                    </td>

                    {/* Client Name */}
                    <td style={{ padding: '11px 14px', maxWidth: 180 }}>
                      <a
                        href={`/clients/${order.clientId}`}
                        style={{ fontSize: 13, fontWeight: 500, color: T.blue, textDecoration: 'none' }}
                        onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                      >
                        {order.clientName || '—'}
                      </a>
                      {order.loanOfficerName && (
                        <div style={{ fontSize: 11, color: T.textMuted, marginTop: 1 }}>{order.loanOfficerName}</div>
                      )}
                    </td>

                    {/* Ref # */}
                    <td style={{ padding: '11px 14px', fontFamily: 'monospace', fontSize: 12, color: T.textSecondary, whiteSpace: 'nowrap' }}>
                      {order.referenceNumber || order.id.slice(0, 8).toUpperCase()}
                    </td>

                    {/* State */}
                    <td style={{ padding: '11px 14px', fontSize: 13, color: T.textPrimary, fontWeight: 500, whiteSpace: 'nowrap' }}>
                      {order.state || '—'}
                    </td>

                    {/* License Type */}
                    <td style={{ padding: '11px 14px', fontSize: 12, color: T.textSecondary, maxWidth: 160 }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {order.licenseType || '—'}
                      </span>
                    </td>

                    {/* Assigned To */}
                    <td style={{ padding: '11px 14px', fontSize: 12, color: T.textSecondary, whiteSpace: 'nowrap' }}>
                      {order.assignedTo || <span style={{ color: T.textMuted, fontStyle: 'italic' }}>Unassigned</span>}
                    </td>

                    {/* Status */}
                    <td style={{ padding: '11px 14px', whiteSpace: 'nowrap' }}>
                      <StatusBadge status={order.status} />
                    </td>

                    {/* Created */}
                    <td style={{ padding: '11px 14px', fontSize: 12, color: T.textSecondary, whiteSpace: 'nowrap' }}>
                      {formatDate(order.createdAt)}
                    </td>

                    {/* Due Date */}
                    <td style={{ padding: '11px 14px', whiteSpace: 'nowrap' }}>
                      <DueDateCell dueDate={order.dueDate} />
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '11px 14px', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '5px 10px', borderRadius: 5, fontSize: 12, fontWeight: 500,
                          background: '#F1F5F9', border: `1px solid ${T.border}`,
                          color: T.textSecondary, cursor: 'pointer',
                        }}
                      >
                        View <ChevronRight size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {!loading && displayed.length > 0 && (
          <div style={{ padding: '10px 20px', borderTop: `1px solid ${T.border}`, fontSize: 12, color: T.textMuted, display: 'flex', justifyContent: 'space-between' }}>
            <span>Showing {displayed.length} of {allOrders.length} total orders</span>
            <span>{mloOrders.length} MLO · {companyOrders.length} Company</span>
          </div>
        )}
      </div>

      {/* Detail panel */}
      {selectedOrder && (
        <DetailPanel order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}

      </div>{/* end scrollable wrapper */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
