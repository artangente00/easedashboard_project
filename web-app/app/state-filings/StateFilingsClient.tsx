'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  FileText,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronDown,
} from 'lucide-react'
import Header from '@/components/Header'
import BackButton from '@/components/BackButton'

// ── Types ────────────────────────────────────────────────────────────────────

type FilingStatus = 'pending' | 'filed' | 'accepted' | 'overdue' | 'rejected'

interface Client {
  id: string
  name: string
}

interface StateFiling {
  id: string
  client_id: string
  client_name?: string
  state: string
  filing_type: string
  due_date: string | null
  status: FilingStatus
  ease_owner?: string | null
  year: number
  quarter?: number | null
  created_at: string
}

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<FilingStatus, { label: string; color: string; bg: string }> = {
  pending:  { label: 'Pending',  color: '#D97706', bg: '#FEF3C7' },
  filed:    { label: 'Filed',    color: '#035F9E', bg: '#DBEAFE' },
  accepted: { label: 'Accepted', color: '#16A34A', bg: '#DCFCE7' },
  overdue:  { label: 'Overdue',  color: '#DC2626', bg: '#FEE2E2' },
  rejected: { label: 'Rejected', color: '#DC2626', bg: '#FEE2E2' },
}

const YEARS = [2024, 2025, 2026]

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  })
}

function isOverdue(filing: StateFiling): boolean {
  if (filing.status === 'accepted' || filing.status === 'filed') return false
  if (!filing.due_date) return false
  return new Date() > new Date(filing.due_date)
}

function currentYear(): number {
  return new Date().getFullYear()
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

// ── Main Component ───────────────────────────────────────────────────────────

export default function StateFilingsClient() {
  const [selectedYear, setSelectedYear] = useState(currentYear())
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false)
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false)

  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string>('all')
  const [loadingClients, setLoadingClients] = useState(true)

  const [filings, setFilings] = useState<StateFiling[]>([])
  const [loadingFilings, setLoadingFilings] = useState(false)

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

  // Fetch filings on year/client change
  useEffect(() => {
    setLoadingFilings(true)
    const params = new URLSearchParams({ year: String(selectedYear) })
    if (selectedClientId !== 'all') params.append('client_id', selectedClientId)

    fetch(`/api/state-filings?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setFilings(Array.isArray(data.items) ? data.items : []))
      .catch(() => setFilings([]))
      .finally(() => setLoadingFilings(false))
  }, [selectedYear, selectedClientId])

  // Derive effective status (mark overdue items)
  const filingsWithOverdue = useMemo(
    () =>
      filings.map((f) => ({
        ...f,
        status: isOverdue(f) ? ('overdue' as FilingStatus) : f.status,
      })),
    [filings]
  )

  // KPI metrics
  const kpis = useMemo(
    () => ({
      total: filingsWithOverdue.length,
      filed: filingsWithOverdue.filter(
        (f) => f.status === 'filed' || f.status === 'accepted'
      ).length,
      pending: filingsWithOverdue.filter((f) => f.status === 'pending').length,
      overdue: filingsWithOverdue.filter((f) => f.status === 'overdue').length,
    }),
    [filingsWithOverdue]
  )

  const selectedClient = clients.find((c) => c.id === selectedClientId)

  return (
    <div className="flex flex-col h-full bg-gray-50 min-h-screen">
      <Header
        title="State Filings"
        subtitle="Track and manage state regulatory filings across all clients"
      />

      <div className="flex-1 px-8 py-6 space-y-5">
        {/* Toolbar row */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Year selector */}
          <div className="relative">
            <button
              className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-800 hover:border-gray-300 shadow-sm"
              onClick={() => {
                setYearDropdownOpen((v) => !v)
                setClientDropdownOpen(false)
              }}
            >
              <Calendar className="w-4 h-4 text-gray-400" />
              {selectedYear}
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>
            {yearDropdownOpen && (
              <div className="absolute z-20 top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden w-28">
                {YEARS.map((y) => (
                  <button
                    key={y}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${
                      y === selectedYear
                        ? 'font-semibold text-[#035F9E]'
                        : 'text-gray-700'
                    }`}
                    onClick={() => {
                      setSelectedYear(y)
                      setYearDropdownOpen(false)
                    }}
                  >
                    {y}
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
                setYearDropdownOpen(false)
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
                    selectedClientId === 'all'
                      ? 'font-semibold text-[#035F9E]'
                      : 'text-gray-700'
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
                      c.id === selectedClientId
                        ? 'font-semibold text-[#035F9E]'
                        : 'text-gray-700'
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

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard label="Total Filings" value={kpis.total}   color="#035F9E" icon={FileText} />
          <KpiCard label="Filed"         value={kpis.filed}   color="#035F9E" icon={CheckCircle2} />
          <KpiCard label="Pending"       value={kpis.pending} color="#D97706" icon={Clock} />
          <KpiCard label="Overdue"       value={kpis.overdue} color="#DC2626" icon={AlertTriangle} />
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          {loadingFilings ? (
            <div className="flex items-center justify-center h-48 text-sm text-gray-400">
              Loading...
            </div>
          ) : filingsWithOverdue.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <MapPin className="w-10 h-10 text-gray-300" />
              <div className="text-sm font-medium text-gray-500">
                No state filings found
              </div>
              <div className="text-xs text-gray-400">
                No filings exist for the selected year and client
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Client
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      State
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Filing Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      EASE Owner
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filingsWithOverdue.map((f) => (
                    <tr
                      key={f.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {f.client_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {f.state}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {f.filing_type || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {formatDate(f.due_date)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={f.status} />
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {f.ease_owner || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <button className="text-[#035F9E] text-xs font-medium hover:underline">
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
    </div>
  )
}
