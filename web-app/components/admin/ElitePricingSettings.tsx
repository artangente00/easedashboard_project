'use client'

import { useState, useEffect, useCallback } from 'react'
import { X, Save, RefreshCw } from 'lucide-react'

/* ─── Types ──────────────────────────────────────────────────────────── */

interface ElitePricing {
  id: string
  service_type: string
  display_name: string | null
  base_fee: number
  expedited_fee: number | null
  same_day_fee: number | null
  notes: string | null
}

interface VolumeDiscount {
  id: string
  min_entities: number
  max_entities: number | null
  discount_percent: number
  notes: string | null
}

interface NoChargeRule {
  id: string
  billing_code: string
  description: string
  applies_to: string | null
  auto_apply: boolean
  notes: string | null
}

interface Props {
  onClose: () => void
}

/* ─── Component ──────────────────────────────────────────────────────── */

export default function ElitePricingSettings({ onClose }: Props) {
  const [activeSection, setActiveSection] = useState<'pricing' | 'volume' | 'nocharge'>('pricing')

  // Pricing state
  const [pricing, setPricing] = useState<ElitePricing[]>([])
  const [pricingLoading, setPricingLoading] = useState(true)
  const [pricingEdits, setPricingEdits] = useState<Record<string, Partial<ElitePricing>>>({})
  const [pricingSaving, setPricingSaving] = useState<Record<string, boolean>>({})

  // Volume discount state
  const [volumes, setVolumes] = useState<VolumeDiscount[]>([])
  const [volumeLoading, setVolumeLoading] = useState(true)
  const [volumeEdits, setVolumeEdits] = useState<Record<string, Partial<VolumeDiscount>>>({})
  const [volumeSaving, setVolumeSaving] = useState<Record<string, boolean>>({})

  // No-charge rules state
  const [rules, setRules] = useState<NoChargeRule[]>([])
  const [rulesLoading, setRulesLoading] = useState(true)
  const [rulesEdits, setRulesEdits] = useState<Record<string, Partial<NoChargeRule>>>({})
  const [rulesSaving, setRulesSaving] = useState<Record<string, boolean>>({})

  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  const fetchPricing = useCallback(async () => {
    setPricingLoading(true)
    try {
      const res = await fetch('/api/elite-pricing')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setPricing(data.items || [])
    } catch (err) {
      console.error('Failed to fetch elite pricing:', err)
    } finally {
      setPricingLoading(false)
    }
  }, [])

  const fetchVolumes = useCallback(async () => {
    setVolumeLoading(true)
    try {
      const res = await fetch('/api/volume-discounts')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setVolumes(data.items || [])
    } catch (err) {
      console.error('Failed to fetch volume discounts:', err)
    } finally {
      setVolumeLoading(false)
    }
  }, [])

  const fetchRules = useCallback(async () => {
    setRulesLoading(true)
    try {
      const res = await fetch('/api/no-charge-rules')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setRules(data.items || [])
    } catch (err) {
      console.error('Failed to fetch no-charge rules:', err)
    } finally {
      setRulesLoading(false)
    }
  }, [])

  useEffect(() => { fetchPricing(); fetchVolumes(); fetchRules() }, [fetchPricing, fetchVolumes, fetchRules])

  const savePricingItem = async (item: ElitePricing) => {
    const edits = pricingEdits[item.id]
    if (!edits) return
    setPricingSaving(prev => ({ ...prev, [item.id]: true }))
    try {
      const res = await fetch(`/api/elite-pricing/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, ...edits }),
      })
      if (!res.ok) throw new Error('Save failed')
      setSaveMessage('Pricing updated')
      setTimeout(() => setSaveMessage(null), 2000)
      fetchPricing()
      setPricingEdits(prev => { const n = { ...prev }; delete n[item.id]; return n })
    } catch (err) {
      console.error('Save failed:', err)
    } finally {
      setPricingSaving(prev => ({ ...prev, [item.id]: false }))
    }
  }

  const saveVolumeItem = async (item: VolumeDiscount) => {
    const edits = volumeEdits[item.id]
    if (!edits) return
    setVolumeSaving(prev => ({ ...prev, [item.id]: true }))
    try {
      const res = await fetch(`/api/volume-discounts/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, ...edits }),
      })
      if (!res.ok) throw new Error('Save failed')
      setSaveMessage('Volume discount updated')
      setTimeout(() => setSaveMessage(null), 2000)
      fetchVolumes()
      setVolumeEdits(prev => { const n = { ...prev }; delete n[item.id]; return n })
    } catch (err) {
      console.error('Save failed:', err)
    } finally {
      setVolumeSaving(prev => ({ ...prev, [item.id]: false }))
    }
  }

  const saveRuleItem = async (item: NoChargeRule) => {
    const edits = rulesEdits[item.id]
    if (!edits) return
    setRulesSaving(prev => ({ ...prev, [item.id]: true }))
    try {
      const res = await fetch(`/api/no-charge-rules/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, ...edits }),
      })
      if (!res.ok) throw new Error('Save failed')
      setSaveMessage('No-charge rule updated')
      setTimeout(() => setSaveMessage(null), 2000)
      fetchRules()
      setRulesEdits(prev => { const n = { ...prev }; delete n[item.id]; return n })
    } catch (err) {
      console.error('Save failed:', err)
    } finally {
      setRulesSaving(prev => ({ ...prev, [item.id]: false }))
    }
  }

  const inputStyle = {
    width: '100%', padding: '6px 10px', border: '1px solid #DEE2E6',
    borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' as const,
  }

  const sectionBtnStyle = (active: boolean) => ({
    padding: '8px 16px', border: 'none',
    borderBottom: active ? '2px solid #035F9E' : '2px solid transparent',
    background: active ? '#EBF5FF' : 'transparent',
    color: active ? '#035F9E' : '#6C757D',
    fontWeight: active ? 600 : 400,
    fontSize: '13px', cursor: 'pointer' as const,
  })

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} onClick={onClose} />
      <div style={{
        position: 'relative', background: '#FFF', borderRadius: '10px', padding: '0',
        width: '100%', maxWidth: '800px', maxHeight: '85vh', overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px 0', borderBottom: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1B3A5C' }}>Elite Pricing Settings</h3>
            <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#6C757D' }}>
              <X size={20} />
            </button>
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={() => setActiveSection('pricing')} style={sectionBtnStyle(activeSection === 'pricing')}>Service Pricing</button>
            <button onClick={() => setActiveSection('volume')} style={sectionBtnStyle(activeSection === 'volume')}>Volume Discounts</button>
            <button onClick={() => setActiveSection('nocharge')} style={sectionBtnStyle(activeSection === 'nocharge')}>No-Charge Rules</button>
          </div>
        </div>

        {/* Save message */}
        {saveMessage && (
          <div style={{ padding: '8px 24px', background: '#DCFCE7', color: '#16A34A', fontSize: '13px' }}>{saveMessage}</div>
        )}

        {/* Body */}
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          {/* Service Pricing */}
          {activeSection === 'pricing' && (
            pricingLoading ? (
              <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '20px' }}>Loading pricing...</div>
            ) : pricing.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '20px' }}>No pricing data. Backend endpoints for elite-pricing may not be configured yet.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Service Type</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600, width: '100px' }}>Base Fee</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600, width: '100px' }}>Expedited</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600, width: '100px' }}>Same Day</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600, width: '60px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {pricing.map(item => {
                    const edits = pricingEdits[item.id] || {}
                    const hasEdits = Object.keys(edits).length > 0
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '8px' }}>
                          <div style={{ fontWeight: 500 }}>{item.display_name || item.service_type}</div>
                          {item.notes && <div style={{ fontSize: '11px', color: '#9CA3AF' }}>{item.notes}</div>}
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="number" step="0.01" value={edits.base_fee ?? item.base_fee} onChange={e => setPricingEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], base_fee: Number(e.target.value) } }))} style={{ ...inputStyle, width: '90px' }} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="number" step="0.01" value={edits.expedited_fee ?? item.expedited_fee ?? ''} onChange={e => setPricingEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], expedited_fee: e.target.value ? Number(e.target.value) : null } }))} style={{ ...inputStyle, width: '90px' }} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="number" step="0.01" value={edits.same_day_fee ?? item.same_day_fee ?? ''} onChange={e => setPricingEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], same_day_fee: e.target.value ? Number(e.target.value) : null } }))} style={{ ...inputStyle, width: '90px' }} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          {hasEdits && (
                            <button onClick={() => savePricingItem(item)} disabled={pricingSaving[item.id]} style={{
                              padding: '4px 10px', border: 'none', borderRadius: '4px',
                              background: pricingSaving[item.id] ? '#93C5FD' : '#035F9E', color: '#FFF',
                              fontSize: '12px', cursor: 'pointer',
                            }}>
                              <Save size={12} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )
          )}

          {/* Volume Discounts */}
          {activeSection === 'volume' && (
            volumeLoading ? (
              <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '20px' }}>Loading volume discounts...</div>
            ) : volumes.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '20px' }}>No volume discount tiers. Backend endpoints for volume-discounts may not be configured yet.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Min Entities</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Max Entities</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Discount %</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Notes</th>
                    <th style={{ width: '60px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {volumes.map(item => {
                    const edits = volumeEdits[item.id] || {}
                    const hasEdits = Object.keys(edits).length > 0
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '8px' }}>
                          <input type="number" value={edits.min_entities ?? item.min_entities} onChange={e => setVolumeEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], min_entities: Number(e.target.value) } }))} style={{ ...inputStyle, width: '80px' }} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="number" value={edits.max_entities ?? item.max_entities ?? ''} onChange={e => setVolumeEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], max_entities: e.target.value ? Number(e.target.value) : null } }))} style={{ ...inputStyle, width: '80px' }} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="number" step="0.1" value={edits.discount_percent ?? item.discount_percent} onChange={e => setVolumeEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], discount_percent: Number(e.target.value) } }))} style={{ ...inputStyle, width: '80px' }} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="text" value={edits.notes ?? item.notes ?? ''} onChange={e => setVolumeEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], notes: e.target.value || null } }))} style={inputStyle} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          {hasEdits && (
                            <button onClick={() => saveVolumeItem(item)} disabled={volumeSaving[item.id]} style={{
                              padding: '4px 10px', border: 'none', borderRadius: '4px',
                              background: volumeSaving[item.id] ? '#93C5FD' : '#035F9E', color: '#FFF',
                              fontSize: '12px', cursor: 'pointer',
                            }}>
                              <Save size={12} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )
          )}

          {/* No-Charge Rules */}
          {activeSection === 'nocharge' && (
            rulesLoading ? (
              <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '20px' }}>Loading no-charge rules...</div>
            ) : rules.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '20px' }}>No no-charge rules. Backend endpoints for no-charge-rules may not be configured yet.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Billing Code</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Description</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600, width: '80px' }}>Auto Apply</th>
                    <th style={{ textAlign: 'left', padding: '8px', fontWeight: 600 }}>Notes</th>
                    <th style={{ width: '60px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map(item => {
                    const edits = rulesEdits[item.id] || {}
                    const hasEdits = Object.keys(edits).length > 0
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '8px', fontWeight: 500 }}>{item.billing_code}</td>
                        <td style={{ padding: '8px' }}>
                          <input type="text" value={edits.description ?? item.description} onChange={e => setRulesEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], description: e.target.value } }))} style={inputStyle} />
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          <input type="checkbox" checked={edits.auto_apply ?? item.auto_apply} onChange={e => setRulesEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], auto_apply: e.target.checked } }))} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          <input type="text" value={edits.notes ?? item.notes ?? ''} onChange={e => setRulesEdits(prev => ({ ...prev, [item.id]: { ...prev[item.id], notes: e.target.value || null } }))} style={inputStyle} />
                        </td>
                        <td style={{ padding: '8px' }}>
                          {hasEdits && (
                            <button onClick={() => saveRuleItem(item)} disabled={rulesSaving[item.id]} style={{
                              padding: '4px 10px', border: 'none', borderRadius: '4px',
                              background: rulesSaving[item.id] ? '#93C5FD' : '#035F9E', color: '#FFF',
                              fontSize: '12px', cursor: 'pointer',
                            }}>
                              <Save size={12} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
    </div>
  )
}
