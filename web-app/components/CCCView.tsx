'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import dynamic from 'next/dynamic'
import {
  RefreshCw, Search, ChevronRight, ChevronUp, ChevronDown,
  Download, X,
} from 'lucide-react'
import Header from '@/components/Header'
import { Combobox, ComboboxInput, ComboboxOptions, ComboboxOption } from '@headlessui/react'
// LicenseMap pulls react-simple-maps + d3-geo (~150KB gzipped). Lazy-load it
// so the heavy map code only ships when this component actually mounts.
const LicenseMap = dynamic(() => import('@/components/LicenseMap'), { ssr: false })
import CCCFilingsUnified from '@/components/client/CCCFilingsUnified'
import CCCDBAs from '@/components/client/CCCDBAs'
import CCCRegisteredAgents from '@/components/client/CCCRegisteredAgents'
import CCCMLORoster from '@/components/client/CCCMLORoster'
import CCCBonds from '@/components/client/CCCBonds'
import CCCActivityLog from '@/components/client/CCCActivityLog'
import RelatedEmails from '@/components/shared/RelatedEmails'
import { api } from '@/lib/api-client'
import {
  License, CCCViewProps, SortKey,
} from './ccc/types'
import {
  daysUntil, fmt, normalizeStatus,
  TABS,
} from './ccc/helpers'
import { StatusBadge, DateCell, Spinner } from './ccc/CCCStatusBadge'
import { DetailPanel } from './ccc/CCCDetailPanel'
import { CrossClientRegisteredAgents } from './ccc/CCCCrossClientRegisteredAgents'
import { CrossClientDBAs } from './ccc/CCCCrossClientDBAs'
import { CrossClientFilings } from './ccc/CCCCrossClientFilings'
import { CCCKpiStrip } from './ccc/CCCKpiStrip'
import { CCCAlertsPanel } from './ccc/CCCAlertsPanel'

export default function CCCView({ clientId, embedded = false }: CCCViewProps) {
  const [tab, setTab] = useState('License List')
  const [licenses, setLicenses] = useState<License[]>([])
  const [allClients, setAllClients] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterState, setFilterState] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterClient, setFilterClient] = useState('')
  const [clientQuery, setClientQuery] = useState('')
  const [mapClient, setMapClient] = useState('')
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [selected, setSelected] = useState<License | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('state')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [itemCounts, setItemCounts] = useState<Record<string, { company: number; individual: number }>>({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      // Use api.get() — browser-side JWT auth directly to FastAPI
      // This bypasses Next.js server routes and avoids the service-key mismatch
      const endpoint = clientId ? `/clients/${clientId}/licenses` : '/licenses'
      const params: Record<string, string> = { per_page: '500' }
      if (!clientId) params.cross_client = 'true'
      const d = await api.get<any>(endpoint, params)
      setLicenses(Array.isArray(d) ? d : (d.items || []))
      // Fetch item counts for client view
      if (clientId) {
        api.get<any>(`/nmls/license-item-counts/${clientId}`)
          .then(r => setItemCounts(r.counts || {}))
          .catch(() => {})
      }
    } catch { setLicenses([]) } finally { setLoading(false) }
  }, [clientId])

  useEffect(() => { load() }, [load])

  // Fetch all clients for the dropdown (global view only)
  useEffect(() => {
    if (clientId) return
    api.get<any>('/clients', { per_page: '200', page: '1' })
      .then(d => {
        const items = Array.isArray(d) ? d : (d.items || [])
        setAllClients(items.map((c: any) => ({ id: c.id, name: c.name || c.company_name })).filter((c: any) => c.name).sort((a: any, b: any) => a.name.localeCompare(b.name)))
      })
      .catch(() => {})
  }, [clientId])

  const states = [...new Set(licenses.map(l => l.state))].sort()
  const rawStatuses = [...new Set(licenses.map(l => l.status))].sort()

  // Map: filter by selected client name
  const mapLicenses = (!clientId && mapClient)
    ? licenses.filter(l => l.client_name === mapClient || l.client_id === mapClient)
    : licenses
  const mapMode: 'client' | 'all' = (!clientId && !mapClient) ? 'all' : 'client'

  const isActive = (l: License) => normalizeStatus(l.status) === 'ACTIVE'
  const expDate = (l: License) => l.expires_date || l.expiry_date || l.renewal_date

  const filtered = licenses.filter(l => {
    if (filterState && l.state !== filterState) return false
    if (filterStatus && l.status !== filterStatus) return false
    if (!clientId && filterClient && l.client_name !== filterClient) return false
    if (selectedState && l.state !== selectedState) return false
    if (search) {
      const q = search.toLowerCase()
      return [l.client_name, l.state, l.license_name_type, l.license_number, l.nmls_company_id, l.nmls_number, l.company_name, l.industry_type, l.company_contact_name]
        .some(v => v?.toLowerCase().includes(q))
    }
    return true
  }).sort((a, b) => {
    const av = (a[sortKey] || '') as string
    const bv = (b[sortKey] || '') as string
    return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
  })

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronUp size={10} className="text-gray-300 ml-0.5" />
    return sortDir === 'asc' ? <ChevronUp size={10} className="text-[#1B3A5C] ml-0.5" /> : <ChevronDown size={10} className="text-[#1B3A5C] ml-0.5" />
  }

  const renewSoon = licenses.filter(l => { const d = daysUntil(expDate(l)); return d !== null && d >= 0 && d <= 60 && isActive(l) })
  const overdue = licenses.filter(l => { const d = daysUntil(expDate(l)); return d !== null && d < 0 && isActive(l) })
  const noAgent = licenses.filter(l => isActive(l) && !l.registered_agent_name)
  const deficient = licenses.filter(l => l.status?.toUpperCase().includes('DEFICIENT'))
  const pending = licenses.filter(l => ['PENDING', 'PENDING_DEFICIENT'].includes(normalizeStatus(l.status)))

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const anyFilter = search || filterState || filterStatus || filterClient || selectedState

  // Columns — match Licensing Engine Spec v4 License List tab
  type Col = [string, SortKey | null]
  const cols: Col[] = clientId
    ? [
        ['License Type', 'license_name_type'],
        ['Branch', null],
        ['ST', 'state'],
        ['Status', 'status'],
        ['License #', null],
        ['NMLS ID', null],
        ['Status Date', null],
        ['Original Date', null],
        ['Renewed Through', null],
        ['Current As Of', null],
        ['', null],
      ]
    : [
        ['Client', 'client_name'],
        ['License Type', 'license_name_type'],
        ['Branch', null],
        ['ST', 'state'],
        ['Status', 'status'],
        ['License #', null],
        ['NMLS ID', null],
        ['Status Date', null],
        ['Original Date', null],
        ['Renewed Through', null],
        ['Current As Of', null],
        ['', null],
      ]

  const inner = (
    <div className={embedded ? 'flex' : 'flex min-h-screen'} style={embedded ? {} : { minHeight: 'calc(100vh - 49px)' }}>
      {/* Main column */}
      <div className="flex-1 min-w-0 px-6 pt-5 pb-8 space-y-4">

        {/* Map card */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden shadow-sm">
          <div className="px-5 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#1F2937]">License Map</h2>
              {!loading && (
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {mapMode === 'all'
                    ? `${allClients.length} clients · ${[...new Set(licenses.map(l => l.state).filter(Boolean))].length} states covered`
                    : `${mapLicenses.filter(isActive).length} active licenses · ${[...new Set(mapLicenses.filter(isActive).map(l => l.state))].length} states`
                  }
                  {selectedState && <span className="text-[#035F9E]"> · filtered: {selectedState}</span>}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {!clientId && (
                <Combobox
                  value={mapClient}
                  onChange={(val: string | null) => { const v = val || ''; setMapClient(v); setFilterClient(v) }}
                >
                  <div className="relative">
                    <ComboboxInput
                      className="px-3 py-1.5 text-xs border border-[#E5E7EB] rounded-md bg-white text-[#374151] focus:outline-none focus:ring-1 focus:ring-[#035F9E] min-w-[180px]"
                      placeholder={`All Clients (${allClients.length})`}
                      displayValue={(v: string) => v || ''}
                      onChange={e => setClientQuery(e.target.value)}
                    />
                    {mapClient && (
                      <button
                        onClick={() => { setMapClient(''); setFilterClient(''); setClientQuery('') }}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#374151]"
                      >
                        <X size={12} />
                      </button>
                    )}
                    <ComboboxOptions className="absolute right-0 z-50 mt-1 max-h-60 w-64 overflow-auto rounded-md bg-white border border-[#D1D5DB] shadow-lg text-xs">
                      {allClients
                        .filter(c => !clientQuery || c.name.toLowerCase().includes(clientQuery.toLowerCase()))
                        .map(c => (
                          <ComboboxOption
                            key={c.id}
                            value={c.name}
                            className="cursor-pointer select-none px-3 py-1.5 data-[focus]:bg-[#EFF6FF] data-[selected]:font-medium text-[#374151]"
                          >
                            {c.name}
                          </ComboboxOption>
                        ))
                      }
                    </ComboboxOptions>
                  </div>
                </Combobox>
              )}
              {selectedState && <button onClick={() => setSelectedState(null)} className="text-xs text-[#6B7280] hover:text-[#374151]">Clear ×</button>}
            </div>
          </div>
          <div className="h-72">
            <LicenseMap licenses={mapLicenses} selectedState={selectedState} onStateClick={s => setSelectedState(s === selectedState ? null : s)} mode={mapMode} />
          </div>
        </div>

        {/* KPI strip */}
        {!loading && <CCCKpiStrip kpis={[
          { label: 'Active Licenses', value: licenses.filter(isActive).length, color: '#16A34A' },
          { label: 'Deficient', value: deficient.length, color: '#F97316' },
          { label: 'Renewing ≤60d', value: renewSoon.length, color: '#FBBF24' },
          { label: 'Pending', value: pending.length, color: '#035F9E' },
        ]} />}

        {/* Tab bar */}
        <div className="bg-white border border-[#E5E7EB] rounded-t-lg">
          <div className="flex border-b border-[#E5E7EB] px-4 overflow-x-auto">
            {TABS.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-3 py-3 text-[13px] border-b-2 -mb-px transition-colors whitespace-nowrap ${tab === t ? 'border-[#035F9E] text-[#035F9E] font-semibold' : 'border-transparent text-[#6B7280] hover:text-[#374151] font-medium'}`}>
                {t}{t === 'License List' && !loading && <span className="ml-1.5 text-[#9CA3AF]">{licenses.length}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* License List tab */}
        {tab === 'License List' && (
          <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg overflow-hidden shadow-sm -mt-4">
            {/* Filters */}
            <div className="px-4 py-2.5 border-b border-[#F3F4F6] flex items-center gap-2 flex-wrap bg-[#F9FAFB]">
              <div className="relative">
                <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search licenses…"
                  className="pl-7 pr-3 py-1.5 text-xs border border-[#D1D5DB] rounded-md w-52 focus:outline-none focus:ring-1 focus:ring-[#035F9E]" />
              </div>
              {!clientId && (
                <Combobox
                  value={filterClient}
                  onChange={(val: string | null) => { const v = val || ''; setFilterClient(v); setMapClient(v) }}
                >
                  <div className="relative">
                    <ComboboxInput
                      className="px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded-md bg-white text-[#374151] focus:outline-none focus:ring-1 focus:ring-[#035F9E] w-48"
                      placeholder="All Clients"
                      displayValue={(v: string) => v || ''}
                      onChange={e => setClientQuery(e.target.value)}
                    />
                    {filterClient && (
                      <button
                        onClick={() => { setFilterClient(''); setMapClient(''); setClientQuery('') }}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#374151]"
                      >
                        <X size={12} />
                      </button>
                    )}
                    <ComboboxOptions className="absolute z-50 mt-1 max-h-60 w-64 overflow-auto rounded-md bg-white border border-[#D1D5DB] shadow-lg text-xs">
                      {allClients
                        .filter(c => !clientQuery || c.name.toLowerCase().includes(clientQuery.toLowerCase()))
                        .map(c => (
                          <ComboboxOption
                            key={c.id}
                            value={c.name}
                            className="cursor-pointer select-none px-3 py-1.5 data-[focus]:bg-[#EFF6FF] data-[selected]:font-medium text-[#374151]"
                          >
                            {c.name}
                          </ComboboxOption>
                        ))
                      }
                    </ComboboxOptions>
                  </div>
                </Combobox>
              )}
              <select value={filterState} onChange={e => { setFilterState(e.target.value); setSelectedState(e.target.value || null) }}
                className="px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded-md bg-white text-[#374151] focus:outline-none">
                <option value="">All States</option>
                {states.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded-md bg-white text-[#374151] focus:outline-none">
                <option value="">All Statuses</option>
                {rawStatuses.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {anyFilter && (
                <button onClick={() => { setSearch(''); setFilterState(''); setFilterStatus(''); setFilterClient(''); setClientQuery(''); setSelectedState(null); setMapClient('') }}
                  className="text-xs text-[#6B7280] hover:text-[#374151]">Clear filters</button>
              )}
              <div className="ml-auto flex items-center gap-2">
                {clientId && (
                  <a href={`/licensing-queue?client_id=${clientId}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1B3A5C] text-white rounded-md hover:bg-[#2E75B6]">
                    Licensing Queue →
                  </a>
                )}
                <span className="text-xs text-[#9CA3AF]">{filtered.length}{licenses.length !== filtered.length && ` of ${licenses.length}`}</span>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full" style={{ minWidth: 900 }}>
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                      {cols.map(([label, key]) => (
                        <th key={label} onClick={() => key && toggleSort(key as SortKey)}
                          className={`px-4 py-2.5 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap ${key ? 'cursor-pointer hover:text-[#374151]' : ''}`}>
                          <span className="inline-flex items-center">{label}{key && <SortIcon k={key as SortKey} />}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={cols.length} className="py-12 text-center text-xs text-[#9CA3AF]">No licenses match the current filters</td></tr>
                    ) : filtered.map((l, i) => {
                      const expiry = expDate(l)
                      return (
                        <tr key={l.id} onClick={() => setSelected(l)}
                          className={`border-b border-[#F3F4F6] hover:bg-[#EFF6FF] cursor-pointer transition-colors group ${i % 2 === 0 ? 'bg-white' : 'bg-[#F9FAFB]'}`}>
                          {!clientId && (
                            <td className="px-4 py-3">
                              <a href={`/clients/${l.client_id}?tab=ccc`} onClick={e => e.stopPropagation()}
                                className="text-xs font-semibold text-[#1B3A5C] hover:underline block max-w-[140px] truncate">{l.client_name}</a>
                            </td>
                          )}
                          <td className="px-4 py-3 max-w-[180px]">
                            <span className="text-xs text-[#374151] leading-snug block">{l.license_name_type || '—'}</span>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#6B7280]">{l.branch_id_nmls || '—'}</td>
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold text-sm text-[#0F172A]">{l.state}</span>
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                          <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">
                            <span className="inline-flex items-center gap-1.5">
                              {l.license_number || '—'}
                              {l.id && (() => {
                                const ic = itemCounts[l.id]
                                const total = ic ? ic.company + ic.individual : 0
                                if (!total) return null
                                return <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#035F9E] text-white leading-none">{total} item{total !== 1 ? 's' : ''}</span>
                              })()}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">{l.nmls_company_id || l.nmls_number || '—'}</td>
                          <td className="px-4 py-3"><DateCell date={l.license_status_date} /></td>
                          <td className="px-4 py-3"><DateCell date={l.original_license_date} /></td>
                          <td className="px-4 py-3 text-xs text-[#6B7280]">{l.renewed_through_year || '—'}</td>
                          <td className="px-4 py-3"><DateCell date={l.last_import_at} /></td>
                          <td className="px-4 py-3">
                            <span className="text-xs text-[#035F9E] opacity-0 group-hover:opacity-100 flex items-center gap-0.5 whitespace-nowrap">Details <ChevronRight size={10} /></span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'MLO Roster' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCMLORoster clientId={clientId} /></div>}
        {tab === 'MCR & State Filings' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCFilingsUnified clientId={clientId} /></div>}
        {tab === 'DBA List' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCDBAs clientId={clientId} /></div>}
        {tab === 'DBA List' && !clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CrossClientDBAs /></div>}
        {tab === 'Bonds' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCBonds clientId={clientId} /></div>}
        {tab === 'Registered Agents' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCRegisteredAgents clientId={clientId} /></div>}
        {tab === 'Registered Agents' && !clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CrossClientRegisteredAgents /></div>}
        {tab === 'Filings' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCFilingsUnified clientId={clientId} /></div>}
        {tab === 'Filings' && !clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CrossClientFilings /></div>}
        {tab === 'Activity Log' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><CCCActivityLog clientId={clientId} /></div>}
        {tab === 'Emails' && clientId && <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4"><RelatedEmails relatedType="client" relatedId={clientId} /></div>}
        {!clientId && !['License List', 'Registered Agents', 'DBA List', 'Filings'].includes(tab) && (
          <div className="bg-white border border-[#E5E7EB] border-t-0 rounded-b-lg -mt-4 p-10 text-center">
            <p className="text-xs text-[#9CA3AF]">Select a client to view {tab.toLowerCase()}.</p>
          </div>
        )}
      </div>

      {/* Notifications sidebar */}
      <CCCAlertsPanel
        loading={loading}
        clientId={clientId}
        overdue={overdue}
        deficient={deficient}
        renewSoon={renewSoon}
        noAgent={noAgent}
        pending={pending}
      />

      {selected && (
        <>
          <div className="fixed inset-0 bg-black/10 z-40" onClick={() => setSelected(null)} />
          <DetailPanel lic={selected} onClose={() => setSelected(null)} clientMode={!!clientId} />
        </>
      )}
    </div>
  )

  const cccActions = (
    <div className="flex items-center gap-2">
      <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-[#6B7280] border border-[#E5E7EB] rounded-md hover:bg-[#F9FAFB]">
        <RefreshCw size={12} /> Refresh
      </button>
      <button className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-[#6B7280] border border-[#E5E7EB] rounded-md hover:bg-[#F9FAFB]">
        <Download size={12} /> Export
      </button>
    </div>
  )

  if (embedded) {
    if (!clientId) {
      return (
        <div className="flex flex-col flex-1 min-h-0">
          <Header title="Compliance Command Center" subtitle={today} actions={cccActions} />
          {inner}
        </div>
      )
    }
    return inner
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <Header title="Compliance Command Center" subtitle={today} actions={cccActions} />
      {inner}
    </div>
  )
}
