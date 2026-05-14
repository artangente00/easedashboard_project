'use client'

import { useState, useEffect, useMemo } from 'react'
import { Search, ChevronDown, ExternalLink, Users, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react'
import Header from '@/components/Header'

// ── Types ──────────────────────────────────────────────────────────────────

interface Client {
  id: string
  name: string
}

type LicenseStatus = 'Active' | 'Expiring' | 'Expired' | 'Pending'

interface MLOLicense {
  id: string
  mloName: string
  nmlsId: string
  state: string
  licenseType: string
  status: LicenseStatus
  expiresOn: string | null
  personId?: string
}

interface MLOStats {
  totalMlos: number
  activeLicenses: number
  expiringSoon: number
  expired: number
}

// ── Constants ──────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<LicenseStatus, string> = {
  Active: '#16A34A',
  Expiring: '#D97706',
  Expired: '#DC2626',
  Pending: '#035F9E',
}

const STATUS_BG: Record<LicenseStatus, string> = {
  Active: '#DCFCE7',
  Expiring: '#FEF3C7',
  Expired: '#FEE2E2',
  Pending: '#DBEAFE',
}

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
  'DC',
]

// ── Helpers ────────────────────────────────────────────────────────────────

function daysUntil(dateStr: string | null): number {
  if (!dateStr) return 9999
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000)
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  })
}

function computeStats(licenses: MLOLicense[]): MLOStats {
  const uniqueMlos = new Set(licenses.map((l) => l.nmlsId)).size
  return {
    totalMlos: uniqueMlos,
    activeLicenses: licenses.filter((l) => l.status === 'Active').length,
    expiringSoon: licenses.filter((l) => l.status === 'Expiring').length,
    expired: licenses.filter((l) => l.status === 'Expired').length,
  }
}

// ── Sub-components ─────────────────────────────────────────────────────────

function StatPill({
  count,
  label,
}: {
  count: number
  label: string
  color?: string
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{count}</div>
    </div>
  )
}

function StatusBadge({ status }: { status: LicenseStatus }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold"
      style={{
        color: STATUS_COLORS[status],
        background: STATUS_BG[status],
      }}
    >
      {status}
    </span>
  )
}

function ExpiryCell({ dateStr, status }: { dateStr: string | null; status: LicenseStatus }) {
  const fmt = formatDate(dateStr)
  if (!dateStr) return <span className="text-gray-400 text-sm">—</span>
  if (status === 'Expired') return <span className="text-red-600 text-sm font-medium">{fmt}</span>
  if (status === 'Expiring') return <span className="text-amber-600 text-sm font-medium">{fmt}</span>
  return <span className="text-gray-700 text-sm">{fmt}</span>
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function MLOLicensingClient() {
  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [licenses, setLicenses] = useState<MLOLicense[]>([])
  const [loadingClients, setLoadingClients] = useState(true)
  const [loadingLicenses, setLoadingLicenses] = useState(false)
  const [search, setSearch] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false)

  // Fetch clients
  useEffect(() => {
    setLoadingClients(true)
    fetch('/api/clients')
      .then((r) => r.json())
      .then((data) => {
        const list: Client[] = Array.isArray(data)
          ? data.map((c: any) => ({ id: c.id, name: c.name }))
          : []
        setClients(list)
        if (list.length > 0 && list[0]) setSelectedClientId(list[0].id)
      })
      .catch(() => setClients([]))
      .finally(() => setLoadingClients(false))
  }, [])

  // Fetch licenses when client changes
  useEffect(() => {
    if (!selectedClientId) {
      setLicenses([])
      return
    }
    setLoadingLicenses(true)
    fetch(`/api/mlo-licensing?clientId=${selectedClientId}`)
      .then((r) => r.json())
      .then((data) => {
        setLicenses(Array.isArray(data.mlos) ? data.mlos : [])
      })
      .catch(() => setLicenses([]))
      .finally(() => setLoadingLicenses(false))
  }, [selectedClientId])

  const stats = useMemo(() => computeStats(licenses), [licenses])

  const filtered = useMemo(() => {
    return licenses.filter((l) => {
      if (statusFilter && l.status !== statusFilter) return false
      if (stateFilter && l.state !== stateFilter) return false
      if (search) {
        const q = search.toLowerCase()
        return (
          l.mloName.toLowerCase().includes(q) ||
          l.nmlsId.toLowerCase().includes(q) ||
          l.state.toLowerCase().includes(q) ||
          l.licenseType.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [licenses, statusFilter, stateFilter, search])

  const selectedClient = clients.find((c) => c.id === selectedClientId)

  return (
    <div className="flex flex-col h-full bg-gray-50 min-h-screen">
      <Header title="MLO Licensing" subtitle="HarborCompliance — Individual loan officer state license tracking" />

      <div className="flex-1 px-8 py-6 space-y-5">

        {/* Client Selector */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-600">Client</span>
          <div className="relative">
            <button
              className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-800 hover:border-gray-300 shadow-sm min-w-[220px]"
              onClick={() => setClientDropdownOpen((v) => !v)}
              disabled={loadingClients}
            >
              <span className="flex-1 text-left truncate">
                {loadingClients ? 'Loading...' : selectedClient?.name || 'Select a client'}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </button>
            {clientDropdownOpen && clients.length > 0 && (
              <div className="absolute z-20 top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {clients.map((c) => (
                  <button
                    key={c.id}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${c.id === selectedClientId ? 'font-semibold text-[#035F9E]' : 'text-gray-700'}`}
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

        {/* Stats Bar */}
        <div className="flex flex-wrap gap-3">
          <StatPill count={stats.totalMlos} label="Total MLOs" color="#035F9E" icon={Users} />
          <StatPill count={stats.activeLicenses} label="Active Licenses" color="#16A34A" icon={CheckCircle2} />
          <StatPill count={stats.expiringSoon} label="Expiring <90d" color="#D97706" icon={AlertTriangle} />
          <StatPill count={stats.expired} label="Expired" color="#DC2626" icon={XCircle} />
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search MLO name, NMLS ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#035F9E]/20 focus:border-[#035F9E]"
            />
          </div>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#035F9E]/20 focus:border-[#035F9E] text-gray-700"
          >
            <option value="">All States</option>
            {US_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#035F9E]/20 focus:border-[#035F9E] text-gray-700"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Expiring">Expiring</option>
            <option value="Expired">Expired</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    MLO Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    NMLS ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    State
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    License Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Expiry
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {loadingLicenses ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-400">
                      Loading licenses...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Clock className="w-8 h-8 text-gray-300" />
                        <p style={{ fontSize: 16, fontWeight: 600 }} className="text-gray-500">No MLO licenses found</p>
                        <p className="text-xs text-gray-400">
                          {!selectedClientId
                            ? 'Select a client to view licenses'
                            : search || stateFilter || statusFilter
                            ? 'Try adjusting your filters'
                            : 'No licenses have been added for this client yet'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((lic, idx) => (
                    <tr
                      key={lic.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}`}
                    >
                      <td className="px-4 py-3 font-medium text-gray-900">{lic.mloName}</td>
                      <td className="px-4 py-3 text-gray-600 font-mono text-xs">{lic.nmlsId}</td>
                      <td className="px-4 py-3 text-gray-700">{lic.state}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-[180px] truncate" title={lic.licenseType}>
                        {lic.licenseType}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={lic.status} />
                      </td>
                      <td className="px-4 py-3">
                        <ExpiryCell dateStr={lic.expiresOn} status={lic.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {lic.personId && (
                          <a
                            href={`/clients/${selectedClientId}?tab=people&personId=${lic.personId}`}
                            className="inline-flex items-center gap-1 text-xs text-[#035F9E] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View
                          </a>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {filtered.length} license{filtered.length !== 1 ? 's' : ''} shown
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
