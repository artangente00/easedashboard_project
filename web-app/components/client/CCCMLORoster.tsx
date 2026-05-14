'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  RefreshCw, Search, ChevronRight, ChevronUp, ChevronDown,
  AlertTriangle, CheckCircle, XCircle, X, GraduationCap,
  Phone, Mail,
} from 'lucide-react'
import { api } from '@/lib/api-client'

interface MLOLicense {
  id: string
  client_id: string
  person_id?: string
  mlo_name?: string
  nmls_id?: string
  state?: string
  license_name?: string
  license_number?: string
  status: string
  status_date?: string
  sponsorship_status?: string
  renewed_through?: number
  ce_status?: string
  ce_hours_completed?: number
  ce_hours_required?: number
  ce_due_date?: string
  mlo_email?: string
  mlo_phone?: string
  worker_classification?: string
  remote_classification?: boolean
  original_license_date?: string
  effective_date?: string
  expires_date?: string
}

function fmtDate(d?: string) {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
  catch { return d }
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase()
  const cfg: Record<string, { dot: string; text: string }> = {
    ACTIVE: { dot: 'bg-[#16A34A]', text: 'text-[#16A34A]' },
    APPROVED: { dot: 'bg-[#16A34A]', text: 'text-[#16A34A]' },
    PENDING: { dot: 'bg-[#FBBF24]', text: 'text-[#FBBF24]' },
    EXPIRED: { dot: 'bg-[#DC3545]', text: 'text-[#DC3545]' },
    INACTIVE: { dot: 'bg-gray-400', text: 'text-gray-500' },
  }
  const match = Object.entries(cfg).find(([k]) => s.includes(k))
  const c = match ? match[1] : { dot: 'bg-gray-300', text: 'text-gray-500' }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.dot}`} />
      <span className={`text-xs ${c.text}`}>{status || '—'}</span>
    </span>
  )
}

function CEBadge({ status }: { status?: string }) {
  const s = (status || 'Not Started').toLowerCase()
  if (s === 'complete' || s === 'completed') return <span className="text-xs text-green-600 font-medium flex items-center gap-1"><CheckCircle size={10} />Complete</span>
  if (s === 'in progress') return <span className="text-xs text-yellow-600 font-medium">In Progress</span>
  if (s === 'overdue') return <span className="text-xs text-red-600 font-medium flex items-center gap-1"><AlertTriangle size={10} />Overdue</span>
  return <span className="text-xs text-gray-400">Not Started</span>
}

function Spinner() { return <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#035F9E]" /> }

interface Props {
  clientId: string
}

export default function CCCMLORoster({ clientId }: Props) {
  const [items, setItems] = useState<MLOLicense[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterState, setFilterState] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<MLOLicense | null>(null)
  const [sortKey, setSortKey] = useState<string>('mlo_name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await api.get<any>(`/clients/${clientId}/mlo-persons/mlo-roster`)
      setItems(d.items || [])
    } catch { setItems([]) }
    finally { setLoading(false) }
  }, [clientId])

  useEffect(() => { load() }, [load])

  const states = [...new Set(items.map(i => i.state).filter(Boolean))].sort() as string[]
  const statuses = [...new Set(items.map(i => i.status).filter(Boolean))].sort() as string[]

  const filtered = items.filter(i => {
    if (filterState && i.state !== filterState) return false
    if (filterStatus && i.status !== filterStatus) return false
    if (search) {
      const q = search.toLowerCase()
      return [i.mlo_name, i.nmls_id, i.state, i.license_name, i.license_number, i.status]
        .some(v => v?.toLowerCase().includes(q))
    }
    return true
  }).sort((a, b) => {
    const av = ((a as any)[sortKey] || '') as string
    const bv = ((b as any)[sortKey] || '') as string
    return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
  })

  function toggleSort(key: string) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function SortIcon({ k }: { k: string }) {
    if (sortKey !== k) return <ChevronUp size={10} className="text-gray-300 ml-0.5" />
    return sortDir === 'asc' ? <ChevronUp size={10} className="text-[#1B3A5C] ml-0.5" /> : <ChevronDown size={10} className="text-[#1B3A5C] ml-0.5" />
  }

  // KPIs
  const active = items.filter(i => (i.status || '').toUpperCase().includes('ACTIVE') || (i.status || '').toUpperCase().includes('APPROVED'))
  const ceComplete = items.filter(i => (i.ce_status || '').toLowerCase() === 'complete' || (i.ce_status || '').toLowerCase() === 'completed')
  const expiringSoon = items.filter(i => {
    if (!i.expires_date) return false
    const d = Math.ceil((new Date(i.expires_date).getTime() - Date.now()) / 86400000)
    return d >= 0 && d <= 60
  })

  const cols: [string, string | null][] = [
    ['MLO Name', 'mlo_name'],
    ['NMLS ID', 'nmls_id'],
    ['State', 'state'],
    ['License Name', 'license_name'],
    ['License #', null],
    ['Status', 'status'],
    ['Status Date', null],
    ['Sponsorship', null],
    ['Renewed Through', null],
    ['CE Status', null],
    ['', null],
  ]

  return (
    <div className="p-5 space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Active MLOs', value: active.length, color: 'text-[#16A34A]' },
          { label: 'CE Complete', value: ceComplete.length, color: 'text-[#035F9E]' },
          { label: 'Renewing ≤60D', value: expiringSoon.length, color: 'text-[#D97706]' },
          { label: 'Total', value: items.length, color: 'text-[#374151]' },
        ].map(k => (
          <div key={k.label} className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-wider">{k.label}</p>
            <p className={`text-xl font-bold ${k.color} mt-0.5`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search MLOs..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#035F9E]" />
        </div>
        <select value={filterState} onChange={e => setFilterState(e.target.value)}
          className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white">
          <option value="">All States</option>
          {states.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white">
          <option value="">All Statuses</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={load} className="p-2 text-gray-400 hover:text-gray-600"><RefreshCw size={14} /></button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full" style={{ minWidth: 900 }}>
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {cols.map(([label, key]) => (
                  <th key={label} onClick={() => key && toggleSort(key)}
                    className={`px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap ${key ? 'cursor-pointer hover:text-gray-700' : ''}`}>
                    <span className="inline-flex items-center">{label}{key && <SortIcon k={key} />}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={cols.length} className="py-12 text-center text-xs text-gray-400">No MLO licenses found</td></tr>
              ) : filtered.map((m, i) => (
                <tr key={m.id} onClick={() => setSelected(m)}
                  className={`border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors group ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="px-4 py-3 text-xs font-semibold text-[#1B3A5C]">{m.mlo_name || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{m.nmls_id || '—'}</td>
                  <td className="px-4 py-3"><span className="font-mono font-bold text-sm text-gray-900">{m.state || '—'}</span></td>
                  <td className="px-4 py-3 text-xs text-gray-600 max-w-[160px] truncate">{m.license_name || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{m.license_number || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                  <td className="px-4 py-3 text-xs text-gray-500">{fmtDate(m.status_date)}</td>
                  <td className="px-4 py-3"><StatusBadge status={m.sponsorship_status || '—'} /></td>
                  <td className="px-4 py-3 text-xs text-gray-600">{m.renewed_through || '—'}</td>
                  <td className="px-4 py-3"><CEBadge status={m.ce_status} /></td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-[#035F9E] opacity-0 group-hover:opacity-100 flex items-center gap-0.5 whitespace-nowrap">Details <ChevronRight size={10} /></span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Drawer */}
      {selected && (
        <div className="fixed inset-y-0 right-0 w-[480px] bg-white shadow-2xl border-l border-gray-200 z-50 flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div>
              <h3 className="font-semibold text-gray-900 text-sm">{selected.mlo_name || 'MLO'}</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {selected.state} · {selected.license_name}
                {selected.nmls_id && <span className="ml-1">· NMLS #{selected.nmls_id}</span>}
              </p>
            </div>
            <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600"><XCircle size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {/* Core fields */}
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                {([
                  ['Status', <StatusBadge key="s" status={selected.status} />],
                  ['License Name', selected.license_name || '—'],
                  ['License #', <span key="ln" className="font-mono text-xs">{selected.license_number || '—'}</span>],
                  ['NMLS ID', <span key="nm" className="font-mono text-xs">{selected.nmls_id || '—'}</span>],
                  ['Status Date', fmtDate(selected.status_date)],
                  ['Original License', fmtDate(selected.original_license_date)],
                  ['Effective Date', fmtDate(selected.effective_date)],
                  ['Expires', fmtDate(selected.expires_date)],
                  ['Renewed Through', selected.renewed_through || '—'],
                ] as [string, React.ReactNode][]).map(([label, val]) => (
                  <tr key={label}>
                    <td className="py-2 pr-4 text-xs text-gray-400 w-36">{label}</td>
                    <td className="py-2 text-xs text-gray-700">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Sponsorship Details */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Sponsorship</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-gray-400">Status</p>
                  <StatusBadge status={selected.sponsorship_status || '—'} />
                </div>
                <div>
                  <p className="text-gray-400">Classification</p>
                  <p className="text-gray-700">{selected.worker_classification || '—'}</p>
                </div>
              </div>
            </div>

            {/* CE Tracking */}
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <GraduationCap size={10} />Continuing Education
              </p>
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <CEBadge status={selected.ce_status} />
                  {selected.ce_due_date && (
                    <span className="text-xs text-gray-400">Due {fmtDate(selected.ce_due_date)}</span>
                  )}
                </div>
                {(selected.ce_hours_required != null && selected.ce_hours_required > 0) && (
                  <>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span>{selected.ce_hours_completed || 0} / {selected.ce_hours_required} hours</span>
                      <span>{Math.round(((selected.ce_hours_completed || 0) / selected.ce_hours_required) * 100)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-[#035F9E] h-2 rounded-full transition-all"
                        style={{ width: `${Math.min(100, ((selected.ce_hours_completed || 0) / selected.ce_hours_required) * 100)}%` }} />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Contact */}
            {(selected.mlo_email || selected.mlo_phone) && (
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Contact</p>
                {selected.mlo_email && <p className="text-xs text-gray-600 flex items-center gap-1.5"><Mail size={10} className="text-gray-400" />{selected.mlo_email}</p>}
                {selected.mlo_phone && <p className="text-xs text-gray-600 flex items-center gap-1.5 mt-1"><Phone size={10} className="text-gray-400" />{selected.mlo_phone}</p>}
              </div>
            )}
          </div>
          <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-end">
            <button className="px-3 py-1.5 text-xs bg-[#1B3A5C] text-white rounded-md hover:bg-[#2E75B6]">Edit MLO</button>
          </div>
        </div>
      )}
    </div>
  )
}
