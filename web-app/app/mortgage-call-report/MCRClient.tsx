'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { FileText, Calendar, CheckCircle2, Clock, AlertTriangle, Plus, ChevronDown, ArrowRight, Save, X } from 'lucide-react'
import Header from '@/components/Header'
import BackButton from '@/components/BackButton'

// ── Types ────────────────────────────────────────────────────────────────────

type FilingStatus =
  | 'not_started'
  | 'in_progress'
  | 'awaiting_client_confirmation'
  | 'filed_pending_acceptance'
  | 'accepted'
  | 'rejected'

type TabKey = 'all' | 'in_progress' | 'awaiting_client_confirmation' | 'filed' | 'overdue'

interface Client {
  id: string
  name: string
}

interface MCRFiling {
  id: string
  client_id: string
  client_name?: string
  year: number
  quarter: number
  filing_date: string | null
  status: FilingStatus
  notes?: string | null
  ease_owner?: string | null
  created_at: string
}

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<FilingStatus, { label: string; color: string; bg: string }> = {
  not_started:                   { label: 'Not Started',           color: '#6B7280', bg: '#F3F4F6' },
  in_progress:                   { label: 'In Progress',           color: '#035F9E', bg: '#DBEAFE' },
  awaiting_client_confirmation:  { label: 'Awaiting Confirmation', color: '#D97706', bg: '#FEF3C7' },
  filed_pending_acceptance:      { label: 'Filed – Pending',       color: '#7C3AED', bg: '#EDE9FE' },
  accepted:                      { label: 'Accepted',              color: '#16A34A', bg: '#DCFCE7' },
  rejected:                      { label: 'Rejected',              color: '#DC2626', bg: '#FEE2E2' },
}

const STATUS_TRANSITIONS: Record<FilingStatus, { label: string; next: FilingStatus }[]> = {
  not_started:                  [{ label: 'Start Filing', next: 'in_progress' }],
  in_progress:                  [{ label: 'Send for Client Review', next: 'awaiting_client_confirmation' }],
  awaiting_client_confirmation: [{ label: 'Mark as Filed', next: 'filed_pending_acceptance' }],
  filed_pending_acceptance:     [
    { label: 'Mark Accepted', next: 'accepted' },
    { label: 'Mark Rejected', next: 'rejected' },
  ],
  accepted:                     [],
  rejected:                     [{ label: 'Restart Filing', next: 'in_progress' }],
}

const PERIODS: { label: string; year: number; quarter: number }[] = [
  { label: '2024 Q1', year: 2024, quarter: 1 },
  { label: '2024 Q2', year: 2024, quarter: 2 },
  { label: '2024 Q3', year: 2024, quarter: 3 },
  { label: '2024 Q4', year: 2024, quarter: 4 },
  { label: '2025 Q1', year: 2025, quarter: 1 },
  { label: '2025 Q2', year: 2025, quarter: 2 },
  { label: '2025 Q3', year: 2025, quarter: 3 },
  { label: '2025 Q4', year: 2025, quarter: 4 },
  { label: '2026 Q1', year: 2026, quarter: 1 },
]

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all',                           label: 'All' },
  { key: 'in_progress',                   label: 'In Progress' },
  { key: 'awaiting_client_confirmation',  label: 'Awaiting Confirmation' },
  { key: 'filed',                         label: 'Filed' },
  { key: 'overdue',                       label: 'Overdue' },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function quarterDeadline(year: number, quarter: number): Date {
  // MCR deadlines: 45 days after quarter end
  const deadlines: [number, number][] = [[5, 15], [8, 15], [11, 15], [2, 15]]
  const [month, day] = deadlines[quarter - 1] ?? [2, 15]
  const deadlineYear = quarter === 4 ? year + 1 : year
  return new Date(deadlineYear, month - 1, day)
}

function isFilingOverdue(filing: MCRFiling): boolean {
  if (filing.status === 'accepted') return false
  return new Date() > quarterDeadline(filing.year, filing.quarter)
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  })
}

function currentPeriod(): { year: number; quarter: number } {
  const now = new Date()
  const quarter = Math.ceil((now.getMonth() + 1) / 3)
  return { year: now.getFullYear(), quarter }
}

// ── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: FilingStatus }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: '#6B7280', bg: '#F3F4F6' }
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold"
      style={{ color: cfg.color, background: cfg.bg }}
    >
      {cfg.label}
    </span>
  )
}

function KpiCard({
  label,
  value,
}: {
  label: string
  value: number
  color?: string
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{value}</div>
    </div>
  )
}

// ── Filing Detail Drawer ────────────────────────────────────────────────────

function FilingDrawer({
  filing,
  onClose,
  onUpdated,
}: {
  filing: MCRFiling
  onClose: () => void
  onUpdated: (updated: MCRFiling) => void
}) {
  const [notes, setNotes] = useState(filing.notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const transitions = STATUS_TRANSITIONS[filing.status] || []

  const handleStatusChange = async (nextStatus: FilingStatus) => {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/mcr/filing/${filing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, notes }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to update status')
      }
      onUpdated({ ...filing, status: nextStatus, notes })
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveNotes = async () => {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/mcr/filing/${filing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save notes')
      }
      onUpdated({ ...filing, notes })
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const statusCfg = STATUS_CONFIG[filing.status]

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />
      <div className="relative ml-auto w-full max-w-md bg-white shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">Filing Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Filing info */}
          <div className="space-y-3">
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Client</div>
              <div className="text-sm font-medium text-gray-900">{filing.client_name || '—'}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Period</div>
                <div className="text-sm text-gray-900">{filing.year} Q{filing.quarter}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Filing Date</div>
                <div className="text-sm text-gray-900">{formatDate(filing.filing_date)}</div>
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Current Status</div>
              <StatusBadge status={filing.status} />
            </div>
          </div>

          {/* Status progression */}
          {transitions.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs text-gray-500 uppercase tracking-wider">Status Actions</div>
              <div className="space-y-2">
                {transitions.map((t) => {
                  const nextCfg = STATUS_CONFIG[t.next]
                  const isReject = t.next === 'rejected'
                  return (
                    <button
                      key={t.next}
                      disabled={saving}
                      onClick={() => handleStatusChange(t.next)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border text-sm font-medium transition-colors disabled:opacity-50 ${
                        isReject
                          ? 'border-red-200 text-red-700 bg-red-50 hover:bg-red-100'
                          : 'border-gray-200 text-gray-800 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <ArrowRight className="w-4 h-4" />
                        {t.label}
                      </span>
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold"
                        style={{ color: nextCfg.color, background: nextCfg.bg }}
                      >
                        {nextCfg.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <div className="text-xs text-gray-500 uppercase tracking-wider">Notes</div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#035F9E]/20 focus:border-[#035F9E] resize-none"
              placeholder="Add notes about this filing..."
            />
            <button
              onClick={handleSaveNotes}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] text-white text-sm font-medium rounded-lg hover:bg-[#024f87] transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Save Notes
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function MCRClient() {
  const { year: cpYear, quarter: cpQuarter } = currentPeriod()
  const defaultPeriod =
    PERIODS.find((p) => p.year === cpYear && p.quarter === cpQuarter) ??
    PERIODS[PERIODS.length - 1] ??
    { year: cpYear, quarter: cpQuarter, label: `Q${cpQuarter} ${cpYear}` }

  const [selectedPeriod, setSelectedPeriod] = useState(defaultPeriod)
  const [periodDropdownOpen, setPeriodDropdownOpen] = useState(false)
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false)

  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string>('all')
  const [loadingClients, setLoadingClients] = useState(true)

  const [filings, setFilings] = useState<MCRFiling[]>([])
  const [loadingFilings, setLoadingFilings] = useState(false)

  const [activeTab, setActiveTab] = useState<TabKey>('all')
  const [newDrawerOpen, setNewDrawerOpen] = useState(false)
  const [selectedFiling, setSelectedFiling] = useState<MCRFiling | null>(null)

  // Fetch clients
  useEffect(() => {
    fetch('/api/clients')
      .then((r) => r.json())
      .then((data) => {
        const list: Client[] = Array.isArray(data)
          ? data.map((c: any) => ({ id: c.id, name: c.name }))
          : []
        setClients(list)
      })
      .catch(() => setClients([]))
      .finally(() => setLoadingClients(false))
  }, [])

  // Fetch filings on period/client change
  const fetchFilings = useCallback(() => {
    setLoadingFilings(true)
    const params = new URLSearchParams({
      year: String(selectedPeriod.year),
      quarter: String(selectedPeriod.quarter),
    })
    if (selectedClientId !== 'all') params.append('clientId', selectedClientId)

    fetch(`/api/mcr?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setFilings(Array.isArray(data.items) ? data.items : []))
      .catch(() => setFilings([]))
      .finally(() => setLoadingFilings(false))
  }, [selectedPeriod, selectedClientId])

  useEffect(() => {
    fetchFilings()
  }, [fetchFilings])

  // Handle filing updated from drawer
  const handleFilingUpdated = (updated: MCRFiling) => {
    setFilings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)))
    setSelectedFiling(updated)
  }

  // KPI metrics
  const kpis = useMemo(() => ({
    total:     filings.length,
    submitted: filings.filter((f) => f.status === 'accepted' || f.status === 'filed_pending_acceptance').length,
    pending:   filings.filter((f) => f.status === 'in_progress' || f.status === 'awaiting_client_confirmation' || f.status === 'not_started').length,
    overdue:   filings.filter((f) => isFilingOverdue(f)).length,
  }), [filings])

  // Tab counts (computed from full list, not filtered)
  const tabCounts = useMemo(() => ({
    all:                          filings.length,
    in_progress:                  filings.filter((f) => f.status === 'in_progress').length,
    awaiting_client_confirmation: filings.filter((f) => f.status === 'awaiting_client_confirmation').length,
    filed:                        filings.filter((f) => f.status === 'filed_pending_acceptance' || f.status === 'accepted').length,
    overdue:                      filings.filter((f) => isFilingOverdue(f)).length,
  }), [filings])

  // Filtered rows for active tab
  const filtered = useMemo(() => {
    switch (activeTab) {
      case 'in_progress':                  return filings.filter((f) => f.status === 'in_progress')
      case 'awaiting_client_confirmation': return filings.filter((f) => f.status === 'awaiting_client_confirmation')
      case 'filed':                        return filings.filter((f) => f.status === 'filed_pending_acceptance' || f.status === 'accepted')
      case 'overdue':                      return filings.filter((f) => isFilingOverdue(f))
      default:                             return filings
    }
  }, [filings, activeTab])

  const selectedClient = clients.find((c) => c.id === selectedClientId)

  return (
    <div className="flex flex-col h-full bg-gray-50 min-h-screen">
      <Header
        title="Mortgage Call Report"
        subtitle="NMLS quarterly MCR filings — data validation, reconciliation, and submission"
      />

      <div className="flex-1 px-8 py-6 space-y-5">

        {/* Toolbar row */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">

            {/* Period selector */}
            <div className="relative">
              <button
                className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-800 hover:border-gray-300 shadow-sm"
                onClick={() => {
                  setPeriodDropdownOpen((v) => !v)
                  setClientDropdownOpen(false)
                }}
              >
                <Calendar className="w-4 h-4 text-gray-400" />
                {selectedPeriod.label}
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
              {periodDropdownOpen && (
                <div className="absolute z-20 top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden w-36">
                  {PERIODS.map((p) => (
                    <button
                      key={p.label}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${
                        p.label === selectedPeriod.label
                          ? 'font-semibold text-[#035F9E]'
                          : 'text-gray-700'
                      }`}
                      onClick={() => {
                        setSelectedPeriod(p)
                        setPeriodDropdownOpen(false)
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Client selector */}
            <div className="relative">
              <button
                className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-800 hover:border-gray-300 shadow-sm min-w-[200px]"
                onClick={() => {
                  setClientDropdownOpen((v) => !v)
                  setPeriodDropdownOpen(false)
                }}
                disabled={loadingClients}
              >
                <span className="flex-1 text-left truncate">
                  {loadingClients
                    ? 'Loading...'
                    : selectedClientId === 'all'
                    ? 'All Clients'
                    : selectedClient?.name ?? 'Select client'}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
              </button>
              {clientDropdownOpen && (
                <div className="absolute z-20 top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto w-full min-w-[200px]">
                  <button
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${
                      selectedClientId === 'all' ? 'font-semibold text-[#035F9E]' : 'text-gray-700'
                    }`}
                    onClick={() => {
                      setSelectedClientId('all')
                      setClientDropdownOpen(false)
                    }}
                  >
                    All Clients
                  </button>
                  {clients.map((c) => (
                    <button
                      key={c.id}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${
                        c.id === selectedClientId ? 'font-semibold text-[#035F9E]' : 'text-gray-700'
                      }`}
                      onClick={() => {
                        setSelectedClientId(c.id)
                        setClientDropdownOpen(false)
                      }}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* "+ New Filing" button intentionally hidden — drawer body was a
              "Coming soon" placeholder. Reintroduce when the create-filing
              form is built. State (newDrawerOpen) is kept so the drawer
              code below stays type-safe and turns back on with one toggle. */}
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard label="Total Filings" value={kpis.total}     color="#035F9E" icon={FileText}      />
          <KpiCard label="Submitted"     value={kpis.submitted} color="#16A34A" icon={CheckCircle2}  />
          <KpiCard label="Pending"       value={kpis.pending}   color="#035F9E" icon={Clock}         />
          <KpiCard label="Overdue"       value={kpis.overdue}   color="#DC2626" icon={AlertTriangle} />
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                activeTab === tab.key
                  ? 'border-[#035F9E] text-[#035F9E]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
              <span className="ml-1.5 text-xs text-gray-400">
                ({tabCounts[tab.key]})
              </span>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          {loadingFilings ? (
            <div className="flex items-center justify-center h-48 text-sm text-gray-400">
              Loading...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <FileText className="w-10 h-10 text-gray-300" />
              <div className="text-sm font-medium text-gray-500">No filings found</div>
              <div className="text-xs text-gray-400">
                {activeTab !== 'all'
                  ? 'Try switching to the All tab or adjusting filters'
                  : 'No MCR filings exist for the selected period and client'}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Client</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Quarter</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Filing Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">EASE Owner</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((f) => (
                    <tr
                      key={f.id}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => setSelectedFiling(f)}
                    >
                      <td className="px-4 py-3 font-medium text-gray-900">{f.client_name || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{f.year} Q{f.quarter}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(f.filing_date)}</td>
                      <td className="px-4 py-3"><StatusBadge status={f.status} /></td>
                      <td className="px-4 py-3 text-gray-600">{f.ease_owner || '—'}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedFiling(f)
                          }}
                          className="text-[#035F9E] text-xs font-medium hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Filing detail drawer */}
      {selectedFiling && (
        <FilingDrawer
          filing={selectedFiling}
          onClose={() => setSelectedFiling(null)}
          onUpdated={handleFilingUpdated}
        />
      )}

      {/* New Filing drawer (stub) */}
      {newDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setNewDrawerOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-md bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">New MCR Filing</h2>
              <button
                onClick={() => setNewDrawerOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              Coming soon
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
