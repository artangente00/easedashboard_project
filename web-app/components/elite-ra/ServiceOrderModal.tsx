'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { X, AlertTriangle, ChevronDown } from 'lucide-react'
import { apiClient } from '@/lib/api-client'

// All 50 states + DC
const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN',
  'IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH',
  'NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT',
  'VT','VA','WA','WV','WI','WY',
]

const SERVICE_TYPES = [
  { value: 'AMENDMENT', label: 'Amendment' },
  { value: 'CHANGE_OF_AGENT', label: 'Change of Agent' },
  { value: 'DISSOLUTION', label: 'Dissolution' },
  { value: 'WITHDRAWAL', label: 'Withdrawal' },
  { value: 'CERTIFICATE_OF_GOOD_STANDING', label: 'Certificate of Good Standing' },
  { value: 'MISCELLANEOUS', label: 'Miscellaneous Filing' },
]

interface MiscFiling {
  id: string
  category: string | null
  filing_type: string
  description: string | null
  service_fee: number | null
  requires_pre_approval: boolean
  turnaround_time: string | null
}

interface SpeedOption {
  tier: string
  fee: number
  days?: number
}

interface FeeLookup {
  state_fee: number | null
  service_fee: number
  total_fee: number
  speed_options: SpeedOption[]
  billing_code_if_comp: string | null
}

interface Props {
  clientId: string
  open: boolean
  onClose: () => void
  onCreated: () => void
}

export default function ServiceOrderModal({ clientId, open, onClose, onCreated }: Props) {
  const [serviceType, setServiceType] = useState('')
  const [entityType, setEntityType] = useState<'LLC' | 'CORP'>('LLC')
  const [stateCode, setStateCode] = useState('')
  const [speedTier, setSpeedTier] = useState('STANDARD')
  const [filingType, setFilingType] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [feeLookup, setFeeLookup] = useState<FeeLookup | null>(null)
  const [miscFilings, setMiscFilings] = useState<MiscFiling[]>([])
  const [domesticForeign, setDomesticForeign] = useState('DOMESTIC')
  const [showDissolutionWarning, setShowDissolutionWarning] = useState(false)

  // Load misc filings on mount
  useEffect(() => {
    if (open) {
      apiClient<MiscFiling[]>('/elite-ra/misc-filings').then(setMiscFilings).catch(console.error)
    }
  }, [open])

  // Fee lookup when params change
  const lookupFee = useCallback(async () => {
    if (!serviceType || !stateCode) {
      setFeeLookup(null)
      return
    }
    try {
      const data = await apiClient<FeeLookup>('/elite-ra/fee-lookup', {
        params: {
          state_code: stateCode,
          service_type: serviceType,
          entity_type: entityType,
          domestic_foreign: domesticForeign,
          speed_tier: speedTier,
        },
      })
      setFeeLookup(data)
    } catch {
      setFeeLookup(null)
    }
  }, [serviceType, stateCode, entityType, domesticForeign, speedTier])

  useEffect(() => {
    lookupFee()
  }, [lookupFee])

  // Auto-detect domestic/foreign (simplified: if we don't know formation state, default DOMESTIC)
  useEffect(() => {
    setDomesticForeign('DOMESTIC')
  }, [stateCode])

  // Show dissolution/withdrawal warning
  useEffect(() => {
    setShowDissolutionWarning(serviceType === 'DISSOLUTION' || serviceType === 'WITHDRAWAL')
  }, [serviceType])

  const handleSubmit = async () => {
    if (!serviceType || !stateCode) return
    setSubmitting(true)
    try {
      await apiClient(`/elite-ra/clients/${clientId}/service-orders`, {
        method: 'POST',
        body: {
          service_type: serviceType,
          entity_type: entityType,
          state_code: stateCode,
          speed_tier: speedTier,
          filing_type: serviceType === 'MISCELLANEOUS' ? filingType : undefined,
          notes: notes || undefined,
        },
      })
      onCreated()
      onClose()
      // Reset form
      setServiceType('')
      setStateCode('')
      setSpeedTier('STANDARD')
      setFilingType('')
      setNotes('')
    } catch (err: any) {
      console.error('Failed to create service order:', err)
      alert(err?.body?.detail || 'Failed to create service order')
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  const selectedMisc = miscFilings.find(m => m.filing_type === filingType)

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'flex', justifyContent: 'flex-end',
      }}
    >
      {/* Overlay */}
      <div
        style={{
          position: 'absolute', inset: 0,
          backgroundColor: 'rgba(0,0,0,0.4)',
        }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        style={{
          position: 'relative',
          width: '100%', maxWidth: 520,
          backgroundColor: '#fff',
          boxShadow: '-4px 0 24px rgba(0,0,0,0.12)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid #e5e7eb',
            backgroundColor: '#1B3A5C',
            color: '#fff',
          }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>New Service Order</h2>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#fff', padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Dissolution / Withdrawal warning */}
          {showDissolutionWarning && (
            <div
              style={{
                display: 'flex', gap: 10, padding: 12,
                backgroundColor: '#fef3c7', border: '1px solid #f59e0b',
                borderRadius: 8,
              }}
            >
              <AlertTriangle size={20} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13, color: '#92400e', lineHeight: 1.5 }}>
                <strong>Warning:</strong> {serviceType === 'DISSOLUTION' ? 'Dissolution' : 'Withdrawal'} is
                irreversible. The entity will be permanently terminated in this jurisdiction.
              </div>
            </div>
          )}

          {/* Service Type */}
          <div>
            <label style={labelStyle}>Service Type</label>
            <div style={{ position: 'relative' }}>
              <select
                value={serviceType}
                onChange={e => { setServiceType(e.target.value); setFilingType('') }}
                style={selectStyle}
              >
                <option value="">Select service type...</option>
                {SERVICE_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              <ChevronDown size={16} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#6b7280' }} />
            </div>
          </div>

          {/* Misc filing sub-type */}
          {serviceType === 'MISCELLANEOUS' && (
            <div>
              <label style={labelStyle}>Filing Category</label>
              <div style={{ position: 'relative' }}>
                <select value={filingType} onChange={e => setFilingType(e.target.value)} style={selectStyle}>
                  <option value="">Select filing type...</option>
                  {miscFilings.map(m => (
                    <option key={m.filing_type} value={m.filing_type}>{m.filing_type}</option>
                  ))}
                </select>
                <ChevronDown size={16} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#6b7280' }} />
              </div>
              {selectedMisc?.requires_pre_approval && (
                <div style={{ marginTop: 6, fontSize: 12, color: '#d97706' }}>
                  Requires manager pre-approval
                </div>
              )}
            </div>
          )}

          {/* Entity Type toggle */}
          <div>
            <label style={labelStyle}>Entity Type</label>
            <div style={{ display: 'flex', gap: 0 }}>
              {(['LLC', 'CORP'] as const).map(et => (
                <button
                  key={et}
                  onClick={() => setEntityType(et)}
                  style={{
                    flex: 1,
                    height: 36,
                    border: '1px solid #d1d5db',
                    backgroundColor: entityType === et ? '#035F9E' : '#fff',
                    color: entityType === et ? '#fff' : '#374151',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    borderRadius: et === 'LLC' ? '6px 0 0 6px' : '0 6px 6px 0',
                    borderLeft: et === 'CORP' ? 'none' : undefined,
                  }}
                >
                  {et === 'CORP' ? 'Corporation' : 'LLC'}
                </button>
              ))}
            </div>
          </div>

          {/* State */}
          <div>
            <label style={labelStyle}>State</label>
            <div style={{ position: 'relative' }}>
              <select value={stateCode} onChange={e => setStateCode(e.target.value)} style={selectStyle}>
                <option value="">Select state...</option>
                {US_STATES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <ChevronDown size={16} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#6b7280' }} />
            </div>
          </div>

          {/* Domestic / Foreign badge (read-only) */}
          <div>
            <label style={labelStyle}>Domestic / Foreign</label>
            <span
              style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: 12,
                fontSize: 12,
                fontWeight: 600,
                backgroundColor: domesticForeign === 'DOMESTIC' ? '#dbeafe' : '#fef3c7',
                color: domesticForeign === 'DOMESTIC' ? '#1e40af' : '#92400e',
              }}
            >
              {domesticForeign}
            </span>
          </div>

          {/* Speed Tier */}
          {feeLookup && feeLookup.speed_options.length > 0 && (
            <div>
              <label style={labelStyle}>Speed Tier</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {feeLookup.speed_options.map(opt => (
                  <label
                    key={opt.tier}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px',
                      border: `2px solid ${speedTier === opt.tier ? '#035F9E' : '#e5e7eb'}`,
                      borderRadius: 8,
                      cursor: 'pointer',
                      backgroundColor: speedTier === opt.tier ? '#f0f7ff' : '#fff',
                    }}
                  >
                    <input
                      type="radio"
                      name="speed"
                      checked={speedTier === opt.tier}
                      onChange={() => setSpeedTier(opt.tier)}
                      style={{ accentColor: '#035F9E' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>
                        {opt.tier === 'SAME_DAY' ? 'Same Day' : opt.tier === 'EXPEDITED' ? 'Expedited' : 'Standard'}
                      </div>
                      {opt.days !== undefined && opt.days !== null && (
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {opt.days === 0 ? 'Same day' : `${opt.days} business days`}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#035F9E' }}>
                      ${opt.fee.toFixed(2)}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Fee Breakdown Card */}
          {feeLookup && (
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 8,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 16px',
                  backgroundColor: '#f9fafb',
                  borderBottom: '1px solid #e5e7eb',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#1B3A5C',
                }}
              >
                Fee Breakdown
              </div>
              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#6b7280' }}>Elite RA Service Fee</span>
                  <span style={{ fontWeight: 600, color: '#1f2937' }}>
                    ${feeLookup.service_fee.toFixed(2)}
                    {feeLookup.billing_code_if_comp && (
                      <span style={{ marginLeft: 6, fontSize: 11, color: '#059669', fontWeight: 500 }}>
                        ({feeLookup.billing_code_if_comp})
                      </span>
                    )}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#6b7280' }}>State Filing Fee</span>
                  <span style={{ fontWeight: 600, color: '#1f2937' }}>
                    {feeLookup.state_fee !== null
                      ? feeLookup.state_fee === 0
                        ? '$0.00 (no state fee)'
                        : `$${feeLookup.state_fee.toFixed(2)}`
                      : 'N/A'}
                  </span>
                </div>
                <div
                  style={{
                    borderTop: '1px solid #e5e7eb',
                    paddingTop: 8,
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: 14, fontWeight: 700,
                  }}
                >
                  <span style={{ color: '#1B3A5C' }}>Total</span>
                  <span style={{ color: '#035F9E' }}>${feeLookup.total_fee.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Pre-approval badge */}
          {selectedMisc?.requires_pre_approval && (
            <div
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 12px',
                backgroundColor: '#fef3c7',
                border: '1px solid #f59e0b',
                borderRadius: 6,
                fontSize: 12, fontWeight: 600, color: '#92400e',
              }}
            >
              <AlertTriangle size={14} />
              Pre-Approval Required
            </div>
          )}

          {/* Notes */}
          <div>
            <label style={labelStyle}>Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional notes..."
              rows={3}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                fontSize: 13,
                resize: 'vertical',
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #e5e7eb',
            display: 'flex', gap: 12, justifyContent: 'flex-end',
          }}
        >
          <button
            onClick={onClose}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 6,
              border: '1px solid #d1d5db',
              backgroundColor: '#fff',
              color: '#374151',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!serviceType || !stateCode || submitting}
            style={{
              height: 36,
              padding: '0 20px',
              borderRadius: 6,
              border: 'none',
              backgroundColor: !serviceType || !stateCode || submitting ? '#93c5fd' : '#035F9E',
              color: '#fff',
              fontSize: 13,
              fontWeight: 600,
              cursor: !serviceType || !stateCode || submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'Creating...' : 'Create Service Order'}
          </button>
        </div>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#374151',
  marginBottom: 6,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
}

const selectStyle: React.CSSProperties = {
  width: '100%',
  height: 36,
  padding: '0 32px 0 12px',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: 13,
  color: '#1f2937',
  backgroundColor: '#fff',
  appearance: 'none' as const,
  cursor: 'pointer',
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}
