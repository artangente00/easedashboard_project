'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api-client'
import {
  Plus, Search, ChevronRight, AlertTriangle, CheckCircle,
  XCircle, RefreshCw, ExternalLink, Phone, Mail, User, Building2, FileText, ClipboardList,
  Clock, Eye,
} from 'lucide-react'
import RelatedEmails from '@/components/shared/RelatedEmails'
import ClientTabHeader, { ClientSubTab } from './ClientTabHeader'

// ── Types ───────────────────────────────────────────────────────────────────

interface License {
  id: string
  client_id: string
  client_name?: string
  state: string
  license_name_type?: string
  license_type?: string
  license_number?: string
  nmls_number?: string
  status: string
  effective_date?: string
  expiry_date?: string
  renewal_date?: string
  registered_agent_name?: string
  surety_bond_amount?: number
  notes?: string
  nmls_company_id?: string
  branch_id_nmls?: string
  company_name?: string
  street?: string
  city?: string
  address_state?: string
  country?: string
  postal_code?: string
  company_contact_name?: string
  company_contact_phone?: string
  company_contact_email?: string
  complaint_contact_name?: string
  complaint_contact_phone?: string
  complaint_contact_email?: string
  industry_type?: string
  license_status_date?: string
  original_license_date?: string
  renewed_through_year?: number
  report_as_of_date?: string
  report_generated_at?: string
  import_log_id?: string
  last_import_at?: string
  first_seen_in_report_at?: string
  last_seen_in_report_at?: string
  active_in_last_report?: boolean
}

interface LicenseItem {
  id: string
  client_id: string
  import_log_id?: string
  license_number?: string
  license_name?: string
  license_status?: string
  license_item_type?: string
  license_item_title?: string
  license_item_category?: string
  ease_priority?: string
  needs_triage?: boolean
  active_in_last_report?: boolean
  first_seen_in_report_at?: string
  last_seen_in_report_at?: string
  report_as_of_date?: string
  report_generated_at?: string
  resolved_at?: string
  resolution_notes?: string
  // Company item fields
  nmls_company_id?: string
  company_branch_name?: string
  branch_id_nmls?: string
  contact_person_name?: string
  contact_email?: string
  // Individual item fields
  individual_nmls_id?: string
  last_name?: string
  first_name?: string
  middle_name?: string
  suffix?: string
  email?: string
}

// ── Status Config ───────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { dot: string; badge: string; label: string }> = {
  ACTIVE:                       { dot: 'bg-green-500',  badge: 'bg-green-100 text-green-700',  label: 'Active' },
  APPROVED:                     { dot: 'bg-green-500',  badge: 'bg-green-100 text-green-700',  label: 'Approved' },
  'APPROVED-ACTIVE':            { dot: 'bg-green-500',  badge: 'bg-green-100 text-green-700',  label: 'Approved' },
  PENDING:                      { dot: 'bg-amber-400',  badge: 'bg-amber-100 text-amber-700',  label: 'Pending' },
  APPLIED:                      { dot: 'bg-blue-400',   badge: 'bg-blue-100 text-blue-700',    label: 'Applied' },
  'PENDING - INCOMPLETE':       { dot: 'bg-amber-500',  badge: 'bg-amber-100 text-amber-700',  label: 'Pending-Incomplete' },
  'APPROVED - DEFICIENT':       { dot: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700', label: 'Approved-Deficient' },
  'PENDING - DEFICIENT':        { dot: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700', label: 'Pending-Deficient' },
  EXPIRED:                      { dot: 'bg-red-500',    badge: 'bg-red-100 text-red-700',      label: 'Expired' },
  SUSPENDED:                    { dot: 'bg-red-500',    badge: 'bg-red-100 text-red-700',      label: 'Suspended' },
  REVOKED:                      { dot: 'bg-red-700',    badge: 'bg-red-100 text-red-800',      label: 'Revoked' },
  SURRENDERED:                  { dot: 'bg-gray-400',   badge: 'bg-gray-100 text-gray-500',    label: 'Surrendered' },
  TERMINATED:                   { dot: 'bg-red-600',    badge: 'bg-red-100 text-red-700',      label: 'Terminated' },
  WITHDRAWN:                    { dot: 'bg-gray-500',   badge: 'bg-gray-100 text-gray-600',    label: 'Withdrawn' },
}

const STATUS_FILTERS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active / Approved' },
  { value: 'deficient', label: 'Deficient' },
  { value: 'pending', label: 'Pending' },
  { value: 'terminated', label: 'Terminated / Withdrawn' },
]

function matchesStatusFilter(status: string, filter: string): boolean {
  if (!filter) return true
  const s = status.toUpperCase()
  switch (filter) {
    case 'active':
      return (s.includes('ACTIVE') || s.includes('APPROVED')) && !s.includes('DEFICIENT')
    case 'deficient':
      return s.includes('DEFICIENT')
    case 'pending':
      return s.includes('PENDING') && !s.includes('DEFICIENT')
    case 'terminated':
      return s.includes('TERMINATED') || s.includes('WITHDRAWN') || s.includes('REVOKED') ||
             s.includes('SURRENDERED') || s.includes('EXPIRED') || s.includes('SUSPENDED')
    default:
      return true
  }
}

// ── Shared Components ───────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const key = status?.toUpperCase().trim()
  const c = STATUS_CFG[key] ?? (
    key?.includes('DEFICIENT') ? { dot: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700', label: status }
    : key?.includes('PENDING') ? { dot: 'bg-amber-400', badge: 'bg-amber-100 text-amber-700', label: status }
    : key?.includes('APPROVED') || key?.includes('ACTIVE') ? { dot: 'bg-green-500', badge: 'bg-green-100 text-green-700', label: status }
    : key?.includes('TERMINATED') || key?.includes('WITHDRAWN') || key?.includes('REVOKED')
      ? { dot: 'bg-red-600', badge: 'bg-red-100 text-red-700', label: status }
    : { dot: 'bg-gray-400', badge: 'bg-gray-100 text-gray-600', label: status }
  )
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${c.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  )
}

function PriorityBadge({ priority }: { priority?: string }) {
  if (!priority) return <span className="text-gray-300 text-xs">—</span>
  const cfg: Record<string, string> = {
    P1: 'bg-red-100 text-red-700 border-red-200',
    P2: 'bg-orange-100 text-orange-700 border-orange-200',
    P3: 'bg-gray-100 text-gray-600 border-gray-200',
    P4: 'bg-gray-50 text-gray-400 border-gray-100',
  }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border ${cfg[priority] || cfg.P3}`}>
      {priority}
    </span>
  )
}

function formatDate(d?: string) {
  if (!d) return null
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch { return null }
}

function DateCell({ date }: { date?: string }) {
  if (!date) return <span className="text-gray-300 text-xs">—</span>
  const fmt = formatDate(date)
  return <span className="text-xs text-gray-600">{fmt || '—'}</span>
}

function Spinner() {
  return <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#2E75B6]" />
}

function ContactCell({ name, phone, email }: { name?: string; phone?: string; email?: string }) {
  if (!name && !phone && !email) return <span className="text-gray-300 text-xs">—</span>
  return (
    <div className="space-y-0.5">
      {name && (
        <div className="flex items-center gap-1 text-xs text-gray-700">
          <User size={10} className="text-gray-400 shrink-0" />{name}
        </div>
      )}
      {phone && (
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <Phone size={10} className="text-gray-400 shrink-0" />{phone}
        </div>
      )}
      {email && (
        <div className="flex items-center gap-1 text-xs text-gray-500 truncate max-w-[180px]">
          <Mail size={10} className="text-gray-400 shrink-0" />{email}
        </div>
      )}
    </div>
  )
}

function InactiveBadge({ lastSeen }: { lastSeen?: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-400 border border-gray-200">
      <Eye size={9} /> Last seen: {formatDate(lastSeen) || '—'}
    </span>
  )
}

// ── Summary Strip ───────────────────────────────────────────────────────────

function PrioritySummary({ items, lastReport }: {
  items: LicenseItem[];
  lastReport?: string;
}) {
  const p1 = items.filter(i => i.ease_priority === 'P1').length
  const p2 = items.filter(i => i.ease_priority === 'P2').length
  const p3 = items.filter(i => i.ease_priority === 'P3').length

  return (
    <div className="flex items-center gap-4 px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs">
      <span className="font-semibold text-gray-500">Priority:</span>
      <span className={`font-bold ${p1 > 0 ? 'text-red-600' : 'text-gray-400'}`}>P1: {p1}</span>
      <span className={`font-bold ${p2 > 0 ? 'text-orange-600' : 'text-gray-400'}`}>P2: {p2}</span>
      <span className="font-bold text-gray-400">P3: {p3}</span>
      {lastReport && (
        <span className="ml-auto text-gray-400 flex items-center gap-1">
          <Clock size={10} /> Last Report: {formatDate(lastReport)}
        </span>
      )}
    </div>
  )
}

// ── Tab definitions ─────────────────────────────────────────────────────────

const TABS = [
  { key: 'company-licenses', label: 'Company Licenses' },
  { key: 'company-items', label: 'Company Items' },
  { key: 'individual-licenses', label: 'Individual Licenses' },
  { key: 'individual-items', label: 'Individual Items' },
] as const

type TabKey = typeof TABS[number]['key']

// ── License SlideOut ────────────────────────────────────────────────────────

interface SlideOutProps { lic: License; onClose: () => void }
function SlideOut({ lic, onClose }: SlideOutProps) {
  const [slideTab, setSlideTab] = useState<'details' | 'emails'>('details')
  return (
    <div className="fixed inset-y-0 right-0 w-[440px] bg-white shadow-2xl border-l border-gray-200 z-50 flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b bg-gray-50">
        <div>
          <h3 className="font-bold text-[#1B3A5C] text-sm">{lic.license_name_type || lic.license_type || 'License'}</h3>
          <p className="text-xs text-gray-400 mt-0.5">{lic.state} · #{lic.license_number || '—'}</p>
        </div>
        <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600"><XCircle size={16} /></button>
      </div>
      <div className="flex border-b border-gray-200 px-5">
        {(['details', 'emails'] as const).map(t => (
          <button key={t} onClick={() => setSlideTab(t)}
            className={`px-3 py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${
              slideTab === t ? 'border-[#2E75B6] text-[#1B3A5C]' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t === 'details' ? 'Details' : 'Emails'}
          </button>
        ))}
      </div>
      {slideTab === 'emails' ? (
        <div className="flex-1 overflow-y-auto">
          <RelatedEmails relatedType="company_license" relatedId={lic.id} compact />
        </div>
      ) : (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {([
            ['Status', <StatusBadge key="s" status={lic.status} />],
            ['License #', <span key="n" className="text-xs font-mono font-semibold text-gray-800">{lic.license_number || '—'}</span>],
            ['Original Date', <DateCell key="od" date={lic.original_license_date} />],
            ['Status Date', <DateCell key="sd" date={lic.license_status_date} />],
            ['Renewed Through', <span key="rt" className="text-xs text-gray-800">{lic.renewed_through_year || '—'}</span>],
            ['Industry', <span key="it" className="text-xs text-gray-800">{lic.industry_type || '—'}</span>],
          ] as [string, React.ReactNode][]).map(([label, val]) => (
            <div key={label} className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1">{label}</p>
              {val}
            </div>
          ))}
        </div>

        {(lic.company_contact_name || lic.company_contact_phone || lic.company_contact_email) && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Company Contact</p>
            <div className="bg-blue-50 rounded-lg p-3 space-y-1">
              {lic.company_contact_name && <p className="text-sm text-gray-700">{lic.company_contact_name}</p>}
              {lic.company_contact_phone && <p className="text-xs text-gray-500 flex items-center gap-1"><Phone size={11} />{lic.company_contact_phone}</p>}
              {lic.company_contact_email && <p className="text-xs text-gray-500 flex items-center gap-1"><Mail size={11} />{lic.company_contact_email}</p>}
            </div>
          </div>
        )}

        {(lic.complaint_contact_name || lic.complaint_contact_phone || lic.complaint_contact_email) && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Complaint Contact</p>
            <div className="bg-amber-50 rounded-lg p-3 space-y-1">
              {lic.complaint_contact_name && <p className="text-sm text-gray-700">{lic.complaint_contact_name}</p>}
              {lic.complaint_contact_phone && <p className="text-xs text-gray-500 flex items-center gap-1"><Phone size={11} />{lic.complaint_contact_phone}</p>}
              {lic.complaint_contact_email && <p className="text-xs text-gray-500 flex items-center gap-1"><Mail size={11} />{lic.complaint_contact_email}</p>}
            </div>
          </div>
        )}

        {(lic.street || lic.city) && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Address</p>
            <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">
              {lic.street && <p>{lic.street}</p>}
              <p>{[lic.city, lic.address_state, lic.postal_code].filter(Boolean).join(', ')}</p>
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Registered Agent</p>
          {lic.registered_agent_name ? (
            <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
              <CheckCircle size={13} className="text-green-500" />
              <span className="text-sm text-gray-700">{lic.registered_agent_name}</span>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-100 rounded-lg">
              <span className="text-sm text-amber-700 flex items-center gap-1.5"><AlertTriangle size={13} />Not assigned</span>
              <button className="text-xs text-[#2E75B6] font-medium">Assign →</button>
            </div>
          )}
        </div>

        {lic.report_as_of_date && (
          <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-500">
            Report as of {formatDate(lic.report_as_of_date)} · Last imported {formatDate(lic.last_import_at) || '—'}
          </div>
        )}

        {lic.notes && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Notes</p>
            <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{lic.notes}</p>
          </div>
        )}
      </div>
      )}
      <div className="px-5 py-3 border-t flex items-center justify-between">
        <a href="/compliance-command-center"
          className="text-sm font-medium text-[#2E75B6] hover:text-[#1B3A5C] flex items-center gap-1">
          License Manager <ExternalLink size={12} />
        </a>
        <button className="px-3 py-1.5 text-xs bg-[#1B3A5C] text-white rounded-lg hover:bg-[#2E75B6]">Edit</button>
      </div>
    </div>
  )
}

// ── Company Licenses Sub-tab ────────────────────────────────────────────────

function CompanyLicensesPanel({ clientId }: { clientId: string }) {
  const [licenses, setLicenses] = useState<License[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<License | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await api.get<any>(`/clients/${clientId}/licenses`, { per_page: '500' })
      setLicenses(Array.isArray(d) ? d : (d.items || []))
    } catch { setLicenses([]) }
    finally { setLoading(false) }
  }, [clientId])

  useEffect(() => { load() }, [load])

  const filtered = licenses.filter(l => {
    if (!matchesStatusFilter(l.status, filterStatus)) return false
    if (search) {
      const q = search.toLowerCase()
      return [l.state, l.license_name_type, l.license_number, l.nmls_number, l.industry_type, l.company_contact_name]
        .some(v => v?.toLowerCase().includes(q))
    }
    return true
  })

  const active = licenses.filter(l => {
    const s = l.status.toUpperCase()
    return (s.includes('ACTIVE') || s.includes('APPROVED')) && !s.includes('DEFICIENT')
  }).length
  const deficient = licenses.filter(l => l.status.toUpperCase().includes('DEFICIENT')).length
  const pending = licenses.filter(l => {
    const s = l.status.toUpperCase()
    return s.includes('PENDING') && !s.includes('DEFICIENT')
  }).length
  const noAgent = licenses.filter(l => {
    const s = l.status.toUpperCase()
    return (s.includes('ACTIVE') || s.includes('APPROVED')) && !l.registered_agent_name
  }).length

  return (
    <>
      <div className="grid grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Active Licenses', value: active, color: 'text-green-600', bg: 'bg-green-50 border-green-100' },
          { label: 'Deficient', value: deficient, color: deficient > 0 ? 'text-orange-600' : 'text-gray-400', bg: deficient > 0 ? 'bg-orange-50 border-orange-100' : 'bg-gray-50 border-gray-100' },
          { label: 'Pending', value: pending, color: pending > 0 ? 'text-amber-600' : 'text-gray-400', bg: pending > 0 ? 'bg-amber-50 border-amber-100' : 'bg-gray-50 border-gray-100' },
          { label: 'Missing Reg. Agent', value: noAgent, color: noAgent > 0 ? 'text-red-600' : 'text-gray-400', bg: noAgent > 0 ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100' },
        ].map(k => (
          <div key={k.label} className={`border rounded-xl p-4 ${k.bg}`}>
            <p className="text-xs text-gray-500 mb-1">{k.label}</p>
            <p className={`text-2xl font-bold ${k.color}`}>{loading ? '—' : k.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search state, license type, contact…"
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4BACC6]" />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none">
            {STATUS_FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
          {(search || filterStatus) && (
            <button onClick={() => { setSearch(''); setFilterStatus('') }}
              className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1">
              <XCircle size={12} /> Clear
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-gray-400">{filtered.length} license{filtered.length !== 1 ? 's' : ''}</span>
            <button onClick={load} className="p-1.5 text-gray-400 hover:text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
              <RefreshCw size={12} />
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#1B3A5C] text-white rounded-lg hover:bg-[#2E75B6]">
              <Plus size={12} /> Add License
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-14"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <p className="text-sm font-medium text-gray-400">
              {licenses.length === 0 ? 'No licenses on record for this client' : 'No licenses match the current filters'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-semibold">State</th>
                  <th className="text-left px-4 py-3 font-semibold">License Name</th>
                  <th className="text-left px-4 py-3 font-semibold">License #</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Original Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Status Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Renewed</th>
                  <th className="text-left px-4 py-3 font-semibold">Industry</th>
                  <th className="text-left px-4 py-3 font-semibold">Company Contact</th>
                  <th className="text-left px-4 py-3 font-semibold">Last Updated</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(l => {
                  const inactive = l.active_in_last_report === false
                  return (
                    <tr key={l.id} onClick={() => setSelected(l)}
                      className={`hover:bg-[#F0F7FF] cursor-pointer transition-colors group ${inactive ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-base text-[#1B3A5C]">{l.state}</span>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="text-xs text-gray-700 truncate">{l.license_name_type || l.license_type || '—'}</p>
                        {inactive && <InactiveBadge lastSeen={l.last_seen_in_report_at} />}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-500">{l.license_number || '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                      <td className="px-4 py-3"><DateCell date={l.original_license_date || l.effective_date} /></td>
                      <td className="px-4 py-3"><DateCell date={l.license_status_date} /></td>
                      <td className="px-4 py-3 text-xs text-gray-600">{l.renewed_through_year || '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-600 max-w-[120px] truncate">{l.industry_type || '—'}</td>
                      <td className="px-4 py-3">
                        <ContactCell name={l.company_contact_name} phone={l.company_contact_phone} email={l.company_contact_email} />
                      </td>
                      <td className="px-4 py-3"><DateCell date={l.report_as_of_date} /></td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[#2E75B6] font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 whitespace-nowrap">
                          Details <ChevronRight size={10} />
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <>
          <div className="fixed inset-0 bg-black/20 z-40" onClick={() => setSelected(null)} />
          <SlideOut lic={selected} onClose={() => setSelected(null)} />
        </>
      )}
    </>
  )
}

// ── License Items Table (shared for Company Items + Individual Items) ────────

function LicenseItemsPanel({ clientId, variant }: {
  clientId: string;
  variant: 'company' | 'individual';
}) {
  const [items, setItems] = useState<LicenseItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [showInactive, setShowInactive] = useState(false)

  const fastapiEndpoint = variant === 'company'
    ? `/nmls/company-license-items/${clientId}`
    : `/nmls/individual-license-items/${clientId}`

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = { limit: '200' }
      if (!showInactive) params.active_only = 'true'
      if (filterPriority) params.priority = filterPriority
      const d = await api.get<any>(fastapiEndpoint, params)
      setItems(d.items || [])
      setTotal(d.total || 0)
    } catch { setItems([]); setTotal(0) }
    finally { setLoading(false) }
  }, [clientId, fastapiEndpoint, filterPriority, showInactive])

  useEffect(() => { load() }, [load])

  const filtered = items.filter(i => {
    if (!search) return true
    const q = search.toLowerCase()
    return [
      i.license_item_title, i.license_item_type, i.license_item_category,
      i.license_number, i.license_name,
      variant === 'individual' ? `${i.last_name} ${i.first_name}` : i.company_branch_name,
    ].some(v => v?.toLowerCase().includes(q))
  })

  const lastReport = items[0]?.report_as_of_date

  return (
    <>
      <PrioritySummary items={items} lastReport={lastReport} />

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search items…"
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4BACC6]" />
          </div>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none">
            <option value="">All Priorities</option>
            <option value="P1">P1 — Critical</option>
            <option value="P2">P2 — Important</option>
            <option value="P3">P3 — Normal</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
            <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)}
              className="rounded border-gray-300 text-[#2E75B6] focus:ring-[#4BACC6]" />
            Show inactive
          </label>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-gray-400">{total} total · {filtered.length} shown</span>
            <button onClick={load} className="p-1.5 text-gray-400 hover:text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
              <RefreshCw size={12} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-14"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <p className="text-sm font-medium text-gray-400">No license items found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-semibold w-10">P</th>
                  {variant === 'individual' && <th className="text-left px-4 py-3 font-semibold">Individual</th>}
                  <th className="text-left px-4 py-3 font-semibold">Item Title</th>
                  <th className="text-left px-4 py-3 font-semibold">Type</th>
                  <th className="text-left px-4 py-3 font-semibold">Category</th>
                  <th className="text-left px-4 py-3 font-semibold">License #</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Triage</th>
                  <th className="text-left px-4 py-3 font-semibold">Last Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(item => {
                  const inactive = item.active_in_last_report === false
                  return (
                    <tr key={item.id} className={`hover:bg-[#F0F7FF] transition-colors ${inactive ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3"><PriorityBadge priority={item.ease_priority} /></td>
                      {variant === 'individual' && (
                        <td className="px-4 py-3">
                          <p className="text-xs text-gray-700">{item.last_name}, {item.first_name}</p>
                          <p className="text-[10px] text-gray-400">NMLS #{item.individual_nmls_id}</p>
                        </td>
                      )}
                      <td className="px-4 py-3 max-w-[220px]">
                        <p className="text-xs text-gray-700 truncate">{item.license_item_title || '—'}</p>
                        {inactive && <InactiveBadge lastSeen={item.last_seen_in_report_at} />}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 max-w-[120px] truncate">{item.license_item_type || '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">{item.license_item_category || '—'}</td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-500">{item.license_number || '—'}</td>
                      <td className="px-4 py-3">{item.license_status ? <StatusBadge status={item.license_status} /> : '—'}</td>
                      <td className="px-4 py-3">
                        {item.needs_triage ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200">
                            <AlertTriangle size={9} /> Triage
                          </span>
                        ) : (
                          <span className="text-gray-300 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><DateCell date={item.last_seen_in_report_at} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

// ── Individual Licenses Panel ───────────────────────────────────────────────

function IndividualLicensesPanel({ clientId }: { clientId: string }) {
  const [mlos, setMlos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await api.get<any>(`/clients/${clientId}/mlo-persons`, { per_page: '500' })
      setMlos(Array.isArray(d) ? d : (d.items || []))
    } catch { setMlos([]) }
    finally { setLoading(false) }
  }, [clientId])

  useEffect(() => { load() }, [load])

  const filtered = mlos.filter(m => {
    if (!search) return true
    const q = search.toLowerCase()
    return [m.first_name, m.last_name, m.nmls_id, m.email]
      .some(v => v?.toLowerCase().includes(q))
  })

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search individuals…"
            className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4BACC6]" />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-gray-400">{filtered.length} individual{filtered.length !== 1 ? 's' : ''}</span>
          <button onClick={load} className="p-1.5 text-gray-400 hover:text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-14"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-14 text-center">
          <p className="text-sm font-medium text-gray-400">No individual licensees found</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">NMLS ID</th>
                <th className="text-left px-4 py-3 font-semibold">Email</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-left px-4 py-3 font-semibold">Type</th>
                <th className="text-left px-4 py-3 font-semibold">Licensed States</th>
                <th className="text-left px-4 py-3 font-semibold">Total Licenses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((m: any) => {
                const inactive = m.active_in_last_report === false
                return (
                  <tr key={m.id} className={`hover:bg-[#F0F7FF] transition-colors ${inactive ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-gray-800">{m.last_name}, {m.first_name}{m.suffix ? ` ${m.suffix}` : ''}</p>
                      {inactive && <InactiveBadge lastSeen={m.last_seen_in_report_at} />}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-500">{m.nmls_id || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 truncate max-w-[180px]">{m.email || '—'}</td>
                    <td className="px-4 py-3">
                      {m.employment_status ? (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          m.employment_status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${m.employment_status === 'active' ? 'bg-green-500' : 'bg-gray-400'}`} />
                          {m.employment_status}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{m.employment_type || m.worker_classification || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {m.licensed_states?.length > 0 ? m.licensed_states.join(', ') : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{m.total_licenses ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Main Export ──────────────────────────────────────────────────────────────

export default function LicensesTab({ clientId }: { clientId: string }) {
  const [activeTab, setActiveTab] = useState<TabKey>('company-licenses')

  const subTabs: ReadonlyArray<ClientSubTab<TabKey>> = [
    { key: 'company-licenses', label: 'Company Licenses', Icon: Building2 as any },
    { key: 'company-items', label: 'Company Items', Icon: FileText as any },
    { key: 'individual-licenses', label: 'Individual Licenses', Icon: User as any },
    { key: 'individual-items', label: 'Individual Items', Icon: ClipboardList as any },
  ]

  return (
    <div className="w-full">
      <ClientTabHeader<TabKey>
        title="Licenses"
        subtitle="State licenses and registrations"
        subTabs={subTabs}
        activeSubTabKey={activeTab}
        onSubTabChange={setActiveTab}
      />
      <div style={{ padding: 24 }} className="space-y-4">
      {/* Tab Content */}
      {activeTab === 'company-licenses' && <CompanyLicensesPanel clientId={clientId} />}
      {activeTab === 'company-items' && <LicenseItemsPanel clientId={clientId} variant="company" />}
      {activeTab === 'individual-licenses' && <IndividualLicensesPanel clientId={clientId} />}
      {activeTab === 'individual-items' && <LicenseItemsPanel clientId={clientId} variant="individual" />}
      </div>
    </div>
  )
}
