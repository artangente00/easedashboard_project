'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  AlertTriangle, CheckCircle2, Clock, FileText, Upload,
  ChevronDown, X, Plus, Filter, Flag, Shield, AlertCircle,
  TrendingUp, Users, Building2, Download
} from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import ConsumerComplaintDetailView from './ConsumerComplaintDetailView'

// ─────────────────────────────────────────────────────────────
// Reference data
// ─────────────────────────────────────────────────────────────
const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' }, { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' }, { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' }, { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' }, { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' }, { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' }, { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' }, { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' }, { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' }, { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' }, { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' }, { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' }, { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' }, { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' }, { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

const COMPLAINT_SOURCES = [
  'CFPB', 'State Regulator', 'Internal Audit', 'Third-Party Vendor',
  'Consumer Complaint', 'OCC', 'FDIC', 'HUD', 'Other',
]
const COMPLAINT_TYPES = [
  'Loan Application Process', 'Underwriting Issues', 'Loan Closing Issues',
  'Escrow', 'Billing and Payment Issues', 'Mortgage Servicing',
  'CARES Act/Forbearance', 'Forced-Placed Insurance', 'Interest Rate Issues',
  'Loan Modification', 'Payoff and Prepayment', 'Late Fees and Penalties',
  'Credit Reporting', 'Foreclosure', 'Fraud or Misrepresentation',
  'Customer Service', 'Regulatory Violations', 'General Errors', 'Property Issues',
]
const DEADLINE_TYPES = ['QWR', 'RFI', 'NOE', 'CFPB', 'State', 'Direct']
const STATUSES = [
  'Identified', 'Under Review', 'Remediation Planned', 'In Progress',
  'Pending Validation', 'Closed', 'Closed - Accepted Risk', 'Closed - Not Applicable',
]
const ROOT_CAUSES = [
  'Policy Gap', 'Training Issue', 'System Limitation', 'Human Error', 'Vendor Failure',
]
const DEPARTMENTS = [
  'Compliance', 'Servicing', 'Originations', 'Loss Mitigation',
  'Default / Foreclosure', 'IT / Systems', 'Legal', 'Executive / C-Suite',
]
const CORRECTIVE_ACTION_TYPES = [
  'Policy Update', 'Training', 'System Change', 'Vendor Remediation', 'Process Change',
]
const IMPACT_TYPES = ['Financial', 'Consumer Harm', 'Regulatory', 'Reputational']
const INHERENT_RISKS = ['Low', 'Medium', 'High']
const BOARD_PERIODS = [
  'Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025',
  'Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026',
]
const REGULATION_CITATIONS = [
  'TILA / Reg Z', 'RESPA / Reg X', 'ECOA / Reg B', 'FCRA', 'HMDA / Reg C',
  'SAFE Act', 'GLBA', 'BSA/AML', 'UDAAP', 'Fair Lending', 'TRID',
  'ATR/QM', 'CARES Act', 'State Law', 'Other',
]
const DOC_TYPES = [
  'CFPB Response Letter', 'State Regulator Correspondence', 'Loan File',
  'Borrower Communication', 'QWR/RFI/NOE', 'Corrective Action Evidence',
  'Board Report', 'Monetary Relief Documentation', 'Other',
]

// ─────────────────────────────────────────────────────────────
// Interface
// ─────────────────────────────────────────────────────────────
interface Complaint {
  id: string
  client_id: string
  borrower_name: string
  borrower_address: string | null
  relationship_to_company: string | null
  loan_number: string | null
  channel_received: string | null
  source_type: string | null
  deadline_type: string | null
  date_received: string
  date_acknowledged: string | null
  response_sent_date: string | null
  date_resolved: string | null
  ack_deadline: string | null
  resolution_deadline: string | null
  timeliness_met: boolean
  timeliness_ack_met: boolean
  product_type: string | null
  property_state: string | null
  issue_category: string | null
  issue_subcategory: string | null
  regulator: string | null
  cfpb_case_id: string | null
  assigned_to_id: string | null
  department: string | null
  inherent_risk: string | null
  impact_type: string | null
  priority: string | null
  status: string
  consumer_harm_indicator: boolean
  udaap_risk_flag: boolean
  fair_lending_flag: boolean
  escalated_to_regulator: boolean
  escalation_date: string | null
  repeat_issue_flag: boolean
  related_prior_complaint_id: string | null
  monetary_relief_amount: number | null
  non_monetary_relief_description: string | null
  complaint_description: string | null
  root_cause: string | null
  corrective_action: string | null
  corrective_action_type: string | null
  preventive_action_summary: string | null
  resolution_summary: string | null
  resolution_category: string | null
  evidence_location: string | null
  validation_required: boolean
  validation_owner: string | null
  validation_date: string | null
  board_reporting_period: string | null
  board_visibility: boolean
  regulation_citation: string | null
  master_tracker_item_id: string | null
  reported_to_management: boolean
  reported_to_board: boolean
  created_at: string
  updated_at: string
  // Computed
  daysOpen?: number
  agingBucket?: '0-30' | '31-60' | '61-90' | '90+'
  timelinessStatus?: 'on_track' | 'warning' | 'critical' | 'overdue' | 'resolved_on_time' | 'resolved_late'
  daysToDeadline?: number
}

interface ComplaintDoc {
  id: string
  complaint_id: string
  document_type: string
  filename: string
  file_url: string
  uploaded_at: string
}

interface ConsumerComplaintTrackerViewProps {
  clientId: string
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
const RESOLVED_STATUSES = ['Closed', 'Closed - Accepted Risk', 'Closed - Not Applicable']

function computeTimeliness(c: Complaint): Pick<Complaint, 'daysOpen' | 'agingBucket' | 'timelinessStatus' | 'daysToDeadline'> {
  const now = new Date()
  const daysOpen = c.date_received
    ? Math.floor((now.getTime() - new Date(c.date_received).getTime()) / 86400000)
    : 0
  const agingBucket: Complaint['agingBucket'] =
    daysOpen <= 30 ? '0-30' : daysOpen <= 60 ? '31-60' : daysOpen <= 90 ? '61-90' : '90+'

  const isResolved = RESOLVED_STATUSES.includes(c.status)
  let timelinessStatus: Complaint['timelinessStatus'] = 'on_track'
  let daysToDeadline = 0

  if (isResolved) {
    timelinessStatus = c.timeliness_met ? 'resolved_on_time' : 'resolved_late'
  } else if (c.resolution_deadline) {
    const deadline = new Date(c.resolution_deadline)
    daysToDeadline = Math.ceil((deadline.getTime() - now.getTime()) / 86400000)
    timelinessStatus =
      daysToDeadline < 0 ? 'overdue'
      : daysToDeadline <= 7 ? 'critical'
      : daysToDeadline <= 14 ? 'warning'
      : 'on_track'
  }

  return { daysOpen, agingBucket, timelinessStatus, daysToDeadline }
}

function enrichComplaint(c: Complaint): Complaint {
  return { ...c, ...computeTimeliness(c) }
}

function fmt(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function riskColor(risk: string | null): string {
  if (risk === 'High') return '#DC3545'
  if (risk === 'Medium') return '#F97316'
  if (risk === 'Low') return '#16A34A'
  return '#6B7280'
}

function statusGroupColor(status: string): string {
  if (RESOLVED_STATUSES.includes(status)) return '#16A34A'
  if (status === 'In Progress' || status === 'Remediation Planned') return '#035F9E'
  if (status === 'Pending Validation') return '#F97316'
  if (status === 'Under Review') return '#2E75B6'
  return '#6B7280'
}

// ─────────────────────────────────────────────────────────────
// Timeliness badge
// ─────────────────────────────────────────────────────────────
function TimelinessBadge({ c }: { c: Complaint }) {
  const s = c.timelinessStatus
  const d = c.daysToDeadline ?? 0

  let bg = '#F0FDF4'; let color = '#166534'; let label = 'On Track'
  if (s === 'on_track') { bg = '#F0FDF4'; color = '#166534'; label = `On Track (${d}d)` }
  else if (s === 'warning') { bg = '#FFFBEB'; color = '#92400E'; label = `Due in ${d}d` }
  else if (s === 'critical') { bg = '#FEF2F2'; color = '#991B1B'; label = `CRITICAL ${d}d` }
  else if (s === 'overdue') { bg = '#DC3545'; color = '#fff'; label = `OVERDUE ${Math.abs(d)}d` }
  else if (s === 'resolved_on_time') { bg = '#F3F4F6'; color = '#374151'; label = 'Resolved On Time' }
  else if (s === 'resolved_late') { bg = '#FEF2F2'; color = '#991B1B'; label = 'Resolved Late' }

  return (
    <span style={{ background: bg, color, fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4, whiteSpace: 'nowrap' }}>
      {label}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// Flag chips
// ─────────────────────────────────────────────────────────────
function FlagChips({ c }: { c: Complaint }) {
  return (
    <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {c.udaap_risk_flag && <span style={{ background: '#FEE2E2', color: '#991B1B', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3 }}>UDAAP</span>}
      {c.consumer_harm_indicator && <span style={{ background: '#FEE2E2', color: '#991B1B', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3 }}>Harm</span>}
      {c.escalated_to_regulator && <span style={{ background: '#FEF3C7', color: '#92400E', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3 }}>Escalated</span>}
      {c.repeat_issue_flag && <span style={{ background: '#FEF3C7', color: '#92400E', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3 }}>Repeat</span>}
      {c.fair_lending_flag && <span style={{ background: '#EDE9FE', color: '#5B21B6', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3 }}>Fair Lending</span>}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// Mini bar chart helper
// ─────────────────────────────────────────────────────────────
function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div style={{ height: 8, background: '#F3F4F6', borderRadius: 4, overflow: 'hidden', width: '100%' }}>
      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 4 }} />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// KPI Card
// ─────────────────────────────────────────────────────────────
function KpiCard({ label, value, valueColor }: { label: string; value: string | number; valueColor?: string }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12,
      padding: 16, display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <span style={{ fontSize: 28, fontWeight: 700, color: valueColor || '#1B3A5C', lineHeight: 1.2 }}>{value}</span>
      <span style={{ fontSize: 12, color: '#6B7280' }}>{label}</span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// 4-Step Wizard
// ─────────────────────────────────────────────────────────────
interface WizardForm {
  // Step 1
  borrower_name: string
  borrower_address: string
  loan_number: string
  property_state: string
  date_received: string
  source_type: string
  issue_category: string
  deadline_type: string
  complaint_description: string
  // Step 2
  inherent_risk: string
  impact_type: string
  udaap_risk_flag: boolean
  consumer_harm_indicator: boolean
  fair_lending_flag: boolean
  escalated_to_regulator: boolean
  escalation_date: string
  repeat_issue_flag: boolean
  related_prior_complaint_id: string
  regulation_citation: string
  cfpb_case_id: string
  // Step 3
  assigned_to_id: string
  department: string
  date_acknowledged: string
  response_sent_date: string
  timeliness_ack_met: boolean
  root_cause: string
  corrective_action_type: string
  corrective_action: string
  preventive_action_summary: string
  // Step 4
  status: string
  resolution_category: string
  date_resolved: string
  timeliness_met: boolean
  monetary_relief_amount: string
  non_monetary_relief_description: string
  resolution_summary: string
  validation_required: boolean
  validation_owner: string
  validation_date: string
  board_visibility: boolean
  board_reporting_period: string
  evidence_location: string
  master_tracker_item_id: string
}

const WIZARD_DEFAULTS: WizardForm = {
  borrower_name: '', borrower_address: '', loan_number: '', property_state: '',
  date_received: '', source_type: '', issue_category: '', deadline_type: '',
  complaint_description: '', inherent_risk: '', impact_type: '', udaap_risk_flag: false,
  consumer_harm_indicator: false, fair_lending_flag: false, escalated_to_regulator: false,
  escalation_date: '', repeat_issue_flag: false, related_prior_complaint_id: '',
  regulation_citation: '', cfpb_case_id: '', assigned_to_id: '', department: '',
  date_acknowledged: '', response_sent_date: '', timeliness_ack_met: false, root_cause: '',
  corrective_action_type: '', corrective_action: '', preventive_action_summary: '',
  status: 'Identified', resolution_category: '', date_resolved: '', timeliness_met: false,
  monetary_relief_amount: '', non_monetary_relief_description: '', resolution_summary: '',
  validation_required: false, validation_owner: '', validation_date: '', board_visibility: false,
  board_reporting_period: '', evidence_location: '', master_tracker_item_id: '',
}

const DEADLINE_HELPER = 'QWR/RFI/NOE: 5 bus. days ack, 30 bus. days resolve  |  CFPB: 15/60 cal days  |  State: 10/30 cal days  |  Direct: 5/15 cal days'

const inputStyle: React.CSSProperties = {
  width: '100%', border: '1px solid #D1D5DB', borderRadius: 6, padding: '8px 10px',
  fontSize: 13, fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box',
  color: '#111827', background: '#fff',
}
const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4, display: 'block' }
const checkRowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0' }

interface NewComplaintWizardProps {
  clientId: string
  onClose: () => void
  onSaved: () => void
}

function NewComplaintWizard({ clientId, onClose, onSaved }: NewComplaintWizardProps) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<WizardForm>(WIZARD_DEFAULTS)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function set<K extends keyof WizardForm>(key: K, val: WizardForm[K]) {
    setForm(f => ({ ...f, [key]: val }))
  }

  async function submit() {
    setSaving(true)
    setError(null)
    try {
      const payload = {
        ...form,
        monetary_relief_amount: form.monetary_relief_amount ? parseFloat(form.monetary_relief_amount) : null,
      }
      const res = await fetch(`/api/clients/${clientId}/consumer-complaints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(await res.text())
      onSaved()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const stepTitles = ['Intake', 'Risk Assessment', 'Assignment & Response', 'Closure & Reporting']

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }} onClick={onClose}>
      <div style={{
        background: '#fff', borderRadius: 12, width: '100%', maxWidth: 640,
        maxHeight: '90vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#1B3A5C' }}>New Complaint — Step {step} of 4</div>
            <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>{stepTitles[step - 1]}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}><X size={20} /></button>
        </div>

        {/* Step indicators */}
        <div style={{ display: 'flex', gap: 0, padding: '12px 24px 0' }}>
          {[1, 2, 3, 4].map(s => (
            <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                background: s < step ? '#16A34A' : s === step ? '#035F9E' : '#E5E7EB',
                color: s <= step ? '#fff' : '#6B7280',
              }}>{s < step ? '✓' : s}</div>
              <div style={{ height: 3, width: '100%', background: s < step ? '#16A34A' : '#E5E7EB', display: s === 4 ? 'none' : undefined }} />
            </div>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Borrower Name *</label>
                  <input style={inputStyle} value={form.borrower_name} onChange={e => set('borrower_name', e.target.value)} placeholder="Full name" />
                </div>
                <div>
                  <label style={labelStyle}>Loan Number</label>
                  <input style={inputStyle} value={form.loan_number} onChange={e => set('loan_number', e.target.value)} placeholder="Optional" />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Borrower Address</label>
                <input style={inputStyle} value={form.borrower_address} onChange={e => set('borrower_address', e.target.value)} placeholder="Street, City, State ZIP" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Property State</label>
                  <select style={inputStyle} value={form.property_state} onChange={e => set('property_state', e.target.value)}>
                    <option value="">Select state</option>
                    {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Date Received *</label>
                  <input style={inputStyle} type="date" value={form.date_received} onChange={e => set('date_received', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Complaint Source *</label>
                  <select style={inputStyle} value={form.source_type} onChange={e => set('source_type', e.target.value)}>
                    <option value="">Select source</option>
                    {COMPLAINT_SOURCES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Complaint Type *</label>
                  <select style={inputStyle} value={form.issue_category} onChange={e => set('issue_category', e.target.value)}>
                    <option value="">Select type</option>
                    {COMPLAINT_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={labelStyle}>Deadline Type *</label>
                <select style={inputStyle} value={form.deadline_type} onChange={e => set('deadline_type', e.target.value)}>
                  <option value="">Select deadline type</option>
                  {DEADLINE_TYPES.map(d => <option key={d}>{d}</option>)}
                </select>
                {form.deadline_type && (
                  <div style={{ fontSize: 11, color: '#6B7280', marginTop: 6, padding: '6px 8px', background: '#F9FAFB', borderRadius: 4 }}>
                    {DEADLINE_HELPER}
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>Complaint Summary *</label>
                <textarea style={{ ...inputStyle, height: 80, resize: 'vertical' }} value={form.complaint_description} onChange={e => set('complaint_description', e.target.value)} placeholder="Describe the complaint in detail..." />
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Inherent Risk *</label>
                  <select style={inputStyle} value={form.inherent_risk} onChange={e => set('inherent_risk', e.target.value)}>
                    <option value="">Select risk level</option>
                    {INHERENT_RISKS.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Impact Type</label>
                  <select style={inputStyle} value={form.impact_type} onChange={e => set('impact_type', e.target.value)}>
                    <option value="">Select impact</option>
                    {IMPACT_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ padding: '12px 14px', background: '#F9FAFB', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.udaap_risk_flag} onChange={e => set('udaap_risk_flag', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>UDAAP Risk Flag — <span style={{ color: '#6B7280' }}>Flag for UDAAP pattern analysis</span></span>
                </label>
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.consumer_harm_indicator} onChange={e => set('consumer_harm_indicator', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>Consumer Harm Indicator — <span style={{ color: '#6B7280' }}>Consumer experienced financial or other harm</span></span>
                </label>
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.fair_lending_flag} onChange={e => set('fair_lending_flag', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>Fair Lending Flag — <span style={{ color: '#6B7280' }}>Potential fair lending / disparate treatment concern</span></span>
                </label>
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.escalated_to_regulator} onChange={e => set('escalated_to_regulator', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>Escalated to Regulator</span>
                </label>
                {form.escalated_to_regulator && (
                  <div style={{ marginLeft: 24 }}>
                    <label style={labelStyle}>Escalation Date</label>
                    <input style={inputStyle} type="date" value={form.escalation_date} onChange={e => set('escalation_date', e.target.value)} />
                  </div>
                )}
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.repeat_issue_flag} onChange={e => set('repeat_issue_flag', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>Repeat Issue Flag</span>
                </label>
                {form.repeat_issue_flag && (
                  <div style={{ marginLeft: 24 }}>
                    <label style={labelStyle}>Related Prior Complaint ID</label>
                    <input style={inputStyle} value={form.related_prior_complaint_id} onChange={e => set('related_prior_complaint_id', e.target.value)} placeholder="Complaint ID" />
                  </div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Regulation / Citation</label>
                  <select style={inputStyle} value={form.regulation_citation} onChange={e => set('regulation_citation', e.target.value)}>
                    <option value="">Select citation</option>
                    {REGULATION_CITATIONS.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                {form.source_type === 'CFPB' && (
                  <div>
                    <label style={labelStyle}>CFPB Case ID</label>
                    <input style={inputStyle} value={form.cfpb_case_id} onChange={e => set('cfpb_case_id', e.target.value)} placeholder="Case number" />
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Assigned To</label>
                  <input style={inputStyle} value={form.assigned_to_id} onChange={e => set('assigned_to_id', e.target.value)} placeholder="Owner name" />
                </div>
                <div>
                  <label style={labelStyle}>Department</label>
                  <select style={inputStyle} value={form.department} onChange={e => set('department', e.target.value)}>
                    <option value="">Select department</option>
                    {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Date Acknowledged</label>
                  <input style={inputStyle} type="date" value={form.date_acknowledged} onChange={e => set('date_acknowledged', e.target.value)} />
                </div>
                <div>
                  <label style={labelStyle}>Response Sent Date</label>
                  <input style={inputStyle} type="date" value={form.response_sent_date} onChange={e => set('response_sent_date', e.target.value)} />
                </div>
              </div>
              <label style={checkRowStyle}>
                <input type="checkbox" checked={form.timeliness_ack_met} onChange={e => set('timeliness_ack_met', e.target.checked)} />
                <span style={{ fontSize: 13 }}>Acknowledgment Timeliness Met</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Root Cause</label>
                  <select style={inputStyle} value={form.root_cause} onChange={e => set('root_cause', e.target.value)}>
                    <option value="">Select root cause</option>
                    {ROOT_CAUSES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Corrective Action Type</label>
                  <select style={inputStyle} value={form.corrective_action_type} onChange={e => set('corrective_action_type', e.target.value)}>
                    <option value="">Select type</option>
                    {CORRECTIVE_ACTION_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={labelStyle}>Corrective Action Summary</label>
                <textarea style={{ ...inputStyle, height: 72, resize: 'vertical' }} value={form.corrective_action} onChange={e => set('corrective_action', e.target.value)} placeholder="Describe corrective action taken..." />
              </div>
              <div>
                <label style={labelStyle}>Preventive Action Summary</label>
                <textarea style={{ ...inputStyle, height: 72, resize: 'vertical' }} value={form.preventive_action_summary} onChange={e => set('preventive_action_summary', e.target.value)} placeholder="Describe preventive measures..." />
              </div>
            </div>
          )}

          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select style={inputStyle} value={form.status} onChange={e => set('status', e.target.value)}>
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Resolution Category</label>
                  <input style={inputStyle} value={form.resolution_category} onChange={e => set('resolution_category', e.target.value)} placeholder="e.g. Error Corrected" />
                </div>
              </div>
              {RESOLVED_STATUSES.includes(form.status) && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Date Resolved</label>
                    <input style={inputStyle} type="date" value={form.date_resolved} onChange={e => set('date_resolved', e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 2 }}>
                    <label style={checkRowStyle}>
                      <input type="checkbox" checked={form.timeliness_met} onChange={e => set('timeliness_met', e.target.checked)} />
                      <span style={{ fontSize: 13 }}>Resolution Timeliness Met</span>
                    </label>
                  </div>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Monetary Relief Amount ($)</label>
                  <input style={inputStyle} type="number" value={form.monetary_relief_amount} onChange={e => set('monetary_relief_amount', e.target.value)} placeholder="0.00" />
                </div>
                <div>
                  <label style={labelStyle}>Master Tracker Item ID</label>
                  <input style={inputStyle} value={form.master_tracker_item_id} onChange={e => set('master_tracker_item_id', e.target.value)} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Non-Monetary Relief Description</label>
                <input style={inputStyle} value={form.non_monetary_relief_description} onChange={e => set('non_monetary_relief_description', e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Resolution Summary</label>
                <textarea style={{ ...inputStyle, height: 72, resize: 'vertical' }} value={form.resolution_summary} onChange={e => set('resolution_summary', e.target.value)} />
              </div>
              <div style={{ padding: '12px 14px', background: '#F9FAFB', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.validation_required} onChange={e => set('validation_required', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>Validation Required</span>
                </label>
                {form.validation_required && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginLeft: 24 }}>
                    <div>
                      <label style={labelStyle}>Validation Owner</label>
                      <input style={inputStyle} value={form.validation_owner} onChange={e => set('validation_owner', e.target.value)} />
                    </div>
                    <div>
                      <label style={labelStyle}>Validation Date</label>
                      <input style={inputStyle} type="date" value={form.validation_date} onChange={e => set('validation_date', e.target.value)} />
                    </div>
                  </div>
                )}
                <label style={checkRowStyle}>
                  <input type="checkbox" checked={form.board_visibility} onChange={e => set('board_visibility', e.target.checked)} />
                  <span style={{ fontSize: 13 }}>Include in Board Reporting</span>
                </label>
                {form.board_visibility && (
                  <div style={{ marginLeft: 24 }}>
                    <label style={labelStyle}>Board Reporting Period</label>
                    <select style={inputStyle} value={form.board_reporting_period} onChange={e => set('board_reporting_period', e.target.value)}>
                      <option value="">Select period</option>
                      {BOARD_PERIODS.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>Evidence Location</label>
                <input style={inputStyle} value={form.evidence_location} onChange={e => set('evidence_location', e.target.value)} placeholder="Document reference or file path" />
              </div>
              {error && <div style={{ color: '#DC3545', fontSize: 13, padding: '8px 10px', background: '#FEF2F2', borderRadius: 6 }}>{error}</div>}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            onClick={() => step > 1 ? setStep(s => s - 1) : onClose()}
            style={{ padding: '8px 20px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 13, color: '#374151' }}
          >
            {step === 1 ? 'Cancel' : 'Back'}
          </button>
          {step < 4 ? (
            <button
              onClick={() => {
                // Only enforce fields the DB actually requires NOT NULL. Everything
                // else (source type, issue category, deadline type) gets defaulted
                // server-side if blank.
                const missing: string[] = []
                if (step === 1) {
                  if (!form.borrower_name.trim()) missing.push('Borrower Name')
                  if (!form.date_received) missing.push('Date Received')
                }
                if (missing.length) {
                  setError(`Required on this step: ${missing.join(', ')}`)
                  return
                }
                setError(null)
                setStep(s => s + 1)
              }}
              style={{ padding: '8px 24px', border: 'none', borderRadius: 6, background: '#035F9E', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={saving}
              style={{ padding: '8px 24px', border: 'none', borderRadius: 6, background: saving ? '#9CA3AF' : '#16A34A', color: '#fff', cursor: saving ? 'default' : 'pointer', fontSize: 13, fontWeight: 600 }}
            >
              {saving ? 'Saving...' : 'Submit Complaint'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Documents tab
// ─────────────────────────────────────────────────────────────
function DocumentsTab({ complaints, clientId }: { complaints: Complaint[]; clientId: string }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [docsMap, setDocsMap] = useState<Record<string, ComplaintDoc[]>>({})
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({})
  const [uploadMap, setUploadMap] = useState<Record<string, { type: string; file: File | null }>>({})
  const [uploadingMap, setUploadingMap] = useState<Record<string, boolean>>({})
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  async function toggleExpand(id: string): Promise<void> {
    const next = new Set(expanded)
    if (next.has(id)) { next.delete(id); setExpanded(next); return }
    next.add(id)
    setExpanded(next)
    if (!docsMap[id]) {
      setLoadingMap(m => ({ ...m, [id]: true }))
      try {
        const res = await fetch(`/api/clients/${clientId}/consumer-complaints/${id}/documents`)
        if (res.ok) { const data = await res.json(); setDocsMap(m => ({ ...m, [id]: data })) }
      } finally {
        setLoadingMap(m => ({ ...m, [id]: false }))
      }
    }
  }

  async function uploadDoc(id: string) {
    const u = uploadMap[id]
    if (!u?.file || !u.type) return
    setUploadingMap(m => ({ ...m, [id]: true }))
    try {
      const fd = new FormData()
      fd.append('file', u.file)
      fd.append('document_type', u.type)
      const res = await fetch(`/api/clients/${clientId}/consumer-complaints/${id}/documents`, { method: 'POST', body: fd })
      if (res.ok) {
        const newDoc: ComplaintDoc = await res.json()
        setDocsMap(m => ({ ...m, [id]: [...(m[id] || []), newDoc] }))
        setUploadMap(m => ({ ...m, [id]: { type: '', file: null } }))
        if (fileRefs.current[id]) fileRefs.current[id]!.value = ''
      }
    } finally {
      setUploadingMap(m => ({ ...m, [id]: false }))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {complaints.length === 0 && (
        <div style={{ textAlign: 'center', padding: 48, color: '#6B7280', fontSize: 14 }}>No complaints found.</div>
      )}
      {complaints.map(c => {
        const isOpen = expanded.has(c.id)
        const docs = docsMap[c.id] || []
        const loading = loadingMap[c.id]
        const up = uploadMap[c.id] || { type: '', file: null }
        const uploading = uploadingMap[c.id]

        return (
          <div key={c.id} style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
            <div
              onClick={() => toggleExpand(c.id)}
              style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', cursor: 'pointer', gap: 12, background: isOpen ? '#F9FAFB' : '#fff' }}
            >
              <div style={{ flex: 1, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#1B3A5C', fontFamily: 'monospace' }}>{c.id.slice(0, 8).toUpperCase()}</span>
                <span style={{ fontSize: 13 }}>{c.borrower_name}</span>
                <span style={{ fontSize: 12, color: '#6B7280' }}>{c.issue_category || '—'}</span>
              </div>
              <span style={{
                background: '#EFF6FF', color: '#035F9E', fontSize: 11, fontWeight: 700,
                padding: '2px 8px', borderRadius: 10,
              }}>{docs.length} docs</span>
              <ChevronDown size={16} style={{ color: '#6B7280', transform: isOpen ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
            </div>

            {isOpen && (
              <div style={{ padding: '0 16px 16px', borderTop: '1px solid #E5E7EB' }}>
                {loading ? (
                  <div style={{ padding: '16px 0', color: '#6B7280', fontSize: 13 }}>Loading documents...</div>
                ) : (
                  <>
                    {docs.length === 0 && <div style={{ padding: '12px 0', color: '#9CA3AF', fontSize: 13 }}>No documents uploaded yet.</div>}
                    {docs.map(doc => (
                      <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F3F4F6' }}>
                        <FileText size={16} color="#2E75B6" />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>{doc.filename}</div>
                          <div style={{ fontSize: 11, color: '#6B7280' }}>{doc.document_type} · {fmt(doc.uploaded_at)}</div>
                        </div>
                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: '#035F9E', textDecoration: 'none' }}>Download</a>
                      </div>
                    ))}

                    {/* Upload row */}
                    <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        style={{ ...inputStyle, width: 200, fontSize: 12 }}
                        value={up.type}
                        onChange={e => setUploadMap(m => ({ ...m, [c.id]: { ...up, type: e.target.value } }))}
                      >
                        <option value="">Document type...</option>
                        {DOC_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                      <input
                        type="file"
                        ref={el => { fileRefs.current[c.id] = el }}
                        style={{ fontSize: 12 }}
                        onChange={e => setUploadMap(m => ({ ...m, [c.id]: { ...up, file: e.target.files?.[0] || null } }))}
                      />
                      <button
                        onClick={() => uploadDoc(c.id)}
                        disabled={!up.file || !up.type || uploading}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 6,
                          padding: '6px 14px', border: 'none', borderRadius: 6,
                          background: (!up.file || !up.type || uploading) ? '#9CA3AF' : '#035F9E',
                          color: '#fff', cursor: (!up.file || !up.type || uploading) ? 'default' : 'pointer',
                          fontSize: 12, fontWeight: 600,
                        }}
                      >
                        <Upload size={13} /> {uploading ? 'Uploading...' : 'Upload'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Root Cause & Actions tab
// ─────────────────────────────────────────────────────────────
function RootCauseTab({ complaints }: { complaints: Complaint[] }) {
  const groups: Record<string, Complaint[]> = {}
  for (const c of complaints) {
    const key = c.root_cause || '__unassigned__'
    if (!groups[key]) groups[key] = []
    groups[key].push(c)
  }

  function validationBadge(c: Complaint) {
    if (c.corrective_action && c.validation_date) {
      return <span style={{ background: '#F0FDF4', color: '#166534', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>Validated</span>
    }
    if (c.corrective_action && c.validation_required) {
      return <span style={{ background: '#FFFBEB', color: '#92400E', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>Awaiting Validation</span>
    }
    if (c.corrective_action) {
      return <span style={{ background: '#EFF6FF', color: '#1D4ED8', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>Action Taken</span>
    }
    return <span style={{ background: '#FEF2F2', color: '#991B1B', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>No Action</span>
  }

  const sortedKeys = Object.keys(groups).sort((a, b) => {
    if (a === '__unassigned__') return 1
    if (b === '__unassigned__') return -1
    return (groups[b]?.length ?? 0) - (groups[a]?.length ?? 0)
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {sortedKeys.map(key => {
        const group = groups[key] ?? []
        const isUnassigned = key === '__unassigned__'
        const totalRelief = group.reduce((s, c) => s + (c.monetary_relief_amount || 0), 0)

        return (
          <div key={key} style={{ border: `1px solid ${isUnassigned ? '#E5E7EB' : '#DBEAFE'}`, borderRadius: 8, overflow: 'hidden' }}>
            {/* Group header */}
            <div style={{
              padding: '12px 16px', display: 'flex', gap: 16, alignItems: 'center',
              background: isUnassigned ? '#F9FAFB' : '#EFF6FF',
            }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: isUnassigned ? '#6B7280' : '#1B3A5C' }}>
                {isUnassigned ? 'Root Cause Not Assigned' : key}
              </span>
              <span style={{ fontSize: 12, color: '#6B7280' }}>{group.length} complaint{group.length !== 1 ? 's' : ''}</span>
              {totalRelief > 0 && (
                <span style={{ fontSize: 12, color: '#DC3545', fontWeight: 600 }}>
                  ${totalRelief.toLocaleString()} total relief
                </span>
              )}
            </div>

            {/* Complaints in group */}
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#F9FAFB', borderTop: '1px solid #E5E7EB' }}>
                  {['ID', 'Borrower', 'Status', 'Action Type', 'Corrective Action', 'Validation'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 11, color: '#6B7280', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.map((c, i) => (
                  <tr key={c.id} style={{ borderTop: '1px solid #F3F4F6', background: i % 2 === 0 ? '#fff' : '#FAFAFA' }}>
                    <td style={{ padding: '10px 12px', fontSize: 12, fontFamily: 'monospace', color: '#035F9E' }}>{c.id.slice(0, 8).toUpperCase()}</td>
                    <td style={{ padding: '10px 12px', fontSize: 13 }}>{c.borrower_name}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ background: `${statusGroupColor(c.status)}20`, color: statusGroupColor(c.status), fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: 12, color: '#374151' }}>{c.corrective_action_type || '—'}</td>
                    <td style={{ padding: '10px 12px', fontSize: 12, color: '#374151', maxWidth: 200 }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.corrective_action || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>{validationBadge(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Dashboard tab
// ─────────────────────────────────────────────────────────────
function DashboardTab({ complaints }: { complaints: Complaint[] }) {
  const open = complaints.filter(c => !RESOLVED_STATUSES.includes(c.status))
  const resolved = complaints.filter(c => RESOLVED_STATUSES.includes(c.status))
  const highRisk = open.filter(c => c.inherent_risk === 'High')
  const overdue = open.filter(c => c.timelinessStatus === 'overdue')
  const aged90 = open.filter(c => c.agingBucket === '90+')
  const closureRate = complaints.length > 0 ? Math.round((resolved.length / complaints.length) * 100) : 0
  const avgDaysOpen = open.length > 0
    ? Math.round(open.reduce((s, c) => s + (c.daysOpen || 0), 0) / open.length)
    : 0
  const udaapFlagged = complaints.filter(c => c.udaap_risk_flag).length
  const escalated = complaints.filter(c => c.escalated_to_regulator).length

  // Alert items
  const alertItems = complaints.filter(c =>
    c.timelinessStatus === 'overdue' || c.udaap_risk_flag || c.consumer_harm_indicator
  )

  // Status breakdown
  const statusCounts: Record<string, number> = {}
  for (const c of complaints) statusCounts[c.status] = (statusCounts[c.status] || 0) + 1

  // Risk distribution
  const riskCounts = { High: 0, Medium: 0, Low: 0, Unset: 0 }
  for (const c of open) {
    if (c.inherent_risk === 'High') riskCounts.High++
    else if (c.inherent_risk === 'Medium') riskCounts.Medium++
    else if (c.inherent_risk === 'Low') riskCounts.Low++
    else riskCounts.Unset++
  }

  // Aging
  const agingCounts = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }
  for (const c of open) if (c.agingBucket) agingCounts[c.agingBucket]++
  const agingMax = Math.max(...Object.values(agingCounts), 1)

  // Root cause top 5
  const rcCounts: Record<string, number> = {}
  for (const c of complaints) if (c.root_cause) rcCounts[c.root_cause] = (rcCounts[c.root_cause] || 0) + 1
  const topRC = Object.entries(rcCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const rcMax = topRC.length > 0 ? topRC[0]![1] : 1

  // Department accountability (open)
  const deptCounts: Record<string, number> = {}
  for (const c of open) if (c.department) deptCounts[c.department] = (deptCounts[c.department] || 0) + 1
  const deptEntries = Object.entries(deptCounts).sort((a, b) => b[1] - a[1])

  // Source breakdown
  const sourceCounts: Record<string, number> = {}
  for (const c of complaints) if (c.source_type) sourceCounts[c.source_type] = (sourceCounts[c.source_type] || 0) + 1

  // Metrics
  const resolvedWithDate = resolved.filter(c => c.date_received && c.date_resolved)
  const avgDaysResolve = resolvedWithDate.length > 0
    ? Math.round(resolvedWithDate.reduce((s, c) => {
        return s + Math.floor((new Date(c.date_resolved!).getTime() - new Date(c.date_received).getTime()) / 86400000)
      }, 0) / resolvedWithDate.length)
    : 0
  const timelinessCompliant = resolved.filter(c => c.timeliness_met).length
  const timelinessRate = resolved.length > 0 ? Math.round((timelinessCompliant / resolved.length) * 100) : 0
  const repeatIssues = complaints.filter(c => c.repeat_issue_flag).length
  const evidenceDoc = complaints.filter(c => c.evidence_location).length

  const awaitingResponse = open.filter(c => !c.date_acknowledged).length
  const timelinessNotMet = complaints.filter(c => RESOLVED_STATUSES.includes(c.status) && !c.timeliness_met).length
  const consumerHarm = complaints.filter(c => c.consumer_harm_indicator).length

  const sectionCard: React.CSSProperties = {
    background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: 16,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* KPI cards — Row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <KpiCard label="Total Open" value={open.length} valueColor="#1B3A5C" />
        <KpiCard label="Open High Risk" value={highRisk.length} valueColor={highRisk.length > 0 ? '#DC3545' : '#16A34A'} />
        <KpiCard label="Items Past Due" value={overdue.length} valueColor={overdue.length > 0 ? '#DC3545' : '#16A34A'} />
        <KpiCard label="Aged 90+ Days" value={aged90.length} valueColor={aged90.length > 0 ? '#F97316' : '#16A34A'} />
      </div>
      {/* KPI cards — Row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <KpiCard label="Closure Rate" value={`${closureRate}%`} valueColor={closureRate >= 70 ? '#16A34A' : '#F97316'} />
        <KpiCard label="Avg Days Open" value={avgDaysOpen} valueColor={avgDaysOpen > 60 ? '#DC3545' : avgDaysOpen > 30 ? '#F97316' : '#16A34A'} />
        <KpiCard label="UDAAP Flagged" value={udaapFlagged} valueColor={udaapFlagged > 0 ? '#DC3545' : '#16A34A'} />
        <KpiCard label="Escalated to Regulator" value={escalated} valueColor={escalated > 0 ? '#DC3545' : '#16A34A'} />
      </div>

      {/* Alert banner */}
      {alertItems.length > 0 && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <AlertTriangle size={16} color="#DC3545" />
            <span style={{ fontWeight: 700, fontSize: 13, color: '#991B1B' }}>
              {alertItems.length} complaint{alertItems.length !== 1 ? 's' : ''} require immediate attention
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {alertItems.slice(0, 5).map(c => (
              <div key={c.id} style={{ fontSize: 12, color: '#7F1D1D', display: 'flex', gap: 8 }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{c.id.slice(0, 8).toUpperCase()}</span>
                <span>{c.borrower_name}</span>
                <span style={{ color: '#9CA3AF' }}>—</span>
                <span>{c.issue_category || c.source_type || 'Complaint'}</span>
                {c.timelinessStatus === 'overdue' && <span style={{ fontWeight: 600, color: '#DC3545' }}>OVERDUE</span>}
                {c.udaap_risk_flag && <span style={{ fontWeight: 600, color: '#DC3545' }}>UDAAP</span>}
                {c.consumer_harm_indicator && <span style={{ fontWeight: 600, color: '#DC3545' }}>Harm</span>}
              </div>
            ))}
            {alertItems.length > 5 && <div style={{ fontSize: 12, color: '#9CA3AF' }}>...and {alertItems.length - 5} more</div>}
          </div>
        </div>
      )}

      {/* 3-column analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        {/* Status breakdown */}
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Status Breakdown</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {Object.entries(statusCounts).sort((a, b) => b[1] - a[1]).map(([status, count]) => (
                <tr key={status}>
                  <td style={{ padding: '5px 0', fontSize: 12 }}>
                    <span style={{ background: `${statusGroupColor(status)}20`, color: statusGroupColor(status), fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 3 }}>
                      {status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, fontSize: 13, color: '#1B3A5C', padding: '5px 0' }}>{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Risk distribution */}
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Risk Distribution (Open)</div>
          {[
            { label: 'High', count: riskCounts.High, color: '#DC3545' },
            { label: 'Medium', count: riskCounts.Medium, color: '#F97316' },
            { label: 'Low', count: riskCounts.Low, color: '#16A34A' },
            { label: 'Unset', count: riskCounts.Unset, color: '#9CA3AF' },
          ].map(({ label, count, color }) => (
            <div key={label} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#374151' }}>{label}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color }}>{count}</span>
              </div>
              <MiniBar value={count} max={open.length || 1} color={color} />
            </div>
          ))}
        </div>

        {/* Response flags */}
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Complaint Response Flags</div>
          {[
            { label: 'Awaiting Acknowledgment', count: awaitingResponse, color: '#F97316' },
            { label: 'Overdue', count: overdue.length, color: '#DC3545' },
            { label: 'Timeliness Not Met', count: timelinessNotMet, color: '#DC3545' },
            { label: 'UDAAP Flagged', count: udaapFlagged, color: '#DC3545' },
            { label: 'Escalated', count: escalated, color: '#F97316' },
            { label: 'Consumer Harm', count: consumerHarm, color: '#DC3545' },
          ].map(({ label, count, color }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #F3F4F6' }}>
              <span style={{ fontSize: 12, color: '#374151' }}>{label}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: count > 0 ? color : '#16A34A' }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Lower 3-column */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        {/* Aging analysis */}
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Aging Analysis (Open)</div>
          {([['0-30', '#16A34A'], ['31-60', '#2E75B6'], ['61-90', '#F97316'], ['90+', '#DC3545']] as const).map(([bucket, color]) => (
            <div key={bucket} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#374151' }}>{bucket} days</span>
                <span style={{ fontSize: 12, fontWeight: 700, color }}>{agingCounts[bucket as keyof typeof agingCounts]}</span>
              </div>
              <MiniBar value={agingCounts[bucket as keyof typeof agingCounts]} max={agingMax} color={color} />
            </div>
          ))}
        </div>

        {/* Root cause analysis */}
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Root Cause Analysis (Top 5)</div>
          {topRC.length === 0 && <div style={{ fontSize: 12, color: '#9CA3AF' }}>No root cause data.</div>}
          {topRC.map(([rc, count]) => (
            <div key={rc} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#374151' }}>{rc}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#1B3A5C' }}>{count}</span>
              </div>
              <MiniBar value={count} max={rcMax} color="#035F9E" />
            </div>
          ))}
        </div>

        {/* Department accountability */}
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Department Accountability (Open)</div>
          {deptEntries.length === 0 && <div style={{ fontSize: 12, color: '#9CA3AF' }}>No department data.</div>}
          {deptEntries.map(([dept, count]) => (
            <div key={dept} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #F3F4F6' }}>
              <span style={{ fontSize: 12, color: '#374151' }}>{dept}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#1B3A5C' }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom: source + metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Source Breakdown</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', fontSize: 11, color: '#6B7280', paddingBottom: 6, fontWeight: 600 }}>Source</th>
                <th style={{ textAlign: 'right', fontSize: 11, color: '#6B7280', paddingBottom: 6, fontWeight: 600 }}>Count</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(sourceCounts).sort((a, b) => b[1] - a[1]).map(([src, cnt]) => (
                <tr key={src}>
                  <td style={{ fontSize: 12, padding: '4px 0', color: '#374151' }}>{src}</td>
                  <td style={{ fontSize: 12, fontWeight: 700, color: '#1B3A5C', textAlign: 'right' }}>{cnt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={sectionCard}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', marginBottom: 12 }}>Complaint Metrics</div>
          {[
            { label: 'Total Complaints', value: complaints.length.toString() },
            { label: 'Open', value: open.length.toString() },
            { label: 'Avg Days to Resolve', value: `${avgDaysResolve}d` },
            { label: 'Timeliness Compliance Rate', value: `${timelinessRate}%` },
            { label: 'Repeat Issues Flagged', value: repeatIssues.toString() },
            { label: 'Evidence Documented', value: evidenceDoc.toString() },
          ].map(({ label, value }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #F3F4F6' }}>
              <span style={{ fontSize: 12, color: '#374151' }}>{label}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C' }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────
export default function ConsumerComplaintTrackerView({ clientId }: ConsumerComplaintTrackerViewProps) {
  const { getClient } = useClients()
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const client = getClient(clientId)

  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'log' | 'rootcause' | 'documents'>('dashboard')

  // Detail drawer
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  // Wizard
  const [showWizard, setShowWizard] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [filterSource, setFilterSource] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterRisk, setFilterRisk] = useState('all')
  const [filterDept, setFilterDept] = useState('all')
  const [filterState, setFilterState] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => { fetchComplaints() }, [clientId])

  async function fetchComplaints() {
    try {
      setLoading(true)
      const res = await fetch(`/api/clients/${clientId}/consumer-complaints`)
      if (res.ok) {
        const data = await res.json()
        // Backend may return either a raw array or `{ items: [...] }` (paginated).
        // Without this guard, a paginated response triggers
        // "data.map is not a function" and crashes the Complaints tab.
        const list: Complaint[] = Array.isArray(data) ? data : (data?.items ?? [])
        setComplaints(list.map(enrichComplaint))
      }
    } catch (e) {
      console.error('Failed to fetch complaints', e)
    } finally {
      setLoading(false)
    }
  }

  // Filtered complaints for log tab
  const filtered = complaints.filter(c => {
    if (search) {
      const s = search.toLowerCase()
      if (!c.borrower_name.toLowerCase().includes(s) && !(c.loan_number || '').toLowerCase().includes(s)) return false
    }
    if (filterSource !== 'all' && c.source_type !== filterSource) return false
    if (filterType !== 'all' && c.issue_category !== filterType) return false
    if (filterStatus !== 'all' && c.status !== filterStatus) return false
    if (filterRisk !== 'all' && c.inherent_risk !== filterRisk) return false
    if (filterDept !== 'all' && c.department !== filterDept) return false
    if (filterState !== 'all' && c.property_state !== filterState) return false
    if (dateFrom && c.date_received < dateFrom) return false
    if (dateTo && c.date_received > dateTo) return false
    return true
  })

  const tabs = [
    { key: 'dashboard', label: 'Dashboard', Icon: TrendingUp },
    { key: 'log', label: 'Complaint Log', Icon: FileText },
    { key: 'rootcause', label: 'Root Cause & Actions', Icon: Shield },
    { key: 'documents', label: 'Documents', Icon: Upload },
  ] as const

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '10px 12px', fontSize: 11,
    color: '#6B7280', fontWeight: 600, whiteSpace: 'nowrap',
    borderBottom: '2px solid #E5E7EB', background: '#F9FAFB',
  }
  const tdStyle: React.CSSProperties = {
    padding: '10px 12px', fontSize: 13, verticalAlign: 'middle',
    borderBottom: '1px solid #F3F4F6',
  }

  const handleExportExcel = async () => {
    const ExcelJS = (await import('exceljs')).default
    const wb = new ExcelJS.Workbook()
    wb.creator = 'EASE Compliance Advisors'
    wb.created = new Date()

    const ws = wb.addWorksheet('Complaint Log')

    ws.columns = [
      { header: 'Complaint ID',             key: 'id',                         width: 18 },
      { header: 'Borrower Name',            key: 'borrower_name',              width: 25 },
      { header: 'Borrower Address',         key: 'borrower_address',           width: 30 },
      { header: 'Property State',           key: 'property_state',             width: 15 },
      { header: 'Loan Number',              key: 'loan_number',                width: 16 },
      { header: 'Complaint Source',         key: 'source_type',                width: 22 },
      { header: 'Complaint Type',           key: 'issue_category',             width: 28 },
      { header: 'Deadline Type',            key: 'deadline_type',              width: 14 },
      { header: 'Summary',                  key: 'complaint_description',      width: 50 },
      { header: 'Date Received',            key: 'date_received',              width: 16 },
      { header: 'Acknowledgement Date',     key: 'date_acknowledged',          width: 18 },
      { header: 'Ack Deadline',             key: 'ack_deadline',               width: 16 },
      { header: 'Timeliness Ack Met',       key: 'timeliness_ack_met',         width: 16 },
      { header: 'Response Sent Date',       key: 'response_sent_date',         width: 18 },
      { header: 'Resolution Deadline',      key: 'resolution_deadline',        width: 18 },
      { header: 'Timeliness Met',           key: 'timeliness_met',             width: 14 },
      { header: 'Days Open',               key: 'daysOpen',                   width: 12 },
      { header: 'Aging Bucket',            key: 'agingBucket',                width: 12 },
      { header: 'Inherent Risk',           key: 'inherent_risk',              width: 14 },
      { header: 'Impact Type',             key: 'impact_type',                width: 18 },
      { header: 'UDAAP Risk Flag',         key: 'udaap_risk_flag',            width: 14 },
      { header: 'Consumer Harm',           key: 'consumer_harm_indicator',    width: 14 },
      { header: 'Fair Lending Flag',       key: 'fair_lending_flag',          width: 14 },
      { header: 'Escalated to Regulator',  key: 'escalated_to_regulator',     width: 18 },
      { header: 'Repeat Issue',            key: 'repeat_issue_flag',          width: 12 },
      { header: 'Primary Owner',           key: 'assigned_to_id',             width: 20 },
      { header: 'Department',              key: 'department',                 width: 20 },
      { header: 'Status',                  key: 'status',                     width: 22 },
      { header: 'Root Cause',             key: 'root_cause',                 width: 22 },
      { header: 'Corrective Action Type',  key: 'corrective_action_type',     width: 24 },
      { header: 'Corrective Action',       key: 'corrective_action',          width: 50 },
      { header: 'Preventive Action',       key: 'preventive_action_summary',  width: 50 },
      { header: 'Resolution Category',     key: 'resolution_category',        width: 22 },
      { header: 'Date Resolved',          key: 'date_resolved',              width: 16 },
      { header: 'Monetary Relief ($)',     key: 'monetary_relief_amount',     width: 18 },
      { header: 'Resolution Summary',      key: 'resolution_summary',         width: 50 },
      { header: 'Validation Required',     key: 'validation_required',        width: 16 },
      { header: 'Validation Date',        key: 'validation_date',            width: 16 },
      { header: 'Board Period',           key: 'board_reporting_period',     width: 16 },
      { header: 'Board Visibility',       key: 'board_visibility',           width: 14 },
      { header: 'Regulation Citation',    key: 'regulation_citation',        width: 22 },
      { header: 'CFPB Case ID',          key: 'cfpb_case_id',               width: 18 },
      { header: 'Notes',                  key: 'notes',                      width: 50 },
    ]

    const headerRow = ws.getRow(1)
    headerRow.eachCell(cell => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B3A5C' } }
      cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 10 }
      cell.alignment = { vertical: 'middle', wrapText: true }
    })
    headerRow.height = 30

    const fmt = (d: string | null | undefined) => d ? new Date(d).toLocaleDateString() : ''
    const yn = (b: boolean | undefined) => b ? 'Yes' : 'No'

    complaints.forEach((c, idx) => {
      const row = ws.addRow({
        id: c.id,
        borrower_name: c.borrower_name,
        borrower_address: (c as any).borrower_address || '',
        property_state: c.property_state || '',
        loan_number: c.loan_number || '',
        source_type: c.source_type || '',
        issue_category: c.issue_category || '',
        deadline_type: (c as any).deadline_type || '',
        complaint_description: c.complaint_description || '',
        date_received: fmt(c.date_received),
        date_acknowledged: fmt(c.date_acknowledged),
        ack_deadline: fmt(c.ack_deadline),
        timeliness_ack_met: yn((c as any).timeliness_ack_met),
        response_sent_date: fmt((c as any).response_sent_date),
        resolution_deadline: fmt(c.resolution_deadline),
        timeliness_met: yn((c as any).timeliness_met),
        daysOpen: (c as any).daysOpen || '',
        agingBucket: (c as any).agingBucket || '',
        inherent_risk: (c as any).inherent_risk || '',
        impact_type: (c as any).impact_type || '',
        udaap_risk_flag: yn((c as any).udaap_risk_flag),
        consumer_harm_indicator: yn((c as any).consumer_harm_indicator),
        fair_lending_flag: yn((c as any).fair_lending_flag),
        escalated_to_regulator: yn((c as any).escalated_to_regulator),
        repeat_issue_flag: yn((c as any).repeat_issue_flag),
        assigned_to_id: c.assigned_to_id || '',
        department: (c as any).department || '',
        status: c.status,
        root_cause: c.root_cause || '',
        corrective_action_type: (c as any).corrective_action_type || '',
        corrective_action: c.corrective_action || '',
        preventive_action_summary: (c as any).preventive_action_summary || '',
        resolution_category: (c as any).resolution_category || '',
        date_resolved: fmt(c.date_resolved),
        monetary_relief_amount: c.monetary_relief_amount || '',
        resolution_summary: c.resolution_summary || '',
        validation_required: yn((c as any).validation_required),
        validation_date: fmt((c as any).validation_date),
        board_reporting_period: (c as any).board_reporting_period || '',
        board_visibility: yn((c as any).board_visibility),
        regulation_citation: (c as any).regulation_citation || '',
        cfpb_case_id: c.cfpb_case_id || '',
        notes: c.resolution_summary || '',
      })
      if (idx % 2 === 1) {
        row.eachCell(cell => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } }
        })
      }
      if ((c as any).udaap_risk_flag) row.getCell('udaap_risk_flag').font = { color: { argb: 'FFDC3545' }, bold: true }
      if ((c as any).consumer_harm_indicator) row.getCell('consumer_harm_indicator').font = { color: { argb: 'FFDC3545' }, bold: true }
      row.height = 20
    })

    ws.views = [{ state: 'frozen', ySplit: 1 }]

    const ws2 = wb.addWorksheet('Dashboard Summary')
    ws2.columns = [{ width: 35 }, { width: 20 }]
    const add = (label: string, value: string | number, bold = false) => {
      const r = ws2.addRow([label, value])
      if (bold) { r.font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EDF3' } } }
    }
    add('EASE Compliance Advisors — Complaint Dashboard', '', true)
    add('Report Generated', new Date().toLocaleString())
    add('Total Complaints', complaints.length)
    add('Open', complaints.filter(c => !['Closed','Closed - Accepted Risk','Closed - Not Applicable'].includes(c.status)).length)
    add('UDAAP Flagged', complaints.filter(c => (c as any).udaap_risk_flag).length)
    add('Consumer Harm Indicated', complaints.filter(c => (c as any).consumer_harm_indicator).length)
    add('Escalated to Regulator', complaints.filter(c => (c as any).escalated_to_regulator).length)
    add('Repeat Issues', complaints.filter(c => (c as any).repeat_issue_flag).length)
    add('Timeliness Not Met', complaints.filter(c => (c as any).timeliness_met === false && ['Closed','Closed - Accepted Risk','Closed - Not Applicable'].includes(c.status)).length)

    const buf = await wb.xlsx.writeBuffer()
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Complaint-Log-${new Date().toISOString().split('T')[0]}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', color: '#111827', background: '#F8FAFC', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#1B3A5C' }}>Consumer Complaint Tracker</h1>
          {client && <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>{client.name}</div>}
        </div>
        {!isClientViewer && (
          <button
            onClick={() => setShowWizard(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', border: 'none', borderRadius: 6,
              background: '#035F9E', color: '#fff', cursor: 'pointer',
              fontSize: 13, fontWeight: 600,
            }}
          >
            <Plus size={16} /> New Complaint
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '0 24px', display: 'flex', gap: 0 }}>
        {tabs.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '12px 16px',
              border: 'none', borderBottom: activeTab === key ? '2px solid #035F9E' : '2px solid transparent',
              background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === key ? 700 : 500,
              color: activeTab === key ? '#035F9E' : '#6B7280',
              marginBottom: -1,
            }}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: 24 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 64, color: '#6B7280', fontSize: 14 }}>Loading complaints...</div>
        ) : (
          <>
            {/* Dashboard */}
            {activeTab === 'dashboard' && <DashboardTab complaints={complaints} />}

            {/* Complaint Log */}
            {activeTab === 'log' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Filter bar */}
                <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: 12 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                      <input
                        style={{ ...inputStyle, paddingLeft: 32 }}
                        placeholder="Search borrower or loan number..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                      />
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }}>
                        <AlertCircle size={14} />
                      </span>
                    </div>
                    <button
                      onClick={() => setShowFilters(f => !f)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6,
                        background: showFilters ? '#EFF6FF' : '#fff', cursor: 'pointer',
                        fontSize: 12, color: showFilters ? '#035F9E' : '#374151',
                      }}
                    >
                      <Filter size={14} /> Filters
                    </button>
                    <button onClick={handleExportExcel} style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '6px 14px', borderRadius: 6,
                      background: '#1B3A5C', color: 'white',
                      border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600
                    }}>
                      <Download size={14} /> Export Excel
                    </button>
                    <span style={{ fontSize: 12, color: '#6B7280' }}>{filtered.length} of {complaints.length}</span>
                  </div>

                  {showFilters && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 10 }}>
                      <select style={inputStyle} value={filterSource} onChange={e => setFilterSource(e.target.value)}>
                        <option value="all">All Sources</option>
                        {COMPLAINT_SOURCES.map(s => <option key={s}>{s}</option>)}
                      </select>
                      <select style={inputStyle} value={filterType} onChange={e => setFilterType(e.target.value)}>
                        <option value="all">All Types</option>
                        {COMPLAINT_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                      <select style={inputStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                        <option value="all">All Statuses</option>
                        {STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                      <select style={inputStyle} value={filterRisk} onChange={e => setFilterRisk(e.target.value)}>
                        <option value="all">All Risk Levels</option>
                        {INHERENT_RISKS.map(r => <option key={r}>{r}</option>)}
                      </select>
                      <select style={inputStyle} value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                        <option value="all">All Departments</option>
                        {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                      </select>
                      <select style={inputStyle} value={filterState} onChange={e => setFilterState(e.target.value)}>
                        <option value="all">All States</option>
                        {US_STATES.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                      </select>
                      <input style={inputStyle} type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
                      <input style={inputStyle} type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To" />
                    </div>
                  )}
                </div>

                {/* Table */}
                <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1100 }}>
                      <thead>
                        <tr>
                          <th style={thStyle}>ID</th>
                          <th style={thStyle}>Borrower</th>
                          <th style={thStyle}>State</th>
                          <th style={thStyle}>Type</th>
                          <th style={thStyle}>Source</th>
                          <th style={thStyle}>Deadline</th>
                          <th style={thStyle}>Risk</th>
                          <th style={thStyle}>Received</th>
                          <th style={thStyle}>Days</th>
                          <th style={thStyle}>Timeliness</th>
                          <th style={thStyle}>Flags</th>
                          <th style={thStyle}>Status</th>
                          <th style={thStyle}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.length === 0 && (
                          <tr>
                            <td colSpan={13} style={{ textAlign: 'center', padding: 48, color: '#6B7280', fontSize: 14 }}>
                              No complaints match your filters.
                            </td>
                          </tr>
                        )}
                        {filtered.map(c => (
                          <tr
                            key={c.id}
                            style={{ cursor: 'pointer' }}
                            onClick={() => { setSelectedComplaint(c); setShowDetail(true) }}
                            onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                            onMouseLeave={e => (e.currentTarget.style.background = '')}
                          >
                            <td style={tdStyle}>
                              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#035F9E' }}>
                                {c.id.slice(0, 8).toUpperCase()}
                              </span>
                            </td>
                            <td style={tdStyle}>
                              <div style={{ fontWeight: 500 }}>{c.borrower_name}</div>
                              {c.loan_number && <div style={{ fontSize: 11, color: '#9CA3AF' }}>{c.loan_number}</div>}
                            </td>
                            <td style={tdStyle}>{c.property_state || '—'}</td>
                            <td style={{ ...tdStyle, maxWidth: 140 }}>
                              <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                                {c.issue_category || '—'}
                              </span>
                            </td>
                            <td style={tdStyle}>
                              <span style={{ fontSize: 12 }}>{c.source_type || '—'}</span>
                            </td>
                            <td style={tdStyle}>
                              {c.deadline_type
                                ? <span style={{ background: '#EFF6FF', color: '#035F9E', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>{c.deadline_type}</span>
                                : <span style={{ color: '#9CA3AF' }}>—</span>}
                            </td>
                            <td style={tdStyle}>
                              {c.inherent_risk
                                ? <span style={{ background: `${riskColor(c.inherent_risk)}20`, color: riskColor(c.inherent_risk), fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 4 }}>{c.inherent_risk}</span>
                                : <span style={{ color: '#9CA3AF' }}>—</span>}
                            </td>
                            <td style={{ ...tdStyle, whiteSpace: 'nowrap', fontSize: 12 }}>{fmt(c.date_received)}</td>
                            <td style={tdStyle}>
                              <span style={{ fontWeight: 600, color: (c.daysOpen || 0) > 60 ? '#DC3545' : (c.daysOpen || 0) > 30 ? '#F97316' : '#374151' }}>
                                {c.daysOpen ?? '—'}
                              </span>
                            </td>
                            <td style={tdStyle}><TimelinessBadge c={c} /></td>
                            <td style={tdStyle}><FlagChips c={c} /></td>
                            <td style={tdStyle}>
                              <span style={{ background: `${statusGroupColor(c.status)}15`, color: statusGroupColor(c.status), fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4, whiteSpace: 'nowrap' }}>
                                {c.status}
                              </span>
                            </td>
                            <td style={tdStyle} onClick={e => e.stopPropagation()}>
                              <button
                                onClick={() => { setSelectedComplaint(c); setShowDetail(true) }}
                                style={{ background: 'none', border: '1px solid #E5E7EB', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', fontSize: 12, color: '#035F9E' }}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Root Cause & Actions */}
            {activeTab === 'rootcause' && <RootCauseTab complaints={complaints} />}

            {/* Documents */}
            {activeTab === 'documents' && <DocumentsTab complaints={complaints} clientId={clientId} />}
          </>
        )}
      </div>

      {/* Detail drawer */}
      {showDetail && selectedComplaint && (
        <ConsumerComplaintDetailView
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          complaint={selectedComplaint as any}
          onClose={() => { setShowDetail(false); fetchComplaints() }}
          clientId={clientId}
        />
      )}

      {/* New complaint wizard */}
      {showWizard && (
        <NewComplaintWizard
          clientId={clientId}
          onClose={() => setShowWizard(false)}
          onSaved={() => { setShowWizard(false); fetchComplaints() }}
        />
      )}
    </div>
  )
}
