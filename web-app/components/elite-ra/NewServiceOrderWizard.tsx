'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  X, ChevronDown, ChevronLeft, ChevronRight, AlertTriangle, Check,
  Search, Building2, FileText, MapPin, DollarSign, Info, ExternalLink,
} from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { useClients, Client } from '@/context/ClientContext'
import { toast } from '@/components/ui/Toast'

// ── Constants ──────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: 'Client' },
  { id: 2, label: 'Service Type' },
  { id: 3, label: 'Jurisdiction' },
  { id: 4, label: 'Review' },
]

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin',
  WY: 'Wyoming', AS: 'American Samoa', GU: 'Guam', MP: 'Northern Mariana Islands',
  PR: 'Puerto Rico', VI: 'U.S. Virgin Islands',
}

const JURISDICTIONS = Object.entries(STATE_NAMES)
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name))

interface ServiceCategory {
  label: string
  services: ServiceOption[]
}

interface ServiceOption {
  value: string
  label: string
  fee: string
  description?: string
}

const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    label: 'Registered Agent Services',
    services: [
      { value: 'registered_agent', label: 'Registered Agent (Annual Service)', fee: '$125/yr' },
    ],
  },
  {
    label: 'Formation & Annual',
    services: [
      { value: 'corp_annual_report', label: 'Corp Formation / Annual Report', fee: '$100 + state fee' },
      { value: 'llc_annual_report', label: 'LLC Formation / Annual Report', fee: '$100 + state fee' },
    ],
  },
  {
    label: 'Entity Changes',
    services: [
      { value: 'amendment', label: 'Amendment Filing', fee: '$100 + state fee' },
      { value: 'change_of_agent', label: 'Change of Registered Agent', fee: '$50 + state fee' },
      { value: 'conversion', label: 'Conversion Filing', fee: '$150 + state fee' },
    ],
  },
  {
    label: 'Foreign Operations',
    services: [
      { value: 'foreign_qualification', label: 'Certificate of Authority / Foreign Qualification', fee: '$125 + state fee' },
      { value: 'dba_trade_name', label: 'DBA / Trade Name', fee: '$100 + state fee' },
    ],
  },
  {
    label: 'Compliance',
    services: [
      { value: 'certificate_of_good_standing', label: 'Certificate of Good Standing', fee: '$100 + state fee' },
      { value: 'reinstatement', label: 'Reinstatement / Cure Delinquency', fee: '$150 + state fee' },
    ],
  },
  {
    label: 'Dissolution',
    services: [
      { value: 'dissolution', label: 'Dissolution', fee: '$100 + state fee' },
      { value: 'withdrawal', label: 'Withdrawal', fee: '$100 + state fee' },
    ],
  },
  {
    label: 'Other',
    services: [
      { value: 'miscellaneous', label: 'Miscellaneous Filing', fee: 'varies' },
      { value: 'other', label: 'Other (Manual)', fee: '$100 + state fee' },
    ],
  },
]

const REQUIRES_APPROVAL = new Set(['reinstatement', 'conversion', 'miscellaneous'])

// ── Types ──────────────────────────────────────────────────────────────

interface SpeedOption {
  tier: string
  fee: number
  days?: number | null
}

interface FeeLookupResponse {
  state_code: string
  filing_type: string
  entity_type: string
  domestic_foreign: string
  state_fee: number
  elite_fee: number
  total: number
  processing_days: number | null
  filing_method: string
  display_name: string | null
  notes: string | null
  fee_notes: string | null
  speed_options: SpeedOption[]
  no_filing_required: boolean
  data_status: string
  message: string | null
}

interface Props {
  open: boolean
  onClose: () => void
  onCreated: () => void
  initialClientId?: string
}

// ── Component ──────────────────────────────────────────────────────────

export default function NewServiceOrderWizard({ open, onClose, onCreated, initialClientId }: Props) {
  const { clients } = useClients()

  // Step tracking
  const [step, setStep] = useState(initialClientId ? 2 : 1)

  // Step 1 — Client
  const [clientSearch, setClientSearch] = useState('')
  const [selectedClientId, setSelectedClientId] = useState(initialClientId || '')

  // Step 2 — Service Type
  const [filingType, setFilingType] = useState('')
  const [miscSubType, setMiscSubType] = useState('')
  const [miscFilings, setMiscFilings] = useState<Array<{ filing_type: string; category: string | null; requires_pre_approval: boolean }>>([])

  // Step 3 — Jurisdiction + Speed
  const [jurisdictionCode, setJurisdictionCode] = useState('')
  const [jurisdictionSearch, setJurisdictionSearch] = useState('')
  const [speedTier, setSpeedTier] = useState('standard')
  const [countyOrLocality, setCountyOrLocality] = useState('')
  const [dbaName, setDbaName] = useState('')

  // Step 4 — Review
  const [discountAmount, setDiscountAmount] = useState('')
  const [discountIsPercent, setDiscountIsPercent] = useState(false)
  const [showFeeBreakdown, setShowFeeBreakdown] = useState(false)
  const [notes, setNotes] = useState('')

  // Shared state
  const [feeLookup, setFeeLookup] = useState<FeeLookupResponse | null>(null)
  const [feeLookupLoading, setFeeLookupLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [sessionFqOrders, setSessionFqOrders] = useState<Set<string>>(new Set())

  // ── Derived state ────────────────────────────────────────────────────

  const selectedClient = useMemo(() => {
    if (!selectedClientId) return null
    return clients.find(c => c.id === selectedClientId) || null
  }, [selectedClientId, clients])

  const clientMissingInfo = useMemo(() => {
    if (!selectedClient) return false
    return !selectedClient.entityType || !selectedClient.stateOfFormation
  }, [selectedClient])

  const entityType = useMemo(() => {
    if (!selectedClient?.entityType) return 'all'
    const et = selectedClient.entityType.toLowerCase()
    if (et.includes('llc')) return 'llc'
    if (et.includes('corp')) return 'corporation'
    return 'all'
  }, [selectedClient])

  const domesticForeign = useMemo(() => {
    if (!selectedClient?.stateOfFormation || !jurisdictionCode) return 'both'
    return selectedClient.stateOfFormation.toUpperCase() === jurisdictionCode.toUpperCase()
      ? 'domestic'
      : 'foreign'
  }, [selectedClient, jurisdictionCode])

  const filteredClients = useMemo(() => {
    if (!clientSearch.trim()) return clients
    const q = clientSearch.toLowerCase()
    return clients.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.nmlsId?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    )
  }, [clients, clientSearch])

  const filteredJurisdictions = useMemo(() => {
    if (!jurisdictionSearch.trim()) return JURISDICTIONS
    const q = jurisdictionSearch.toLowerCase()
    return JURISDICTIONS.filter(j =>
      j.name.toLowerCase().includes(q) || j.code.toLowerCase().includes(q)
    )
  }, [jurisdictionSearch])

  const isDba = filingType === 'dba_trade_name'
  const COUNTY_REQUIRED_STATES = new Set(['CA', 'CT', 'DE', 'MA', 'NV', 'NC'])
  const requiresCounty = isDba && COUNTY_REQUIRED_STATES.has(jurisdictionCode)
  const requiresApproval = REQUIRES_APPROVAL.has(filingType)

  const isCogsBundled = useMemo(() => {
    if (filingType !== 'certificate_of_good_standing' || !selectedClientId) return false
    return sessionFqOrders.has(selectedClientId)
  }, [filingType, selectedClientId, sessionFqOrders])

  const isCoaWaived = useMemo(() => {
    return filingType === 'change_of_agent'
  }, [filingType])

  // Compute final total with manual discount
  const computedTotal = useMemo(() => {
    if (!feeLookup) return null
    let total = feeLookup.total
    const disc = parseFloat(discountAmount)
    if (!isNaN(disc) && disc > 0) {
      if (discountIsPercent) {
        total -= total * (disc / 100)
      } else {
        total -= disc
      }
    }
    return Math.max(0, Math.round(total * 100) / 100)
  }, [feeLookup, discountAmount, discountIsPercent])

  // ── Effects ──────────────────────────────────────────────────────────

  // Load misc filings on mount
  useEffect(() => {
    if (!open) return
    apiClient<Array<{ filing_type: string; category: string | null; requires_pre_approval: boolean }>>('/elite-ra/misc-filings')
      .then(setMiscFilings)
      .catch(() => {})
  }, [open])

  // Reset on close
  useEffect(() => {
    if (!open) {
      setStep(initialClientId ? 2 : 1)
      setClientSearch('')
      setSelectedClientId(initialClientId || '')
      setFilingType('')
      setMiscSubType('')
      setJurisdictionCode('')
      setJurisdictionSearch('')
      setSpeedTier('standard')
      setCountyOrLocality('')
      setDbaName('')
      setDiscountAmount('')
      setDiscountIsPercent(false)
      setShowFeeBreakdown(false)
      setNotes('')
      setFeeLookup(null)
    }
  }, [open, initialClientId])

  // Fee lookup when jurisdiction + filing type selected
  const lookupFees = useCallback(async () => {
    if (!filingType || !jurisdictionCode) {
      setFeeLookup(null)
      return
    }
    setFeeLookupLoading(true)
    try {
      const params: Record<string, string> = {
        state_code: jurisdictionCode,
        filing_type: filingType,
        entity_type: entityType,
        domestic_foreign: domesticForeign,
        speed_tier: speedTier,
      }
      if (countyOrLocality && isDba) {
        params.county = countyOrLocality
      }
      const data = await apiClient<FeeLookupResponse>('/sos-filings/lookup', { params })
      setFeeLookup(data)
    } catch {
      setFeeLookup(null)
    } finally {
      setFeeLookupLoading(false)
    }
  }, [filingType, jurisdictionCode, entityType, domesticForeign, speedTier, countyOrLocality, isDba])

  useEffect(() => {
    lookupFees()
  }, [lookupFees])

  // ── Validation ───────────────────────────────────────────────────────

  const canProceedStep1 = !!selectedClientId && !clientMissingInfo
  const canProceedStep2 = !!filingType && (filingType !== 'miscellaneous' || !!miscSubType)
  const canProceedStep3 = !!jurisdictionCode && (!isDba || !!dbaName) && (!requiresCounty || !!countyOrLocality)
  const canSubmit = canProceedStep1 && canProceedStep2 && canProceedStep3 && computedTotal !== null && computedTotal >= 0

  // ── Submit ───────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    try {
      const disc = parseFloat(discountAmount)
      const body: Record<string, unknown> = {
        client_id: selectedClientId,
        filing_type: filingType === 'miscellaneous' ? miscSubType : filingType,
        jurisdiction_code: jurisdictionCode,
        speed_tier: speedTier,
        notes: notes || undefined,
        dba_name: dbaName || undefined,
        county_or_locality: countyOrLocality || undefined,
      }
      if (!isNaN(disc) && disc > 0) {
        body.discount_amount = discountIsPercent
          ? (feeLookup ? feeLookup.total * disc / 100 : disc)
          : disc
        body.discount_type = discountIsPercent ? 'percent' : 'fixed'
      }

      await apiClient('/service-orders', { method: 'POST', body })

      // Track FQ orders in session for COGS bundling
      if (filingType === 'foreign_qualification' && selectedClientId) {
        setSessionFqOrders(prev => new Set(prev).add(selectedClientId))
      }

      const statusMsg = requiresApproval
        ? 'Pending manager approval before processing.'
        : 'Ready for invoicing.'
      toast(`Service order created — ${statusMsg}`, 'success')
      onCreated()
      onClose()
    } catch (err: any) {
      toast(err?.body?.detail || 'Failed to create service order', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Navigation ───────────────────────────────────────────────────────

  const goNext = () => {
    if (step === 1 && initialClientId) {
      setStep(2)
    } else if (step < 4) {
      setStep(step + 1)
    }
  }
  const goBack = () => {
    if (step === 2 && initialClientId) return
    if (step > 1) setStep(step - 1)
  }

  if (!open) return null

  // ── Render ───────────────────────────────────────────────────────────

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}>
      {/* Overlay */}
      <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)' }} onClick={onClose} />

      {/* Panel */}
      <div
        style={{
          position: 'relative', width: '100%', maxWidth: 600,
          backgroundColor: '#fff', boxShadow: '-4px 0 24px rgba(0,0,0,0.12)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px', borderBottom: '1px solid #e5e7eb',
          backgroundColor: '#1B3A5C', color: '#fff',
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>New Service Order</h2>
            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2 }}>
              Step {step} of 4 — {STEPS[step - 1]?.label ?? ''}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#fff', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Step Indicator */}
        <div style={{ display: 'flex', padding: '12px 24px', gap: 4, backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
          {STEPS.map(s => (
            <div key={s.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                backgroundColor: s.id < step ? '#059669' : s.id === step ? '#035F9E' : '#e5e7eb',
                color: s.id <= step ? '#fff' : '#6b7280',
              }}>
                {s.id < step ? <Check size={14} /> : s.id}
              </div>
              <span style={{ fontSize: 10, fontWeight: 600, color: s.id === step ? '#035F9E' : '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── STEP 1: Select Client ─────────────────────────────────── */}
          {step === 1 && (
            <>
              <div>
                <label style={labelStyle}>Search Client</label>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                  <input
                    type="text"
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                    placeholder="Search by name, NMLS ID, or email..."
                    style={{ ...inputStyle, paddingLeft: 34 }}
                    autoFocus
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
                {filteredClients.map(c => {
                  const isSelected = c.id === selectedClientId
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedClientId(c.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '12px 14px', borderRadius: 8, textAlign: 'left',
                        border: `2px solid ${isSelected ? '#035F9E' : '#e5e7eb'}`,
                        backgroundColor: isSelected ? '#f0f7ff' : '#fff',
                        cursor: 'pointer', width: '100%',
                      }}
                    >
                      <Building2 size={18} style={{ color: isSelected ? '#035F9E' : '#9ca3af', flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#1f2937' }}>{c.name}</div>
                        <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                          {c.entityType || 'No entity type'} · {c.stateOfFormation || 'No state'} · NMLS: {c.nmlsId || '—'}
                        </div>
                      </div>
                      {isSelected && <Check size={18} style={{ color: '#035F9E', flexShrink: 0 }} />}
                    </button>
                  )
                })}
                {filteredClients.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 24, color: '#6b7280', fontSize: 13 }}>
                    No clients found matching &ldquo;{clientSearch}&rdquo;
                  </div>
                )}
              </div>

              {selectedClient && clientMissingInfo && (
                <div style={warningBoxStyle}>
                  <AlertTriangle size={18} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#92400e', lineHeight: 1.5 }}>
                    <strong>Missing Required Information</strong>
                    <br />
                    This client&apos;s profile is missing{' '}
                    {!selectedClient.entityType && !selectedClient.stateOfFormation
                      ? 'entity type and state of formation'
                      : !selectedClient.entityType ? 'entity type' : 'state of formation'
                    }. Please update their Company Profile first.
                  </div>
                </div>
              )}

              {selectedClient && !clientMissingInfo && (
                <div style={{ padding: 14, backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>Selected: {selectedClient.name}</div>
                  <div style={{ fontSize: 12, color: '#15803d', marginTop: 4 }}>
                    {selectedClient.entityType} · {selectedClient.stateOfFormation} · {selectedClient.name}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── STEP 2: Select Service Type ───────────────────────────── */}
          {step === 2 && (
            <>
              {SERVICE_CATEGORIES.map(cat => (
                <div key={cat.label}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
                    {cat.label}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {cat.services.map(svc => {
                      const isSelected = filingType === svc.value
                      return (
                        <button
                          key={svc.value}
                          onClick={() => { setFilingType(svc.value); setMiscSubType('') }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '10px 14px', borderRadius: 8, textAlign: 'left',
                            border: `2px solid ${isSelected ? '#035F9E' : '#e5e7eb'}`,
                            backgroundColor: isSelected ? '#f0f7ff' : '#fff',
                            cursor: 'pointer', width: '100%',
                          }}
                        >
                          <FileText size={16} style={{ color: isSelected ? '#035F9E' : '#9ca3af', flexShrink: 0 }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>{svc.label}</div>
                            {svc.description && (
                              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{svc.description}</div>
                            )}
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600, color: isSelected ? '#035F9E' : '#6b7280', whiteSpace: 'nowrap' }}>
                            {svc.fee}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}

              {/* Misc sub-type */}
              {filingType === 'miscellaneous' && (
                <div>
                  <label style={labelStyle}>Filing Sub-Category</label>
                  <div style={{ position: 'relative' }}>
                    <select
                      value={miscSubType}
                      onChange={e => setMiscSubType(e.target.value)}
                      style={selectStyle}
                    >
                      <option value="">Select sub-category...</option>
                      {miscFilings.map(m => (
                        <option key={m.filing_type} value={m.filing_type}>{m.filing_type}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} style={chevronStyle} />
                  </div>
                </div>
              )}

              {/* Bundle banners */}
              {isCogsBundled && (
                <div style={infoBoxStyle}>
                  <Info size={16} style={{ color: '#0369a1', flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#0c4a6e' }}>
                    <strong>Service fee waived</strong> — bundled with Foreign Qualification order in this session.
                  </div>
                </div>
              )}

              {isCoaWaived && (
                <div style={infoBoxStyle}>
                  <Info size={16} style={{ color: '#0369a1', flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#0c4a6e' }}>
                    Service fee may be waived for existing RA clients in the selected jurisdiction.
                  </div>
                </div>
              )}

              {requiresApproval && (
                <div style={warningBoxStyle}>
                  <AlertTriangle size={16} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#92400e' }}>
                    This filing type requires <strong>manager approval</strong> before processing.
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── STEP 3: Jurisdiction + Speed ──────────────────────────── */}
          {step === 3 && (
            <>
              {/* Jurisdiction search */}
              <div>
                <label style={labelStyle}>Jurisdiction</label>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', zIndex: 1 }} />
                  <input
                    type="text"
                    value={jurisdictionSearch}
                    onChange={e => { setJurisdictionSearch(e.target.value); if (jurisdictionCode) setJurisdictionCode('') }}
                    placeholder="Search states and territories..."
                    style={{ ...inputStyle, paddingLeft: 34 }}
                    autoFocus
                  />
                </div>
                {!jurisdictionCode && (
                  <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 6, marginTop: 4 }}>
                    {filteredJurisdictions.map(j => (
                      <button
                        key={j.code}
                        onClick={() => { setJurisdictionCode(j.code); setJurisdictionSearch(j.name); setSpeedTier('standard') }}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          width: '100%', padding: '8px 12px', border: 'none',
                          backgroundColor: '#fff', cursor: 'pointer', fontSize: 13,
                          borderBottom: '1px solid #f3f4f6', textAlign: 'left',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0f7ff' }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fff' }}
                      >
                        <span style={{ color: '#1f2937' }}>{j.name}</span>
                        <span style={{ color: '#6b7280', fontSize: 12, fontWeight: 600 }}>{j.code}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected jurisdiction info */}
              {jurisdictionCode && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <MapPin size={16} style={{ color: '#035F9E' }} />
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#1f2937' }}>
                      {STATE_NAMES[jurisdictionCode]}
                    </span>
                    <span
                      style={{
                        display: 'inline-block', padding: '3px 10px', borderRadius: 12,
                        fontSize: 11, fontWeight: 700,
                        backgroundColor: domesticForeign === 'domestic' ? '#dcfce7' : '#dbeafe',
                        color: domesticForeign === 'domestic' ? '#166534' : '#1e40af',
                      }}
                    >
                      {domesticForeign === 'domestic' ? 'Domestic' : 'Foreign'}
                    </span>
                    <button
                      onClick={() => { setJurisdictionCode(''); setJurisdictionSearch(''); setFeeLookup(null) }}
                      style={{ marginLeft: 'auto', fontSize: 12, color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Change
                    </button>
                  </div>

                  {/* No-filing-required warning */}
                  {feeLookup?.no_filing_required && (
                    <div style={warningBoxStyle}>
                      <AlertTriangle size={16} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
                      <div style={{ fontSize: 13, color: '#92400e' }}>
                        <strong>No Filing Required</strong> — This state does not require this filing for {entityType} entities.
                        You may override if needed.
                      </div>
                    </div>
                  )}

                  {/* County for DBA */}
                  {requiresCounty && (
                    <div>
                      <label style={labelStyle}>County / Locality <span style={{ color: '#DC2626' }}>*</span></label>
                      <input
                        type="text"
                        value={countyOrLocality}
                        onChange={e => setCountyOrLocality(e.target.value)}
                        placeholder="Enter county name..."
                        style={{
                          ...inputStyle,
                          borderColor: !countyOrLocality ? '#FCA5A5' : inputStyle.borderColor,
                        }}
                      />
                      {!countyOrLocality && (
                        <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>
                          County is required for DBA filings in {STATE_NAMES[jurisdictionCode] || jurisdictionCode}
                        </p>
                      )}
                    </div>
                  )}

                  {/* DBA name */}
                  {isDba && (
                    <div>
                      <label style={labelStyle}>DBA Name</label>
                      <input
                        type="text"
                        value={dbaName}
                        onChange={e => setDbaName(e.target.value)}
                        placeholder="Enter DBA / trade name..."
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {/* Speed Tier */}
                  {feeLookup && !feeLookup.no_filing_required && feeLookup.speed_options.length > 0 && (
                    <div>
                      <label style={labelStyle}>Processing Speed</label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {feeLookup.speed_options.map(opt => {
                          const isSelected = speedTier === opt.tier
                          return (
                            <label
                              key={opt.tier}
                              style={{
                                display: 'flex', alignItems: 'center', gap: 10,
                                padding: '10px 14px',
                                border: `2px solid ${isSelected ? '#035F9E' : '#e5e7eb'}`,
                                borderRadius: 8, cursor: 'pointer',
                                backgroundColor: isSelected ? '#f0f7ff' : '#fff',
                              }}
                            >
                              <input
                                type="radio"
                                name="speed"
                                checked={isSelected}
                                onChange={() => setSpeedTier(opt.tier)}
                                style={{ accentColor: '#035F9E' }}
                              />
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>
                                  {opt.tier === 'same_day' ? 'Same Day' : opt.tier === 'expedited' ? 'Expedited' : 'Standard'}
                                </div>
                                {opt.days != null && (
                                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                                    {opt.days === 0 ? 'Same day processing' : `~${opt.days} business days`}
                                  </div>
                                )}
                              </div>
                              <div style={{ fontSize: 14, fontWeight: 700, color: '#035F9E' }}>
                                ${opt.fee.toFixed(2)}
                              </div>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Fee preview */}
                  {feeLookupLoading && (
                    <div style={{ textAlign: 'center', padding: 16, color: '#6b7280', fontSize: 13 }}>
                      Looking up fees...
                    </div>
                  )}
                  {feeLookup && !feeLookup.no_filing_required && (
                    <div style={feeCardStyle}>
                      <div style={feeCardHeaderStyle}>Fee Preview</div>
                      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <FeeRow label="State Filing Fee" value={feeLookup.state_fee} />
                        <FeeRow label="Elite Service Fee" value={feeLookup.elite_fee} />
                        <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700 }}>
                          <span style={{ color: '#1B3A5C' }}>Estimated Total</span>
                          <span style={{ color: '#035F9E' }}>${feeLookup.total.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* ── STEP 4: Review & Submit ───────────────────────────────── */}
          {step === 4 && (
            <>
              {/* Order Summary */}
              <div style={feeCardStyle}>
                <div style={feeCardHeaderStyle}>Order Summary</div>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <SummaryRow icon={<Building2 size={14} />} label="Client" value={`${selectedClient?.name || '—'} (${selectedClient?.entityType || '—'})`} />
                  <SummaryRow icon={<FileText size={14} />} label="Service" value={getFilingDisplayName(filingType, miscSubType)} />
                  <SummaryRow icon={<MapPin size={14} />} label="Jurisdiction" value={`${STATE_NAMES[jurisdictionCode] || jurisdictionCode} (${domesticForeign === 'domestic' ? 'Domestic' : 'Foreign'})`} />
                  {countyOrLocality && <SummaryRow icon={<MapPin size={14} />} label="County" value={countyOrLocality} />}
                  {dbaName && <SummaryRow icon={<FileText size={14} />} label="DBA Name" value={dbaName} />}
                  <SummaryRow
                    icon={<DollarSign size={14} />}
                    label="Speed"
                    value={speedTier === 'same_day' ? 'Same Day' : speedTier === 'expedited' ? 'Expedited' : 'Standard'}
                  />
                </div>
              </div>

              {/* Cost Breakdown */}
              {feeLookup && (
                <div style={feeCardStyle}>
                  <div style={feeCardHeaderStyle}>Cost Breakdown</div>
                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <FeeRow label="State Filing Fee" value={feeLookup.state_fee} />
                    <FeeRow label="Elite Service Fee" value={feeLookup.elite_fee} />

                    {/* Manual Discount */}
                    <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 8 }}>
                      <label style={{ ...labelStyle, marginBottom: 4 }}>Manual Discount</label>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button
                          onClick={() => setDiscountIsPercent(!discountIsPercent)}
                          style={{
                            height: 36, padding: '0 10px', borderRadius: 6,
                            border: '1px solid #d1d5db', backgroundColor: '#f9fafb',
                            fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151',
                            minWidth: 36,
                          }}
                        >
                          {discountIsPercent ? '%' : '$'}
                        </button>
                        <input
                          type="number"
                          value={discountAmount}
                          onChange={e => setDiscountAmount(e.target.value)}
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                          style={{ ...inputStyle, flex: 1 }}
                        />
                      </div>
                    </div>

                    {/* Total */}
                    <div style={{
                      borderTop: '2px solid #e5e7eb', paddingTop: 10, marginTop: 4,
                      display: 'flex', justifyContent: 'space-between',
                      fontSize: 18, fontWeight: 700,
                    }}>
                      <span style={{ color: '#1B3A5C' }}>Total</span>
                      <span style={{ color: '#035F9E' }}>${computedTotal?.toFixed(2) ?? '—'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Additional Info from SoS */}
              {feeLookup && !feeLookup.no_filing_required && (
                <div style={feeCardStyle}>
                  <div style={feeCardHeaderStyle}>Filing Information</div>
                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <InfoRow label="Filing Method" value={formatFilingMethod(feeLookup.filing_method)} />
                    <InfoRow label="Processing Time" value={feeLookup.processing_days != null ? `~${feeLookup.processing_days} business days` : 'N/A'} />
                    {feeLookup.display_name && <InfoRow label="Display Name" value={feeLookup.display_name} />}
                    {feeLookup.notes && <InfoRow label="Notes" value={feeLookup.notes} />}
                    {feeLookup.fee_notes && <InfoRow label="Fee Notes" value={feeLookup.fee_notes} />}
                  </div>
                </div>
              )}

              {/* Client-visible toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0' }}>
                <button
                  onClick={() => setShowFeeBreakdown(!showFeeBreakdown)}
                  style={{
                    width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer',
                    backgroundColor: showFeeBreakdown ? '#035F9E' : '#d1d5db',
                    position: 'relative', transition: 'background-color 0.2s',
                  }}
                >
                  <div style={{
                    width: 18, height: 18, borderRadius: '50%', backgroundColor: '#fff',
                    position: 'absolute', top: 2,
                    left: showFeeBreakdown ? 20 : 2,
                    transition: 'left 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                  }} />
                </button>
                <span style={{ fontSize: 13, color: '#374151' }}>
                  Show filing fee breakdown to client on invoice
                </span>
              </div>

              {/* Notes */}
              <div>
                <label style={labelStyle}>Internal Notes</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional notes..."
                  rows={3}
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #d1d5db',
                    borderRadius: 6, fontSize: 13, resize: 'vertical',
                    fontFamily: "'Plus Jakarta Sans', sans-serif", boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Approval notice */}
              {requiresApproval && (
                <div style={warningBoxStyle}>
                  <AlertTriangle size={16} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#92400e' }}>
                    This filing type requires <strong>manager approval</strong> before processing.
                  </div>
                </div>
              )}

              {/* Validation error: DBA name missing */}
              {isDba && !dbaName && (
                <div style={{ fontSize: 12, color: '#dc2626' }}>DBA name is required for this filing type.</div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid #e5e7eb',
          display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            {step > 1 && !(step === 2 && initialClientId) && (
              <button onClick={goBack} style={secondaryBtnStyle}>
                <ChevronLeft size={14} />
                Back
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={onClose} style={secondaryBtnStyle}>Cancel</button>
            {step < 4 ? (
              <button
                onClick={goNext}
                disabled={
                  (step === 1 && !canProceedStep1) ||
                  (step === 2 && !canProceedStep2) ||
                  (step === 3 && !canProceedStep3)
                }
                style={{
                  ...primaryBtnStyle,
                  opacity: (
                    (step === 1 && !canProceedStep1) ||
                    (step === 2 && !canProceedStep2) ||
                    (step === 3 && !canProceedStep3)
                  ) ? 0.5 : 1,
                  cursor: (
                    (step === 1 && !canProceedStep1) ||
                    (step === 2 && !canProceedStep2) ||
                    (step === 3 && !canProceedStep3)
                  ) ? 'not-allowed' : 'pointer',
                }}
              >
                Next
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!canSubmit || submitting}
                style={{
                  ...primaryBtnStyle,
                  opacity: (!canSubmit || submitting) ? 0.5 : 1,
                  cursor: (!canSubmit || submitting) ? 'not-allowed' : 'pointer',
                  minWidth: 140,
                }}
              >
                {submitting ? 'Creating...' : 'Create Service Order'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────

function FeeRow({ label, value }: { label: string; value: number | null }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
      <span style={{ color: '#6b7280' }}>{label}</span>
      <span style={{ fontWeight: 600, color: '#1f2937' }}>
        {value != null ? (value === 0 ? '$0.00' : `$${value.toFixed(2)}`) : 'N/A'}
      </span>
    </div>
  )
}

function SummaryRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13 }}>
      <span style={{ color: '#6b7280', marginTop: 1 }}>{icon}</span>
      <span style={{ fontWeight: 600, color: '#6b7280', minWidth: 90 }}>{label}</span>
      <span style={{ color: '#1f2937', flex: 1 }}>{value}</span>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
      <span style={{ color: '#6b7280' }}>{label}</span>
      <span style={{ color: '#374151', fontWeight: 500, textAlign: 'right', maxWidth: '60%' }}>{value}</span>
    </div>
  )
}

// ── Helpers ────────────────────────────────────────────────────────────

function getFilingDisplayName(filingType: string, miscSubType?: string): string {
  for (const cat of SERVICE_CATEGORIES) {
    const svc = cat.services.find(s => s.value === filingType)
    if (svc) return miscSubType ? `${svc.label} — ${miscSubType}` : svc.label
  }
  return filingType
}

function formatFilingMethod(method: string): string {
  return method
    .split('_or_')
    .map(m => m.charAt(0).toUpperCase() + m.slice(1))
    .join(' / ')
}

// ── Styles ─────────────────────────────────────────────────────────────

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 12, fontWeight: 600, color: '#374151',
  marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em',
}

const inputStyle: React.CSSProperties = {
  width: '100%', height: 36, padding: '0 12px',
  border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13,
  color: '#1f2937', backgroundColor: '#fff', boxSizing: 'border-box',
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

const selectStyle: React.CSSProperties = {
  width: '100%', height: 36, padding: '0 32px 0 12px',
  border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13,
  color: '#1f2937', backgroundColor: '#fff', appearance: 'none',
  cursor: 'pointer', fontFamily: "'Plus Jakarta Sans', sans-serif",
}

const chevronStyle: React.CSSProperties = {
  position: 'absolute', right: 12, top: '50%',
  transform: 'translateY(-50%)', pointerEvents: 'none', color: '#6b7280',
}

const warningBoxStyle: React.CSSProperties = {
  display: 'flex', gap: 10, padding: 12,
  backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 8,
}

const infoBoxStyle: React.CSSProperties = {
  display: 'flex', gap: 10, padding: 12,
  backgroundColor: '#e0f2fe', border: '1px solid #7dd3fc', borderRadius: 8,
}

const feeCardStyle: React.CSSProperties = {
  border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden',
}

const feeCardHeaderStyle: React.CSSProperties = {
  padding: '10px 16px', backgroundColor: '#f9fafb',
  borderBottom: '1px solid #e5e7eb', fontSize: 13,
  fontWeight: 700, color: '#1B3A5C',
}

const primaryBtnStyle: React.CSSProperties = {
  height: 36, padding: '0 20px', borderRadius: 6, border: 'none',
  backgroundColor: '#035F9E', color: '#fff', fontSize: 13, fontWeight: 600,
  display: 'inline-flex', alignItems: 'center', gap: 6,
}

const secondaryBtnStyle: React.CSSProperties = {
  height: 36, padding: '0 16px', borderRadius: 6,
  border: '1px solid #d1d5db', backgroundColor: '#fff',
  color: '#374151', fontSize: 13, fontWeight: 600, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', gap: 4,
}
