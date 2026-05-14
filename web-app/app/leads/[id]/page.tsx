'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { ArrowLeft, Save, Phone, Mail, Calendar, FileText, Upload, CheckCircle2, Clock, Trash2, Video, ExternalLink, Briefcase, Search, RefreshCw, AlertTriangle, Building2, MapPin, Shield, TrendingUp, MessageSquare, Sparkles, Globe, Linkedin, ChevronDown, ChevronUp, DollarSign, Target } from 'lucide-react'
import Link from 'next/link'
import NewClientOnboardingWizard from '@/components/onboarding/NewClientOnboardingWizard'
import { recommendTier, INTEREST_TO_SERVICES, INTEREST_TALKING_POINTS, projectMonthlyRevenue, TIER_SUBSCRIPTION_PRICES } from '@/lib/pricing-constants'

interface Lead {
  id: string
  status: string
  priority: string
  lead_owner_id: string
  lead_owner_name: string | null
  first_name: string
  last_name: string
  full_name: string
  email: string
  cell_phone: string | null
  business_phone: string | null
  company_name: string
  company_website: string | null
  company_nmls_id: string | null
  relationship_type: string
  lead_source: string
  lead_source_detail: string | null
  interested_in: string[]
  priority_tags: string[]
  lead_score: number
  company_size_lo_count: number | null
  states_licensed: string[]
  annual_loan_volume_range: string | null
  subscribe_compliance_digest: boolean
  how_can_ease_help: string | null
  details_internal: string | null
  next_follow_up_at: string | null
  last_activity_at: string | null
  created_at: string
  converted_client_id: string | null
  converted_at: string | null
  proposed_mrr: number | null
  conversion_reason: string | null
  loss_reason: string | null
  notes: any[]
  activities: any[]
  attachments: any[]
  meetings: Array<{
    id: string
    fireflies_meeting_id: string | null
    title: string | null
    meeting_date: string | null
    duration_minutes: number | null
    summary_overview: string | null
    summary_action_items: any[] | null
    attendees: any[] | null
    fireflies_meeting_url: string | null
    created_at: string
  }>
}

const STATUS_OPTIONS = [
  'LEAD_RECEIVED', 'CONTACTED', 'IN_PROGRESS', 'PROPOSAL_SENT',
  'NEGOTIATION', 'COLD', 'CONVERTED', 'NOT_INTERESTED',
]
const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'HOT']
const RELATIONSHIP_OPTIONS = ['PROSPECT', 'REFERRAL_PARTNER', 'WHOLESALE_PARTNER', 'TECHNOLOGY_PARTNER', 'OTHER']
const LEAD_SOURCE_OPTIONS = [
  'REFERRAL', 'BROKERX_PROGRAM', 'CONFERENCE_EVENT', 'WEBSITE_INQUIRY',
  'EMAIL_CAMPAIGN', 'LINKEDIN', 'UWM_INTRODUCTION', 'EXISTING_CLIENT_EXPANSION', 'OTHER',
]
const VOLUME_RANGE_OPTIONS = [
  'UNKNOWN', 'UNDER_50M', 'FIFTY_TO_100M', 'ONEHUNDRED_TO_250M',
  'TWO50_TO_500M', 'FIVEHUNDRED_TO_1B', 'OVER_1B',
]

const CONVERSION_REASONS = [
  'Price fit', 'Strong referral', 'Met compliance needs', 'Regulatory urgency', 'Other',
]
const LOSS_REASONS = [
  'Price too high', 'Went with competitor', 'Not ready', 'Internal compliance team', 'Bad fit', 'Other',
]

const toTitleCase = (str: string) =>
  str.replace(/_/g, ' ').toLowerCase().split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

const ACTIVITY_ICONS: Record<string, any> = {
  NOTE: FileText, CALL: Phone, EMAIL: Mail, MEETING: Calendar,
  TASK: CheckCircle2, FILE_UPLOAD: Upload, STATUS_CHANGE: CheckCircle2,
}

// ─── Shared style tokens ───
const cardStyle: React.CSSProperties = {
  background: '#fff', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  padding: 24, border: '1px solid #E5E7EB',
}
const cardHeadingStyle: React.CSSProperties = {
  fontSize: 16, fontWeight: 600, color: '#374151', marginBottom: 16,
}
const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 4,
}
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid #E5E7EB',
  borderRadius: 6, background: '#fff', color: '#111827', fontSize: 14,
  outline: 'none', boxSizing: 'border-box',
}
const selectStyle: React.CSSProperties = { ...inputStyle }
const textareaStyle: React.CSSProperties = { ...inputStyle, resize: 'vertical' as const }

const mapLeadToOnboardingData = (lead: Lead): any => ({
  overview: {
    legalName: lead.company_name || '',
    nmlsId: lead.company_nmls_id || '',
    entityType: '', stateOfFormation: '', dateOfFormation: '',
    fiscalYearEndMonth: '', fiscalYearEndDay: '',
    streetAddress: '', city: '', state: '', zipCode: '', county: '',
  },
  contacts: {
    contacts: [{
      name: `${lead.first_name} ${lead.last_name}`.trim(),
      email: lead.email || '',
      phone: lead.cell_phone || lead.business_phone || '',
      roles: ['Primary Compliance Contact'],
      isPrimaryComplianceContact: true,
    }],
  },
  services: { serviceIds: [] },
  licensing: { licenses: [] },
  documents: { documents: [], notAvailable: {} },
  branding: { brandingData: null, branding: null, dbas: [] },
  people: { people: [] },
  branches: { branches: [], teams: [], noBranch: false, noDBATeam: false, noCorporateTeam: false },
})

export default function LeadDetailPage() {
  const router = useRouter()
  const params = useParams()
  const leadId = params.id as string
  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState<any>({})
  const [showOnboardingWizard, setShowOnboardingWizard] = useState(false)
  const [convertingLeadId, setConvertingLeadId] = useState<string | null>(null)

  // Win/loss reason modal state
  const [reasonModal, setReasonModal] = useState<{ type: 'CONVERTED' | 'NOT_INTERESTED'; pendingStatus: string } | null>(null)
  const [selectedReason, setSelectedReason] = useState('')
  const [customReason, setCustomReason] = useState('')

  // Activity log state
  const [activityType, setActivityType] = useState<'CALL' | 'EMAIL' | 'MEETING'>('CALL')
  const [activitySummary, setActivitySummary] = useState('')
  const [activityDetails, setActivityDetails] = useState('')
  const [loggingActivity, setLoggingActivity] = useState(false)

  // AI Research state
  const [research, setResearch] = useState<any>(null)
  const [researchLoading, setResearchLoading] = useState(false)
  const [researchError, setResearchError] = useState<string | null>(null)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})
  const toggleSection = (key: string) => setCollapsedSections(prev => ({ ...prev, [key]: !prev[key] }))

  // Right sidebar tab state
  const [rightTab, setRightTab] = useState<'activity' | 'research' | 'attachments'>('activity')

  useEffect(() => {
    if (leadId) {
      fetchLead()
      fetchResearch()
    }
  }, [leadId])

  const fetchLead = async () => {
    try {
      const response = await fetch(`/api/leads/${leadId}`)
      if (response.ok) {
        const data = await response.json()
        setLead(data)
        setFormData({
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          cell_phone: data.cell_phone,
          business_phone: data.business_phone,
          company_name: data.company_name,
          company_website: data.company_website,
          company_nmls_id: data.company_nmls_id,
          relationship_type: data.relationship_type,
          lead_source: data.lead_source,
          lead_source_detail: data.lead_source_detail,
          interested_in: data.interested_in,
          priority_tags: data.priority_tags,
          lead_score: data.lead_score,
          company_size_lo_count: data.company_size_lo_count,
          states_licensed: data.states_licensed,
          annual_loan_volume_range: data.annual_loan_volume_range,
          subscribe_compliance_digest: data.subscribe_compliance_digest,
          how_can_ease_help: data.how_can_ease_help,
          details_internal: data.details_internal,
          next_follow_up_at: data.next_follow_up_at,
          status: data.status,
          priority: data.priority,
          proposed_mrr: data.proposed_mrr ?? '',
        })
      }
    } catch (error) {
      console.error('Error fetching lead:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchResearch = async () => {
    try {
      const response = await fetch(`/api/leads/${leadId}/research`)
      if (response.ok) {
        const data = await response.json()
        if (data?.research?.research_data) {
          setResearch(data.research)
        }
      }
    } catch {
      // No cached research — that's fine
    }
  }

  const runResearch = async () => {
    setResearchLoading(true)
    setResearchError(null)
    try {
      const response = await fetch(`/api/leads/${leadId}/research`, { method: 'POST' })
      if (response.ok) {
        const data = await response.json()
        if (data?.research) {
          setResearch(data.research)
        }
      } else {
        const err = await response.json().catch(() => null)
        setResearchError(err?.detail || 'Research failed. Please try again.')
      }
    } catch {
      setResearchError('Network error. Please try again.')
    } finally {
      setResearchLoading(false)
    }
  }

  const handleSave = async () => {
    if (!lead) return
    setSaving(true)
    try {
      const payload: any = { ...formData }
      // Ensure proposed_mrr is numeric or null
      if (payload.proposed_mrr === '' || payload.proposed_mrr === null) {
        payload.proposed_mrr = null
      } else {
        payload.proposed_mrr = parseFloat(payload.proposed_mrr)
      }
      payload.actor_id = 'current-user-id'
      payload.actor_name = 'Current User'

      const response = await fetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (response.ok) await fetchLead()
    } catch (error) {
      console.error('Error saving lead:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleLogActivity = async () => {
    if (!activitySummary.trim()) return
    setLoggingActivity(true)
    try {
      const response = await fetch(`/api/leads/${leadId}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: activityType,
          summary: activitySummary.trim(),
          details: activityDetails.trim() || null,
          actor_name: 'Current User',
        }),
      })
      if (response.ok) {
        setActivitySummary('')
        setActivityDetails('')
        await fetchLead()
      }
    } catch (error) {
      console.error('Error logging activity:', error)
    } finally {
      setLoggingActivity(false)
    }
  }

  const handleAddNote = async (note: string, isInternal: boolean) => {
    if (!lead) return
    try {
      await fetch(`/api/leads/${leadId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: note, is_pinned: false, author_name: 'Current User' }),
      })
      await fetchLead()
    } catch (error) {
      console.error('Error adding note:', error)
    }
  }

  const handleDelete = async () => {
    if (!lead) return
    if (!window.confirm(`Delete lead for ${lead.full_name} (${lead.company_name})?`)) return
    try {
      const response = await fetch(`/api/leads/${leadId}`, { method: 'DELETE' })
      if (response.ok) router.push('/leads')
    } catch (error) {
      console.error('Error deleting lead:', error)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 40, height: 40, border: '3px solid #E5E7EB', borderTopColor: '#035F9E', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ color: '#6B7280', fontSize: 14 }}>Loading lead...</p>
          </div>
        </div>
      </Layout>
    )
  }

  if (!lead) {
    return (
      <Layout>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: '#DC3545' }}>Lead not found</p>
        </div>
      </Layout>
    )
  }

  const isOverdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date()

  return (
    <Layout>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Link href="/leads" style={{ color: '#6B7280', display: 'flex' }}>
                <ArrowLeft style={{ width: 20, height: 20 }} />
              </Link>
              <span>{lead.full_name}</span>
            </div>
          }
          subtitle="Lead Details"
        />
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>

            {/* Header Actions */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <select
                  value={formData.status || lead.status}
                  onChange={e => {
                    const newStatus = e.target.value
                    if (newStatus === 'CONVERTED' || newStatus === 'NOT_INTERESTED') {
                      setReasonModal({ type: newStatus, pendingStatus: newStatus })
                      setSelectedReason('')
                      setCustomReason('')
                    } else {
                      setFormData({ ...formData, status: newStatus })
                    }
                  }}
                  style={{ padding: '6px 10px', border: '1px solid #E5E7EB', borderRadius: 6, color: '#111827', fontSize: 13, background: '#fff' }}
                >
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{toTitleCase(s)}</option>)}
                </select>
                <select
                  value={formData.priority || lead.priority}
                  onChange={e => setFormData({ ...formData, priority: e.target.value })}
                  style={{ padding: '6px 10px', border: '1px solid #E5E7EB', borderRadius: 6, color: '#111827', fontSize: 13, background: '#fff' }}
                >
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{toTitleCase(p)}</option>)}
                </select>
                <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                  Created {new Date(lead.created_at).toLocaleDateString()} · Last activity {lead.last_activity_at ? new Date(lead.last_activity_at).toLocaleDateString() : 'Never'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {/* View Client Profile — shown when converted */}
                {lead.converted_client_id && (
                  <button
                    onClick={() => router.push(`/clients/${lead.converted_client_id}`)}
                    style={{
                      padding: '8px 16px', background: '#16A34A', color: '#fff',
                      border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#218838')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#16A34A')}
                  >
                    View Client Profile
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  style={{
                    padding: '8px 14px', border: '1px solid #DC3545', color: '#DC3545',
                    borderRadius: 6, background: '#fff', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 6, fontSize: 13,
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#FFF5F5')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                >
                  <Trash2 style={{ width: 14, height: 14 }} />
                  Remove
                </button>
                {lead.status !== 'CONVERTED' && (
                  <button
                    onClick={() => { setConvertingLeadId(lead.id); setShowOnboardingWizard(true) }}
                    style={{
                      padding: '8px 16px', background: '#1B3A5C', color: '#fff',
                      border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#0F2640')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#1B3A5C')}
                  >
                    Convert to Client
                  </button>
                )}
              </div>
            </div>

            {/* Two-column layout */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
              {/* Left: Main Form (spans 2 cols) */}
              <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: 20 }}>

                {/* Contact & Company */}
                <div style={cardStyle}>
                  <h3 style={cardHeadingStyle}>Contact &amp; Company</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    {[
                      { label: 'First Name', key: 'first_name', type: 'text' },
                      { label: 'Last Name', key: 'last_name', type: 'text' },
                      { label: 'Email', key: 'email', type: 'email' },
                      { label: 'Cell Phone', key: 'cell_phone', type: 'tel' },
                      { label: 'Business Phone', key: 'business_phone', type: 'tel' },
                      { label: 'Company Name', key: 'company_name', type: 'text' },
                      { label: 'Company Website', key: 'company_website', type: 'url' },
                      { label: 'Company NMLS ID', key: 'company_nmls_id', type: 'text' },
                    ].map(field => (
                      <div key={field.key}>
                        <label style={labelStyle}>{field.label}</label>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            type={field.type}
                            value={formData[field.key] || ''}
                            onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                            style={{ ...inputStyle, flex: 1 }}
                          />
                          {field.type === 'email' && formData[field.key] && (
                            <a href={`mailto:${formData[field.key]}`} title="Send email" style={{ display: 'flex', padding: 6, borderRadius: 4, color: '#035F9E' }}>
                              <Mail style={{ width: 16, height: 16 }} />
                            </a>
                          )}
                          {field.type === 'tel' && formData[field.key] && (
                            <a href={`tel:${formData[field.key]}`} title="Call" style={{ display: 'flex', padding: 6, borderRadius: 4, color: '#035F9E' }}>
                              <Phone style={{ width: 16, height: 16 }} />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                    <div>
                      <label style={labelStyle}>Relationship Type</label>
                      <select value={formData.relationship_type || ''} onChange={e => setFormData({ ...formData, relationship_type: e.target.value })} style={selectStyle}>
                        {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{toTitleCase(r)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Lead Source</label>
                      <select value={formData.lead_source || ''} onChange={e => setFormData({ ...formData, lead_source: e.target.value })} style={selectStyle}>
                        {LEAD_SOURCE_OPTIONS.map(s => <option key={s} value={s}>{toTitleCase(s)}</option>)}
                      </select>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={formData.subscribe_compliance_digest || false}
                          onChange={e => setFormData({ ...formData, subscribe_compliance_digest: e.target.checked })}
                        />
                        <span style={{ fontSize: 13, color: '#374151' }}>Subscribe to Compliance Digest</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Opportunity / Fit */}
                <div style={cardStyle}>
                  <h3 style={cardHeadingStyle}>Opportunity / Fit</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <label style={labelStyle}>Lead Score</label>
                      <input
                        type="number"
                        value={formData.lead_score ?? 0}
                        onChange={e => setFormData({ ...formData, lead_score: parseInt(e.target.value) || 0 })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Company Size (LO Count)</label>
                      <input
                        type="number"
                        value={formData.company_size_lo_count ?? ''}
                        onChange={e => setFormData({ ...formData, company_size_lo_count: e.target.value ? parseInt(e.target.value) : null })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Annual Loan Volume Range</label>
                      <select value={formData.annual_loan_volume_range || 'UNKNOWN'} onChange={e => setFormData({ ...formData, annual_loan_volume_range: e.target.value })} style={selectStyle}>
                        {VOLUME_RANGE_OPTIONS.map(v => <option key={v} value={v}>{toTitleCase(v)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Proposed Monthly Recurring Revenue</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 14 }}>$</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={formData.proposed_mrr ?? ''}
                          onChange={e => setFormData({ ...formData, proposed_mrr: e.target.value })}
                          style={{ ...inputStyle, paddingLeft: 24 }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Service Fit Analysis */}
                {lead.interested_in && lead.interested_in.length > 0 && (() => {
                  const statesCount = lead.states_licensed?.length || 0
                  const tier = recommendTier(statesCount, lead.company_size_lo_count)
                  const matchedServices = lead.interested_in
                    .flatMap(cat => INTEREST_TO_SERVICES[cat] || [])
                    .filter((svc, idx, arr) => arr.findIndex(s => s.id === svc.id) === idx)
                  const revenue = projectMonthlyRevenue(tier, lead.interested_in.length)
                  const talkingPoints = lead.interested_in
                    .map(cat => INTEREST_TALKING_POINTS[cat])
                    .filter(Boolean)

                  return (
                    <div style={cardStyle}>
                      <h3 style={cardHeadingStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Briefcase style={{ width: 16, height: 16, color: '#6B7280' }} />
                          Service Fit Analysis
                        </div>
                      </h3>

                      {/* Recommended Tier + Revenue Projection */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                        <div style={{ padding: 14, background: '#F0F7FF', borderRadius: 6, border: '1px solid #BFDBFE' }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 4 }}>
                            Recommended Tier
                          </div>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#035F9E' }}>{tier}</div>
                          <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                            Based on {statesCount} state{statesCount !== 1 ? 's' : ''} licensed
                            {lead.company_size_lo_count ? ` · ${lead.company_size_lo_count} LOs` : ''}
                          </div>
                        </div>
                        <div style={{ padding: 14, background: '#F0FDF4', borderRadius: 6, border: '1px solid #BBF7D0' }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 4 }}>
                            Projected Monthly Revenue
                          </div>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#16A34A' }}>
                            ${revenue.total.toLocaleString()}/mo
                          </div>
                          <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                            Base ${revenue.baseTier.toLocaleString()}
                            {revenue.estimatedAddOns > 0 && ` + ~$${revenue.estimatedAddOns.toLocaleString()} add-ons`}
                          </div>
                        </div>
                      </div>

                      {/* Matched Services */}
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
                          Matched Services ({matchedServices.length})
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {matchedServices.map(svc => (
                            <span key={svc.id} style={{
                              padding: '3px 10px', background: '#EFF6FF', color: '#1D4ED8',
                              borderRadius: 4, fontSize: 11, fontWeight: 500,
                            }}>
                              {svc.name}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Talking Points */}
                      {talkingPoints.length > 0 && (
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
                            Talking Points
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {talkingPoints.map((point, idx) => (
                              <div key={idx} style={{
                                padding: '10px 12px', background: '#FFFBEB', borderRadius: 6,
                                border: '1px solid #FDE68A', fontSize: 12, color: '#92400E', lineHeight: 1.5,
                              }}>
                                {point}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}

                {/* Narrative */}
                <div style={cardStyle}>
                  <h3 style={cardHeadingStyle}>Narrative</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                      <label style={labelStyle}>How Can EASE Help?</label>
                      <textarea
                        value={formData.how_can_ease_help || ''}
                        onChange={e => setFormData({ ...formData, how_can_ease_help: e.target.value })}
                        rows={4}
                        style={textareaStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Internal Only</label>
                      <textarea
                        value={formData.details_internal || ''}
                        onChange={e => setFormData({ ...formData, details_internal: e.target.value })}
                        rows={4}
                        style={textareaStyle}
                      />
                    </div>
                  </div>
                </div>

                {/* Follow-Up */}
                <div style={cardStyle}>
                  <h3 style={cardHeadingStyle}>Follow-Up</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ flex: 1 }}>
                      <label style={labelStyle}>Next Follow-Up</label>
                      <input
                        type="datetime-local"
                        value={formData.next_follow_up_at ? new Date(formData.next_follow_up_at).toISOString().slice(0, 16) : ''}
                        onChange={e => setFormData({ ...formData, next_follow_up_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
                        style={inputStyle}
                      />
                    </div>
                    {isOverdue && (
                      <span style={{ padding: '4px 12px', background: '#FEE2E2', color: '#991B1B', borderRadius: 6, fontSize: 12, fontWeight: 600, marginTop: 20 }}>
                        Overdue
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    padding: '10px 24px', background: saving ? '#9CA3AF' : '#035F9E', color: '#fff',
                    border: 'none', borderRadius: 6, cursor: saving ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500,
                    alignSelf: 'flex-start',
                  }}
                >
                  <Save style={{ width: 15, height: 15 }} />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              {/* Right Column */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                {/* Lead Summary */}
                <div style={cardStyle}>
                  <h3 style={cardHeadingStyle}>Lead Summary</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      ['Status', toTitleCase(lead.status)],
                      ['Priority', toTitleCase(lead.priority)],
                      ['Owner', lead.lead_owner_name || 'Unassigned'],
                      ['Lead Score', String(lead.lead_score)],
                      ['Proposed MRR', lead.proposed_mrr != null ? `$${Number(lead.proposed_mrr).toLocaleString()}/mo` : '—'],
                      ['Next Follow-Up', lead.next_follow_up_at ? new Date(lead.next_follow_up_at).toLocaleDateString() : 'Not set'],
                      ['Last Activity', lead.last_activity_at ? new Date(lead.last_activity_at).toLocaleDateString() : 'Never'],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ color: '#6B7280' }}>{k}</span>
                        <span style={{ fontWeight: 500, color: '#111827' }}>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Meeting Notes (from Fireflies) */}
                {lead.meetings && lead.meetings.length > 0 && (
                  <div style={cardStyle}>
                    <h3 style={cardHeadingStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Video style={{ width: 16, height: 16, color: '#6B7280' }} />
                        Meeting Notes
                        <span style={{ fontSize: 12, fontWeight: 400, color: '#9CA3AF' }}>
                          ({lead.meetings.length})
                        </span>
                      </div>
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {lead.meetings
                        .sort((a, b) => new Date(b.meeting_date || b.created_at).getTime() - new Date(a.meeting_date || a.created_at).getTime())
                        .map(meeting => (
                        <div key={meeting.id} style={{ padding: 14, background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
                                {meeting.title || 'Untitled Meeting'}
                              </div>
                              <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                                {meeting.meeting_date
                                  ? new Date(meeting.meeting_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                                  : 'No date'}
                                {meeting.duration_minutes && ` · ${meeting.duration_minutes} min`}
                              </div>
                            </div>
                            {meeting.fireflies_meeting_url && (
                              <a
                                href={meeting.fireflies_meeting_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={e => e.stopPropagation()}
                                style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#035F9E', textDecoration: 'none', flexShrink: 0 }}
                              >
                                <ExternalLink style={{ width: 12, height: 12 }} />
                                Fireflies
                              </a>
                            )}
                          </div>

                          {/* Summary */}
                          {meeting.summary_overview && (
                            <div style={{ fontSize: 12, color: '#374151', lineHeight: 1.5, marginBottom: 8 }}>
                              {meeting.summary_overview}
                            </div>
                          )}

                          {/* Action Items */}
                          {meeting.summary_action_items && meeting.summary_action_items.length > 0 && (
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 4 }}>
                                Action Items
                              </div>
                              <ul style={{ margin: 0, paddingLeft: 16, listStyleType: 'disc' }}>
                                {meeting.summary_action_items.map((item: any, idx: number) => (
                                  <li key={idx} style={{ fontSize: 12, color: '#374151', lineHeight: 1.5 }}>
                                    {typeof item === 'string' ? item : item.text || item.description || JSON.stringify(item)}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Attendees */}
                          {meeting.attendees && meeting.attendees.length > 0 && (
                            <div style={{ marginTop: 8, fontSize: 11, color: '#9CA3AF' }}>
                              {meeting.attendees.map((a: any) => typeof a === 'string' ? a : a.name || a.email).join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Right Sidebar Tabs ── */}
                <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
                  {([
                    { key: 'activity' as const, label: 'Activity', icon: Phone },
                    { key: 'research' as const, label: 'Research', icon: Sparkles },
                    { key: 'attachments' as const, label: 'Files', icon: FileText },
                  ]).map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setRightTab(tab.key)}
                      style={{
                        flex: 1, padding: '10px 0', fontSize: 12, fontWeight: 600,
                        border: 'none', borderBottom: rightTab === tab.key ? '2px solid #035F9E' : '2px solid transparent',
                        background: 'transparent', cursor: 'pointer',
                        color: rightTab === tab.key ? '#035F9E' : '#9CA3AF',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        transition: 'color 0.15s, border-color 0.15s',
                      }}
                    >
                      <tab.icon style={{ width: 13, height: 13 }} />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* ── Activity Tab ── */}
                {rightTab === 'activity' && (
                  <>
                    {/* Log Activity Panel */}
                    <div style={cardStyle}>
                      <h3 style={cardHeadingStyle}>Log Activity</h3>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                        {(['CALL', 'EMAIL', 'MEETING'] as const).map(t => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setActivityType(t)}
                            style={{
                              flex: 1, padding: '7px 0', fontSize: 12, fontWeight: 600,
                              borderRadius: 6, border: activityType === t ? 'none' : '1px solid #E5E7EB',
                              background: activityType === t ? '#1B3A5C' : '#fff',
                              color: activityType === t ? '#fff' : '#6B7280',
                              cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                            }}
                          >
                            {t === 'CALL' && <Phone style={{ width: 12, height: 12 }} />}
                            {t === 'EMAIL' && <Mail style={{ width: 12, height: 12 }} />}
                            {t === 'MEETING' && <Calendar style={{ width: 12, height: 12 }} />}
                            {t === 'CALL' ? 'Log Call' : t === 'EMAIL' ? 'Log Email' : 'Log Meeting'}
                          </button>
                        ))}
                      </div>
                      <div style={{ marginBottom: 10 }}>
                        <label style={labelStyle}>Summary *</label>
                        <input
                          type="text"
                          placeholder="Brief summary..."
                          value={activitySummary}
                          onChange={e => setActivitySummary(e.target.value)}
                          style={inputStyle}
                        />
                      </div>
                      <div style={{ marginBottom: 12 }}>
                        <label style={labelStyle}>Notes (optional)</label>
                        <textarea
                          placeholder="Additional details..."
                          value={activityDetails}
                          onChange={e => setActivityDetails(e.target.value)}
                          rows={3}
                          style={textareaStyle}
                        />
                      </div>
                      <button
                        onClick={handleLogActivity}
                        disabled={loggingActivity || !activitySummary.trim()}
                        style={{
                          width: '100%', padding: '9px 0', borderRadius: 6, border: 'none',
                          background: loggingActivity || !activitySummary.trim() ? '#9CA3AF' : '#1B3A5C',
                          color: '#fff', cursor: loggingActivity || !activitySummary.trim() ? 'not-allowed' : 'pointer',
                          fontSize: 13, fontWeight: 600,
                        }}
                      >
                        {loggingActivity ? 'Logging...' : `Log ${activityType.charAt(0) + activityType.slice(1).toLowerCase()}`}
                      </button>
                    </div>

                    {/* Activity Timeline */}
                    <div style={cardStyle}>
                      <h3 style={cardHeadingStyle}>Activity Timeline</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: 360, overflowY: 'auto' }}>
                        {[...lead.activities, ...lead.notes.map((n: any) => ({
                          type: 'NOTE', timestamp: n.created_at, summary: 'Note added',
                          details: n.content, actor_name: n.author_name,
                        }))].sort((a, b) => new Date(b.timestamp || b.created_at).getTime() - new Date(a.timestamp || a.created_at).getTime())
                          .map((activity: any, idx: number) => {
                            const Icon = ACTIVITY_ICONS[activity.type] || FileText
                            return (
                              <div key={idx} style={{ display: 'flex', gap: 10 }}>
                                <div style={{ width: 30, height: 30, background: '#F3F4F6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <Icon style={{ width: 14, height: 14, color: '#6B7280' }} />
                                </div>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{activity.summary}</div>
                                  <div style={{ fontSize: 11, color: '#9CA3AF' }}>
                                    {activity.actor_name} · {new Date(activity.timestamp || activity.created_at).toLocaleString()}
                                  </div>
                                  {activity.details && (
                                    <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{activity.details}</div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                      </div>
                    </div>

                    {/* Add Note */}
                    <div style={cardStyle}>
                      <h3 style={cardHeadingStyle}>Add Note</h3>
                      <textarea
                        placeholder="Add a note..."
                        rows={4}
                        id="note-input"
                        style={{ ...textareaStyle, marginBottom: 10 }}
                      />
                      <button
                        onClick={() => {
                          const input = document.getElementById('note-input') as HTMLTextAreaElement
                          if (input?.value.trim()) {
                            handleAddNote(input.value, false)
                            input.value = ''
                          }
                        }}
                        style={{
                          width: '100%', padding: '9px 0', background: '#035F9E', color: '#fff',
                          border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600,
                        }}
                      >
                        Add Note
                      </button>
                    </div>
                  </>
                )}

                {/* ── Research Tab ── */}
                {rightTab === 'research' && (
                  <div style={cardStyle}>
                    <h3 style={cardHeadingStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Sparkles style={{ width: 16, height: 16, color: '#6B7280' }} />
                          Company Research
                        </div>
                        <button
                          onClick={runResearch}
                          disabled={researchLoading}
                          style={{
                            padding: '5px 12px', fontSize: 11, fontWeight: 600, borderRadius: 6,
                            border: 'none', cursor: researchLoading ? 'not-allowed' : 'pointer',
                            background: researchLoading ? '#E5E7EB' : '#035F9E', color: researchLoading ? '#9CA3AF' : '#fff',
                            display: 'flex', alignItems: 'center', gap: 5,
                          }}
                        >
                          {researchLoading ? (
                            <>
                              <div style={{ width: 12, height: 12, border: '2px solid #D1D5DB', borderTopColor: '#6B7280', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                              Researching...
                            </>
                          ) : research ? (
                            <>
                              <RefreshCw style={{ width: 12, height: 12 }} />
                              Refresh
                            </>
                          ) : (
                            <>
                              <Search style={{ width: 12, height: 12 }} />
                              Run Research
                            </>
                          )}
                        </button>
                      </div>
                    </h3>

                    {/* Quick Links Bar */}
                    {lead && (
                      <div style={{
                        display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14,
                        padding: '10px 12px', background: '#F9FAFB', borderRadius: 6,
                        border: '1px solid #E5E7EB',
                      }}>
                        {lead.company_website && (
                          <a
                            href={lead.company_website.startsWith('http') ? lead.company_website : `https://${lead.company_website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '4px 10px', background: '#EFF6FF', color: '#1D4ED8',
                              borderRadius: 4, fontSize: 11, fontWeight: 500,
                              textDecoration: 'none', border: '1px solid #BFDBFE',
                            }}
                          >
                            <Globe style={{ width: 11, height: 11 }} />
                            Website
                            <ExternalLink style={{ width: 9, height: 9 }} />
                          </a>
                        )}
                        {lead.company_nmls_id && (
                          <a
                            href={`https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/${lead.company_nmls_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '4px 10px', background: '#F0FDF4', color: '#065F46',
                              borderRadius: 4, fontSize: 11, fontWeight: 500,
                              textDecoration: 'none', border: '1px solid #BBF7D0',
                            }}
                          >
                            <Shield style={{ width: 11, height: 11 }} />
                            NMLS #{lead.company_nmls_id}
                            <ExternalLink style={{ width: 9, height: 9 }} />
                          </a>
                        )}
                        {lead.company_name && (
                          <a
                            href={`https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(lead.company_name)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '4px 10px', background: '#EFF6FF', color: '#0A66C2',
                              borderRadius: 4, fontSize: 11, fontWeight: 500,
                              textDecoration: 'none', border: '1px solid #BFDBFE',
                            }}
                          >
                            <Linkedin style={{ width: 11, height: 11 }} />
                            LinkedIn
                            <ExternalLink style={{ width: 9, height: 9 }} />
                          </a>
                        )}
                      </div>
                    )}

                    {researchError && (
                      <div style={{ padding: '10px 14px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertTriangle style={{ width: 14, height: 14, color: '#DC3545', flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: '#991B1B' }}>{researchError}</span>
                      </div>
                    )}

                    {!research && !researchLoading && !researchError && (
                      <div style={{ textAlign: 'center', padding: '24px 12px', color: '#9CA3AF' }}>
                        <Search style={{ width: 28, height: 28, margin: '0 auto 8px', opacity: 0.4 }} />
                        <div style={{ fontSize: 13, marginBottom: 4 }}>No research yet</div>
                        <div style={{ fontSize: 11 }}>Click &quot;Run Research&quot; to search the web and generate an AI-powered company analysis</div>
                      </div>
                    )}

                    {researchLoading && !research && (
                      <div style={{ textAlign: 'center', padding: '32px 12px' }}>
                        <div style={{ width: 36, height: 36, border: '3px solid #E5E7EB', borderTopColor: '#035F9E', borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }} />
                        <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 2 }}>Searching the web &amp; analyzing company data...</div>
                        <div style={{ fontSize: 11, color: '#9CA3AF' }}>This may take 30–60 seconds as we search for real company information</div>
                      </div>
                    )}

                    {research?.research_data && (() => {
                      const rd = research.research_data
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                          {/* Generation badge */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: '#9CA3AF' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              {rd._generated_by === 'claude_web_search' ? (
                                <><Globe style={{ width: 10, height: 10 }} /> AI + Web Search</>
                              ) : rd._generated_by === 'claude' ? 'AI-generated' : 'Basic analysis'}
                              {research.generated_at && ` · ${new Date(research.generated_at).toLocaleDateString()}`}
                            </span>
                          </div>

                          {/* Summary Badges */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {rd.ease_fit_analysis?.recommended_tier && (
                              <div style={{
                                padding: '6px 12px', background: '#D1FAE5', borderRadius: 6,
                                display: 'flex', alignItems: 'center', gap: 6,
                                border: '1px solid #A7F3D0',
                              }}>
                                <Target style={{ width: 13, height: 13, color: '#065F46' }} />
                                <div>
                                  <div style={{ fontSize: 9, fontWeight: 600, color: '#065F46', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Recommended Tier</div>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: '#065F46' }}>{rd.ease_fit_analysis.recommended_tier}</div>
                                </div>
                              </div>
                            )}
                            {rd.compliance_profile?.risk_level && (
                              <div style={{
                                padding: '6px 12px', borderRadius: 6,
                                display: 'flex', alignItems: 'center', gap: 6,
                                background: rd.compliance_profile.risk_level === 'high' ? '#FEE2E2' : rd.compliance_profile.risk_level === 'medium' ? '#FEF3C7' : '#D1FAE5',
                                border: `1px solid ${rd.compliance_profile.risk_level === 'high' ? '#FECACA' : rd.compliance_profile.risk_level === 'medium' ? '#FDE68A' : '#A7F3D0'}`,
                              }}>
                                <Shield style={{ width: 13, height: 13, color: rd.compliance_profile.risk_level === 'high' ? '#991B1B' : rd.compliance_profile.risk_level === 'medium' ? '#92400E' : '#065F46' }} />
                                <div>
                                  <div style={{ fontSize: 9, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Risk Level</div>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: rd.compliance_profile.risk_level === 'high' ? '#991B1B' : rd.compliance_profile.risk_level === 'medium' ? '#92400E' : '#065F46' }}>
                                    {rd.compliance_profile.risk_level.charAt(0).toUpperCase() + rd.compliance_profile.risk_level.slice(1)}
                                  </div>
                                </div>
                              </div>
                            )}
                            {rd.ease_fit_analysis?.estimated_monthly_value && (
                              <div style={{
                                padding: '6px 12px', background: '#EFF6FF', borderRadius: 6,
                                display: 'flex', alignItems: 'center', gap: 6,
                                border: '1px solid #BFDBFE',
                              }}>
                                <DollarSign style={{ width: 13, height: 13, color: '#1D4ED8' }} />
                                <div>
                                  <div style={{ fontSize: 9, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Est. Monthly Value</div>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1D4ED8' }}>${Number(rd.ease_fit_analysis.estimated_monthly_value).toLocaleString()}/mo</div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Company Overview */}
                          {rd.company_overview && (
                            <div style={{ background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('overview')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Building2 style={{ width: 13, height: 13, color: '#6B7280' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Company Overview</span>
                                </div>
                                {collapsedSections['overview'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['overview'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  <div style={{ fontSize: 12, color: '#374151', lineHeight: 1.6 }}>{rd.company_overview}</div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* NMLS & Licensing */}
                          {rd.nmls_data && (
                            <div style={{ background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('nmls')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <MapPin style={{ width: 13, height: 13, color: '#6B7280' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>NMLS & Licensing</span>
                                </div>
                                {collapsedSections['nmls'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['nmls'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                                    {rd.nmls_data.license_count != null && (
                                      <div><span style={{ color: '#6B7280' }}>Licenses:</span> <span style={{ fontWeight: 600, color: '#111827' }}>{rd.nmls_data.license_count}</span></div>
                                    )}
                                    {rd.nmls_data.estimated_mlo_count != null && (
                                      <div><span style={{ color: '#6B7280' }}>MLOs:</span> <span style={{ fontWeight: 600, color: '#111827' }}>{rd.nmls_data.estimated_mlo_count}</span></div>
                                    )}
                                    {rd.nmls_data.branch_count != null && (
                                      <div><span style={{ color: '#6B7280' }}>Branches:</span> <span style={{ fontWeight: 600, color: '#111827' }}>{rd.nmls_data.branch_count}</span></div>
                                    )}
                                  </div>
                                  {rd.nmls_data.estimated_states && rd.nmls_data.estimated_states.length > 0 && (
                                    <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                      {rd.nmls_data.estimated_states.map((st: string) => (
                                        <span key={st} style={{ padding: '2px 6px', background: '#EFF6FF', color: '#1D4ED8', borderRadius: 3, fontSize: 10, fontWeight: 600 }}>
                                          {st}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  {rd.nmls_data.notes && (
                                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 6, fontStyle: 'italic' }}>{rd.nmls_data.notes}</div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Compliance Profile */}
                          {rd.compliance_profile && (
                            <div style={{ background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('compliance')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Shield style={{ width: 13, height: 13, color: '#6B7280' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Compliance Profile</span>
                                  {rd.compliance_profile.risk_level && (
                                    <span style={{
                                      padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 600,
                                      background: rd.compliance_profile.risk_level === 'high' ? '#FEE2E2' : rd.compliance_profile.risk_level === 'medium' ? '#FEF3C7' : '#D1FAE5',
                                      color: rd.compliance_profile.risk_level === 'high' ? '#991B1B' : rd.compliance_profile.risk_level === 'medium' ? '#92400E' : '#065F46',
                                    }}>
                                      {rd.compliance_profile.risk_level.toUpperCase()} RISK
                                    </span>
                                  )}
                                </div>
                                {collapsedSections['compliance'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['compliance'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  {rd.compliance_profile.risk_factors && rd.compliance_profile.risk_factors.length > 0 && (
                                    <div style={{ marginBottom: 6 }}>
                                      <div style={{ fontSize: 11, fontWeight: 500, color: '#374151', marginBottom: 4 }}>Risk Factors</div>
                                      <ul style={{ margin: 0, paddingLeft: 16, listStyleType: 'disc' }}>
                                        {rd.compliance_profile.risk_factors.map((f: string, i: number) => (
                                          <li key={i} style={{ fontSize: 11, color: '#6B7280', lineHeight: 1.5 }}>{f}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {rd.compliance_profile.likely_compliance_needs && rd.compliance_profile.likely_compliance_needs.length > 0 && (
                                    <div>
                                      <div style={{ fontSize: 11, fontWeight: 500, color: '#374151', marginBottom: 4 }}>Compliance Needs</div>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                        {rd.compliance_profile.likely_compliance_needs.map((n: string, i: number) => (
                                          <span key={i} style={{ padding: '2px 8px', background: '#FEF3C7', color: '#92400E', borderRadius: 4, fontSize: 10 }}>{n}</span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {rd.compliance_profile.notes && (
                                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 6, fontStyle: 'italic' }}>{rd.compliance_profile.notes}</div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Regulatory History */}
                          {rd.regulatory_history && (rd.regulatory_history.enforcement_actions?.length > 0 || rd.regulatory_history.recent_examinations || rd.regulatory_history.notes) && (
                            <div style={{ background: '#FEF2F2', borderRadius: 6, border: '1px solid #FECACA', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('regulatory')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <AlertTriangle style={{ width: 13, height: 13, color: '#DC2626' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#991B1B', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Regulatory History</span>
                                </div>
                                {collapsedSections['regulatory'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['regulatory'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  {rd.regulatory_history.enforcement_actions && rd.regulatory_history.enforcement_actions.length > 0 && (
                                    <div style={{ marginBottom: 6 }}>
                                      <div style={{ fontSize: 11, fontWeight: 500, color: '#991B1B', marginBottom: 4 }}>Enforcement Actions</div>
                                      <ul style={{ margin: 0, paddingLeft: 16, listStyleType: 'disc' }}>
                                        {rd.regulatory_history.enforcement_actions.map((a: string, i: number) => (
                                          <li key={i} style={{ fontSize: 11, color: '#7F1D1D', lineHeight: 1.5 }}>{a}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {rd.regulatory_history.recent_examinations && (
                                    <div style={{ fontSize: 11, color: '#7F1D1D', lineHeight: 1.5 }}>{rd.regulatory_history.recent_examinations}</div>
                                  )}
                                  {rd.regulatory_history.notes && (
                                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 6, fontStyle: 'italic' }}>{rd.regulatory_history.notes}</div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Market Position */}
                          {rd.market_position && (
                            <div style={{ background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('market')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <TrendingUp style={{ width: 13, height: 13, color: '#6B7280' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Market Position</span>
                                  {rd.market_position.estimated_size && (
                                    <span style={{ padding: '2px 8px', background: '#EDE9FE', color: '#5B21B6', borderRadius: 4, fontSize: 10, fontWeight: 600 }}>
                                      {rd.market_position.estimated_size.toUpperCase()}
                                    </span>
                                  )}
                                </div>
                                {collapsedSections['market'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['market'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  {rd.market_position.specializations && rd.market_position.specializations.length > 0 && (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 4 }}>
                                      {rd.market_position.specializations.map((s: string, i: number) => (
                                        <span key={i} style={{ padding: '2px 8px', background: '#F3E8FF', color: '#7C3AED', borderRadius: 4, fontSize: 10 }}>{s}</span>
                                      ))}
                                    </div>
                                  )}
                                  {rd.market_position.market_context && (
                                    <div style={{ fontSize: 11, color: '#6B7280', lineHeight: 1.5 }}>{rd.market_position.market_context}</div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* EASE Fit Analysis */}
                          {rd.ease_fit_analysis && (
                            <div style={{ background: '#F0FDF4', borderRadius: 6, border: '1px solid #BBF7D0', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('ease')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Briefcase style={{ width: 13, height: 13, color: '#16A34A' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#065F46', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>EASE Fit</span>
                                  {rd.ease_fit_analysis.recommended_tier && (
                                    <span style={{ padding: '2px 8px', background: '#D1FAE5', color: '#065F46', borderRadius: 4, fontSize: 10, fontWeight: 600 }}>
                                      {rd.ease_fit_analysis.recommended_tier}
                                    </span>
                                  )}
                                  {rd.ease_fit_analysis.estimated_monthly_value && (
                                    <span style={{ fontSize: 11, fontWeight: 600, color: '#16A34A', marginLeft: 'auto', marginRight: 8 }}>
                                      ~${Number(rd.ease_fit_analysis.estimated_monthly_value).toLocaleString()}/mo
                                    </span>
                                  )}
                                </div>
                                {collapsedSections['ease'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['ease'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  {rd.ease_fit_analysis.tier_reasoning && (
                                    <div style={{ fontSize: 11, color: '#374151', marginBottom: 8, lineHeight: 1.5 }}>{rd.ease_fit_analysis.tier_reasoning}</div>
                                  )}
                                  {rd.ease_fit_analysis.recommended_services && rd.ease_fit_analysis.recommended_services.length > 0 && (
                                    <div style={{ marginBottom: 8 }}>
                                      <div style={{ fontSize: 11, fontWeight: 500, color: '#374151', marginBottom: 4 }}>Recommended Services</div>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                        {rd.ease_fit_analysis.recommended_services.map((s: string, i: number) => (
                                          <span key={i} style={{ padding: '2px 8px', background: '#ECFDF5', color: '#065F46', borderRadius: 4, fontSize: 10 }}>{s}</span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {rd.ease_fit_analysis.talking_points && rd.ease_fit_analysis.talking_points.length > 0 && (
                                    <div>
                                      <div style={{ fontSize: 11, fontWeight: 500, color: '#374151', marginBottom: 4 }}>Talking Points</div>
                                      <ul style={{ margin: 0, paddingLeft: 16, listStyleType: 'disc' }}>
                                        {rd.ease_fit_analysis.talking_points.map((tp: string, i: number) => (
                                          <li key={i} style={{ fontSize: 11, color: '#374151', lineHeight: 1.6 }}>{tp}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Key Insights */}
                          {rd.key_insights && rd.key_insights.length > 0 && (
                            <div style={{ background: '#FFFBEB', borderRadius: 6, border: '1px solid #FDE68A', overflow: 'hidden' }}>
                              <button onClick={() => toggleSection('insights')} style={{ width: '100%', padding: 12, background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <MessageSquare style={{ width: 13, height: 13, color: '#D97706' }} />
                                  <span style={{ fontSize: 11, fontWeight: 600, color: '#92400E', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Key Insights</span>
                                </div>
                                {collapsedSections['insights'] ? <ChevronDown style={{ width: 14, height: 14, color: '#9CA3AF' }} /> : <ChevronUp style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
                              </button>
                              {!collapsedSections['insights'] && (
                                <div style={{ padding: '0 12px 12px 12px' }}>
                                  <ul style={{ margin: 0, paddingLeft: 16, listStyleType: 'disc' }}>
                                    {rd.key_insights.map((insight: string, i: number) => (
                                      <li key={i} style={{ fontSize: 11, color: '#92400E', lineHeight: 1.6 }}>{insight}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Source URLs from web search */}
                          {rd.source_urls && rd.source_urls.length > 0 && (
                            <div style={{ padding: 12, background: '#F9FAFB', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                <Globe style={{ width: 13, height: 13, color: '#6B7280' }} />
                                <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Sources</span>
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {rd.source_urls.map((source: { title: string; url: string }, i: number) => (
                                  <a
                                    key={i}
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      fontSize: 11, color: '#1D4ED8', textDecoration: 'none',
                                      display: 'flex', alignItems: 'center', gap: 4,
                                      padding: '3px 0',
                                    }}
                                  >
                                    <ExternalLink style={{ width: 10, height: 10, flexShrink: 0 }} />
                                    {source.title || source.url}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Fallback sources text */}
                          {rd.sources_notes && (!rd.source_urls || rd.source_urls.length === 0) && (
                            <div style={{ fontSize: 10, color: '#9CA3AF', fontStyle: 'italic' }}>
                              {rd.sources_notes}
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                )}

                {/* ── Attachments Tab ── */}
                {rightTab === 'attachments' && (
                  <div style={cardStyle}>
                    <h3 style={cardHeadingStyle}>Attachments</h3>
                    {lead.attachments.length === 0 ? (
                      <p style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 12 }}>No attachments</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                        {lead.attachments.map((att: any) => (
                          <div key={att.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 4 }}>
                            <FileText style={{ width: 14, height: 14, color: '#9CA3AF', flexShrink: 0 }} />
                            <a href={att.file_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: '#035F9E', flex: 1 }}>
                              {att.file_name}
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                    <button style={{ width: '100%', padding: '8px 0', border: '1px solid #D1D5DB', borderRadius: 6, background: '#fff', color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13 }}>
                      <Upload style={{ width: 14, height: 14 }} />
                      Upload File
                    </button>
                  </div>
                )}
              </div>
            </div>
        </div>
      </div>

      {/* Win/Loss Reason Modal */}
      {reasonModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{
            background: '#fff', borderRadius: 8, padding: 28, width: 420,
            boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
          }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111827', marginBottom: 4 }}>
              {reasonModal.type === 'CONVERTED' ? 'Why did this lead convert?' : 'Why is this lead not interested?'}
            </h3>
            <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 16 }}>
              {reasonModal.type === 'CONVERTED'
                ? 'Select the primary reason for conversion.'
                : 'Select the primary reason for loss.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {(reasonModal.type === 'CONVERTED' ? CONVERSION_REASONS : LOSS_REASONS).map(reason => (
                <label
                  key={reason}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                    borderRadius: 6, cursor: 'pointer',
                    border: `1px solid ${selectedReason === reason ? '#035F9E' : '#E5E7EB'}`,
                    background: selectedReason === reason ? '#EFF6FF' : '#fff',
                  }}
                >
                  <input
                    type="radio"
                    name="reason"
                    checked={selectedReason === reason}
                    onChange={() => setSelectedReason(reason)}
                    style={{ accentColor: '#035F9E' }}
                  />
                  <span style={{ fontSize: 13, color: '#374151', fontWeight: selectedReason === reason ? 500 : 400 }}>
                    {reason}
                  </span>
                </label>
              ))}
            </div>

            {selectedReason === 'Other' && (
              <div style={{ marginBottom: 16 }}>
                <input
                  type="text"
                  placeholder="Please specify..."
                  value={customReason}
                  onChange={e => setCustomReason(e.target.value)}
                  style={inputStyle}
                  autoFocus
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setReasonModal(null)}
                style={{ padding: '8px 16px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 13 }}
              >
                Cancel
              </button>
              <button
                disabled={!selectedReason || (selectedReason === 'Other' && !customReason.trim())}
                onClick={() => {
                  const reason = selectedReason === 'Other' ? customReason.trim() : selectedReason
                  const reasonField = reasonModal.type === 'CONVERTED' ? 'conversion_reason' : 'loss_reason'
                  setFormData({ ...formData, status: reasonModal.pendingStatus, [reasonField]: reason })
                  setReasonModal(null)
                }}
                style={{
                  padding: '8px 16px', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
                  background: !selectedReason || (selectedReason === 'Other' && !customReason.trim()) ? '#9CA3AF' : '#1B3A5C',
                  color: '#fff',
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Onboarding Wizard */}
      {showOnboardingWizard && lead && (
        <NewClientOnboardingWizard
          initialOnboardingData={mapLeadToOnboardingData(lead)}
          onComplete={async (newClientId: string) => {
            try {
              const response = await fetch(`/api/leads/${lead.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'CONVERTED', converted_client_id: newClientId, actor_name: 'Current User' }),
              })
              if (response.ok) await fetchLead()
              setShowOnboardingWizard(false)
              setConvertingLeadId(null)
              router.push(`/clients/${newClientId}`)
            } catch (error) {
              console.error('Error updating lead:', error)
              setShowOnboardingWizard(false)
              setConvertingLeadId(null)
              router.push(`/clients/${newClientId}`)
            }
          }}
          onCancel={() => { setShowOnboardingWizard(false); setConvertingLeadId(null) }}
        />
      )}
    </Layout>
  )
}
