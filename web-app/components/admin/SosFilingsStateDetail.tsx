'use client'

import { useState, useEffect, useCallback } from 'react'
import { ArrowLeft, CheckCircle, AlertTriangle, Circle, ChevronDown, ChevronRight, Save, Plus, ShieldCheck } from 'lucide-react'
import { SERVICE_ORDER_FILING_TYPE_LABELS, SOS_FILING_TYPES } from '@/lib/constants/filing-types'

/* ─── Types ──────────────────────────────────────────────────────────── */

interface SosFiling {
  id?: string
  state_code: string
  state_name: string
  filing_type: string
  entity_type_applicability: string
  domestic_foreign: string
  display_name: string | null
  county_or_locality: string | null
  fee_standard: number | null
  fee_expedited: number | null
  fee_same_day: number | null
  fee_online: number | null
  fee_notes: string | null
  processing_days_standard: number | null
  processing_days_expedited: number | null
  processing_days_same_day: number | null
  same_day_available: boolean
  filing_method_online: boolean
  filing_method_paper: boolean
  filing_method_fax: boolean
  filing_frequency: string | null
  filing_pattern: string | null
  fixed_month: number | null
  fixed_day: number | null
  biennial_parity: string | null
  grace_period_days: number | null
  no_filing_required: boolean
  publication_required: boolean
  required_forms: string | null
  filing_agency: string | null
  agency_url: string | null
  notes: string | null
  fee_last_verified: string | null
  verification_source: string | null
  [key: string]: any
}

interface Props {
  stateCode: string
  stateName: string
  stateType: 'State' | 'Territory' | 'District'
  onBack: () => void
}

/* ─── Constants ──────────────────────────────────────────────────────── */

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

const FILING_TYPES = [...SOS_FILING_TYPES]

const ENTITY_TYPE_OPTIONS = ['all', 'llc', 'corporation', 'lp', 'llp', 'nonprofit']
const DOM_FOR_OPTIONS = ['both', 'domestic', 'foreign']
const FREQUENCY_OPTIONS = ['', 'annual', 'biennial', 'one_time', 'none']
const PATTERN_OPTIONS = ['', 'anniversary', 'anniversary_month_end', 'fixed_date', 'fiscal_year_based', 'anniversary_month_prior', 'biennial', 'none']
const PARITY_OPTIONS = ['', 'even', 'odd']

function emptyFiling(stateCode: string, stateName: string, filingType: string): SosFiling {
  return {
    state_code: stateCode,
    state_name: stateName,
    filing_type: filingType,
    entity_type_applicability: 'all',
    domestic_foreign: 'both',
    display_name: null,
    county_or_locality: null,
    fee_standard: null,
    fee_expedited: null,
    fee_same_day: null,
    fee_online: null,
    fee_notes: null,
    processing_days_standard: null,
    processing_days_expedited: null,
    processing_days_same_day: null,
    same_day_available: false,
    filing_method_online: false,
    filing_method_paper: false,
    filing_method_fax: false,
    filing_frequency: null,
    filing_pattern: null,
    fixed_month: null,
    fixed_day: null,
    biennial_parity: null,
    grace_period_days: null,
    no_filing_required: false,
    publication_required: false,
    required_forms: null,
    filing_agency: 'Secretary of State',
    agency_url: null,
    notes: null,
    fee_last_verified: null,
    verification_source: null,
  }
}

/* ─── Helpers ────────────────────────────────────────────────────────── */

function sectionStatus(filings: SosFiling[]): 'complete' | 'partial' | 'empty' {
  if (filings.length === 0) return 'empty'
  const complete = filings.every(f =>
    f.no_filing_required || (f.fee_standard !== null && f.filing_frequency)
  )
  return complete ? 'complete' : 'partial'
}

/* ─── Component ──────────────────────────────────────────────────────── */

export default function SosFilingsStateDetail({ stateCode, stateName, stateType, onBack }: Props) {
  const [filings, setFilings] = useState<SosFiling[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())
  const [editForms, setEditForms] = useState<Record<string, SosFiling>>({})
  const [saving, setSaving] = useState<Record<string, boolean>>({})
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({})
  const [saveSuccess, setSaveSuccess] = useState<Record<string, boolean>>({})

  const isNew = stateCode === '__new__'

  const fetchState = useCallback(async () => {
    if (isNew) { setLoading(false); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/sos-filings/state/${stateCode}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      const allFilings: SosFiling[] = []
      if (data.filings_by_type) {
        for (const filings of Object.values(data.filings_by_type)) {
          allFilings.push(...(filings as SosFiling[]))
        }
      }
      setFilings(allFilings)
    } catch (err) {
      console.error('Failed to fetch state filings:', err)
    } finally {
      setLoading(false)
    }
  }, [stateCode, isNew])

  useEffect(() => { fetchState() }, [fetchState])

  const toggleSection = (ft: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(ft)) next.delete(ft)
      else next.add(ft)
      return next
    })
  }

  const getFilingsForType = (ft: string) => filings.filter(f => f.filing_type === ft)

  const startEdit = (ft: string, filing?: SosFiling) => {
    const key = filing?.id || `new_${ft}`
    setEditForms(prev => ({
      ...prev,
      [key]: filing ? { ...filing } : emptyFiling(stateCode, stateName, ft),
    }))
    if (!expandedSections.has(ft)) toggleSection(ft)
  }

  const updateField = (key: string, field: string, value: any) => {
    setEditForms(prev => {
      const existing = prev[key]
      if (!existing) return prev
      return { ...prev, [key]: { ...existing, [field]: value } }
    })
  }

  const handleSave = async (key: string) => {
    const form = editForms[key]
    if (!form) return

    setSaving(prev => ({ ...prev, [key]: true }))
    setSaveErrors(prev => ({ ...prev, [key]: '' }))
    setSaveSuccess(prev => ({ ...prev, [key]: false }))

    try {
      const isEdit = !!form.id
      const url = isEdit
        ? `/api/sos-filings/${form.id}`
        : '/api/sos-filings'
      const method = isEdit ? 'PUT' : 'POST'

      const { id, created_at, updated_at, deleted_at, updated_by, ...body } = form

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `${method} failed`)
      }

      setSaveSuccess(prev => ({ ...prev, [key]: true }))
      setTimeout(() => setSaveSuccess(prev => ({ ...prev, [key]: false })), 2000)
      fetchState()

      if (!isEdit) {
        setEditForms(prev => {
          const next = { ...prev }
          delete next[key]
          return next
        })
      }
    } catch (err: any) {
      setSaveErrors(prev => ({ ...prev, [key]: err.message || 'Failed to save' }))
    } finally {
      setSaving(prev => ({ ...prev, [key]: false }))
    }
  }

  const handleMarkAllVerified = async () => {
    const now = new Date().toISOString().split('T')[0]
    const promises = filings.filter(f => f.id).map(f =>
      fetch(`/api/sos-filings/${f.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fee_last_verified: now }),
      })
    )
    await Promise.all(promises)
    fetchState()
  }

  const latestVerified = filings
    .map(f => f.fee_last_verified)
    .filter((d): d is string => !!d)
    .sort()
    .pop() || null

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>Loading state data...</div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={onBack}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
              border: '1px solid #DEE2E6', borderRadius: '6px', background: '#FFF',
              fontSize: '13px', cursor: 'pointer', color: '#374151',
            }}
          >
            <ArrowLeft size={16} /> Back to List
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#1B3A5C' }}>
              {stateName} ({stateCode})
              <span style={{
                marginLeft: '10px', fontSize: '13px', fontWeight: 400, padding: '2px 10px', borderRadius: '9999px',
                background: stateType === 'State' ? '#EBF5FF' : stateType === 'District' ? '#F3E8FF' : '#FEF3C7',
                color: stateType === 'State' ? '#035F9E' : stateType === 'District' ? '#7C3AED' : '#92400E',
              }}>
                {stateType}
              </span>
            </h2>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {latestVerified && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px',
              background: '#F0FDF4', color: '#16A34A', borderRadius: '6px', fontSize: '12px', fontWeight: 500,
            }}>
              <ShieldCheck size={14} /> Last Verified: {new Date(latestVerified).toLocaleDateString()}
            </span>
          )}
          <button
            onClick={handleMarkAllVerified}
            disabled={filings.length === 0}
            style={{
              padding: '8px 14px', border: 'none', borderRadius: '6px',
              background: filings.length === 0 ? '#E5E7EB' : '#059669', color: '#FFF',
              fontSize: '13px', cursor: filings.length === 0 ? 'default' : 'pointer', fontWeight: 500,
            }}
          >
            Mark All Verified
          </button>
        </div>
      </div>

      {/* Filing type sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {FILING_TYPES.map(ft => {
          const typeFilings = getFilingsForType(ft)
          const status = sectionStatus(typeFilings)
          const isExpanded = expandedSections.has(ft)
          const noFilingRequired = typeFilings.some(f => f.no_filing_required)

          return (
            <div key={ft} style={{ border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden' }}>
              {/* Section header */}
              <button
                onClick={() => toggleSection(ft)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', border: 'none', background: isExpanded ? '#F9FAFB' : '#FFF',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {status === 'complete' ? (
                    <CheckCircle size={18} style={{ color: '#16A34A' }} />
                  ) : status === 'partial' ? (
                    <AlertTriangle size={18} style={{ color: '#EAB308' }} />
                  ) : (
                    <Circle size={18} style={{ color: '#D1D5DB' }} />
                  )}
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#1B3A5C' }}>
                    {FILING_TYPE_LABELS[ft]}
                  </span>
                  {noFilingRequired && (
                    <span style={{
                      padding: '2px 8px', borderRadius: '9999px', fontSize: '11px',
                      background: '#F3F4F6', color: '#6B7280', fontWeight: 500,
                    }}>
                      No Filing Required
                    </span>
                  )}
                  <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                    ({typeFilings.length} {typeFilings.length === 1 ? 'entry' : 'entries'})
                  </span>
                </div>
                {isExpanded ? <ChevronDown size={18} style={{ color: '#6C757D' }} /> : <ChevronRight size={18} style={{ color: '#6C757D' }} />}
              </button>

              {/* Section body */}
              {isExpanded && (
                <div style={{ padding: '16px', borderTop: '1px solid #E5E7EB', background: '#FAFBFC' }}>
                  {typeFilings.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '20px' }}>
                      <p style={{ color: '#9CA3AF', fontSize: '14px', margin: '0 0 12px' }}>No data for this filing type</p>
                      <button
                        onClick={() => startEdit(ft)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px',
                          border: 'none', borderRadius: '6px', background: '#035F9E', color: '#FFF',
                          fontSize: '13px', cursor: 'pointer', fontWeight: 500,
                        }}
                      >
                        <Plus size={14} /> Add Data
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {typeFilings.map(filing => {
                        const key = filing.id || `new_${ft}`
                        const form = editForms[key]
                        const isEditing = !!form

                        return (
                          <div key={key} style={{ background: '#FFF', borderRadius: '6px', border: '1px solid #E5E7EB', padding: '16px' }}>
                            {!isEditing ? (
                              <FilingReadView filing={filing} onEdit={() => startEdit(ft, filing)} />
                            ) : (
                              <FilingEditForm
                                form={form}
                                formKey={key}
                                saving={saving[key] || false}
                                error={saveErrors[key] || ''}
                                success={saveSuccess[key] || false}
                                onChange={(field, value) => updateField(key, field, value)}
                                onSave={() => handleSave(key)}
                                onCancel={() => setEditForms(prev => { const n = { ...prev }; delete n[key]; return n })}
                              />
                            )}
                          </div>
                        )
                      })}

                      {/* Add another entry button */}
                      {!editForms[`new_${ft}`] && (
                        <button
                          onClick={() => startEdit(ft)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 14px',
                            border: '1px dashed #D1D5DB', borderRadius: '6px', background: 'transparent',
                            color: '#6C757D', fontSize: '13px', cursor: 'pointer', alignSelf: 'flex-start',
                          }}
                        >
                          <Plus size={14} /> Add Entry
                        </button>
                      )}
                    </div>
                  )}

                  {/* New entry form (when no existing filings and user clicked Add Data) */}
                  {typeFilings.length === 0 && editForms[`new_${ft}`] && (
                    <div style={{ background: '#FFF', borderRadius: '6px', border: '1px solid #E5E7EB', padding: '16px', marginTop: '12px' }}>
                      <FilingEditForm
                        form={editForms[`new_${ft}`]!}
                        formKey={`new_${ft}`}
                        saving={saving[`new_${ft}`] || false}
                        error={saveErrors[`new_${ft}`] || ''}
                        success={saveSuccess[`new_${ft}`] || false}
                        onChange={(field, value) => updateField(`new_${ft}`, field, value)}
                        onSave={() => handleSave(`new_${ft}`)}
                        onCancel={() => setEditForms(prev => { const n = { ...prev }; delete n[`new_${ft}`]; return n })}
                      />
                    </div>
                  )}

                  {/* New entry form when there ARE existing filings */}
                  {typeFilings.length > 0 && editForms[`new_${ft}`] && (
                    <div style={{ background: '#FFF', borderRadius: '6px', border: '1px solid #035F9E', padding: '16px', marginTop: '8px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#035F9E', marginBottom: '12px' }}>New Entry</div>
                      <FilingEditForm
                        form={editForms[`new_${ft}`]!}
                        formKey={`new_${ft}`}
                        saving={saving[`new_${ft}`] || false}
                        error={saveErrors[`new_${ft}`] || ''}
                        success={saveSuccess[`new_${ft}`] || false}
                        onChange={(field, value) => updateField(`new_${ft}`, field, value)}
                        onSave={() => handleSave(`new_${ft}`)}
                        onCancel={() => setEditForms(prev => { const n = { ...prev }; delete n[`new_${ft}`]; return n })}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Read-only view ─────────────────────────────────────────────────── */

function FilingReadView({ filing, onEdit }: { filing: SosFiling; onEdit: () => void }) {
  const fmt = (v: any) => v === null || v === undefined ? '-' : String(v)
  const fmtCurrency = (v: number | null) => v === null ? '-' : `$${v.toLocaleString()}`
  const fmtBool = (v: boolean) => v ? 'Yes' : 'No'

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 500, color: '#374151' }}>
            {filing.entity_type_applicability?.toUpperCase()} — {filing.domestic_foreign}
          </span>
          {filing.display_name && (
            <span style={{ fontSize: '12px', color: '#6C757D' }}>({filing.display_name})</span>
          )}
          {filing.county_or_locality && (
            <span style={{ fontSize: '12px', color: '#6C757D' }}>County: {filing.county_or_locality}</span>
          )}
        </div>
        <button
          onClick={onEdit}
          style={{
            padding: '4px 12px', border: '1px solid #DEE2E6', borderRadius: '6px',
            background: '#FFF', fontSize: '12px', cursor: 'pointer', color: '#374151',
          }}
        >
          Edit
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', fontSize: '13px' }}>
        <Field label="Standard Fee" value={fmtCurrency(filing.fee_standard)} />
        <Field label="Expedited Fee" value={fmtCurrency(filing.fee_expedited)} />
        <Field label="Same Day Fee" value={fmtCurrency(filing.fee_same_day)} />
        <Field label="Online Fee" value={fmtCurrency(filing.fee_online)} />
        <Field label="Frequency" value={fmt(filing.filing_frequency)} />
        <Field label="Pattern" value={fmt(filing.filing_pattern)} />
        <Field label="Grace Period" value={filing.grace_period_days ? `${filing.grace_period_days} days` : '-'} />
        <Field label="No Filing Required" value={fmtBool(filing.no_filing_required)} highlight={filing.no_filing_required} />
        <Field label="Processing (Std)" value={filing.processing_days_standard ? `${filing.processing_days_standard} days` : '-'} />
        <Field label="Processing (Exp)" value={filing.processing_days_expedited ? `${filing.processing_days_expedited} days` : '-'} />
        <Field label="Same Day Avail" value={fmtBool(filing.same_day_available)} />
        <Field label="Publication Req" value={fmtBool(filing.publication_required)} />
        <Field label="Online" value={fmtBool(filing.filing_method_online)} />
        <Field label="Paper" value={fmtBool(filing.filing_method_paper)} />
        <Field label="Agency" value={fmt(filing.filing_agency)} />
        <Field label="Verified" value={filing.fee_last_verified ? new Date(filing.fee_last_verified).toLocaleDateString() : '-'} />
      </div>
      {filing.fee_notes && <div style={{ marginTop: '8px', fontSize: '12px', color: '#6C757D' }}>Fee Notes: {filing.fee_notes}</div>}
      {filing.notes && <div style={{ marginTop: '4px', fontSize: '12px', color: '#6C757D' }}>Notes: {filing.notes}</div>}
    </div>
  )
}

function Field({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: '11px', color: '#9CA3AF', marginBottom: '2px' }}>{label}</div>
      <div style={{ fontWeight: 500, color: highlight ? '#DC2626' : '#374151' }}>{value}</div>
    </div>
  )
}

/* ─── Edit form ──────────────────────────────────────────────────────── */

interface EditFormProps {
  form: SosFiling
  formKey: string
  saving: boolean
  error: string
  success: boolean
  onChange: (field: string, value: any) => void
  onSave: () => void
  onCancel: () => void
}

function FilingEditForm({ form, formKey, saving, error, success, onChange, onSave, onCancel }: EditFormProps) {
  const inputStyle = {
    width: '100%', padding: '6px 10px', border: '1px solid #DEE2E6',
    borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' as const,
  }
  const labelStyle = { display: 'block', fontSize: '12px', fontWeight: 500 as const, color: '#374151', marginBottom: '3px' }
  const groupStyle = { marginBottom: '10px' }

  const showFixedDate = form.filing_pattern === 'fixed_date'
  const showBiennialParity = form.filing_frequency === 'biennial'

  return (
    <div>
      {/* Row 1: Entity Type, Dom/Foreign, Display Name, County */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>Entity Type</label>
          <select value={form.entity_type_applicability || 'all'} onChange={e => onChange('entity_type_applicability', e.target.value)} style={inputStyle}>
            {ENTITY_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Domestic vs. Foreign</label>
          <select value={form.domestic_foreign || 'both'} onChange={e => onChange('domestic_foreign', e.target.value)} style={inputStyle}>
            {DOM_FOR_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Display Name Override</label>
          <input type="text" value={form.display_name || ''} onChange={e => onChange('display_name', e.target.value || null)} style={inputStyle} placeholder="e.g., Certificate of Existence" />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>County/Locality</label>
          <input type="text" value={form.county_or_locality || ''} onChange={e => onChange('county_or_locality', e.target.value || null)} style={inputStyle} />
        </div>
      </div>

      {/* Row 2: Fees */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>Fee — Standard</label>
          <input type="number" step="0.01" value={form.fee_standard ?? ''} onChange={e => onChange('fee_standard', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Fee — Expedited</label>
          <input type="number" step="0.01" value={form.fee_expedited ?? ''} onChange={e => onChange('fee_expedited', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Fee — Same Day</label>
          <input type="number" step="0.01" value={form.fee_same_day ?? ''} onChange={e => onChange('fee_same_day', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Fee — Online</label>
          <input type="number" step="0.01" value={form.fee_online ?? ''} onChange={e => onChange('fee_online', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Fee Notes</label>
          <input type="text" value={form.fee_notes || ''} onChange={e => onChange('fee_notes', e.target.value || null)} style={inputStyle} placeholder="e.g., Revenue-based" />
        </div>
      </div>

      {/* Row 3: Processing & Filing Method */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>Processing — Standard</label>
          <input type="number" value={form.processing_days_standard ?? ''} onChange={e => onChange('processing_days_standard', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Processing — Expedited</label>
          <input type="number" value={form.processing_days_expedited ?? ''} onChange={e => onChange('processing_days_expedited', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Processing — Same Day</label>
          <input type="number" value={form.processing_days_same_day ?? ''} onChange={e => onChange('processing_days_same_day', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Same Day Available</label>
          <ToggleSwitch checked={form.same_day_available} onChange={v => onChange('same_day_available', v)} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Filing: Online</label>
          <ToggleSwitch checked={form.filing_method_online} onChange={v => onChange('filing_method_online', v)} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Filing: Paper</label>
          <ToggleSwitch checked={form.filing_method_paper} onChange={v => onChange('filing_method_paper', v)} />
        </div>
      </div>

      {/* Row 4: Deadline info */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>Filing: Fax</label>
          <ToggleSwitch checked={form.filing_method_fax} onChange={v => onChange('filing_method_fax', v)} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Frequency</label>
          <select value={form.filing_frequency || ''} onChange={e => onChange('filing_frequency', e.target.value || null)} style={inputStyle}>
            {FREQUENCY_OPTIONS.map(o => <option key={o} value={o}>{o || '— select —'}</option>)}
          </select>
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Pattern</label>
          <select value={form.filing_pattern || ''} onChange={e => onChange('filing_pattern', e.target.value || null)} style={inputStyle}>
            {PATTERN_OPTIONS.map(o => <option key={o} value={o}>{o || '— select —'}</option>)}
          </select>
        </div>
        {showFixedDate && (
          <>
            <div style={groupStyle}>
              <label style={labelStyle}>Fixed Month</label>
              <input type="number" min={1} max={12} value={form.fixed_month ?? ''} onChange={e => onChange('fixed_month', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
            </div>
            <div style={groupStyle}>
              <label style={labelStyle}>Fixed Day</label>
              <input type="number" min={1} max={31} value={form.fixed_day ?? ''} onChange={e => onChange('fixed_day', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
            </div>
          </>
        )}
        {showBiennialParity && (
          <div style={groupStyle}>
            <label style={labelStyle}>Biennial Parity</label>
            <select value={form.biennial_parity || ''} onChange={e => onChange('biennial_parity', e.target.value || null)} style={inputStyle}>
              {PARITY_OPTIONS.map(o => <option key={o} value={o}>{o || '— select —'}</option>)}
            </select>
          </div>
        )}
        <div style={groupStyle}>
          <label style={labelStyle}>Grace Period Days</label>
          <input type="number" value={form.grace_period_days ?? ''} onChange={e => onChange('grace_period_days', e.target.value ? Number(e.target.value) : null)} style={inputStyle} />
        </div>
      </div>

      {/* Row 5: Toggles & Agency */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>No Filing Required</label>
          <ToggleSwitch checked={form.no_filing_required} onChange={v => onChange('no_filing_required', v)} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Publication Required</label>
          <ToggleSwitch checked={form.publication_required} onChange={v => onChange('publication_required', v)} />
        </div>
        <div style={{ ...groupStyle, gridColumn: 'span 2' }}>
          <label style={labelStyle}>Filing Agency</label>
          <input type="text" value={form.filing_agency || ''} onChange={e => onChange('filing_agency', e.target.value || null)} style={inputStyle} />
        </div>
        <div style={{ ...groupStyle, gridColumn: 'span 2' }}>
          <label style={labelStyle}>Agency URL</label>
          <input type="text" value={form.agency_url || ''} onChange={e => onChange('agency_url', e.target.value || null)} style={inputStyle} />
        </div>
      </div>

      {/* Row 6: Text areas */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>Required Forms</label>
          <textarea value={form.required_forms || ''} onChange={e => onChange('required_forms', e.target.value || null)} rows={2} style={{ ...inputStyle, resize: 'vertical' as const }} />
        </div>
        <div style={groupStyle}>
          <label style={labelStyle}>Notes</label>
          <textarea value={form.notes || ''} onChange={e => onChange('notes', e.target.value || null)} rows={2} style={{ ...inputStyle, resize: 'vertical' as const }} />
        </div>
      </div>

      {/* Row 7: Verification */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        <div style={groupStyle}>
          <label style={labelStyle}>Fee Last Verified</label>
          <input type="date" value={form.fee_last_verified || ''} onChange={e => onChange('fee_last_verified', e.target.value || null)} style={inputStyle} />
        </div>
        <div style={{ ...groupStyle, gridColumn: 'span 3' }}>
          <label style={labelStyle}>Verification Source</label>
          <input type="text" value={form.verification_source || ''} onChange={e => onChange('verification_source', e.target.value || null)} style={inputStyle} placeholder="e.g., SOS website, phone call" />
        </div>
      </div>

      {/* Actions */}
      {error && (
        <div style={{ padding: '8px 12px', background: '#FEE2E2', color: '#DC2626', borderRadius: '6px', fontSize: '13px', marginBottom: '10px' }}>{error}</div>
      )}
      {success && (
        <div style={{ padding: '8px 12px', background: '#DCFCE7', color: '#16A34A', borderRadius: '6px', fontSize: '13px', marginBottom: '10px' }}>Saved successfully</div>
      )}
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
        <button onClick={onCancel} style={{
          padding: '6px 16px', border: '1px solid #DEE2E6', borderRadius: '6px',
          background: '#FFF', fontSize: '13px', cursor: 'pointer', color: '#374151',
        }}>
          Cancel
        </button>
        <button onClick={onSave} disabled={saving} style={{
          display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 16px',
          border: 'none', borderRadius: '6px',
          background: saving ? '#93C5FD' : '#035F9E', color: '#FFF',
          fontSize: '13px', cursor: saving ? 'default' : 'pointer', fontWeight: 500,
        }}>
          <Save size={14} /> {saving ? 'Saving...' : (form.id ? 'Update' : 'Create')}
        </button>
      </div>
    </div>
  )
}

/* ─── Toggle Switch ──────────────────────────────────────────────────── */

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: '40px', height: '22px', borderRadius: '11px', border: 'none',
        background: checked ? '#035F9E' : '#D1D5DB', cursor: 'pointer',
        position: 'relative', transition: 'background 0.2s',
      }}
    >
      <div style={{
        width: '18px', height: '18px', borderRadius: '50%', background: '#FFF',
        position: 'absolute', top: '2px',
        left: checked ? '20px' : '2px', transition: 'left 0.2s',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      }} />
    </button>
  )
}
