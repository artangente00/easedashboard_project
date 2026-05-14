'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Header from '@/components/Header'

const RELATIONSHIP_OPTIONS = ['PROSPECT', 'REFERRAL_PARTNER', 'WHOLESALE_PARTNER', 'TECHNOLOGY_PARTNER', 'OTHER']
const LEAD_SOURCE_OPTIONS = [
  'REFERRAL', 'BROKERX_PROGRAM', 'CONFERENCE_EVENT', 'WEBSITE_INQUIRY',
  'EMAIL_CAMPAIGN', 'LINKEDIN', 'UWM_INTRODUCTION', 'EXISTING_CLIENT_EXPANSION', 'OTHER',
]
const INTERESTED_IN_OPTIONS = [
  'LICENSING', 'COMPLIANCE_MANAGEMENT', 'MCR_FILINGS', 'TRAINING',
  'BSA_AML', 'POLICY_REVIEW', 'AUDIT_PREP', 'OTHER',
]
const VOLUME_RANGE_OPTIONS = [
  'UNKNOWN', 'UNDER_50M', '50M_100M', '100M_500M', '500M_1B', 'OVER_1B',
]
const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'HOT']

const toTitleCase = (str: string) =>
  str.replace(/_/g, ' ').toLowerCase().split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

// ─── Style tokens ───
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
const sectionHeadStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 700, color: '#1B3A5C', letterSpacing: '0.06em',
  textTransform: 'uppercase' as const, paddingBottom: 8,
  borderBottom: '1px solid #E5E7EB', marginBottom: 14,
}

export default function NewLeadPageClient() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    cell_phone: '',
    business_phone: '',
    company_name: '',
    company_website: '',
    company_nmls_id: '',
    relationship_type: 'PROSPECT',
    lead_source: 'OTHER',
    lead_source_detail: '',
    subscribe_compliance_digest: true,
    how_can_ease_help: '',
    priority: 'MEDIUM',
    interested_in: [] as string[],
    states_licensed: '',
    company_size_lo_count: '',
    annual_loan_volume_range: 'UNKNOWN',
    proposed_mrr: '',
  })
  const [saving, setSaving] = useState(false)

  const toggleInterest = (val: string) => {
    setFormData(prev => ({
      ...prev,
      interested_in: prev.interested_in.includes(val)
        ? prev.interested_in.filter(v => v !== val)
        : [...prev.interested_in, val],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const userStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null
      const user = userStr ? JSON.parse(userStr) : { id: '1', firstName: 'Admin', lastName: 'User' }

      const payload: any = {
        ...formData,
        lead_owner_id: user.id || '1',
        lead_owner_name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Admin User',
        // Parse numeric fields
        company_size_lo_count: formData.company_size_lo_count ? parseInt(formData.company_size_lo_count) : null,
        proposed_mrr: formData.proposed_mrr ? parseFloat(formData.proposed_mrr) : null,
        // Parse states_licensed as array
        states_licensed: formData.states_licensed
          ? formData.states_licensed.split(',').map((s: string) => s.trim()).filter(Boolean)
          : [],
      }

      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const lead = await response.json()
        router.push(`/leads/${lead.id}`)
        router.refresh()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create lead')
      }
    } catch (error) {
      console.error('Error creating lead:', error)
      alert('Failed to create lead')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Header title="Add New Lead" subtitle="Create a new lead record" />
      <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          {/* Back */}
          <button
            type="button"
            onClick={() => router.back()}
            style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, marginBottom: 24 }}
          >
            <ArrowLeft style={{ width: 16, height: 16 }} />
            Back
          </button>

          <form
            onSubmit={handleSubmit}
            style={{ background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', padding: 28, border: '1px solid #E5E7EB' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

              {/* Contact Info */}
              <div>
                <div style={sectionHeadStyle}>Contact Information</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <label style={labelStyle}>First Name *</label>
                    <input type="text" required value={formData.first_name} onChange={e => setFormData({ ...formData, first_name: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Last Name *</label>
                    <input type="text" required value={formData.last_name} onChange={e => setFormData({ ...formData, last_name: e.target.value })} style={inputStyle} />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Email *</label>
                    <input type="email" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Cell Phone</label>
                    <input type="tel" value={formData.cell_phone} onChange={e => setFormData({ ...formData, cell_phone: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Business Phone</label>
                    <input type="tel" value={formData.business_phone} onChange={e => setFormData({ ...formData, business_phone: e.target.value })} style={inputStyle} />
                  </div>
                </div>
              </div>

              {/* Company Info */}
              <div>
                <div style={sectionHeadStyle}>Company Information</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Company Name *</label>
                    <input type="text" required value={formData.company_name} onChange={e => setFormData({ ...formData, company_name: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company Website</label>
                    <input type="url" value={formData.company_website} onChange={e => setFormData({ ...formData, company_website: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company NMLS ID</label>
                    <input type="text" value={formData.company_nmls_id} onChange={e => setFormData({ ...formData, company_nmls_id: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company Size (LO Count)</label>
                    <input type="number" min="0" value={formData.company_size_lo_count} onChange={e => setFormData({ ...formData, company_size_lo_count: e.target.value })} style={inputStyle} placeholder="e.g. 25" />
                  </div>
                  <div>
                    <label style={labelStyle}>States Licensed</label>
                    <input type="text" value={formData.states_licensed} onChange={e => setFormData({ ...formData, states_licensed: e.target.value })} style={inputStyle} placeholder="e.g. CA, TX, FL" />
                  </div>
                  <div>
                    <label style={labelStyle}>Annual Loan Volume Range</label>
                    <select value={formData.annual_loan_volume_range} onChange={e => setFormData({ ...formData, annual_loan_volume_range: e.target.value })} style={selectStyle}>
                      {VOLUME_RANGE_OPTIONS.map(v => <option key={v} value={v}>{toTitleCase(v)}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Lead Details */}
              <div>
                <div style={sectionHeadStyle}>Lead Details</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <label style={labelStyle}>Priority</label>
                    <select value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value })} style={selectStyle}>
                      {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{toTitleCase(p)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Relationship Type</label>
                    <select value={formData.relationship_type} onChange={e => setFormData({ ...formData, relationship_type: e.target.value })} style={selectStyle}>
                      {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{toTitleCase(r)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Lead Source</label>
                    <select value={formData.lead_source} onChange={e => setFormData({ ...formData, lead_source: e.target.value })} style={selectStyle}>
                      {LEAD_SOURCE_OPTIONS.map(s => <option key={s} value={s}>{toTitleCase(s)}</option>)}
                    </select>
                  </div>
                  {formData.lead_source === 'OTHER' && (
                    <div>
                      <label style={labelStyle}>Lead Source Detail</label>
                      <input type="text" value={formData.lead_source_detail} onChange={e => setFormData({ ...formData, lead_source_detail: e.target.value })} style={inputStyle} />
                    </div>
                  )}
                  <div>
                    <label style={labelStyle}>Proposed MRR</label>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 14 }}>$</span>
                      <input type="number" min="0" step="0.01" placeholder="0.00" value={formData.proposed_mrr} onChange={e => setFormData({ ...formData, proposed_mrr: e.target.value })} style={{ ...inputStyle, paddingLeft: 24 }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Interested In */}
              <div>
                <div style={sectionHeadStyle}>Interested In</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {INTERESTED_IN_OPTIONS.map(option => (
                    <label
                      key={option}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '6px 10px', borderRadius: 6, border: `1px solid ${formData.interested_in.includes(option) ? '#035F9E' : '#E5E7EB'}`, background: formData.interested_in.includes(option) ? '#EFF6FF' : '#fff' }}
                    >
                      <input
                        type="checkbox"
                        checked={formData.interested_in.includes(option)}
                        onChange={() => toggleInterest(option)}
                        style={{ accentColor: '#035F9E' }}
                      />
                      <span style={{ fontSize: 13, color: formData.interested_in.includes(option) ? '#1D4ED8' : '#374151', fontWeight: formData.interested_in.includes(option) ? 500 : 400 }}>
                        {toTitleCase(option)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* How Can EASE Help */}
              <div>
                <div style={sectionHeadStyle}>Notes</div>
                <div>
                  <label style={labelStyle}>How Can EASE Help?</label>
                  <textarea value={formData.how_can_ease_help} onChange={e => setFormData({ ...formData, how_can_ease_help: e.target.value })} rows={4} style={textareaStyle} />
                </div>
                <div style={{ marginTop: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input type="checkbox" checked={formData.subscribe_compliance_digest} onChange={e => setFormData({ ...formData, subscribe_compliance_digest: e.target.checked })} style={{ accentColor: '#035F9E' }} />
                    <span style={{ fontSize: 13, color: '#374151' }}>Subscribe to Compliance Digest</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, marginTop: 28, paddingTop: 20, borderTop: '1px solid #E5E7EB' }}>
              <button
                type="button"
                onClick={() => router.back()}
                style={{ padding: '9px 20px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 14 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{ padding: '9px 24px', background: saving ? '#9CA3AF' : '#1B3A5C', color: '#fff', border: 'none', borderRadius: 8, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 600 }}
              >
                {saving ? 'Creating...' : 'Create Lead'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
