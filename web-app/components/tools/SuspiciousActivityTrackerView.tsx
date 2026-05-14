'use client'

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  AlertTriangle, CheckCircle2, Clock, FileText, Upload,
  ChevronRight, ChevronDown, X, Plus, Filter, Download,
  RefreshCw, Flag, Shield, MapPin,
} from 'lucide-react'
// mapbox-gl loaded dynamically inside GeographyTab to avoid SSR issues
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import SuspiciousActivityDetailView from './SuspiciousActivityDetailView'
import ClientTabHeader, { ClientSubTab, clientPrimaryButtonStyle, clientSecondaryButtonStyle } from '@/components/client/ClientTabHeader'

// ─── Reference Data ────────────────────────────────────────────────────────────
const SAR_CATEGORIES = [
  'Mortgage Fraud','Identity Theft','Elder Financial Exploitation',
  'Straw Buyer','Income Misrepresentation','Wire Fraud / BEC',
  'Appraisal Fraud','Undisclosed Liabilities','Occupancy Misrepresentation',
  'Employment Misrepresentation','Asset Misrepresentation',
  'Structuring / Smurfing','Loan Stacking','Property Flipping Scheme','Other',
]

const RED_FLAGS = [
  'Inconsistent income documentation','Multiple SSNs or aliases',
  'Unusual cash deposits before closing','Rapid property flipping',
  'Inflated appraisal value','Undisclosed debts or liabilities',
  "Non-arm's length transaction",'Occupancy misrepresentation indicators',
  'Fraudulent employer verification','Power of attorney abuse',
  'Straw buyer indicators','Suspicious wire activity',
  'Elder/vulnerable person indicators','Repeat subject across multiple loans',
  'Third-party identity concerns',
]

const DETECTION_SOURCES = [
  'Loan Officer','Underwriting','Quality Control','Post-Close Review',
  'Tip / External','AML Monitoring','Management Review',
]

const CHANNELS = [
  'Retail - Branch','Retail - LO Direct','Broker / TPO',
  'Wholesale','Correspondent',
]

const RISK_RATINGS = ['Low','Medium','High','Critical']

const BOARD_PERIODS = [
  'Q1 2025','Q2 2025','Q3 2025','Q4 2025',
  'Q1 2026','Q2 2026','Q3 2026','Q4 2026',
]

const US_STATES = [
  {code:'AL',name:'Alabama'},{code:'AK',name:'Alaska'},{code:'AZ',name:'Arizona'},
  {code:'AR',name:'Arkansas'},{code:'CA',name:'California'},{code:'CO',name:'Colorado'},
  {code:'CT',name:'Connecticut'},{code:'DE',name:'Delaware'},{code:'DC',name:'District of Columbia'},
  {code:'FL',name:'Florida'},{code:'GA',name:'Georgia'},{code:'HI',name:'Hawaii'},
  {code:'ID',name:'Idaho'},{code:'IL',name:'Illinois'},{code:'IN',name:'Indiana'},
  {code:'IA',name:'Iowa'},{code:'KS',name:'Kansas'},{code:'KY',name:'Kentucky'},
  {code:'LA',name:'Louisiana'},{code:'ME',name:'Maine'},{code:'MD',name:'Maryland'},
  {code:'MA',name:'Massachusetts'},{code:'MI',name:'Michigan'},{code:'MN',name:'Minnesota'},
  {code:'MS',name:'Mississippi'},{code:'MO',name:'Missouri'},{code:'MT',name:'Montana'},
  {code:'NE',name:'Nebraska'},{code:'NV',name:'Nevada'},{code:'NH',name:'New Hampshire'},
  {code:'NJ',name:'New Jersey'},{code:'NM',name:'New Mexico'},{code:'NY',name:'New York'},
  {code:'NC',name:'North Carolina'},{code:'ND',name:'North Dakota'},{code:'OH',name:'Ohio'},
  {code:'OK',name:'Oklahoma'},{code:'OR',name:'Oregon'},{code:'PA',name:'Pennsylvania'},
  {code:'RI',name:'Rhode Island'},{code:'SC',name:'South Carolina'},{code:'SD',name:'South Dakota'},
  {code:'TN',name:'Tennessee'},{code:'TX',name:'Texas'},{code:'UT',name:'Utah'},
  {code:'VT',name:'Vermont'},{code:'VA',name:'Virginia'},{code:'WA',name:'Washington'},
  {code:'WV',name:'West Virginia'},{code:'WI',name:'Wisconsin'},{code:'WY',name:'Wyoming'},
]

const DOC_TYPES = [
  'Loan File','Bank Statement','Tax Return','Title Report',
  'Wire Confirmation','Fraud Alert','Correspondence','FinCEN Acknowledgment','Other',
]

// ─── Types ─────────────────────────────────────────────────────────────────────
interface SAR {
  id: string
  client_id: string
  loan_number: string | null
  date_of_suspicious_activity: string
  detection_date: string | null
  suspect_names: string | null
  broker_lo_name: string | null
  property_state: string | null
  type_of_activity: string[]
  sar_category: string | null
  red_flags: string[] | null
  channel: string | null
  detection_source: string | null
  risk_rating: string | null
  amount_involved: number | null
  narrative_summary: string
  sar_filed: boolean
  sar_required: boolean | null
  sar_status: string
  sar_decision: string | null
  date_sar_filed: string | null
  sar_id_number: string | null
  sar_filing_confirmation_number: string | null
  fincen_bsa_id: string | null
  sar_deadline: string
  investigator_id: string | null
  investigation_status: string | null
  no_filing_rationale: string | null
  co_review_date: string | null
  second_level_review: boolean
  second_level_review_date: string | null
  delay_justification: string | null
  narrative_quality_check: boolean
  five_ws_confirmed: boolean
  confidentiality_acknowledged: boolean
  management_notified: boolean
  management_notified_date: string | null
  board_reporting_period: string | null
  repeat_actor_flag: boolean
  is_continuing_activity: boolean
  parent_sar_id: string | null
  three14a_tie_in: boolean
  suspect_address: string | null
  suspect_lat: number | null
  suspect_lng: number | null
  created_at: string
  updated_at: string
  daysToDeadline?: number
  timelinessStatus?: 'on_track' | 'warning' | 'critical' | 'overdue' | 'filed' | 'no_sar'
}

interface SuspiciousActivityDocument {
  id: string
  file_name: string
  file_url: string
  document_type: string | null
  uploaded_at: string
  signedUrl?: string
}

// ─── Timeliness ────────────────────────────────────────────────────────────────
function computeTimeliness(sar: SAR): { daysToDeadline: number; status: SAR['timelinessStatus'] } {
  if (sar.sar_filed || sar.sar_status === 'SAR_FILED') return { daysToDeadline: 0, status: 'filed' }
  if (sar.sar_required === false) return { daysToDeadline: 0, status: 'no_sar' }
  const deadline = new Date(sar.sar_deadline)
  const today = new Date()
  const days = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  const status = days < 0 ? 'overdue' : days <= 7 ? 'critical' : days <= 14 ? 'warning' : 'on_track'
  return { daysToDeadline: days, status }
}

// ─── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  navy: '#1B3A5C',
  blue: '#035F9E',
  teal: '#4BACC6',
  green: '#28A745',
  amber: '#F5A623',
  red: '#DC3545',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray400: '#9CA3AF',
  gray600: '#4B5563',
  gray700: '#374151',
  gray900: '#111827',
  white: '#FFFFFF',
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: `1px solid ${C.gray200}`,
  borderRadius: 6, fontSize: 13, color: C.gray900, background: C.white,
  boxSizing: 'border-box',
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 12, fontWeight: 600, color: C.gray600,
  marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em',
}

const btnPrimary: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px',
  background: C.blue, color: C.white, border: 'none', borderRadius: 6,
  fontSize: 13, fontWeight: 600, cursor: 'pointer',
}

const btnSecondary: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px',
  background: C.white, color: C.gray700, border: `1px solid ${C.gray200}`,
  borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
}

const card: React.CSSProperties = {
  background: C.white, border: `1px solid ${C.gray200}`, borderRadius: 8, padding: 16,
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function formatDate(d: string | null): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
}

function formatCurrency(n: number | null): string {
  if (n === null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase()
}

function daysOpen(sar: SAR): number {
  const start = new Date(sar.detection_date || sar.date_of_suspicious_activity)
  return Math.ceil((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24))
}

// ─── Timeliness Badge ──────────────────────────────────────────────────────────
function TimelinessBadge({ sar }: { sar: SAR }) {
  const { daysToDeadline, status } = computeTimeliness(sar)
  const cfg: Record<string, { label: string; bg: string; color: string; bold?: boolean }> = {
    filed:    { label: 'Filed',             bg: '#D1FAE5', color: C.green },
    no_sar:   { label: 'No SAR',            bg: C.gray100, color: C.gray400 },
    on_track: { label: `On Track (${daysToDeadline}d)`, bg: '#D1FAE5', color: C.green },
    warning:  { label: `Due in ${daysToDeadline}d`,     bg: '#FEF3C7', color: C.amber },
    critical: { label: `CRITICAL ${daysToDeadline}d`,   bg: '#FEE2E2', color: C.red },
    overdue:  { label: `OVERDUE ${Math.abs(daysToDeadline)}d`, bg: C.red, color: C.white, bold: true },
  }
  const s = cfg[status || 'on_track'] ?? { label: status ?? '', bg: C.gray100, color: C.gray400 }
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: s.bold ? 700 : 500,
      background: s.bg, color: s.color, whiteSpace: 'nowrap',
    }}>{s.label}</span>
  )
}

// ─── Risk Badge ────────────────────────────────────────────────────────────────
function RiskBadge({ rating }: { rating: string | null }) {
  if (!rating) return <span style={{ color: C.gray400, fontSize: 12 }}>—</span>
  const cfg: Record<string, { bg: string; color: string }> = {
    Low:      { bg: '#D1FAE5', color: C.green },
    Medium:   { bg: '#FEF3C7', color: C.amber },
    High:     { bg: '#FEE2E2', color: C.red },
    Critical: { bg: C.red,     color: C.white },
  }
  const s = cfg[rating] || { bg: C.gray100, color: C.gray600 }
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: rating === 'Critical' ? 700 : 500,
      background: s.bg, color: s.color,
    }}>{rating}</span>
  )
}

// ─── Section: Dashboard ────────────────────────────────────────────────────────
function DashboardTab({ sars }: { sars: SAR[] }) {
  const total = sars.length
  const sarsFiled = sars.filter(s => s.sar_filed)
  const avgDays = sarsFiled.length > 0
    ? Math.round(sarsFiled.reduce((acc, s) => {
        if (!s.date_sar_filed) return acc
        const start = new Date(s.detection_date || s.date_of_suspicious_activity)
        const filed = new Date(s.date_sar_filed)
        return acc + Math.ceil((filed.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
      }, 0) / sarsFiled.filter(s => s.date_sar_filed).length)
    : 0

  const openInvestigations = sars.filter(s => s.investigation_status && !s.sar_filed && s.sar_required !== false).length
  const overdueList = sars.filter(s => {
    const { status } = computeTimeliness(s)
    return status === 'overdue'
  })
  const criticalList = sars.filter(s => {
    const { status } = computeTimeliness(s)
    return status === 'critical'
  })
  const repeatActors = sars.filter(s => s.repeat_actor_flag).length

  const underInvestigation = sars.filter(s => s.investigation_status && s.investigation_status !== 'Closed').length
  const pendingFiling = sars.filter(s => !s.sar_filed && s.sar_required === true).length
  const closedNoSar = sars.filter(s => s.sar_required === false).length
  const overdue30 = sars.filter(s => {
    const { daysToDeadline, status } = computeTimeliness(s)
    return status === 'overdue' && Math.abs(daysToDeadline) >= 30
  }).length

  // Typology breakdown
  const typology: Record<string, number> = {}
  sars.forEach(s => { if (s.sar_category) typology[s.sar_category] = (typology[s.sar_category] || 0) + 1 })
  const topTypology = Object.entries(typology).sort((a,b)=>b[1]-a[1]).slice(0,8)
  const maxTyp = topTypology[0]?.[1] || 1

  // Geographic
  const geoMap: Record<string, { count: number; exposure: number }> = {}
  sars.forEach(s => {
    if (!s.property_state) return
    if (!geoMap[s.property_state]) geoMap[s.property_state] = { count: 0, exposure: 0 }
    geoMap[s.property_state]!.count++
    geoMap[s.property_state]!.exposure += s.amount_involved || 0
  })
  const geoList = Object.entries(geoMap)
    .sort((a,b) => b[1].count - a[1].count)
    .slice(0, 10)
  const totalGeo = geoList.reduce((acc, [,v]) => acc + v.count, 0) || 1

  const alertItems = [...overdueList, ...criticalList]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* KPI cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
        {[
          { label: 'Total SARs Filed', value: sarsFiled.length, color: C.blue },
          { label: 'Avg Days to File', value: isNaN(avgDays) ? '—' : avgDays, color: C.teal },
          { label: 'Open Investigations', value: openInvestigations, color: C.navy },
          { label: 'Overdue', value: overdueList.length, color: C.red },
          { label: 'Repeat Actors', value: repeatActors, color: C.amber },
        ].map(kpi => (
          <div key={kpi.label} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: kpi.color, lineHeight: 1 }}>{kpi.value}</span>
            <span style={{ fontSize: 12, color: C.gray600 }}>{kpi.label}</span>
          </div>
        ))}
      </div>

      {/* Deadline Alerts */}
      {alertItems.length > 0 && (
        <div style={{
          background: '#FEF2F2', border: `1px solid #FECACA`, borderRadius: 8,
          padding: '12px 16px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <AlertTriangle size={16} color={C.red} />
            <span style={{ fontWeight: 700, fontSize: 13, color: C.red }}>
              {alertItems.length} SAR{alertItems.length > 1 ? 's' : ''} require immediate attention
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {alertItems.slice(0, 5).map(s => {
              const { daysToDeadline, status } = computeTimeliness(s)
              return (
                <div key={s.id} style={{ fontSize: 12, color: C.gray700 }}>
                  <strong>{shortId(s.id)}</strong> — {s.suspect_names || 'Unknown'} —{' '}
                  <span style={{ color: status === 'overdue' ? C.red : C.amber, fontWeight: 600 }}>
                    {status === 'overdue' ? `Overdue by ${Math.abs(daysToDeadline)} days` : `${daysToDeadline} days remaining`}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Lifecycle Funnel */}
        <div style={card}>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.navy, marginBottom: 12 }}>SAR Lifecycle Funnel</div>
          {[
            { label: 'Total Alerts / Cases', count: total },
            { label: 'Under Investigation', count: underInvestigation },
            { label: 'SAR Filed', count: sarsFiled.length },
            { label: 'Pending Filing', count: pendingFiling },
            { label: 'Closed — No SAR', count: closedNoSar },
            { label: 'Overdue (30+ days)', count: overdue30, danger: true },
          ].map(row => {
            const pct = total > 0 ? Math.round((row.count / total) * 100) : 0
            return (
              <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div style={{
                  width: 3, height: 32, borderRadius: 2,
                  background: row.danger && row.count > 0 ? C.red : C.blue,
                  flexShrink: 0,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: C.gray700 }}>{row.label}</span>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: row.danger && row.count > 0 ? C.red : C.gray900 }}>
                        {row.count}
                      </span>
                      <span style={{ fontSize: 11, color: C.gray400, width: 36, textAlign: 'right' }}>{pct}%</span>
                    </div>
                  </div>
                  <div style={{ height: 4, background: C.gray100, borderRadius: 2, marginTop: 2 }}>
                    <div style={{
                      height: 4, borderRadius: 2, width: `${pct}%`,
                      background: row.danger && row.count > 0 ? C.red : C.blue,
                      transition: 'width 0.3s',
                    }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Typology Breakdown */}
        <div style={card}>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.navy, marginBottom: 12 }}>Typology Breakdown</div>
          {topTypology.length === 0
            ? <div style={{ color: C.gray400, fontSize: 13 }}>No data</div>
            : topTypology.map(([cat, count]) => (
              <div key={cat} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 12, color: C.gray700 }}>{cat}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.gray900 }}>{count}</span>
                </div>
                <div style={{ height: 6, background: C.gray100, borderRadius: 3 }}>
                  <div style={{
                    height: 6, borderRadius: 3, width: `${Math.round((count / maxTyp) * 100)}%`,
                    background: C.teal, transition: 'width 0.3s',
                  }} />
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Geographic Concentration */}
      <div style={card}>
        <div style={{ fontWeight: 700, fontSize: 13, color: C.navy, marginBottom: 12 }}>Geographic Concentration</div>
        {geoList.length === 0
          ? <div style={{ color: C.gray400, fontSize: 13 }}>No geographic data</div>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: C.gray50 }}>
                  {['State','SAR Count','Total $ Exposure','% Total'].map(h => (
                    <th key={h} style={{
                      padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600,
                      color: C.gray600, textTransform: 'uppercase', letterSpacing: '0.04em',
                      borderBottom: `1px solid ${C.gray200}`,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {geoList.map(([state, data]) => (
                  <tr key={state} style={{ borderBottom: `1px solid ${C.gray100}` }}>
                    <td style={{ padding: '8px 12px', fontWeight: 600, color: C.navy }}>{state}</td>
                    <td style={{ padding: '8px 12px', color: C.gray900 }}>{data.count}</td>
                    <td style={{ padding: '8px 12px', color: C.gray900 }}>{formatCurrency(data.exposure)}</td>
                    <td style={{ padding: '8px 12px', color: C.gray600 }}>
                      {Math.round((data.count / totalGeo) * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
    </div>
  )
}

// ─── Section: SAR Tracker Table ────────────────────────────────────────────────
interface TrackerTabProps {
  sars: SAR[]
  loading: boolean
  onSelectSAR: (sar: SAR) => void
  onNewSAR: () => void
  isReadOnly: boolean
}

function TrackerTab({ sars, loading, onSelectSAR, onNewSAR, isReadOnly }: TrackerTabProps) {
  const [search, setSearch] = useState('')
  const [filterState, setFilterState] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterRisk, setFilterRisk] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const filtered = useMemo(() => {
    return sars.filter(s => {
      if (search) {
        const q = search.toLowerCase()
        const hit = (s.suspect_names || '').toLowerCase().includes(q)
          || (s.loan_number || '').toLowerCase().includes(q)
          || shortId(s.id).toLowerCase().includes(q)
        if (!hit) return false
      }
      if (filterState !== 'all' && s.property_state !== filterState) return false
      if (filterCategory !== 'all' && s.sar_category !== filterCategory) return false
      if (filterRisk !== 'all' && s.risk_rating !== filterRisk) return false
      if (filterStatus !== 'all' && s.sar_status !== filterStatus) return false
      if (dateFrom && s.detection_date && s.detection_date < dateFrom) return false
      if (dateTo && s.detection_date && s.detection_date > dateTo) return false
      return true
    })
  }, [sars, search, filterState, filterCategory, filterRisk, filterStatus, dateFrom, dateTo])

  const thStyle: React.CSSProperties = {
    padding: '10px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600,
    color: C.gray600, textTransform: 'uppercase', letterSpacing: '0.04em',
    background: C.gray50, borderBottom: `1px solid ${C.gray200}`, whiteSpace: 'nowrap',
  }

  const handleExportExcel = async () => {
    const ExcelJS = (await import('exceljs')).default
    const wb = new ExcelJS.Workbook()
    wb.creator = 'EASE Compliance Advisors'
    wb.created = new Date()

    // ── Sheet 1: SAR Master Tracker ─────────────────────────────
    const ws = wb.addWorksheet('SAR Master Tracker')

    ws.columns = [
      { header: 'SAR ID',                  key: 'id',                          width: 18 },
      { header: 'Borrower / Subject',      key: 'suspect_names',               width: 25 },
      { header: 'Suspect Address',         key: 'suspect_address',             width: 30 },
      { header: 'Loan Number',             key: 'loan_number',                 width: 16 },
      { header: 'Channel',                 key: 'channel',                     width: 20 },
      { header: 'Broker / LO Name',        key: 'broker_lo_name',              width: 22 },
      { header: 'Property State',          key: 'property_state',              width: 15 },
      { header: 'SAR Category',            key: 'sar_category',                width: 28 },
      { header: 'Red Flags',               key: 'red_flags',                   width: 40 },
      { header: 'Amount Involved ($)',     key: 'amount_involved',             width: 18 },
      { header: 'Detection Source',        key: 'detection_source',            width: 20 },
      { header: 'Risk Rating',             key: 'risk_rating',                 width: 12 },
      { header: 'Detection Date',          key: 'detection_date',              width: 16 },
      { header: 'Date of Activity',        key: 'date_of_suspicious_activity', width: 16 },
      { header: 'SAR Deadline',            key: 'sar_deadline',                width: 16 },
      { header: 'Days to Deadline',        key: 'daysToDeadline',              width: 16 },
      { header: 'Timeliness Status',       key: 'timelinessStatus',            width: 18 },
      { header: 'SAR Decision',            key: 'sar_decision',                width: 22 },
      { header: 'Date SAR Filed',          key: 'date_sar_filed',              width: 16 },
      { header: 'SAR Confirmation #',      key: 'sar_filing_confirmation_number', width: 22 },
      { header: 'FinCEN BSA ID',           key: 'fincen_bsa_id',              width: 18 },
      { header: 'Investigation Status',    key: 'investigation_status',        width: 20 },
      { header: 'No-Filing Rationale',     key: 'no_filing_rationale',         width: 35 },
      { header: 'CO Review Date',          key: 'co_review_date',              width: 16 },
      { header: "5 W's Confirmed",         key: 'five_ws_confirmed',           width: 14 },
      { header: 'Narrative Quality Check', key: 'narrative_quality_check',     width: 14 },
      { header: 'Confidentiality Ack',     key: 'confidentiality_acknowledged',width: 16 },
      { header: 'Management Notified',     key: 'management_notified',         width: 16 },
      { header: 'Board Reporting Period',  key: 'board_reporting_period',      width: 20 },
      { header: 'Repeat Actor Flag',       key: 'repeat_actor_flag',           width: 14 },
      { header: 'Continuing Activity',     key: 'is_continuing_activity',      width: 16 },
      { header: 'Parent SAR ID',           key: 'parent_sar_id',               width: 18 },
      { header: '314(a) Tie-In',           key: 'three14a_tie_in',             width: 12 },
      { header: 'Narrative Summary',       key: 'narrative_summary',           width: 60 },
    ]

    const headerRow = ws.getRow(1)
    headerRow.eachCell(cell => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B3A5C' } }
      cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 10 }
      cell.alignment = { vertical: 'middle', wrapText: true }
    })
    headerRow.height = 30

    sars.forEach((sar, idx) => {
      const row = ws.addRow({
        id: sar.id,
        suspect_names: sar.suspect_names || '',
        suspect_address: (sar as any).suspect_address || '',
        loan_number: sar.loan_number || '',
        channel: sar.channel || '',
        broker_lo_name: sar.broker_lo_name || '',
        property_state: sar.property_state || '',
        sar_category: sar.sar_category || (sar as any).type_of_activity?.join(', ') || '',
        red_flags: Array.isArray(sar.red_flags) ? sar.red_flags.join('; ') : '',
        amount_involved: sar.amount_involved || '',
        detection_source: sar.detection_source || '',
        risk_rating: sar.risk_rating || '',
        detection_date: sar.detection_date ? new Date(sar.detection_date).toLocaleDateString() : '',
        date_of_suspicious_activity: sar.date_of_suspicious_activity ? new Date(sar.date_of_suspicious_activity).toLocaleDateString() : '',
        sar_deadline: sar.sar_deadline ? new Date(sar.sar_deadline).toLocaleDateString() : '',
        daysToDeadline: typeof (sar as any).daysToDeadline === 'number' ? (sar as any).daysToDeadline : '',
        timelinessStatus: (sar as any).timelinessStatus || '',
        sar_decision: sar.sar_decision || (sar.sar_filed ? 'SAR Filed' : ''),
        date_sar_filed: sar.date_sar_filed ? new Date(sar.date_sar_filed).toLocaleDateString() : '',
        sar_filing_confirmation_number: sar.sar_filing_confirmation_number || '',
        fincen_bsa_id: sar.fincen_bsa_id || '',
        investigation_status: sar.investigation_status || '',
        no_filing_rationale: sar.no_filing_rationale || '',
        co_review_date: sar.co_review_date ? new Date(sar.co_review_date).toLocaleDateString() : '',
        five_ws_confirmed: sar.five_ws_confirmed ? 'Yes' : 'No',
        narrative_quality_check: sar.narrative_quality_check ? 'Yes' : 'No',
        confidentiality_acknowledged: sar.confidentiality_acknowledged ? 'Yes' : 'No',
        management_notified: sar.management_notified ? 'Yes' : 'No',
        board_reporting_period: sar.board_reporting_period || '',
        repeat_actor_flag: sar.repeat_actor_flag ? 'Yes' : 'No',
        is_continuing_activity: sar.is_continuing_activity ? 'Yes' : 'No',
        parent_sar_id: sar.parent_sar_id || '',
        three14a_tie_in: sar.three14a_tie_in ? 'Yes' : 'No',
        narrative_summary: sar.narrative_summary || '',
      })
      if (idx % 2 === 1) {
        row.eachCell(cell => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } }
        })
      }
      const riskCell = row.getCell('risk_rating')
      if (sar.risk_rating === 'Critical' || sar.risk_rating === 'High') {
        riskCell.font = { color: { argb: 'FFDC3545' }, bold: true }
      } else if (sar.risk_rating === 'Medium') {
        riskCell.font = { color: { argb: 'FFF5A623' }, bold: true }
      }
      row.height = 20
    })

    ws.views = [{ state: 'frozen', ySplit: 1 }]

    // ── Sheet 2: Dashboard Summary ───────────────────────────────
    const ws2 = wb.addWorksheet('Dashboard Summary')
    ws2.columns = [{ width: 30 }, { width: 20 }]
    const addSummaryRow = (label: string, value: string | number, bold = false) => {
      const r = ws2.addRow([label, value])
      if (bold) { r.font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EDF3' } } }
    }
    addSummaryRow('EASE Compliance Advisors — SAR Dashboard', '', true)
    addSummaryRow('Report Generated', new Date().toLocaleString())
    addSummaryRow('Total SARs', sars.length)
    addSummaryRow('SAR Filed', sars.filter(s => s.sar_filed).length)
    addSummaryRow('Open Investigations', sars.filter(s => !s.sar_filed && s.sar_required !== false).length)
    addSummaryRow('Overdue', sars.filter(s => (s as any).timelinessStatus === 'overdue').length)
    addSummaryRow('Critical (< 7 days)', sars.filter(s => (s as any).timelinessStatus === 'critical').length)
    addSummaryRow('Repeat Actor Flagged', sars.filter(s => s.repeat_actor_flag).length)
    addSummaryRow('Continuing Activity', sars.filter(s => s.is_continuing_activity).length)

    const buf = await wb.xlsx.writeBuffer()
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `SAR-Tracker-${new Date().toISOString().split('T')[0]}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <input
          placeholder="Search borrower, loan #, SAR ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ ...inputStyle, width: 260, flex: 'none' }}
        />
        <select value={filterState} onChange={e => setFilterState(e.target.value)} style={{ ...inputStyle, width: 120, flex: 'none' }}>
          <option value="all">All States</option>
          {US_STATES.map(s => <option key={s.code} value={s.code}>{s.code}</option>)}
        </select>
        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={{ ...inputStyle, width: 180, flex: 'none' }}>
          <option value="all">All Categories</option>
          {SAR_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterRisk} onChange={e => setFilterRisk(e.target.value)} style={{ ...inputStyle, width: 130, flex: 'none' }}>
          <option value="all">All Risks</option>
          {RISK_RATINGS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ ...inputStyle, width: 150, flex: 'none' }}>
          <option value="all">All Statuses</option>
          {['OPEN','SAR_REQUIRED','SAR_FILED','OVERDUE','NO_SAR_REQUIRED','CLOSED'].map(s => (
            <option key={s} value={s}>{s.replace(/_/g,' ')}</option>
          ))}
        </select>
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ ...inputStyle, width: 140, flex: 'none' }} />
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ ...inputStyle, width: 140, flex: 'none' }} />
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button onClick={handleExportExcel} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 14px', borderRadius: 6,
            background: '#1B3A5C', color: 'white',
            border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600
          }}>
            <Download size={14} /> Export Excel
          </button>
          {!isReadOnly && (
            <button onClick={onNewSAR} style={btnPrimary}>
              <Plus size={14} /> New SAR
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: C.gray400 }}>Loading...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: C.gray400 }}>No records found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {['SAR ID','Borrower','Loan #','State','Category','Risk','Detection','Days Open','Deadline','Timeliness','Decision','Status',''].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(sar => {
                  const open = daysOpen(sar)
                  return (
                    <tr
                      key={sar.id}
                      onClick={() => onSelectSAR(sar)}
                      style={{ borderBottom: `1px solid ${C.gray100}`, cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget.style.background = C.gray50)}
                      onMouseLeave={e => (e.currentTarget.style.background = C.white)}
                    >
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontWeight: 700, color: C.blue }}>
                        {shortId(sar.id)}
                      </td>
                      <td style={{ padding: '10px 12px', color: C.gray900, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {sar.suspect_names || '—'}
                      </td>
                      <td style={{ padding: '10px 12px', color: C.gray700 }}>{sar.loan_number || '—'}</td>
                      <td style={{ padding: '10px 12px', color: C.gray700 }}>{sar.property_state || '—'}</td>
                      <td style={{ padding: '10px 12px', color: C.gray700, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {sar.sar_category || '—'}
                      </td>
                      <td style={{ padding: '10px 12px' }}><RiskBadge rating={sar.risk_rating} /></td>
                      <td style={{ padding: '10px 12px', color: C.gray700, whiteSpace: 'nowrap' }}>
                        {formatDate(sar.detection_date)}
                      </td>
                      <td style={{ padding: '10px 12px', color: C.gray700 }}>{open}d</td>
                      <td style={{ padding: '10px 12px', color: C.gray700, whiteSpace: 'nowrap' }}>
                        {formatDate(sar.sar_deadline)}
                      </td>
                      <td style={{ padding: '10px 12px' }}><TimelinessBadge sar={sar} /></td>
                      <td style={{ padding: '10px 12px', color: C.gray700, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {sar.sar_decision || '—'}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 500,
                          background: C.gray100, color: C.gray700,
                        }}>{sar.sar_status.replace(/_/g,' ')}</span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <button
                          onClick={e => { e.stopPropagation(); onSelectSAR(sar) }}
                          style={{ color: C.blue, background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                        >
                          <ChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div style={{ fontSize: 11, color: C.gray400 }}>
        Showing {filtered.length} of {sars.length} records — click any row to open detail
      </div>
    </div>
  )
}

// ─── Section: Investigation Log ────────────────────────────────────────────────
function InvestigationTab({ sars }: { sars: SAR[] }) {
  const active = sars.filter(s => s.investigation_status !== null || s.sar_filed)

  if (active.length === 0) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: C.gray400 }}>
        No active investigations.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {active.map(sar => {
        const steps = [
          { label: 'Detection', date: sar.detection_date || sar.date_of_suspicious_activity, note: `Source: ${sar.detection_source || 'Unknown'}` },
          { label: 'Investigation Start', date: sar.co_review_date, note: sar.investigator_id ? `Investigator: ${sar.investigator_id}` : null },
          { label: 'CO Review', date: sar.co_review_date, note: null },
          { label: 'Second-Level Review', date: sar.second_level_review_date, note: sar.second_level_review ? 'Completed' : 'Pending' },
          { label: sar.sar_filed ? 'SAR Filed' : 'Closed / No SAR', date: sar.date_sar_filed || null, note: sar.fincen_bsa_id ? `FinCEN BSA ID: ${sar.fincen_bsa_id}` : null },
        ]
        return (
          <div key={sar.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: C.blue, fontSize: 13 }}>{shortId(sar.id)}</span>
                  {sar.three14a_tie_in && (
                    <span style={{
                      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                      background: '#EDE9FE', color: '#7C3AED',
                    }}>314(a) Tie-In</span>
                  )}
                  {sar.is_continuing_activity && sar.parent_sar_id && (
                    <span style={{ fontSize: 11, color: C.gray600 }}>
                      Continuing — Parent: <strong>{shortId(sar.parent_sar_id)}</strong>
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: C.gray700, marginTop: 2 }}>
                  {sar.suspect_names || 'Unknown Subject'}{sar.loan_number ? ` — Loan ${sar.loan_number}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <RiskBadge rating={sar.risk_rating} />
                <TimelinessBadge sar={sar} />
              </div>
            </div>

            {/* Timeline */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {steps.map((step, i) => (
                <div key={i} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20 }}>
                    <div style={{
                      width: 12, height: 12, borderRadius: '50%', border: `2px solid`,
                      borderColor: step.date ? C.blue : C.gray200,
                      background: step.date ? C.blue : C.white,
                      flexShrink: 0, marginTop: 2,
                    }} />
                    {i < steps.length - 1 && (
                      <div style={{ width: 2, flex: 1, background: step.date ? C.blue : C.gray200, minHeight: 20 }} />
                    )}
                  </div>
                  <div style={{ paddingBottom: 16, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 12, color: step.date ? C.gray900 : C.gray400 }}>{step.label}</div>
                    <div style={{ fontSize: 11, color: C.gray600 }}>{step.date ? formatDate(step.date) : 'Pending'}</div>
                    {step.note && <div style={{ fontSize: 11, color: C.gray600 }}>{step.note}</div>}
                  </div>
                </div>
              ))}
            </div>

            {sar.delay_justification && (
              <div style={{
                background: '#FEF3C7', borderRadius: 6, padding: '8px 12px', fontSize: 12, color: '#92400E', marginTop: 8,
              }}>
                <strong>Delay Justification:</strong> {sar.delay_justification}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Section: Documents ────────────────────────────────────────────────────────
interface DocumentsTabProps {
  sars: SAR[]
  clientId: string
}

function DocumentsTab({ sars, clientId }: DocumentsTabProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [docs, setDocs] = useState<Record<string, SuspiciousActivityDocument[]>>({})
  const [uploading, setUploading] = useState<Record<string, boolean>>({})

  const toggle = useCallback(async (sarId: string) => {
    setExpanded(prev => ({ ...prev, [sarId]: !prev[sarId] }))
    if (!docs[sarId]) {
      try {
        const res = await fetch(`/api/clients/${clientId}/suspicious-activity/${sarId}/documents`)
        if (res.ok) {
          const data = await res.json()
          setDocs(prev => ({ ...prev, [sarId]: data.documents || [] }))
        }
      } catch {
        setDocs(prev => ({ ...prev, [sarId]: [] }))
      }
    }
  }, [clientId, docs])

  const handleUpload = useCallback(async (sarId: string, file: File, docType: string) => {
    setUploading(prev => ({ ...prev, [sarId]: true }))
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('document_type', docType)
      await fetch(`/api/clients/${clientId}/suspicious-activity/${sarId}/documents`, { method: 'POST', body: fd })
      // Refresh
      const res = await fetch(`/api/clients/${clientId}/suspicious-activity/${sarId}/documents`)
      if (res.ok) {
        const data = await res.json()
        setDocs(prev => ({ ...prev, [sarId]: data.documents || [] }))
      }
    } finally {
      setUploading(prev => ({ ...prev, [sarId]: false }))
    }
  }, [clientId])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {sars.length === 0 && (
        <div style={{ padding: 48, textAlign: 'center', color: C.gray400 }}>No SARs found.</div>
      )}
      {sars.map(sar => {
        const isOpen = expanded[sar.id]
        const sarDocs = docs[sar.id] || []
        return (
          <div key={sar.id} style={card}>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
              onClick={() => toggle(sar.id)}
            >
              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: C.blue, fontSize: 13 }}>{shortId(sar.id)}</span>
              <span style={{ fontSize: 13, color: C.gray700, flex: 1 }}>
                {sar.suspect_names || 'Unknown'}{sar.loan_number ? ` — Loan ${sar.loan_number}` : ''}
              </span>
              {isOpen && (
                <span style={{
                  padding: '2px 8px', borderRadius: 12, fontSize: 11, background: C.gray100, color: C.gray600,
                }}>{sarDocs.length} doc{sarDocs.length !== 1 ? 's' : ''}</span>
              )}
              {isOpen ? <ChevronDown size={14} color={C.gray600} /> : <ChevronRight size={14} color={C.gray600} />}
            </div>

            {isOpen && (
              <div style={{ marginTop: 12, borderTop: `1px solid ${C.gray100}`, paddingTop: 12 }}>
                {sarDocs.length === 0 ? (
                  <div style={{ fontSize: 12, color: C.gray400, marginBottom: 12 }}>No documents uploaded.</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 12 }}>
                    <thead>
                      <tr style={{ background: C.gray50 }}>
                        {['Type','Filename','Uploaded'].map(h => (
                          <th key={h} style={{
                            padding: '6px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600,
                            color: C.gray600, textTransform: 'uppercase', letterSpacing: '0.04em',
                            borderBottom: `1px solid ${C.gray200}`,
                          }}>{h}</th>
                        ))}
                        <th style={{ padding: '6px 12px', borderBottom: `1px solid ${C.gray200}` }} />
                      </tr>
                    </thead>
                    <tbody>
                      {sarDocs.map(doc => (
                        <tr key={doc.id} style={{ borderBottom: `1px solid ${C.gray100}` }}>
                          <td style={{ padding: '6px 12px', color: C.gray700 }}>{doc.document_type || '—'}</td>
                          <td style={{ padding: '6px 12px', color: C.gray900 }}>{doc.file_name}</td>
                          <td style={{ padding: '6px 12px', color: C.gray600 }}>{formatDate(doc.uploaded_at)}</td>
                          <td style={{ padding: '6px 12px' }}>
                            {(doc.signedUrl || doc.file_url) && (
                              <a
                                href={doc.signedUrl || doc.file_url}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: C.blue, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              >
                                <Download size={12} /> Download
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {/* Upload */}
                <UploadWidget
                  sarId={sar.id}
                  onUpload={handleUpload}
                  disabled={uploading[sar.id]}
                />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function UploadWidget({ sarId, onUpload, disabled }: {
  sarId: string
  onUpload: (sarId: string, file: File, docType: string) => Promise<void>
  disabled?: boolean
}) {
  const [docType, setDocType] = useState(DOC_TYPES[0] ?? '')
  const inputRef = React.useRef<HTMLInputElement>(null)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <select value={docType} onChange={e => setDocType(e.target.value)} style={{ ...inputStyle, width: 180, flex: 'none' }}>
        {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
      <input
        ref={inputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={e => {
          const file = e.target.files?.[0]
          if (file) onUpload(sarId, file, docType)
          e.target.value = ''
        }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        style={{ ...btnSecondary, opacity: disabled ? 0.6 : 1 }}
      >
        <Upload size={13} /> Upload
      </button>
    </div>
  )
}

// ─── 4-Step New SAR Wizard ─────────────────────────────────────────────────────
const EMPTY_FORM = {
  suspect_names: '', suspect_address: '', loan_number: '', channel: '', broker_lo_name: '',
  property_state: '', detection_date: '', detection_source: '',
  sar_category: '', red_flags: [] as string[], risk_rating: '',
  amount_involved: '', date_of_suspicious_activity: '', narrative_summary: '',
  sar_required: '' as '' | 'Yes' | 'No' | 'Under Investigation',
  no_filing_rationale: '', investigator_id: '', five_ws_confirmed: false,
  narrative_quality_check: false, confidentiality_acknowledged: false,
  management_notified: false, management_notified_date: '',
  is_continuing_activity: false, parent_sar_id: '', period_start: '', period_end: '',
  sar_filing_confirmation_number: '', fincen_bsa_id: '', date_sar_filed: '',
  board_reporting_period: '', second_level_review: false, second_level_review_date: '',
  delay_justification: '', repeat_actor_flag: false, three14a_tie_in: false,
  three14a_ref: '',
}

type WizardForm = typeof EMPTY_FORM

function NewSARWizard({ clientId, onClose, onCreated }: {
  clientId: string
  onClose: () => void
  onCreated: () => void
}) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<WizardForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [teamMembers, setTeamMembers] = useState<Array<{ id: string; full_name?: string | null; name?: string | null; email: string }>>([])

  const set = (key: keyof WizardForm, val: unknown) =>
    setForm(f => ({ ...f, [key]: val }))

  // Load EASE team members for the Investigator dropdown. The field is a FK
  // to public_users.id; a free-text input previously let users type a name
  // which crashed the backend with uuid_parsing.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/admin/team-members')
        if (!res.ok) return
        const data = await res.json()
        if (cancelled) return
        const items = Array.isArray(data) ? data : (data?.items ?? [])
        setTeamMembers(items)
      } catch {
        // non-fatal — field just stays empty dropdown
      }
    })()
    return () => { cancelled = true }
  }, [])

  const toggleFlag = (flag: string) => {
    const curr = form.red_flags
    if (curr.includes(flag)) {
      set('red_flags', curr.filter(f => f !== flag))
    } else if (curr.length < 5) {
      set('red_flags', [...curr, flag])
    }
  }

  const validate = (s: number): boolean => {
    // Minimum requireds align with what the DB / Pydantic schema actually
    // need — everything else can be filled in later. The detection date is
    // required so the backend can compute sar_deadline (30 days later).
    const e: Record<string, string> = {}
    if (s === 1) {
      if (!form.detection_date) e.detection_date = 'Required (used to compute filing deadline)'
    }
    if (s === 2) {
      if (!form.narrative_summary.trim()) e.narrative_summary = 'Required'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => { if (validate(step)) setStep(s => s + 1) }
  const back = () => setStep(s => s - 1)

  const submit = async () => {
    if (!validate(4)) return
    setSubmitting(true)
    try {
      const payload = {
        suspect_names: form.suspect_names,
        suspect_address: form.suspect_address || null,
        loan_number: form.loan_number || null,
        channel: form.channel || null,
        broker_lo_name: form.broker_lo_name || null,
        property_state: form.property_state || null,
        detection_date: form.detection_date || null,
        detection_source: form.detection_source || null,
        sar_category: form.sar_category || null,
        red_flags: form.red_flags,
        risk_rating: form.risk_rating || null,
        amount_involved: form.amount_involved ? parseFloat(form.amount_involved) : null,
        date_of_suspicious_activity: form.date_of_suspicious_activity || form.detection_date,
        narrative_summary: form.narrative_summary,
        sar_required: form.sar_required === 'Yes' ? true : form.sar_required === 'No' ? false : null,
        no_filing_rationale: form.no_filing_rationale || null,
        investigator_id: form.investigator_id || null,
        five_ws_confirmed: form.five_ws_confirmed,
        narrative_quality_check: form.narrative_quality_check,
        confidentiality_acknowledged: form.confidentiality_acknowledged,
        management_notified: form.management_notified,
        management_notified_date: form.management_notified_date || null,
        is_continuing_activity: form.is_continuing_activity,
        parent_sar_id: form.parent_sar_id || null,
        sar_filing_confirmation_number: form.sar_filing_confirmation_number || null,
        fincen_bsa_id: form.fincen_bsa_id || null,
        date_sar_filed: form.date_sar_filed || null,
        sar_filed: !!form.date_sar_filed,
        board_reporting_period: form.board_reporting_period || null,
        second_level_review: form.second_level_review,
        second_level_review_date: form.second_level_review_date || null,
        delay_justification: form.delay_justification || null,
        repeat_actor_flag: form.repeat_actor_flag,
        three14a_tie_in: form.three14a_tie_in,
        type_of_activity: [],
        sar_status: 'OPEN',
      }
      const res = await fetch(`/api/clients/${clientId}/suspicious-activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        onCreated()
        onClose()
      } else {
        const err = await res.json().catch(() => ({}))
        const msg =
          (typeof err.detail === 'string' && err.detail) ||
          (Array.isArray(err.detail) && err.detail.map((d: any) => `${d.loc?.join('.')}: ${d.msg}`).join('; ')) ||
          err.error ||
          `Request failed (${res.status})`
        setErrors({ _submit: msg })
      }
    } catch (e: any) {
      setErrors({ _submit: e?.message || 'Failed to create SAR' })
    } finally {
      setSubmitting(false)
    }
  }

  const fieldErr = (k: string) => errors[k]
    ? <div style={{ color: C.red, fontSize: 11, marginTop: 2 }}>{errors[k]}</div>
    : null

  const field = (label: string, children: React.ReactNode, key?: string) => (
    <div style={{ marginBottom: 16 }}>
      <label style={labelStyle}>{label}</label>
      {children}
      {key && fieldErr(key)}
    </div>
  )

  const STEPS = ['Detection','Assessment','Decision & Compliance','Filing']

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
    }}>
      <div style={{
        background: C.white, borderRadius: 12, width: '100%', maxWidth: 640,
        maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px 0', borderBottom: `1px solid ${C.gray100}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontWeight: 700, fontSize: 16, color: C.navy }}>New SAR — Step {step} of 4: {STEPS[step-1]}</span>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={18} color={C.gray600} />
            </button>
          </div>
          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                <div style={{
                  width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700, flexShrink: 0,
                  background: i + 1 <= step ? C.blue : C.gray100,
                  color: i + 1 <= step ? C.white : C.gray400,
                }}>{i + 1}</div>
                <span style={{ fontSize: 11, color: i + 1 === step ? C.blue : C.gray400, fontWeight: i + 1 === step ? 600 : 400 }}>
                  {s}
                </span>
                {i < STEPS.length - 1 && <div style={{ flex: 1, height: 1, background: C.gray200 }} />}
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {step === 1 && (
            <>
              {field('Borrower / Customer Name *',
                <input value={form.suspect_names} onChange={e => set('suspect_names', e.target.value)} style={inputStyle} />,
                'suspect_names')}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Suspect / Subject Address</label>
                <input
                  type="text"
                  placeholder="123 Main St, Detroit, MI 48201"
                  value={form.suspect_address || ''}
                  onChange={e => set('suspect_address', e.target.value)}
                  style={inputStyle}
                />
                <span style={{ fontSize: 11, color: '#6B7280' }}>Used to pin location on the fraud map. Format: Street, City, State ZIP</span>
              </div>
              {field('Loan Number',
                <input value={form.loan_number} onChange={e => set('loan_number', e.target.value)} style={inputStyle} />)}
              {field('Channel',
                <select value={form.channel} onChange={e => set('channel', e.target.value)} style={inputStyle}>
                  <option value="">Select...</option>
                  {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>)}
              {field('Broker / LO Name',
                <input value={form.broker_lo_name} onChange={e => set('broker_lo_name', e.target.value)} style={inputStyle} />)}
              {field('Property State',
                <select value={form.property_state} onChange={e => set('property_state', e.target.value)} style={inputStyle}>
                  <option value="">Select...</option>
                  {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>)}
              {field('Detection Date *',
                <input type="date" value={form.detection_date} onChange={e => set('detection_date', e.target.value)} style={inputStyle} />,
                'detection_date')}
              {field('Detection Source',
                <select value={form.detection_source} onChange={e => set('detection_source', e.target.value)} style={inputStyle}>
                  <option value="">Select...</option>
                  {DETECTION_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>)}
            </>
          )}

          {step === 2 && (
            <>
              {field('SAR Category *',
                <select value={form.sar_category} onChange={e => set('sar_category', e.target.value)} style={inputStyle}>
                  <option value="">Select...</option>
                  {SAR_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>,
                'sar_category')}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Red Flags Observed (max 5 — {form.red_flags.length}/5 selected)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {RED_FLAGS.map(f => (
                    <label key={f} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: C.gray700, cursor: 'pointer',
                      opacity: !form.red_flags.includes(f) && form.red_flags.length >= 5 ? 0.5 : 1,
                    }}>
                      <input
                        type="checkbox"
                        checked={form.red_flags.includes(f)}
                        onChange={() => toggleFlag(f)}
                        disabled={!form.red_flags.includes(f) && form.red_flags.length >= 5}
                        style={{ marginTop: 1 }}
                      />
                      {f}
                    </label>
                  ))}
                </div>
              </div>
              {field('Risk Rating *',
                <select value={form.risk_rating} onChange={e => set('risk_rating', e.target.value)} style={inputStyle}>
                  <option value="">Select...</option>
                  {RISK_RATINGS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>,
                'risk_rating')}
              {field('Amount Involved ($)',
                <input type="number" value={form.amount_involved} onChange={e => set('amount_involved', e.target.value)} style={inputStyle} />)}
              {field('Date of Suspicious Activity',
                <input type="date" value={form.date_of_suspicious_activity} onChange={e => set('date_of_suspicious_activity', e.target.value)} style={inputStyle} />)}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>
                  Narrative Summary * ({form.narrative_summary.length} chars — min 100)
                </label>
                <div style={{ fontSize: 11, color: C.gray600, marginBottom: 4 }}>
                  Your narrative must answer: Who, What, When, Where, Why
                </div>
                <textarea
                  value={form.narrative_summary}
                  onChange={e => set('narrative_summary', e.target.value)}
                  rows={5}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
                {fieldErr('narrative_summary')}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>SAR Required? *</label>
                <div style={{ display: 'flex', gap: 16 }}>
                  {(['Yes','No','Under Investigation'] as const).map(opt => (
                    <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                      <input type="radio" checked={form.sar_required === opt} onChange={() => set('sar_required', opt)} />
                      {opt}
                    </label>
                  ))}
                </div>
                {fieldErr('sar_required')}
              </div>
              {form.sar_required === 'No' && (
                <div style={{ marginBottom: 16 }}>
                  <label style={labelStyle}>No-Filing Rationale *</label>
                  <textarea value={form.no_filing_rationale} onChange={e => set('no_filing_rationale', e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
                  {fieldErr('no_filing_rationale')}
                </div>
              )}
              {field('Investigator Assigned',
                <select
                  value={form.investigator_id || ''}
                  onChange={e => set('investigator_id', e.target.value)}
                  style={inputStyle}
                >
                  <option value="">— Select EASE team member —</option>
                  {teamMembers.map(m => {
                    const name = m.full_name || m.name || m.email
                    return <option key={m.id} value={m.id}>{name}</option>
                  })}
                </select>)}
              {[
                { key: 'five_ws_confirmed' as const, label: "5 W's Confirmed" },
                { key: 'narrative_quality_check' as const, label: 'Narrative Quality Check' },
                { key: 'confidentiality_acknowledged' as const, label: "Confidentiality Acknowledged (no disclosure to subject per 31 USC 5318(g))" },
                { key: 'management_notified' as const, label: 'Management Notified' },
              ].map(({ key, label }) => (
                <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: C.gray700, marginBottom: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form[key] as boolean} onChange={e => set(key, e.target.checked)} style={{ marginTop: 2 }} />
                  {label}
                </label>
              ))}
              {form.management_notified && field('Management Notified Date',
                <input type="date" value={form.management_notified_date} onChange={e => set('management_notified_date', e.target.value)} style={inputStyle} />)}
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.gray700, marginBottom: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.is_continuing_activity} onChange={e => set('is_continuing_activity', e.target.checked)} />
                Is Continuing Activity
              </label>
              {form.is_continuing_activity && (
                <>
                  {field('Parent SAR ID',
                    <input value={form.parent_sar_id} onChange={e => set('parent_sar_id', e.target.value)} style={inputStyle} />)}
                  {field('Period Start',
                    <input type="date" value={form.period_start} onChange={e => set('period_start', e.target.value)} style={inputStyle} />)}
                  {field('Period End',
                    <input type="date" value={form.period_end} onChange={e => set('period_end', e.target.value)} style={inputStyle} />)}
                </>
              )}
            </>
          )}

          {step === 4 && (
            <>
              {field('SAR Confirmation #',
                <input value={form.sar_filing_confirmation_number} onChange={e => set('sar_filing_confirmation_number', e.target.value)} style={inputStyle} />)}
              {field('FinCEN BSA ID',
                <input value={form.fincen_bsa_id} onChange={e => set('fincen_bsa_id', e.target.value)} style={inputStyle} />)}
              {field('Date SAR Filed',
                <input type="date" value={form.date_sar_filed} onChange={e => set('date_sar_filed', e.target.value)} style={inputStyle} />)}
              {field('Board Reporting Period',
                <select value={form.board_reporting_period} onChange={e => set('board_reporting_period', e.target.value)} style={inputStyle}>
                  <option value="">Select...</option>
                  {BOARD_PERIODS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>)}
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.gray700, marginBottom: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.second_level_review} onChange={e => set('second_level_review', e.target.checked)} />
                Second-Level Review Completed
              </label>
              {form.second_level_review && field('Second-Level Review Date',
                <input type="date" value={form.second_level_review_date} onChange={e => set('second_level_review_date', e.target.value)} style={inputStyle} />)}
              {field('Delay Justification',
                <textarea value={form.delay_justification} onChange={e => set('delay_justification', e.target.value)} rows={2} style={{ ...inputStyle, resize: 'vertical' }} />)}
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.gray700, marginBottom: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.repeat_actor_flag} onChange={e => set('repeat_actor_flag', e.target.checked)} />
                Repeat Actor Flag
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.gray700, marginBottom: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.three14a_tie_in} onChange={e => set('three14a_tie_in', e.target.checked)} />
                314(a) Tie-In
              </label>
              {form.three14a_tie_in && field('314(a) Reference #',
                <input value={form.three14a_ref} onChange={e => set('three14a_ref', e.target.value)} style={inputStyle} />)}
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px', borderTop: `1px solid ${C.gray100}`,
          display: 'flex', flexDirection: 'column', gap: 10,
        }}>
          {errors._submit && (
            <div style={{
              padding: '8px 12px', background: '#FEF2F2', border: `1px solid ${C.red}`,
              borderRadius: 6, fontSize: 12, color: C.red,
            }}>
              {errors._submit}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={step === 1 ? onClose : back} style={btnSecondary}>
              {step === 1 ? 'Cancel' : 'Back'}
            </button>
            {step < 4
              ? <button onClick={next} style={btnPrimary}>Next <ChevronRight size={14} /></button>
              : <button onClick={submit} disabled={submitting} style={{ ...btnPrimary, opacity: submitting ? 0.7 : 1 }}>
                  {submitting ? 'Submitting...' : 'Submit SAR'}
                </button>
            }
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Geography Tab ────────────────────────────────────────────────────────────
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || ''

const STATE_CENTROIDS: Record<string, [number, number]> = {
  AL:[32.318,-86.902],AK:[64.200,-153.493],AZ:[34.048,-111.093],AR:[34.800,-92.199],
  CA:[36.778,-119.417],CO:[39.113,-105.358],CT:[41.599,-72.756],DE:[38.910,-75.527],
  FL:[27.664,-81.515],GA:[32.157,-82.907],HI:[19.898,-155.665],ID:[44.068,-114.742],
  IL:[40.633,-89.399],IN:[40.267,-86.134],IA:[41.878,-93.097],KS:[38.526,-96.726],
  KY:[37.668,-84.669],LA:[31.169,-91.867],ME:[44.693,-69.381],MD:[39.045,-76.641],
  MA:[42.230,-71.530],MI:[44.313,-85.602],MN:[46.392,-94.636],MS:[32.354,-89.398],
  MO:[37.964,-91.831],MT:[46.879,-110.362],NE:[41.492,-99.901],NV:[38.313,-117.055],
  NH:[43.451,-71.563],NJ:[40.298,-74.521],NM:[34.840,-106.248],NY:[42.165,-74.948],
  NC:[35.630,-79.806],ND:[47.528,-99.784],OH:[40.388,-82.764],OK:[35.565,-96.928],
  OR:[43.804,-120.554],PA:[40.590,-77.209],RI:[41.700,-71.500],SC:[33.836,-80.945],
  SD:[43.969,-99.901],TN:[35.747,-86.692],TX:[31.000,-100.000],UT:[39.320,-111.093],
  VT:[44.045,-72.710],VA:[37.769,-78.169],WA:[47.400,-121.490],WV:[38.597,-80.454],
  WI:[43.784,-88.787],WY:[43.075,-107.290],DC:[38.907,-77.036],
}

function getStateCode(stateName: string): string {
  const map: Record<string, string> = {
    'Alabama':'AL','Alaska':'AK','Arizona':'AZ','Arkansas':'AR','California':'CA',
    'Colorado':'CO','Connecticut':'CT','Delaware':'DE','Florida':'FL','Georgia':'GA',
    'Hawaii':'HI','Idaho':'ID','Illinois':'IL','Indiana':'IN','Iowa':'IA',
    'Kansas':'KS','Kentucky':'KY','Louisiana':'LA','Maine':'ME','Maryland':'MD',
    'Massachusetts':'MA','Michigan':'MI','Minnesota':'MN','Mississippi':'MS',
    'Missouri':'MO','Montana':'MT','Nebraska':'NE','Nevada':'NV','New Hampshire':'NH',
    'New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC',
    'North Dakota':'ND','Ohio':'OH','Oklahoma':'OK','Oregon':'OR','Pennsylvania':'PA',
    'Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD','Tennessee':'TN',
    'Texas':'TX','Utah':'UT','Vermont':'VT','Virginia':'VA','Washington':'WA',
    'West Virginia':'WV','Wisconsin':'WI','Wyoming':'WY','DC':'DC',
  }
  return map[stateName] || stateName
}

function riskColor(risk: string | null): string {
  if (!risk) return '#6B7280'
  if (risk === 'Critical' || risk === 'High') return '#DC3545'
  if (risk === 'Medium') return '#F5A623'
  return '#28A745'
}

interface GeoSAR extends SAR {
  _lat: number
  _lng: number
  _geocoded: boolean
}

function GeographyTab({ sars, clientId }: { sars: SAR[]; clientId: string }) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<any>(null)
  const [mapReady, setMapReady] = useState(false)
  const [geocoding, setGeocoding] = useState(false)
  const [geoSars, setGeoSars] = useState<GeoSAR[]>([])
  const [selected, setSelected] = useState<SAR | null>(null)
  const [riskFilter, setRiskFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const markersRef = useRef<any[]>([])

  useEffect(() => {
    if (!sars.length) return
    const run = async () => {
      setGeocoding(true)
      const results: GeoSAR[] = []
      for (const sar of sars) {
        if (sar.suspect_lat && sar.suspect_lng) {
          results.push({ ...sar, _lat: sar.suspect_lat, _lng: sar.suspect_lng, _geocoded: true })
        } else if (sar.suspect_address && MAPBOX_TOKEN) {
          try {
            const enc = encodeURIComponent(sar.suspect_address)
            const r = await fetch(
              `https://api.mapbox.com/geocoding/v5/mapbox.places/${enc}.json?country=us&limit=1&access_token=${MAPBOX_TOKEN}`
            )
            const d = await r.json()
            if (d.features?.length) {
              const [lng, lat] = d.features[0].center
              fetch(`/api/clients/${clientId}/suspicious-activity/${sar.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ suspect_lat: lat, suspect_lng: lng }),
              }).catch(() => {})
              results.push({ ...sar, _lat: lat, _lng: lng, _geocoded: true })
            } else if (sar.property_state) {
              const code = getStateCode(sar.property_state)
              const c = STATE_CENTROIDS[code]
              if (c) results.push({ ...sar, _lat: c[0], _lng: c[1], _geocoded: false })
            }
          } catch {
            if (sar.property_state) {
              const code = getStateCode(sar.property_state)
              const c = STATE_CENTROIDS[code]
              if (c) results.push({ ...sar, _lat: c[0], _lng: c[1], _geocoded: false })
            }
          }
        } else if (sar.property_state) {
          const code = getStateCode(sar.property_state)
          const c = STATE_CENTROIDS[code]
          if (c) results.push({ ...sar, _lat: c[0], _lng: c[1], _geocoded: false })
        }
      }
      setGeoSars(results)
      setGeocoding(false)
    }
    run()
  }, [sars, clientId])

  useEffect(() => {
    if (!mapContainer.current || map.current || !MAPBOX_TOKEN) return
    let cancelled = false
    import('mapbox-gl').then(({ default: mapboxgl }) => {
      if (cancelled || !mapContainer.current || map.current) return
      mapboxgl.accessToken = MAPBOX_TOKEN
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center: [-98.5795, 39.8283],
        zoom: 3.5,
        attributionControl: false,
      })
      map.current.on('load', () => setMapReady(true))
    })
    return () => { cancelled = true; map.current?.remove(); map.current = null }
  }, [])

  useEffect(() => {
    if (!mapReady || !map.current) return
    markersRef.current.forEach(m => m.remove())
    markersRef.current = []
    const filtered = geoSars.filter(s => {
      if (riskFilter !== 'all' && s.risk_rating !== riskFilter) return false
      if (categoryFilter !== 'all' && s.sar_category !== categoryFilter) return false
      return true
    })
    import('mapbox-gl').then(({ default: mapboxgl }) => {
    filtered.forEach(sar => {
      const el = document.createElement('div')
      const color = riskColor(sar.risk_rating)
      const size = sar._geocoded ? 14 : 10
      el.style.cssText = `
        width:${size}px;height:${size}px;border-radius:50%;
        background:${color};border:2px solid white;
        box-shadow:0 1px 4px rgba(0,0,0,0.3);cursor:pointer;
        opacity:${sar._geocoded ? 1 : 0.5};
      `
      const popup = new mapboxgl.Popup({ offset: 16, closeButton: false, maxWidth: '260px' })
        .setHTML(`
          <div style="font-family:Inter,sans-serif;padding:4px">
            <div style="font-weight:700;font-size:13px;color:#1B3A5C;margin-bottom:4px">${sar.id}</div>
            <div style="font-size:12px;color:#374151;margin-bottom:2px">${sar.suspect_names || 'Unknown subject'}</div>
            ${sar.suspect_address ? `<div style="font-size:11px;color:#6B7280;margin-bottom:4px">${sar.suspect_address}</div>` : ''}
            <div style="font-size:11px;margin-bottom:2px">
              <span style="font-weight:600">Category:</span> ${sar.sar_category || sar.type_of_activity?.join(', ') || '—'}
            </div>
            <div style="font-size:11px;margin-bottom:2px">
              <span style="font-weight:600">Risk:</span>
              <span style="color:${color};font-weight:600"> ${sar.risk_rating || '—'}</span>
            </div>
            ${sar.amount_involved ? `<div style="font-size:11px"><span style="font-weight:600">Amount:</span> $${sar.amount_involved.toLocaleString()}</div>` : ''}
            ${!sar._geocoded ? `<div style="font-size:10px;color:#9CA3AF;margin-top:4px;font-style:italic">Plotted at state centroid — add address for exact pin</div>` : ''}
          </div>
        `)
      const marker = new mapboxgl.Marker(el)
        .setLngLat([sar._lng, sar._lat])
        .setPopup(popup)
        .addTo(map.current!)
      el.addEventListener('click', () => setSelected(sar))
      markersRef.current.push(marker)
    })
    }) // end import('mapbox-gl')
  }, [mapReady, geoSars, riskFilter, categoryFilter])

  useEffect(() => {
    if (!mapReady || !map.current) return
    const m = map.current
    const counts: Record<string, number> = {}
    geoSars.forEach(s => {
      if (s.property_state) {
        const code = getStateCode(s.property_state)
        counts[code] = (counts[code] || 0) + 1
      }
    })
    fetch('https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json')
      .then(r => r.json())
      .then(data => {
        if (!m.getSource('states')) {
          const enhanced = {
            ...data,
            features: data.features.map((f: any) => {
              const name = f.properties?.name || ''
              const code = getStateCode(name)
              return { ...f, properties: { ...f.properties, sarCount: counts[code] || 0 } }
            }),
          }
          m.addSource('states', { type: 'geojson', data: enhanced })
          m.addLayer({
            id: 'state-fill',
            type: 'fill',
            source: 'states',
            layout: {},
            paint: {
              'fill-color': [
                'interpolate', ['linear'], ['get', 'sarCount'],
                0, '#F5F5F5',
                1, '#FECACA',
                3, '#F87171',
                5, '#EF4444',
                10, '#B91C1C',
              ],
              'fill-opacity': 0.45,
            },
          }, 'waterway-label')
          m.addLayer({
            id: 'state-outline',
            type: 'line',
            source: 'states',
            paint: { 'line-color': '#D1D5DB', 'line-width': 0.5 },
          })
        } else {
          const src = m.getSource('states') as any
          const enhanced = {
            ...data,
            features: data.features.map((f: any) => {
              const code = getStateCode(f.properties?.name || '')
              return { ...f, properties: { ...f.properties, sarCount: counts[code] || 0 } }
            }),
          }
          src.setData(enhanced)
        }
      }).catch(() => {})
  }, [mapReady, geoSars])

  const categories = Array.from(new Set(geoSars.map(s => s.sar_category).filter(Boolean))) as string[]
  const filteredCount = geoSars.filter(s =>
    (riskFilter === 'all' || s.risk_rating === riskFilter) &&
    (categoryFilter === 'all' || s.sar_category === categoryFilter)
  ).length

  return (
    <div style={{ display: 'flex', gap: 16, height: 600 }}>
      <div style={{ flex: 1, position: 'relative', borderRadius: 8, overflow: 'hidden', border: '1px solid #E5E7EB' }}>
        {!MAPBOX_TOKEN && (
          <div style={{ position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',background:'#F9FAFB',zIndex:10 }}>
            <div style={{ textAlign:'center', color:'#6B7280', fontSize:14 }}>
              <div style={{ fontWeight:600, marginBottom:4 }}>Mapbox token not configured</div>
              <div>Set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN in environment</div>
            </div>
          </div>
        )}
        {geocoding && (
          <div style={{ position:'absolute',top:12,left:'50%',transform:'translateX(-50%)',background:'white',border:'1px solid #E5E7EB',borderRadius:6,padding:'6px 12px',fontSize:12,color:'#6B7280',zIndex:10,boxShadow:'0 1px 4px rgba(0,0,0,0.1)' }}>
            Geocoding addresses...
          </div>
        )}
        <div ref={mapContainer} style={{ width:'100%', height:'100%' }} />
        <div style={{ position:'absolute',bottom:12,left:12,background:'white',border:'1px solid #E5E7EB',borderRadius:6,padding:'8px 12px',fontSize:11,boxShadow:'0 1px 4px rgba(0,0,0,0.1)' }}>
          <div style={{ fontWeight:700,marginBottom:6,color:'#1B3A5C' }}>Risk Level</div>
          {([['Critical / High','#DC3545'],['Medium','#F5A623'],['Low','#28A745'],['Unknown','#6B7280']] as [string,string][]).map(([label,color])=>(
            <div key={label} style={{ display:'flex',alignItems:'center',gap:6,marginBottom:3 }}>
              <div style={{ width:10,height:10,borderRadius:'50%',background:color,border:'1px solid white',boxShadow:'0 0 2px rgba(0,0,0,0.2)' }} />
              <span style={{ color:'#374151' }}>{label}</span>
            </div>
          ))}
          <div style={{ marginTop:6,borderTop:'1px solid #F3F4F6',paddingTop:6 }}>
            <div style={{ display:'flex',alignItems:'center',gap:6,marginBottom:2 }}>
              <div style={{ width:12,height:12,borderRadius:'50%',background:'#DC3545',border:'2px solid white' }} />
              <span style={{ color:'#374151' }}>Exact address</span>
            </div>
            <div style={{ display:'flex',alignItems:'center',gap:6 }}>
              <div style={{ width:8,height:8,borderRadius:'50%',background:'#6B7280',border:'1px solid white',opacity:0.5 }} />
              <span style={{ color:'#9CA3AF' }}>State centroid (no address)</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ width:260,display:'flex',flexDirection:'column',gap:12 }}>
        <div style={{ background:'white',border:'1px solid #E5E7EB',borderRadius:8,padding:12 }}>
          <div style={{ fontWeight:700,fontSize:12,color:'#1B3A5C',marginBottom:8 }}>FILTERS</div>
          <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
            <div>
              <label style={{ fontSize:11,color:'#6B7280',display:'block',marginBottom:3 }}>Risk Rating</label>
              <select value={riskFilter} onChange={e=>setRiskFilter(e.target.value)}
                style={{ width:'100%',padding:'4px 8px',border:'1px solid #E5E7EB',borderRadius:4,fontSize:12 }}>
                <option value="all">All Risks</option>
                {['Critical','High','Medium','Low'].map(r=><option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:11,color:'#6B7280',display:'block',marginBottom:3 }}>SAR Category</label>
              <select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}
                style={{ width:'100%',padding:'4px 8px',border:'1px solid #E5E7EB',borderRadius:4,fontSize:12 }}>
                <option value="all">All Categories</option>
                {categories.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div style={{ marginTop:8,fontSize:11,color:'#6B7280' }}>
            Showing <strong>{filteredCount}</strong> of {geoSars.length} SARs
          </div>
        </div>

        {selected ? (
          <div style={{ background:'white',border:'1px solid #E5E7EB',borderRadius:8,padding:12,flex:1,overflow:'auto' }}>
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8 }}>
              <div style={{ fontWeight:700,fontSize:13,color:'#1B3A5C' }}>{selected.id}</div>
              <button onClick={()=>setSelected(null)} style={{ background:'none',border:'none',cursor:'pointer',color:'#6B7280',fontSize:16,lineHeight:1 }}>×</button>
            </div>
            {([
              ['Subject', selected.suspect_names],
              ['Address', selected.suspect_address],
              ['Loan #', selected.loan_number],
              ['State', selected.property_state],
              ['Category', selected.sar_category],
              ['Risk', selected.risk_rating],
              ['Amount', selected.amount_involved ? `$${selected.amount_involved.toLocaleString()}` : null],
              ['Status', selected.sar_status],
              ['Decision', selected.sar_decision],
            ] as [string, string | null][]).filter(([,v])=>v).map(([label,value])=>(
              <div key={label} style={{ marginBottom:6 }}>
                <div style={{ fontSize:10,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:'0.05em' }}>{label}</div>
                <div style={{ fontSize:12,color:'#1F2937' }}>{value}</div>
              </div>
            ))}
            {selected.narrative_summary && (
              <div style={{ marginTop:8,paddingTop:8,borderTop:'1px solid #F3F4F6' }}>
                <div style={{ fontSize:10,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:4 }}>Narrative</div>
                <div style={{ fontSize:11,color:'#374151',lineHeight:1.5 }}>{selected.narrative_summary.slice(0,200)}{selected.narrative_summary.length>200?'…':''}</div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ background:'#F9FAFB',border:'1px solid #E5E7EB',borderRadius:8,padding:12,flex:1,display:'flex',alignItems:'center',justifyContent:'center' }}>
            <div style={{ textAlign:'center',color:'#9CA3AF',fontSize:12 }}>
              <div style={{ marginBottom:4 }}>Click a pin to view SAR details</div>
            </div>
          </div>
        )}

        <div style={{ background:'white',border:'1px solid #E5E7EB',borderRadius:8,padding:12 }}>
          <div style={{ fontWeight:700,fontSize:12,color:'#1B3A5C',marginBottom:8 }}>TOP STATES</div>
          {(() => {
            const counts: Record<string,number> = {}
            geoSars.forEach(s=>{ if(s.property_state) counts[s.property_state]=(counts[s.property_state]||0)+1 })
            return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([state,count])=>(
              <div key={state} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4 }}>
                <span style={{ fontSize:12,color:'#374151' }}>{state}</span>
                <span style={{ fontSize:12,fontWeight:700,color:'#1B3A5C' }}>{count}</span>
              </div>
            ))
          })()}
          {!geoSars.length && <div style={{ fontSize:11,color:'#9CA3AF' }}>No SAR data</div>}
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
interface Props { clientId: string }

type ActiveTab = 'dashboard' | 'tracker' | 'investigation' | 'documents' | 'geography'

export default function SuspiciousActivityTrackerView({ clientId }: Props) {
  const { getClient } = useClients()
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'

  const [sars, setSars] = useState<SAR[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const [selectedSAR, setSelectedSAR] = useState<SAR | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [showWizard, setShowWizard] = useState(false)

  const fetchSARs = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/clients/${clientId}/suspicious-activity`)
      if (res.ok) {
        const data = await res.json()
        setSars(data.reports || [])
      }
    } catch {
      setSars([])
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { fetchSARs() }, [fetchSARs])

  const TABS: ReadonlyArray<ClientSubTab<ActiveTab>> = [
    { key: 'dashboard',     label: 'Dashboard',         Icon: Shield as any },
    { key: 'tracker',       label: 'SAR Tracker',        Icon: FileText as any },
    { key: 'investigation', label: 'Investigation Log',  Icon: Clock as any },
    { key: 'documents',     label: 'Documents',          Icon: Upload as any },
    { key: 'geography',     label: 'Geography',          Icon: MapPin as any },
  ]

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', color: C.gray900 }}>
      <ClientTabHeader<ActiveTab>
        title="Suspicious Activity Tracker"
        subtitle="BSA/AML SAR compliance — FinCEN reporting and case management"
        actions={
          <>
            <button onClick={fetchSARs} style={clientSecondaryButtonStyle}>
              <RefreshCw size={13} /> Refresh
            </button>
            {!isClientViewer && (
              <button onClick={() => setShowWizard(true)} style={clientPrimaryButtonStyle}>
                <Plus size={13} /> New SAR
              </button>
            )}
          </>
        }
        subTabs={TABS}
        activeSubTabKey={activeTab}
        onSubTabChange={(k) => setActiveTab(k)}
      />

      <div style={{ padding: 24 }}>
      {/* Tab content */}
      {activeTab === 'dashboard' && <DashboardTab sars={sars} />}
      {activeTab === 'tracker' && (
        <TrackerTab
          sars={sars}
          loading={loading}
          onSelectSAR={s => { setSelectedSAR(s); setShowDetail(true) }}
          onNewSAR={() => setShowWizard(true)}
          isReadOnly={isClientViewer}
        />
      )}
      {activeTab === 'investigation' && <InvestigationTab sars={sars} />}
      {activeTab === 'documents' && <DocumentsTab sars={sars} clientId={clientId} />}
      {activeTab === 'geography' && <GeographyTab sars={sars} clientId={clientId} />}

      {/* Detail drawer */}
      {showDetail && selectedSAR && (
        <SuspiciousActivityDetailView
          clientId={clientId}
          reportId={selectedSAR.id}
          onClose={() => { setShowDetail(false); setSelectedSAR(null); fetchSARs() }}
          isReadOnly={isClientViewer}
        />
      )}

      {/* New SAR wizard */}
      {showWizard && !isClientViewer && (
        <NewSARWizard
          clientId={clientId}
          onClose={() => setShowWizard(false)}
          onCreated={fetchSARs}
        />
      )}
      </div>
    </div>
  )
}
