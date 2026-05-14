'use client'
import React, { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Filter, Download, ChevronRight, X, AlertTriangle,
  CheckCircle, Clock, Shield, FileText, Activity, Users,
  Building, ExternalLink, Edit2, Trash2, Eye, LayoutDashboard, AlertCircle
} from 'lucide-react'
import ClientTabHeader, { ClientSubTab } from '@/components/client/ClientTabHeader'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Vendor {
  id: string; name: string; category: string; risk_tier: string; status: string
  website: string | null; primary_contact_name: string | null
  primary_contact_email: string | null; primary_contact_phone: string | null
  address: string | null; ein_fein: string | null; business_type: string | null
  data_types_shared: string[]; sub_processors: string | null
  regulatory_licenses: string | null; description: string | null
  accessPII: boolean; systemAccess: string[]; ownerName: string | null
  date_onboarded: string | null; inherent_risk_score: number | null
  residual_risk_score: number | null; risk_score_rationale: string | null
  annual_review_due_date: string | null; annual_review_completed_date: string | null
  board_reported: boolean; board_report_period: string | null
  nextReviewDate: string | null; notes: string | null
  contracts: VendorContract[]; dueDiligence: VendorDD[]
  monitoringItems: VendorMonitoring[]; incidents: VendorIncident[]
  created_at: string
}

interface VendorContract {
  id: string; vendor_id: string; effective_date: string
  renewal_date: string | null; expiration_date: string | null
  auto_renew: boolean; value: number | null
  contract_type: string | null
  compliance_provisions: {
    glba_clause: boolean; right_to_audit: boolean; data_destruction: boolean
    breach_notification: boolean; termination_rights: boolean; cfpb_service_provider: boolean
  } | null
  right_to_audit: boolean; breach_notification_required: boolean
  governing_law_state: string | null; data_return_terms: string | null
  termination_notice_days: number | null
  file_url: string | null; file_name: string | null; notes: string | null
}

interface VendorDD {
  id: string; vendor_id: string; type: string
  status: string
  expiry_date: string | null; requested_date: string | null
  reviewer: string | null; file_url: string | null
  file_name: string | null; completed_date: string | null; notes: string | null
}

interface VendorMonitoring {
  id: string; vendor_id: string; date: string; type: string
  summary: string; risk_impact: string; status: string; notes: string | null
}

interface VendorIncident {
  id: string; vendor_id: string; date_reported: string; incident_type: string
  description: string; consumer_impact: boolean
  consumers_affected_count: number | null; notified_regulators: boolean
  regulator_notified: string | null; resolution_date: string | null
  root_cause: string | null; corrective_action: string | null
  status: string; severity: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const RISK_TIERS = ['Critical', 'High', 'Moderate', 'Low']
const VENDOR_STATUSES = ['Active', 'Inactive', 'Pending']
const CONTRACT_TYPES = ['MSA', 'SOW', 'Addendum', 'NDA', 'BAA', 'SLA', 'Other']
const INCIDENT_TYPES = ['Data Breach', 'System Outage', 'Compliance Violation', 'SLA Miss', 'Unauthorized Access', 'Other']
const INCIDENT_SEVERITIES = ['Critical', 'High', 'Medium', 'Low']
const DD_TYPES = [
  'SOC 2 Type I', 'SOC 2 Type II', 'InfoSec Questionnaire',
  'Certificate of Insurance', 'Financial Statements',
  'Background Check', 'Regulatory Review', 'Reference Check',
  'GLBA Questionnaire', 'Data Flow Diagram'
]
const DATA_TYPES = [
  'SSN', 'Date of Birth', 'Account Numbers', 'Credit Score',
  'Income/Employment', 'Property Address', 'Loan Amount',
  'Payment History', 'Email/Phone', 'IP Address', 'Other'
]
const CATEGORIES = [
  'Loan Origination System (LOS)', 'Point of Sale (POS)', 'CRM',
  'Credit Reporting', 'Appraisal', 'Title & Settlement',
  'Document Management', 'e-Sign', 'Compliance', 'AML/BSA',
  'Marketing', 'IT Security / Cybersecurity', 'Background Checks',
  'Flood Certification', 'Insurance', 'Payroll / HR', 'Accounting',
  'Wire / ACH Processing', 'Training', 'Other'
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function tierColor(tier: string) {
  if (tier === 'Critical') return '#DC3545'
  if (tier === 'High') return '#F97316'
  if (tier === 'Moderate') return '#035F9E'
  return '#16A34A'
}

function ddStatusColor(status: string) {
  if (status === 'Received') return '#16A34A'
  if (status === 'Expired') return '#DC3545'
  if (status === 'Requested') return '#F97316'
  return '#9CA3AF'
}

function fmt(d: string | null | undefined) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function daysUntil(d: string | null | undefined): number | null {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

function computeDDCompleteness(dd: VendorDD[]): number {
  if (!dd || dd.length === 0) return 0
  const received = dd.filter(d => d.status === 'Received' && (!d.expiry_date || new Date(d.expiry_date) > new Date())).length
  return Math.round((received / DD_TYPES.length) * 100)
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TierBadge({ tier }: { tier: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 12,
      fontSize: 11, fontWeight: 700, color: '#fff',
      background: tierColor(tier)
    }}>{tier}</span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const c = status === 'Active' ? '#16A34A' : status === 'Pending' ? '#F97316' : '#9CA3AF'
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 12,
      fontSize: 11, fontWeight: 600, color: '#fff', background: c
    }}>{status}</span>
  )
}

function KpiCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8,
      padding: '16px 20px', flex: 1, minWidth: 120
    }}>
      <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 500, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: color || '#1B3A5C' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function VendorManagementView({ clientId }: { clientId?: string }) {
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [filterTier, setFilterTier] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [search, setSearch] = useState('')
  const [panelTab, setPanelTab] = useState('profile')
  const [addStep, setAddStep] = useState(1)
  const [addForm, setAddForm] = useState<Record<string, any>>({})

  const fetchVendors = useCallback(async () => {
    if (!clientId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/vendors`)
      const data = await res.json()
      const list: Vendor[] = (data.vendors || data || []).map((v: any) => ({
        ...v,
        contracts: v.contracts || [],
        dueDiligence: v.dueDiligence || v.due_diligence || [],
        monitoringItems: v.monitoringItems || v.monitoring_items || [],
        incidents: v.incidents || [],
        data_types_shared: v.data_types_shared || [],
        systemAccess: v.systemAccess || v.system_access || [],
      }))
      setVendors(list)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [clientId])

  useEffect(() => { fetchVendors() }, [fetchVendors])

  // ── TAB 1: Dashboard ────────────────────────────────────────────────────────

  function renderDashboard() {
    const criticalHigh = vendors.filter(v => v.risk_tier === 'Critical' || v.risk_tier === 'High')
    const piiVendors = vendors.filter(v => v.accessPII)
    const reviewsDue30 = vendors.filter(v => {
      const d = daysUntil(v.annual_review_due_date)
      return d !== null && d >= 0 && d <= 30
    })
    const allDD = vendors.flatMap(v => v.dueDiligence)
    const expiredDD = allDD.filter(d => d.status === 'Expired')
    const allIncidents = vendors.flatMap(v => v.incidents).filter(i => i.status === 'open')

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI row */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <KpiCard label="Total Vendors" value={vendors.length} />
          <KpiCard label="Critical / High Risk" value={criticalHigh.length} color={criticalHigh.length > 0 ? '#DC3545' : '#16A34A'} />
          <KpiCard label="PII Access" value={piiVendors.length} color="#F97316" />
          <KpiCard label="Reviews Due (30d)" value={reviewsDue30.length} color={reviewsDue30.length > 0 ? '#F97316' : '#16A34A'} />
          <KpiCard label="Expired DD Docs" value={expiredDD.length} color={expiredDD.length > 0 ? '#DC3545' : '#16A34A'} />
          <KpiCard label="Open Incidents" value={allIncidents.length} color={allIncidents.length > 0 ? '#DC3545' : '#16A34A'} />
        </div>

        {/* Critical vendors spotlight */}
        {criticalHigh.length > 0 && (
          <div style={{ background: '#FFF5F5', border: '1px solid #FECACA', borderLeft: '4px solid #DC3545', borderRadius: 8, padding: 16 }}>
            <div style={{ fontWeight: 700, color: '#DC3545', marginBottom: 12, fontSize: 13 }}>
              Critical / High Risk Vendors ({criticalHigh.length})
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #FECACA' }}>
                  {['Vendor', 'Category', 'PII', 'Next Review', 'DD Complete'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '4px 8px', color: '#6B7280', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {criticalHigh.map(v => {
                  const ddPct = computeDDCompleteness(v.dueDiligence)
                  const days = daysUntil(v.annual_review_due_date)
                  return (
                    <tr key={v.id} style={{ borderBottom: '1px solid #FECACA' }}>
                      <td style={{ padding: '6px 8px', fontWeight: 600 }}>{v.name}</td>
                      <td style={{ padding: '6px 8px', color: '#6B7280' }}>{v.category}</td>
                      <td style={{ padding: '6px 8px' }}>{v.accessPII ? <span style={{ color: '#DC3545', fontWeight: 700 }}>Yes</span> : 'No'}</td>
                      <td style={{ padding: '6px 8px', color: days !== null && days < 30 ? '#DC3545' : '#374151' }}>
                        {v.annual_review_due_date ? fmt(v.annual_review_due_date) : '—'}
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <span style={{ fontWeight: 700, color: ddPct >= 80 ? '#16A34A' : ddPct >= 50 ? '#F97316' : '#DC3545' }}>{ddPct}%</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Two-column: Reviews calendar + DD completeness */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: 16 }}>
            <div style={{ fontWeight: 700, color: '#1B3A5C', marginBottom: 12, fontSize: 13 }}>Upcoming Reviews (90 days)</div>
            {vendors
              .filter(v => { const d = daysUntil(v.annual_review_due_date); return d !== null && d >= 0 && d <= 90 })
              .sort((a, b) => new Date(a.annual_review_due_date!).getTime() - new Date(b.annual_review_due_date!).getTime())
              .map(v => {
                const days = daysUntil(v.annual_review_due_date)!
                const c = days < 15 ? '#DC3545' : days < 30 ? '#F97316' : '#16A34A'
                return (
                  <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #F3F4F6' }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{v.name}</div>
                      <div style={{ fontSize: 11, color: '#9CA3AF' }}>{fmt(v.annual_review_due_date)}</div>
                    </div>
                    <TierBadge tier={v.risk_tier} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: c }}>{days}d</span>
                  </div>
                )
              })}
            {vendors.filter(v => { const d = daysUntil(v.annual_review_due_date); return d !== null && d >= 0 && d <= 90 }).length === 0 && (
              <div style={{ color: '#9CA3AF', fontSize: 12 }}>No reviews due in next 90 days</div>
            )}
          </div>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: 16 }}>
            <div style={{ fontWeight: 700, color: '#1B3A5C', marginBottom: 12, fontSize: 13 }}>Due Diligence Coverage</div>
            {DD_TYPES.map(type => {
              const received = vendors.filter(v => v.dueDiligence.some(d => d.type === type && d.status === 'Received')).length
              const pct = vendors.length > 0 ? Math.round((received / vendors.length) * 100) : 0
              return (
                <div key={type} style={{ marginBottom: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                    <span style={{ color: '#374151' }}>{type}</span>
                    <span style={{ fontWeight: 600, color: pct >= 80 ? '#16A34A' : pct >= 50 ? '#F97316' : '#DC3545' }}>{received}/{vendors.length}</span>
                  </div>
                  <div style={{ height: 4, background: '#F3F4F6', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: pct >= 80 ? '#16A34A' : pct >= 50 ? '#F97316' : '#DC3545', borderRadius: 2 }} />
                  </div>
                </div>
              )
            })}
            {expiredDD.length > 0 && (
              <div style={{ marginTop: 12, color: '#DC3545', fontSize: 11, fontWeight: 600 }}>
                {expiredDD.length} expired documents require renewal
              </div>
            )}
          </div>
        </div>

        {/* Risk Matrix */}
        <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 700, color: '#1B3A5C', marginBottom: 12, fontSize: 13 }}>Vendor Risk Matrix</div>
          <table style={{ borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                <th style={{ padding: '8px 16px', border: '1px solid #E5E7EB' }}></th>
                <th style={{ padding: '8px 16px', border: '1px solid #E5E7EB', color: '#DC3545' }}>PII Access</th>
                <th style={{ padding: '8px 16px', border: '1px solid #E5E7EB', color: '#6B7280' }}>No PII</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: '8px 16px', border: '1px solid #E5E7EB', fontWeight: 600, color: '#DC3545' }}>Critical / High</td>
                <td style={{ padding: '8px 16px', border: '1px solid #E5E7EB', background: '#FFF5F5', textAlign: 'center', fontWeight: 700 }}>
                  {vendors.filter(v => ['Critical', 'High'].includes(v.risk_tier) && v.accessPII).length}
                </td>
                <td style={{ padding: '8px 16px', border: '1px solid #E5E7EB', textAlign: 'center' }}>
                  {vendors.filter(v => ['Critical', 'High'].includes(v.risk_tier) && !v.accessPII).length}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '8px 16px', border: '1px solid #E5E7EB', fontWeight: 600, color: '#16A34A' }}>Moderate / Low</td>
                <td style={{ padding: '8px 16px', border: '1px solid #E5E7EB', textAlign: 'center' }}>
                  {vendors.filter(v => ['Moderate', 'Low'].includes(v.risk_tier) && v.accessPII).length}
                </td>
                <td style={{ padding: '8px 16px', border: '1px solid #E5E7EB', background: '#F0FDF4', textAlign: 'center', fontWeight: 700 }}>
                  {vendors.filter(v => ['Moderate', 'Low'].includes(v.risk_tier) && !v.accessPII).length}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ── TAB 2: Vendor Registry ──────────────────────────────────────────────────

  function renderRegistry() {
    const filtered = vendors.filter(v =>
      (!filterTier || v.risk_tier === filterTier) &&
      (!filterStatus || v.status === filterStatus) &&
      (!filterCategory || v.category === filterCategory) &&
      (!search || v.name.toLowerCase().includes(search.toLowerCase()))
    )

    return (
      <div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search vendors..."
              style={{ width: '100%', paddingLeft: 32, paddingRight: 8, height: 34, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
          </div>
          {[
            { label: 'All Tiers', value: filterTier, set: setFilterTier, opts: RISK_TIERS },
            { label: 'All Statuses', value: filterStatus, set: setFilterStatus, opts: VENDOR_STATUSES },
          ].map(({ label, value, set, opts }) => (
            <select key={label} value={value} onChange={e => set(e.target.value)}
              style={{ height: 34, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, padding: '0 8px' }}>
              <option value="">{label}</option>
              {opts.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          ))}
          <button onClick={() => setShowAddModal(true)} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 14px', borderRadius: 6,
            background: '#035F9E', color: '#fff',
            border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600
          }}>
            <Plus size={14} /> Add Vendor
          </button>
        </div>

        <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Vendor', 'Category', 'Risk Tier', 'Status', 'PII', 'Contract', 'DD %', 'Next Review', ''].map(h => (
                  <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>No vendors found</td></tr>
              ) : filtered.map((v, idx) => {
                const ddPct = computeDDCompleteness(v.dueDiligence)
                const hasContract = v.contracts.length > 0
                const days = daysUntil(v.annual_review_due_date)
                return (
                  <tr key={v.id} onClick={() => { setSelectedVendor(v); setPanelTab('profile') }}
                    style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer', background: idx % 2 === 1 ? '#FAFAFA' : '#fff' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#EFF6FF')}
                    onMouseLeave={e => (e.currentTarget.style.background = idx % 2 === 1 ? '#FAFAFA' : '#fff')}>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>{v.name}</td>
                    <td style={{ padding: '10px 12px', color: '#6B7280' }}>{v.category}</td>
                    <td style={{ padding: '10px 12px' }}><TierBadge tier={v.risk_tier} /></td>
                    <td style={{ padding: '10px 12px' }}><StatusBadge status={v.status} /></td>
                    <td style={{ padding: '10px 12px', color: v.accessPII ? '#DC3545' : '#9CA3AF', fontWeight: v.accessPII ? 700 : 400 }}>
                      {v.accessPII ? 'Yes' : 'No'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {hasContract
                        ? <CheckCircle size={14} color="#16A34A" />
                        : <span style={{ color: '#DC3545', fontSize: 11, fontWeight: 600 }}>None</span>}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontWeight: 700, color: ddPct >= 80 ? '#16A34A' : ddPct >= 50 ? '#F97316' : '#DC3545' }}>{ddPct}%</span>
                    </td>
                    <td style={{ padding: '10px 12px', color: days !== null && days < 30 ? '#DC3545' : '#374151' }}>
                      {v.annual_review_due_date ? `${fmt(v.annual_review_due_date)} (${days}d)` : '—'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <ChevronRight size={14} color="#9CA3AF" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ── TAB 3: Due Diligence ────────────────────────────────────────────────────

  function renderDueDiligence() {
    const filtered = vendors.filter(v =>
      (!filterTier || v.risk_tier === filterTier)
    ).sort((a, b) => {
      const order: Record<string, number> = { Critical: 0, High: 1, Moderate: 2, Low: 3 }
      return (order[a.risk_tier] ?? 4) - (order[b.risk_tier] ?? 4)
    })

    const totalExpired = vendors.flatMap(v => v.dueDiligence).filter(d => d.status === 'Expired').length
    const complete = filtered.filter(v => computeDDCompleteness(v.dueDiligence) === 100).length

    return (
      <div>
        <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '10px 16px', marginBottom: 16, display: 'flex', gap: 24, fontSize: 12 }}>
          <span><strong>{complete}</strong> of <strong>{filtered.length}</strong> vendors have complete due diligence</span>
          {totalExpired > 0 && <span style={{ color: '#DC3545', fontWeight: 600 }}>{totalExpired} expired documents require renewal</span>}
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <select value={filterTier} onChange={e => setFilterTier(e.target.value)}
            style={{ height: 32, border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, padding: '0 8px' }}>
            <option value="">All Tiers</option>
            {RISK_TIERS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ background: '#1B3A5C' }}>
                <th style={{ padding: '10px 12px', textAlign: 'left', color: '#fff', fontWeight: 600, minWidth: 160, position: 'sticky', left: 0, background: '#1B3A5C' }}>Vendor</th>
                <th style={{ padding: '6px', textAlign: 'left', color: '#fff', fontWeight: 600, minWidth: 60 }}>Tier</th>
                {DD_TYPES.map(t => (
                  <th key={t} style={{ padding: '6px 8px', color: '#fff', fontWeight: 500, textAlign: 'center', minWidth: 80, fontSize: 10, writingMode: 'vertical-rl', height: 80 } as React.CSSProperties}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((v, idx) => (
                <tr key={v.id} style={{ background: idx % 2 === 1 ? '#FAFAFA' : '#fff', borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '8px 12px', fontWeight: 600, position: 'sticky', left: 0, background: idx % 2 === 1 ? '#FAFAFA' : '#fff' }}>
                    <div>{v.name}</div>
                    <div style={{ fontSize: 10, color: '#9CA3AF' }}>{v.category}</div>
                  </td>
                  <td style={{ padding: '6px' }}><TierBadge tier={v.risk_tier} /></td>
                  {DD_TYPES.map(type => {
                    const ddItem = v.dueDiligence.find(d => d.type === type)
                    const status = ddItem?.status || 'Missing'
                    const isExpired = ddItem?.expiry_date && new Date(ddItem.expiry_date) < new Date()
                    const effectiveStatus = isExpired ? 'Expired' : status
                    const bg = effectiveStatus === 'Received' ? '#F0FDF4' : effectiveStatus === 'Expired' ? '#FFF5F5' : effectiveStatus === 'Requested' ? '#FFFBEB' : '#F9FAFB'
                    const symbol = effectiveStatus === 'Received' ? '✓' : effectiveStatus === 'Expired' ? '!' : effectiveStatus === 'Requested' ? '~' : '✗'
                    return (
                      <td key={type}
                        title={`${v.name} — ${type}: ${effectiveStatus}${ddItem?.expiry_date ? ` (expires ${fmt(ddItem.expiry_date)})` : ''}`}
                        style={{ textAlign: 'center', padding: '6px', background: bg, cursor: 'pointer' }}
                        onClick={() => { setSelectedVendor(v); setPanelTab('due-diligence') }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: ddStatusColor(effectiveStatus) }}>{symbol}</span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 12, display: 'flex', gap: 16, fontSize: 11, color: '#6B7280' }}>
          <span><span style={{ color: '#16A34A', fontWeight: 700 }}>✓</span> Received</span>
          <span><span style={{ color: '#DC3545', fontWeight: 700 }}>!</span> Expired</span>
          <span><span style={{ color: '#F97316', fontWeight: 700 }}>~</span> Requested</span>
          <span><span style={{ color: '#9CA3AF', fontWeight: 700 }}>✗</span> Missing</span>
        </div>
      </div>
    )
  }

  // ── TAB 4: Contracts ────────────────────────────────────────────────────────

  function renderContracts() {
    const allContracts = vendors.flatMap(v =>
      v.contracts.map(c => ({ ...c, vendorName: v.name, vendorTier: v.risk_tier }))
    )

    const expiring30 = allContracts.filter(c => {
      const d = daysUntil(c.expiration_date)
      return d !== null && d >= 0 && d < 30
    })

    function contractStatus(c: VendorContract) {
      const d = daysUntil(c.expiration_date)
      if (d === null) return { label: 'Active', color: '#16A34A' }
      if (d < 0) return { label: 'Expired', color: '#DC3545' }
      if (d < 30) return { label: 'Critical', color: '#DC3545' }
      if (d < 90) return { label: 'Expiring Soon', color: '#F97316' }
      return { label: 'Active', color: '#16A34A' }
    }

    const PROVISIONS = [
      { key: 'glba_clause', label: 'GLBA' },
      { key: 'right_to_audit', label: 'Audit' },
      { key: 'data_destruction', label: 'Destroy' },
      { key: 'breach_notification', label: 'Breach' },
      { key: 'termination_rights', label: 'Term.' },
      { key: 'cfpb_service_provider', label: 'CFPB' },
    ]

    return (
      <div>
        {expiring30.length > 0 && (
          <div style={{ background: '#FFF5F5', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
            <AlertTriangle size={14} color="#DC3545" />
            <strong style={{ color: '#DC3545' }}>{expiring30.length} contract{expiring30.length > 1 ? 's' : ''} expiring within 30 days</strong>
            <span style={{ color: '#6B7280' }}>— {expiring30.map(c => (c as any).vendorName).join(', ')}</span>
          </div>
        )}

        <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Vendor', 'Type', 'Effective', 'Expires', 'Auto-Renew', 'Value', 'Provisions', 'Status', 'File'].map(h => (
                  <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allContracts.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>No contracts on file</td></tr>
              ) : allContracts.map((c, idx) => {
                const st = contractStatus(c)
                const prov = c.compliance_provisions
                return (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F3F4F6', background: idx % 2 === 1 ? '#FAFAFA' : '#fff' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 600 }}>
                      <div>{(c as any).vendorName}</div>
                      <TierBadge tier={(c as any).vendorTier} />
                    </td>
                    <td style={{ padding: '8px 12px', color: '#6B7280' }}>{c.contract_type || 'MSA'}</td>
                    <td style={{ padding: '8px 12px' }}>{fmt(c.effective_date)}</td>
                    <td style={{ padding: '8px 12px', color: st.color, fontWeight: 600 }}>{fmt(c.expiration_date)}</td>
                    <td style={{ padding: '8px 12px', color: c.auto_renew ? '#16A34A' : '#9CA3AF' }}>{c.auto_renew ? 'Yes' : 'No'}</td>
                    <td style={{ padding: '8px 12px' }}>{c.value ? `$${c.value.toLocaleString()}` : '—'}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                        {PROVISIONS.map(p => (
                          <span key={p.key} style={{
                            fontSize: 9, padding: '1px 5px', borderRadius: 3, fontWeight: 600,
                            background: prov && (prov as any)[p.key] ? '#D1FAE5' : '#F3F4F6',
                            color: prov && (prov as any)[p.key] ? '#065F46' : '#9CA3AF'
                          }}>{p.label}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 700, background: st.color + '22', color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      {c.file_url
                        ? <a href={c.file_url} target="_blank" rel="noreferrer" style={{ color: '#035F9E' }}><ExternalLink size={12} /></a>
                        : <span style={{ color: '#9CA3AF' }}>—</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ── TAB 5: Incidents & Monitoring ───────────────────────────────────────────

  function renderIncidents() {
    const allIncidents = vendors.flatMap(v =>
      v.incidents.map(i => ({ ...i, vendorName: v.name, vendorTier: v.risk_tier }))
    )
    const openIncidents = allIncidents.filter(i => i.status === 'open')
    const consumerImpact = openIncidents.filter(i => i.consumer_impact)

    const allEvents = [
      ...vendors.flatMap(v => v.monitoringItems.map(m => ({
        date: m.date, vendorName: v.name, type: m.type,
        summary: m.summary, riskImpact: m.risk_impact, status: m.status,
        kind: 'monitoring' as const
      }))),
      ...allIncidents.map(i => ({
        date: i.date_reported, vendorName: (i as any).vendorName,
        type: i.incident_type, summary: i.description,
        riskImpact: i.severity, status: i.status,
        kind: 'incident' as const
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    function sevColor(s: string) {
      if (s === 'Critical') return '#DC3545'
      if (s === 'High') return '#F97316'
      if (s === 'Medium') return '#035F9E'
      return '#16A34A'
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {openIncidents.length > 0 && (
          <div>
            <div style={{ background: '#FFF5F5', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 16px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <AlertTriangle size={14} color="#DC3545" />
              <strong style={{ color: '#DC3545' }}>{openIncidents.length} open incident{openIncidents.length > 1 ? 's' : ''}</strong>
              {consumerImpact.length > 0 && <span style={{ color: '#6B7280' }}>— {consumerImpact.length} with consumer impact</span>}
            </div>
            <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                    {['Vendor', 'Type', 'Severity', 'Reported', 'Consumer Impact', 'Affected', 'Regulator Notified', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {openIncidents.map((i, idx) => (
                    <tr key={i.id} style={{ borderBottom: '1px solid #F3F4F6', background: idx % 2 === 1 ? '#FAFAFA' : '#fff' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{(i as any).vendorName}</td>
                      <td style={{ padding: '8px 12px' }}>{i.incident_type}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 700, background: sevColor(i.severity) + '22', color: sevColor(i.severity) }}>{i.severity}</span>
                      </td>
                      <td style={{ padding: '8px 12px' }}>{fmt(i.date_reported)}</td>
                      <td style={{ padding: '8px 12px', color: i.consumer_impact ? '#DC3545' : '#9CA3AF', fontWeight: i.consumer_impact ? 700 : 400 }}>{i.consumer_impact ? 'Yes' : 'No'}</td>
                      <td style={{ padding: '8px 12px' }}>{i.consumers_affected_count ?? '—'}</td>
                      <td style={{ padding: '8px 12px', color: i.notified_regulators ? '#16A34A' : '#9CA3AF' }}>{i.notified_regulators ? 'Yes' : 'No'}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 600, background: i.status === 'open' ? '#FFF5F5' : '#F0FDF4', color: i.status === 'open' ? '#DC3545' : '#16A34A' }}>{i.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div>
          <div style={{ fontWeight: 700, color: '#1B3A5C', fontSize: 13, marginBottom: 12 }}>Activity Timeline</div>
          {allEvents.length === 0 ? (
            <div style={{ color: '#9CA3AF', fontSize: 12, textAlign: 'center', padding: 32 }}>No monitoring events or incidents recorded</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {allEvents.slice(0, 50).map((e, idx) => (
                <div key={idx} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '10px 14px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: e.kind === 'incident' ? '#DC3545' : '#2E75B6', marginTop: 4, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 }}>
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{e.vendorName}</span>
                      <span style={{ fontSize: 10, color: '#9CA3AF' }}>{e.type}</span>
                      {e.kind === 'incident' && <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3, background: '#FFF5F5', color: '#DC3545', fontWeight: 700 }}>INCIDENT</span>}
                      <span style={{ fontSize: 10, color: '#9CA3AF', marginLeft: 'auto' }}>{fmt(e.date)}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#374151' }}>{e.summary}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── Slide-Out Panel ─────────────────────────────────────────────────────────

  function renderPanel() {
    if (!selectedVendor) return null
    const v = selectedVendor
    const panelTabs = ['profile', 'due-diligence', 'contracts', 'monitoring', 'incidents']

    return (
      <>
        <div onClick={() => setSelectedVendor(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 1000 }} />
        <div style={{ position: 'fixed', right: 0, top: 0, bottom: 0, width: 480, background: '#fff', zIndex: 1001, overflowY: 'auto', boxShadow: '-4px 0 24px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E5E7EB', background: '#1B3A5C', color: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{v.name}</div>
                <div style={{ fontSize: 12, color: '#93C5FD', marginTop: 2 }}>{v.category}</div>
              </div>
              <button onClick={() => setSelectedVendor(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <TierBadge tier={v.risk_tier} />
              <StatusBadge status={v.status} />
              {v.accessPII && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12, background: '#DC3545', color: '#fff', fontWeight: 700 }}>PII</span>}
            </div>
          </div>

          <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', padding: '0 20px' }}>
            {panelTabs.map(t => (
              <button key={t} onClick={() => setPanelTab(t)} style={{
                padding: '10px 12px', fontSize: 11, fontWeight: 600,
                border: 'none', background: 'none', cursor: 'pointer',
                color: panelTab === t ? '#035F9E' : '#6B7280',
                borderBottom: panelTab === t ? '2px solid #035F9E' : '2px solid transparent',
                textTransform: 'capitalize'
              }}>{t.replace('-', ' ')}</button>
            ))}
          </div>

          <div style={{ padding: 20, flex: 1 }}>
            {panelTab === 'profile' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                {([
                  ['Website', v.website],
                  ['Primary Contact', v.primary_contact_name],
                  ['Email', v.primary_contact_email],
                  ['Phone', v.primary_contact_phone],
                  ['Address', v.address],
                  ['EIN / FEIN', v.ein_fein],
                  ['Business Type', v.business_type],
                  ['Date Onboarded', fmt(v.date_onboarded)],
                  ['Sub-Processors', v.sub_processors],
                  ['Regulatory Licenses', v.regulatory_licenses],
                  ['Annual Review Due', fmt(v.annual_review_due_date)],
                  ['Last Review Completed', fmt(v.annual_review_completed_date)],
                  ['Inherent Risk Score', v.inherent_risk_score ? `${v.inherent_risk_score}/10` : null],
                  ['Residual Risk Score', v.residual_risk_score ? `${v.residual_risk_score}/10` : null],
                  ['Risk Rationale', v.risk_score_rationale],
                ] as [string, string | null][]).map(([label, val]) => val ? (
                  <div key={label} style={{ display: 'flex', gap: 8 }}>
                    <span style={{ color: '#6B7280', minWidth: 140, flexShrink: 0 }}>{label}:</span>
                    <span style={{ fontWeight: 500 }}>{val}</span>
                  </div>
                ) : null)}
                {v.data_types_shared.length > 0 && (
                  <div>
                    <div style={{ color: '#6B7280', marginBottom: 4 }}>Data Types Shared:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {v.data_types_shared.map(d => (
                        <span key={d} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: '#FFF5F5', color: '#DC3545', fontWeight: 600 }}>{d}</span>
                      ))}
                    </div>
                  </div>
                )}
                {v.notes && <div style={{ background: '#F9FAFB', borderRadius: 6, padding: 10, color: '#374151' }}>{v.notes}</div>}
              </div>
            )}

            {panelTab === 'due-diligence' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {DD_TYPES.map(type => {
                  const item = v.dueDiligence.find(d => d.type === type)
                  const isExpired = item?.expiry_date && new Date(item.expiry_date) < new Date()
                  const effectiveStatus = isExpired ? 'Expired' : (item?.status || 'Missing')
                  return (
                    <div key={type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', border: '1px solid #E5E7EB', borderRadius: 6, background: effectiveStatus === 'Received' ? '#F0FDF4' : effectiveStatus === 'Expired' ? '#FFF5F5' : '#fff' }}>
                      <span style={{ fontSize: 12, fontWeight: 500 }}>{type}</span>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {item?.expiry_date && <span style={{ fontSize: 10, color: '#9CA3AF' }}>exp. {fmt(item.expiry_date)}</span>}
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, fontWeight: 700, background: ddStatusColor(effectiveStatus) + '22', color: ddStatusColor(effectiveStatus) }}>{effectiveStatus}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {panelTab === 'contracts' && (
              <div>
                {v.contracts.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#9CA3AF', padding: 32, fontSize: 12 }}>No contracts on file</div>
                ) : v.contracts.map(c => (
                  <div key={c.id} style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 12, marginBottom: 8, fontSize: 12 }}>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>{c.contract_type || 'Contract'}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, color: '#6B7280' }}>
                      <span>Effective: {fmt(c.effective_date)}</span>
                      <span>Expires: {fmt(c.expiration_date)}</span>
                      <span>Value: {c.value ? `$${c.value.toLocaleString()}` : '—'}</span>
                      <span>Auto-renew: {c.auto_renew ? 'Yes' : 'No'}</span>
                    </div>
                    {c.compliance_provisions && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ fontSize: 10, color: '#9CA3AF', marginBottom: 4 }}>Compliance Provisions:</div>
                        <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                          {([
                            { key: 'glba_clause', label: 'GLBA' },
                            { key: 'right_to_audit', label: 'Audit' },
                            { key: 'data_destruction', label: 'Destroy' },
                            { key: 'breach_notification', label: 'Breach' },
                            { key: 'termination_rights', label: 'Term.' },
                            { key: 'cfpb_service_provider', label: 'CFPB' },
                          ] as { key: string; label: string }[]).map(p => (
                            <span key={p.key} style={{
                              fontSize: 9, padding: '1px 5px', borderRadius: 3, fontWeight: 600,
                              background: (c.compliance_provisions as any)[p.key] ? '#D1FAE5' : '#F3F4F6',
                              color: (c.compliance_provisions as any)[p.key] ? '#065F46' : '#9CA3AF'
                            }}>{p.label}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {c.file_url && <a href={c.file_url} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: '#035F9E', marginTop: 4, display: 'inline-block' }}>View Contract</a>}
                  </div>
                ))}
              </div>
            )}

            {panelTab === 'monitoring' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {v.monitoringItems.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#9CA3AF', padding: 32, fontSize: 12 }}>No monitoring events</div>
                ) : v.monitoringItems.map(m => (
                  <div key={m.id} style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 10, fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{m.type}</span>
                      <span style={{ color: '#9CA3AF', fontSize: 10 }}>{fmt(m.date)}</span>
                    </div>
                    <div style={{ color: '#374151' }}>{m.summary}</div>
                    <div style={{ marginTop: 4, color: '#6B7280', fontSize: 10 }}>Impact: {m.risk_impact} | Status: {m.status}</div>
                  </div>
                ))}
              </div>
            )}

            {panelTab === 'incidents' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {v.incidents.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#9CA3AF', padding: 32, fontSize: 12 }}>No incidents reported</div>
                ) : v.incidents.map(i => (
                  <div key={i.id} style={{ border: `1px solid ${i.consumer_impact ? '#FECACA' : '#E5E7EB'}`, borderRadius: 8, padding: 10, fontSize: 12, background: i.consumer_impact ? '#FFF5F5' : '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{i.incident_type}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4, background: (i.severity === 'Critical' || i.severity === 'High') ? '#FFF5F5' : '#FFFBEB', color: (i.severity === 'Critical' || i.severity === 'High') ? '#DC3545' : '#D97706' }}>{i.severity}</span>
                    </div>
                    <div style={{ color: '#374151', marginBottom: 4 }}>{i.description}</div>
                    {i.consumer_impact && <div style={{ color: '#DC3545', fontSize: 10, fontWeight: 600 }}>Consumer Impact: {i.consumers_affected_count ?? 'Unknown'} affected</div>}
                    {i.root_cause && <div style={{ color: '#6B7280', fontSize: 10, marginTop: 4 }}>Root cause: {i.root_cause}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </>
    )
  }

  // ── Add Vendor Modal (3-step wizard) ────────────────────────────────────────

  function renderAddModal() {
    const inputStyle: React.CSSProperties = {
      width: '100%', height: 34, border: '1px solid #D1D5DB', borderRadius: 6,
      fontSize: 12, padding: '0 8px', boxSizing: 'border-box'
    }
    const labelStyle: React.CSSProperties = {
      fontSize: 11, fontWeight: 600, color: '#374151', marginBottom: 4, display: 'block'
    }
    const fieldWrap: React.CSSProperties = { display: 'flex', flexDirection: 'column', marginBottom: 12 }

    const handleSubmit = async () => {
      const res = await fetch(`/api/clients/${clientId}/vendors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm)
      })
      if (res.ok) { await fetchVendors(); setShowAddModal(false); setAddForm({}); setAddStep(1) }
    }

    return (
      <>
        <div onClick={() => { setShowAddModal(false); setAddStep(1); setAddForm({}) }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 2000 }} />
        <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 560, maxHeight: '88vh', background: '#fff', borderRadius: 12, zIndex: 2001, overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
          {/* Modal header */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1B3A5C', borderRadius: '12px 12px 0 0' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#fff' }}>Add Vendor</div>
              <div style={{ fontSize: 11, color: '#93C5FD', marginTop: 2 }}>Step {addStep} of 3</div>
            </div>
            <button onClick={() => { setShowAddModal(false); setAddStep(1); setAddForm({}) }} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>

          {/* Step indicator */}
          <div style={{ display: 'flex', padding: '12px 20px', gap: 8, borderBottom: '1px solid #F3F4F6' }}>
            {['Basic Info', 'Risk & Data', 'Finalize'].map((s, i) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, background: addStep > i + 1 ? '#16A34A' : addStep === i + 1 ? '#1B3A5C' : '#E5E7EB', color: addStep >= i + 1 ? '#fff' : '#9CA3AF' }}>{i + 1}</div>
                <span style={{ fontSize: 11, fontWeight: 600, color: addStep === i + 1 ? '#1B3A5C' : '#9CA3AF' }}>{s}</span>
                {i < 2 && <div style={{ width: 24, height: 1, background: '#E5E7EB', margin: '0 4px' }} />}
              </div>
            ))}
          </div>

          <div style={{ padding: 20 }}>
            {/* STEP 1 */}
            {addStep === 1 && (
              <div>
                <div style={fieldWrap}>
                  <label style={labelStyle}>Vendor Name *</label>
                  <input style={inputStyle} value={addForm.name || ''} onChange={e => setAddForm({ ...addForm, name: e.target.value })} placeholder="e.g. Experian" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Category *</label>
                    <select style={{ ...inputStyle, padding: '0 8px' }} value={addForm.category || ''} onChange={e => setAddForm({ ...addForm, category: e.target.value })}>
                      <option value="">Select...</option>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Risk Tier *</label>
                    <select style={{ ...inputStyle, padding: '0 8px' }} value={addForm.risk_tier || ''} onChange={e => setAddForm({ ...addForm, risk_tier: e.target.value })}>
                      <option value="">Select...</option>
                      {RISK_TIERS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Status</label>
                    <select style={{ ...inputStyle, padding: '0 8px' }} value={addForm.status || 'Active'} onChange={e => setAddForm({ ...addForm, status: e.target.value })}>
                      {VENDOR_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Website</label>
                    <input style={inputStyle} value={addForm.website || ''} onChange={e => setAddForm({ ...addForm, website: e.target.value })} placeholder="https://" />
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Primary Contact Name</label>
                    <input style={inputStyle} value={addForm.primary_contact_name || ''} onChange={e => setAddForm({ ...addForm, primary_contact_name: e.target.value })} />
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Contact Email</label>
                    <input style={inputStyle} type="email" value={addForm.primary_contact_email || ''} onChange={e => setAddForm({ ...addForm, primary_contact_email: e.target.value })} />
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Contact Phone</label>
                    <input style={inputStyle} value={addForm.primary_contact_phone || ''} onChange={e => setAddForm({ ...addForm, primary_contact_phone: e.target.value })} />
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>EIN / FEIN</label>
                    <input style={inputStyle} value={addForm.ein_fein || ''} onChange={e => setAddForm({ ...addForm, ein_fein: e.target.value })} />
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Business Type</label>
                    <input style={inputStyle} value={addForm.business_type || ''} onChange={e => setAddForm({ ...addForm, business_type: e.target.value })} placeholder="LLC, Corp, etc." />
                  </div>
                </div>
                <div style={fieldWrap}>
                  <label style={labelStyle}>Address</label>
                  <input style={inputStyle} value={addForm.address || ''} onChange={e => setAddForm({ ...addForm, address: e.target.value })} />
                </div>
                <div style={fieldWrap}>
                  <label style={labelStyle}>Description</label>
                  <textarea style={{ ...inputStyle, height: 64, paddingTop: 6, resize: 'vertical' } as React.CSSProperties} value={addForm.description || ''} onChange={e => setAddForm({ ...addForm, description: e.target.value })} />
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {addStep === 2 && (
              <div>
                <div style={{ ...fieldWrap, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" id="pii" checked={!!addForm.accessPII} onChange={e => setAddForm({ ...addForm, accessPII: e.target.checked })} />
                  <label htmlFor="pii" style={{ fontSize: 12, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>Vendor has access to PII / consumer data</label>
                </div>

                <div style={fieldWrap}>
                  <label style={labelStyle}>Data Types Shared</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {DATA_TYPES.map(dt => {
                      const selected = (addForm.data_types_shared || []).includes(dt)
                      return (
                        <button key={dt} type="button" onClick={() => {
                          const current: string[] = addForm.data_types_shared || []
                          setAddForm({ ...addForm, data_types_shared: selected ? current.filter(x => x !== dt) : [...current, dt] })
                        }} style={{ fontSize: 10, padding: '3px 8px', borderRadius: 4, border: `1px solid ${selected ? '#035F9E' : '#D1D5DB'}`, background: selected ? '#EFF6FF' : '#fff', color: selected ? '#035F9E' : '#6B7280', cursor: 'pointer', fontWeight: selected ? 700 : 400 }}>{dt}</button>
                      )
                    })}
                  </div>
                </div>

                <div style={fieldWrap}>
                  <label style={labelStyle}>Sub-Processors</label>
                  <input style={inputStyle} value={addForm.sub_processors || ''} onChange={e => setAddForm({ ...addForm, sub_processors: e.target.value })} placeholder="List any sub-processors" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Inherent Risk Score (1–10)</label>
                    <input style={inputStyle} type="number" min={1} max={10} value={addForm.inherent_risk_score || ''} onChange={e => setAddForm({ ...addForm, inherent_risk_score: Number(e.target.value) })} />
                  </div>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>Annual Review Due Date</label>
                    <input style={inputStyle} type="date" value={addForm.annual_review_due_date || ''} onChange={e => setAddForm({ ...addForm, annual_review_due_date: e.target.value })} />
                  </div>
                </div>

                <div style={fieldWrap}>
                  <label style={labelStyle}>Risk Score Rationale</label>
                  <textarea style={{ ...inputStyle, height: 72, paddingTop: 6, resize: 'vertical' } as React.CSSProperties} value={addForm.risk_score_rationale || ''} onChange={e => setAddForm({ ...addForm, risk_score_rationale: e.target.value })} placeholder="Explain the risk assessment..." />
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {addStep === 3 && (
              <div>
                <div style={fieldWrap}>
                  <label style={labelStyle}>Date Onboarded</label>
                  <input style={inputStyle} type="date" value={addForm.date_onboarded || ''} onChange={e => setAddForm({ ...addForm, date_onboarded: e.target.value })} />
                </div>
                <div style={fieldWrap}>
                  <label style={labelStyle}>Notes</label>
                  <textarea style={{ ...inputStyle, height: 100, paddingTop: 6, resize: 'vertical' } as React.CSSProperties} value={addForm.notes || ''} onChange={e => setAddForm({ ...addForm, notes: e.target.value })} placeholder="Any additional notes..." />
                </div>

                {/* Summary */}
                <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: 12, fontSize: 11, marginTop: 8 }}>
                  <div style={{ fontWeight: 700, marginBottom: 8, color: '#374151' }}>Review Summary</div>
                  {[
                    ['Name', addForm.name],
                    ['Category', addForm.category],
                    ['Risk Tier', addForm.risk_tier],
                    ['Status', addForm.status],
                    ['PII Access', addForm.accessPII ? 'Yes' : 'No'],
                    ['Annual Review Due', addForm.annual_review_due_date ? fmt(addForm.annual_review_due_date) : '—'],
                  ].map(([l, v]) => (
                    <div key={l as string} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                      <span style={{ color: '#6B7280', minWidth: 140 }}>{l}:</span>
                      <span style={{ fontWeight: 600 }}>{v || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20, paddingTop: 16, borderTop: '1px solid #F3F4F6' }}>
              {addStep > 1 ? (
                <button onClick={() => setAddStep(addStep - 1)} style={{ padding: '7px 16px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Back</button>
              ) : (
                <button onClick={() => { setShowAddModal(false); setAddStep(1); setAddForm({}) }} style={{ padding: '7px 16px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 12 }}>Cancel</button>
              )}
              {addStep < 3 ? (
                <button onClick={() => setAddStep(addStep + 1)} style={{ padding: '7px 16px', borderRadius: 6, background: '#035F9E', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Next</button>
              ) : (
                <button onClick={handleSubmit} style={{ padding: '7px 20px', borderRadius: 6, background: '#16A34A', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>Save Vendor</button>
              )}
            </div>
          </div>
        </div>
      </>
    )
  }

  // ── Main render ─────────────────────────────────────────────────────────────

  type VendorTabId = 'dashboard' | 'registry' | 'due-diligence' | 'contracts' | 'incidents'
  const SUB_TABS: ReadonlyArray<ClientSubTab<VendorTabId>> = [
    { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard as any },
    { key: 'registry', label: 'Vendor Registry', Icon: Building as any },
    { key: 'due-diligence', label: 'Due Diligence', Icon: Shield as any },
    { key: 'contracts', label: 'Contracts', Icon: FileText as any },
    { key: 'incidents', label: 'Incidents & Monitoring', Icon: AlertCircle as any },
  ]

  return (
    <div className="w-full" style={{ fontFamily: 'Inter, system-ui, sans-serif', color: '#1B3A5C' }}>
      <ClientTabHeader<VendorTabId>
        title="Vendor Management"
        subtitle="Third-party oversight and due diligence"
        subTabs={SUB_TABS}
        activeSubTabKey={activeTab as VendorTabId}
        onSubTabChange={(k) => setActiveTab(k)}
      />
      <div style={{ padding: 24 }}>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#9CA3AF' }}>Loading vendors...</div>
      ) : (
        <>
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'registry' && renderRegistry()}
          {activeTab === 'due-diligence' && renderDueDiligence()}
          {activeTab === 'contracts' && renderContracts()}
          {activeTab === 'incidents' && renderIncidents()}
        </>
      )}

      {selectedVendor && renderPanel()}
      {showAddModal && renderAddModal()}
      </div>
    </div>
  )
}
