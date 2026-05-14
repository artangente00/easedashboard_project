'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import dynamic from 'next/dynamic'
import {
  Plus, Search, Download, ChevronDown, CheckCircle2, AlertTriangle,
  XCircle, MoreHorizontal, AlertCircle,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
// InteractiveUSMap pulls react-simple-maps + d3-geo (~150KB gzipped). Lazy-load
// it so the heavy map code only ships when this page actually mounts.
const InteractiveUSMap = dynamic(() => import('./components/InteractiveUSMap'), { ssr: false })
import StateComplianceMatrix, { LicenseRecord, computeStateStatuses } from './components/StateComplianceMatrix'
import NotificationsCenter from './components/NotificationsCenter'
import RegistrationList from './components/RegistrationList'

// ── Types ──────────────────────────────────────────────────────────────────

interface Client {
  id: string
  name: string
}

// Legacy shape for RegistrationList compatibility
interface CompanyLicense {
  id: string
  company: string
  state: string
  licenseNameType: string
  licenseNumber: string
  status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
  effective: string
  expires: string
  easeRA: boolean
  renewalStatus?: string | null
  raOwner?: string
  raStatus?: string
  raDue?: string
  dbas?: number
  nextStateDue?: string
  risk?: 'yellow' | 'red' | 'gray' | 'orange'
}

type TabId = 'overview' | 'nmls-licenses' | 'registered-agent' | 'dba-trade-names' | 'orders'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusColor(status: string) {
  switch (status) {
    case 'Active': return '#16A34A'
    case 'Expired': return '#DC2626'
    case 'Pending': return '#035F9E'
    default: return '#6B7280'
  }
}

function daysUntil(dateStr: string | null): number {
  if (!dateStr) return 999
  return (new Date(dateStr).getTime() - Date.now()) / 86400000
}

// ── Sub-components ─────────────────────────────────────────────────────────

function StatPill({
  count, label, color,
}: { count: number; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white shadow-sm">
      <span className="text-2xl font-bold" style={{ color }}>{count}</span>
      <span className="text-xs text-gray-500 leading-tight max-w-[72px]">{label}</span>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const color = getStatusColor(status)
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-white text-xs font-medium"
      style={{ background: color }}
    >
      {status}
    </span>
  )
}

function ExpiryIndicator({ expires }: { expires: string | null }) {
  const days = daysUntil(expires)
  if (!expires) return <span className="text-gray-400 text-xs">—</span>
  const fmt = new Date(expires).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
  if (days < 0) return <span className="text-red-600 text-xs font-semibold">{fmt}</span>
  if (days < 90) return <span className="text-amber-600 text-xs font-semibold">{fmt}</span>
  return <span className="text-gray-700 text-xs">{fmt}</span>
}

// ── NMLSLicensesTab ────────────────────────────────────────────────────────

interface NMLSTabProps {
  licenses: LicenseRecord[]
  loading: boolean
}

function NMLSLicensesTab({ licenses, loading }: NMLSTabProps) {
  const [statusFilter, setStatusFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [search, setSearch] = useState('')
  const router = useRouter()

  const filtered = useMemo(() => {
    return licenses.filter((l) => {
      if (statusFilter && l.status !== statusFilter) return false
      if (stateFilter && l.state !== stateFilter) return false
      if (search) {
        const q = search.toLowerCase()
        return (
          l.state.toLowerCase().includes(q) ||
          l.license_name_type.toLowerCase().includes(q) ||
          l.license_number.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [licenses, statusFilter, stateFilter, search])

  const uniqueStates = useMemo(() => {
    return Array.from(new Set(licenses.map((l) => l.state))).sort()
  }, [licenses])

  if (loading) {
    return (
      <div className="py-12 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#035F9E] mb-2" />
        <p className="text-sm text-gray-500">Loading licenses…</p>
      </div>
    )
  }

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search licenses…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#035F9E] w-60"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#035F9E]"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Expired">Expired</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#035F9E]"
        >
          <option value="">All States</option>
          {uniqueStates.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {(statusFilter || stateFilter || search) && (
          <button
            onClick={() => { setStatusFilter(''); setStateFilter(''); setSearch('') }}
            className="text-xs text-gray-500 hover:text-gray-700 underline"
          >
            Clear
          </button>
        )}
        <div className="ml-auto text-xs text-gray-400">{filtered.length} records</div>
      </div>

      {/* Table */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {['State', 'License Type', 'License #', 'Status', 'Effective', 'Expires', 'RA', 'Risk'].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400 text-sm">
                    No licenses match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((lic) => (
                  <tr
                    key={lic.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">{lic.state}</td>
                    <td className="px-4 py-3 text-gray-700 max-w-xs">
                      <div className="truncate">{lic.license_name_type}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700 font-mono text-xs">
                      {lic.license_number || <span className="text-gray-400 italic">Pending</span>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={lic.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {lic.effective_date
                        ? new Date(lic.effective_date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <ExpiryIndicator expires={lic.expires_date} />
                    </td>
                    <td className="px-4 py-3">
                      {lic.ease_ra ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-700 font-medium">
                          <CheckCircle2 className="w-3 h-3" /> EASE
                        </span>
                      ) : lic.ra_status === 'External' ? (
                        <span className="text-xs text-blue-600">External</span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {lic.risk === 'Critical' ? (
                        <span className="inline-flex items-center gap-1 text-xs text-red-600">
                          <XCircle className="w-3 h-3" /> Critical
                        </span>
                      ) : lic.risk === 'Medium' ? (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-600">
                          <AlertTriangle className="w-3 h-3" /> Medium
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle2 className="w-3 h-3" /> Low
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── RegisteredAgentTab ─────────────────────────────────────────────────────
// One row per STATE — RA is state-level; multiple NMLS licenses in the same
// state share a single registered agent.

interface RATabProps {
  licenses: LicenseRecord[]
  loading: boolean
}

const STATE_NAMES_RA: Record<string, string> = {
  AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",
  CT:"Connecticut",DE:"Delaware",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",
  IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",
  ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",
  MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",
  NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",
  NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",
  PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",
  TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",
  WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",
}

function RegisteredAgentTab({ licenses, loading }: RATabProps) {
  // Group by state → sort: missing RA first, then alpha
  const byState = useMemo(() => {
    const grouped: Record<string, LicenseRecord[]> = {}
    licenses.forEach((l) => {
      if (!grouped[l.state]) grouped[l.state] = []
      grouped[l.state]!.push(l)
    })
    return Object.entries(grouped).sort(([sa, ga], [sb, gb]) => {
      const needsA = !ga.some((l) => l.ease_ra) && !ga.some((l) => l.ra_status === 'External') ? 0 : 1
      const needsB = !gb.some((l) => l.ease_ra) && !gb.some((l) => l.ra_status === 'External') ? 0 : 1
      return needsA - needsB || sa.localeCompare(sb)
    })
  }, [licenses])

  if (loading) {
    return (
      <div className="py-12 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#035F9E] mb-2" />
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          One registered agent per state — shared across all NMLS licenses in that state.
          Red rows require action.
        </p>
        <button
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg hover:opacity-90 transition-colors"
          style={{ background: '#035F9E' }}
        >
          <Plus className="w-4 h-4" />
          Order RA Service
        </button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {['State', 'NMLS Licenses', 'EASE RA', 'RA Owner', 'RA Status', 'Action'].map((h) => (
                <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {byState.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-gray-400 text-sm">
                  No license data available.
                </td>
              </tr>
            ) : (
              byState.map(([state, group]) => {
                const hasEaseRA = group.some((l) => l.ease_ra)
                const hasExtRA  = group.some((l) => l.ra_status === 'External')
                const needsRA   = !hasEaseRA && !hasExtRA
                const raOwner   = hasEaseRA
                  ? group.find((l) => l.ease_ra)?.ra_owner
                  : hasExtRA
                  ? group.find((l) => l.ra_status === 'External')?.ra_owner
                  : group[0]?.ra_owner
                const raStatus  = hasEaseRA ? 'EASE' : hasExtRA ? 'External' : (group[0]?.ra_status || '—')

                return (
                  <tr
                    key={state}
                    className={`transition-colors ${needsRA ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-gray-50'}`}
                  >
                    {/* State */}
                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-gray-900">{state}</div>
                      <div className="text-xs text-gray-400">{STATE_NAMES_RA[state] || state}</div>
                      {group.length > 1 && (
                        <div className="text-xs text-[#035F9E] mt-0.5">{group.length} licenses</div>
                      )}
                    </td>

                    {/* NMLS Licenses — compact list */}
                    <td className="px-4 py-3 align-top">
                      <div className="space-y-0.5">
                        {group.map((lic) => (
                          <div key={lic.id} className="text-xs text-gray-600 leading-snug">
                            <span className="font-mono">{lic.license_number || 'No #'}</span>
                            {' '}
                            <span className="text-gray-400" title={lic.license_name_type}>
                              {lic.license_name_type.length > 34
                                ? lic.license_name_type.slice(0, 32) + '…'
                                : lic.license_name_type}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* EASE RA — one per state */}
                    <td className="px-4 py-3 align-top">
                      {hasEaseRA ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-green-50 text-green-700 text-xs font-medium border border-green-200">
                          <CheckCircle2 className="w-3 h-3" /> Yes
                        </span>
                      ) : hasExtRA ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium border border-blue-200">
                          External
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 text-xs font-medium border border-red-200">
                          <XCircle className="w-3 h-3" /> No
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top text-xs text-gray-600">{raOwner || '—'}</td>
                    <td className="px-4 py-3 align-top text-xs text-gray-600">{raStatus}</td>

                    <td className="px-4 py-3 align-top">
                      {needsRA ? (
                        <button className="text-xs font-semibold text-[#035F9E] hover:underline">
                          Order RA
                        </button>
                      ) : (
                        <button className="text-gray-400 hover:text-gray-600">
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}


// ── Main Component ─────────────────────────────────────────────────────────

export default function EntityManagerClient() {
  const router = useRouter()

  // Data
  const [licenses, setLicenses] = useState<LicenseRecord[]>([])
  const [legacyLicenses, setLegacyLicenses] = useState<CompanyLicense[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [selectedState, setSelectedState] = useState<string | null>(null)

  // RA + DBA sub-state (passed to RegistrationList for those tabs)
  const [regListTab, setRegListTab] = useState<'registration-list' | 'dba-list' | 'registered-agent' | 'history'>('dba-list')
  const [filters, setFilters] = useState({ entity: '', jurisdiction: '', status: '', domesticOrForeign: '', renewalHorizon: '' })
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Notifications (kept from legacy)
  const notifications = [
    { id: '1', message: '1 unit of Registered Agent not serviced.', action: 'Review', icon: AlertCircle },
    { id: '2', message: '157 potential branches were detected.', action: 'Show', icon: AlertCircle },
  ]

  // Fetch clients
  useEffect(() => {
    const fetchClients = async () => {
      try {
        const res = await fetch('/api/clients')
        if (res.ok) {
          const data = await res.json()
          setClients((data || []).filter((c: any) => c.is_active !== false).map((c: any) => ({ id: c.id, name: c.name })))
        }
      } catch { /* silent */ }
    }
    fetchClients()
  }, [])

  // Fetch licenses (new shape)
  const fetchLicenses = useCallback(async () => {
    try {
      setLoading(true)
      const url = selectedClientId
        ? `/api/company-licenses/all?clientId=${selectedClientId}`
        : '/api/company-licenses/all'
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()

        // New shape (LicenseRecord)
        const newShape: LicenseRecord[] = (data || []).map((l: any) => ({
          id: l.id || l.licenseId || '',
          client_id: l.client_id || l.clientId || '',
          state: l.state || '',
          license_name_type: l.license_name_type || l.licenseNameType || '',
          license_number: l.license_number || l.licenseNumber || '',
          status: l.status || 'Inactive',
          effective_date: l.effective_date || l.effective || null,
          expires_date: l.expires_date || l.expires || null,
          ease_ra: l.ease_ra ?? l.easeRA ?? false,
          renewal_status: l.renewal_status || l.renewalStatus || null,
          ra_owner: l.ra_owner || l.raOwner || null,
          ra_status: l.ra_status || l.raStatus || null,
          dbas: l.dbas || 0,
          risk: l.risk || null,
        }))

        // Legacy shape (CompanyLicense) for RegistrationList compatibility
        const legacyShape: CompanyLicense[] = (data || []).map((l: any) => ({
          id: l.id || l.licenseId || '',
          company: l.clientName || l.company || '',
          state: l.state || '',
          licenseNameType: l.license_name_type || l.licenseNameType || '',
          licenseNumber: l.license_number || l.licenseNumber || '',
          status: l.status || 'Inactive',
          effective: l.effective_date || l.effective || '',
          expires: l.expires_date || l.expires || '',
          easeRA: l.ease_ra ?? l.easeRA ?? false,
          renewalStatus: l.renewal_status || l.renewalStatus || null,
          raOwner: l.ra_owner || l.raOwner || undefined,
          raStatus: l.ra_status || l.raStatus || undefined,
          raDue: l.ra_due || l.raDue || undefined,
          dbas: l.dbas || 0,
          nextStateDue: l.next_state_due || l.nextStateDue || undefined,
          risk: l.risk || undefined,
        }))

        setLicenses(newShape)
        setLegacyLicenses(legacyShape)
      } else {
        setLicenses([])
        setLegacyLicenses([])
      }
    } catch {
      setLicenses([])
      setLegacyLicenses([])
    } finally {
      setLoading(false)
    }
  }, [selectedClientId])

  useEffect(() => {
    fetchLicenses()
  }, [fetchLicenses])

  // Compute stateStatuses for map — uses the same worst-case grouping as StateComplianceMatrix
  const stateStatuses = useMemo(() => computeStateStatuses(licenses), [licenses])

  // Summary stats
  const stats = useMemo(() => {
    const active = licenses.filter((l) => l.status === 'Active').length
    const expiring = licenses.filter((l) => {
      const days = daysUntil(l.expires_date)
      return l.status === 'Active' && days > 0 && days <= 90
    }).length
    const critical = licenses.filter((l) => l.status === 'Expired' || l.risk === 'Critical').length
    const pending = licenses.filter((l) => l.status === 'Pending').length
    return { active, expiring, critical, pending }
  }, [licenses])

  const TABS: { id: TabId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'nmls-licenses', label: 'NMLS Licenses' },
    { id: 'registered-agent', label: 'Registered Agent' },
    { id: 'dba-trade-names', label: 'DBA & Trade Names' },
    { id: 'orders', label: 'Orders' },
  ]

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50">
      <div className="px-6 py-6">

        {/* ── Header ───────────────────────────────────────────────── */}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Company Licensing Management</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              State licensing compliance — NMLS, registered agents, DBAs
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Client Selector */}
            <div className="relative">
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#035F9E] shadow-sm"
              >
                <option value="">All Clients</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            <button
              onClick={() => router.push('/company-licensing-management/orders/add')}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg shadow-sm transition-colors hover:opacity-90"
              style={{ background: '#035F9E' }}
            >
              <Plus className="w-4 h-4" />
              New License Order
            </button>
          </div>
        </div>

        {/* ── Stats Bar ────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-3 mb-5">
          <StatPill count={stats.active} label="Active Licenses" color="#16A34A" />
          <StatPill count={stats.expiring} label="Expiring <90d" color="#D97706" />
          <StatPill count={stats.critical} label="Expired / Critical" color="#DC2626" />
          <StatPill count={stats.pending} label="Pending" color="#035F9E" />
        </div>

        {/* ── Tabs ─────────────────────────────────────────────────── */}
        <div className="border-b border-gray-200 mb-0">
          <nav className="flex space-x-0" aria-label="Tabs">
            {TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                    active
                      ? 'border-[#035F9E] text-[#035F9E]'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* ── Tab Content ──────────────────────────────────────────── */}
        <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 shadow-sm">

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6 mb-6">
                {/* Map */}
                <div>
                  <h2 className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    License Coverage Map
                  </h2>
                  {loading ? (
                    <div className="flex items-center justify-center h-64 border border-gray-200 rounded-lg">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#035F9E]" />
                    </div>
                  ) : (
                    <InteractiveUSMap
                      stateStatuses={stateStatuses}
                      selectedState={selectedState}
                      onStateClick={(s) => setSelectedState(selectedState === s ? null : s)}
                    />
                  )}
                </div>

                {/* Notifications */}
                <div>
                  <h2 className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                    Alerts
                  </h2>
                  <NotificationsCenter notifications={notifications} />
                </div>
              </div>

              {/* Compliance Matrix */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    State Compliance Matrix
                  </h2>
                  {selectedState && (
                    <button
                      onClick={() => setSelectedState(null)}
                      className="text-xs text-[#035F9E] hover:underline"
                    >
                      Clear filter ({selectedState})
                    </button>
                  )}
                </div>
                {loading ? (
                  <div className="py-10 text-center text-gray-400 text-sm">Loading…</div>
                ) : (
                  <StateComplianceMatrix
                    licenses={licenses}
                    selectedState={selectedState}
                    onStateSelect={setSelectedState}
                  />
                )}
              </div>
            </div>
          )}

          {/* NMLS LICENSES TAB */}
          {activeTab === 'nmls-licenses' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-gray-900">NMLS Company Licenses</h2>
                <button
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
              </div>
              <NMLSLicensesTab licenses={licenses} loading={loading} />
            </div>
          )}

          {/* REGISTERED AGENT TAB */}
          {activeTab === 'registered-agent' && (
            <div className="p-6">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-gray-900">Registered Agent Coverage</h2>
              </div>
              <RegisteredAgentTab licenses={licenses} loading={loading} />
            </div>
          )}

          {/* DBA & TRADE NAMES TAB */}
          {activeTab === 'dba-trade-names' && (
            <div>
              <RegistrationList
                licenses={legacyLicenses}
                loading={loading}
                activeTab="dba-list"
                onTabChange={() => {}}
                filters={filters}
                onFiltersChange={setFilters}
                onClearFilters={() => setFilters({ entity: '', jurisdiction: '', status: '', domesticOrForeign: '', renewalHorizon: '' })}
                selectedState={selectedState}
                refreshTrigger={refreshTrigger}
                onRefresh={() => {
                  fetchLicenses()
                  setRefreshTrigger((p) => p + 1)
                }}
              />
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div>
              <RegistrationList
                licenses={legacyLicenses}
                loading={loading}
                activeTab="registration-list"
                onTabChange={() => {}}
                filters={filters}
                onFiltersChange={setFilters}
                onClearFilters={() => setFilters({ entity: '', jurisdiction: '', status: '', domesticOrForeign: '', renewalHorizon: '' })}
                selectedState={selectedState}
                refreshTrigger={refreshTrigger}
                onRefresh={() => {
                  fetchLicenses()
                  setRefreshTrigger((p) => p + 1)
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
