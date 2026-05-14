'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Loader2, User } from 'lucide-react'

interface ControlPerson {
  id: string
  client_id: string
  person_name: string
  nmls_id?: string
  title?: string
  ownership_pct?: number
  role_type: 'officer' | 'director' | 'owner' | 'key_individual'
  background_check_status?: string
  credit_report_date?: string
  status?: string
}

interface ControlPersonsSubTabProps {
  clientId: string
}

const ROLE_TYPE_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  officer:        { bg: '#E8EEF4', color: '#1B3A5C', label: 'Officer' },
  director:       { bg: '#DBEAFE', color: '#035F9E', label: 'Director' },
  owner:          { bg: '#CCEEF7', color: '#2A7A96', label: 'Owner' },
  key_individual: { bg: '#F3F4F6', color: '#6B7280', label: 'Key Individual' },
}

const emptyForm = (): Partial<ControlPerson> => ({
  person_name: '',
  nmls_id: '',
  title: '',
  ownership_pct: undefined,
  role_type: 'officer',
  background_check_status: '',
  credit_report_date: '',
  status: 'active',
})

export default function ControlPersonsSubTab({ clientId }: ControlPersonsSubTabProps) {
  const [items, setItems] = useState<ControlPerson[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<Partial<ControlPerson>>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchItems()
  }, [clientId])

  const fetchItems = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/control-persons`)
      if (res.ok) {
        const raw = await res.json()
        setItems(Array.isArray(raw) ? raw : (raw?.items ?? raw?.control_persons ?? []))
      } else {
        setItems([])
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!formData.person_name?.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/control-persons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        const created = await res.json()
        setItems(prev => [created, ...prev])
        setShowModal(false)
        setFormData(emptyForm())
      } else {
        const err = await res.json().catch(() => ({}))
        setError(err.error ?? 'Failed to save')
      }
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  const RoleBadge = ({ role }: { role: string }) => {
    const cfg = ROLE_TYPE_COLORS[role] ?? { bg: '#F3F4F6', color: '#6B7280', label: 'Key Individual' }
    return (
      <span style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        fontFamily: 'Inter, sans-serif',
      }}>
        {cfg.label}
      </span>
    )
  }

  return (
    <div style={{ padding: '24px', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Control Persons (MU2)</h3>
          <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
            Officers, directors, owners, and key individuals required for NMLS MU2 filings.
          </p>
        </div>
        <button
          onClick={() => { setShowModal(true); setFormData(emptyForm()); setError(null) }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '8px 16px', fontSize: 13, fontWeight: 600,
            background: '#1B3A5C', color: 'white',
            border: 'none', borderRadius: 6, cursor: 'pointer',
          }}
        >
          <Plus size={14} /> Add Control Person
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6B7280', padding: 40 }}>
          <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ fontSize: 13 }}>Loading...</span>
        </div>
      ) : items.length === 0 ? (
        <div style={{
          border: '1px dashed #D1D5DB', borderRadius: 8, padding: 40,
          textAlign: 'center', color: '#6B7280', fontSize: 13,
        }}>
          <User size={32} style={{ margin: '0 auto 12px', opacity: 0.4, display: 'block' }} />
          No control persons recorded. Officers, directors, and 10%+ owners are required for NMLS MU2 filings.
        </div>
      ) : (
        <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Name', 'NMLS ID', 'Title', 'Role Type', 'Ownership %', 'Background Check', 'Credit Report Date', 'Status'].map(col => (
                  <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280', whiteSpace: 'nowrap' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={item.id} style={{ borderBottom: i < items.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: '#111827' }}>{item.person_name}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.nmls_id || '—'}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.title || '—'}</td>
                  <td style={{ padding: '10px 14px' }}><RoleBadge role={item.role_type} /></td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.ownership_pct != null ? `${item.ownership_pct}%` : '—'}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.background_check_status || '—'}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.credit_report_date || '—'}</td>
                  <td style={{ padding: '10px 14px', color: '#374151', textTransform: 'capitalize' }}>{item.status || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{
            background: 'white', borderRadius: 10, padding: 28, width: 520,
            maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Add Control Person</h4>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}>
                <X size={18} />
              </button>
            </div>

            {error && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: '8px 12px', color: '#DC2626', fontSize: 13, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Name <span style={{ color: '#6B7280', fontWeight: 400 }}>(required)</span></label>
                <input
                  style={inputStyle}
                  value={formData.person_name ?? ''}
                  onChange={e => setFormData(p => ({ ...p, person_name: e.target.value }))}
                  placeholder="Full name"
                />
              </div>
              <div>
                <label style={labelStyle}>NMLS ID</label>
                <input
                  style={inputStyle}
                  value={formData.nmls_id ?? ''}
                  onChange={e => setFormData(p => ({ ...p, nmls_id: e.target.value }))}
                  placeholder="e.g. 123456"
                />
              </div>
              <div>
                <label style={labelStyle}>Title</label>
                <input
                  style={inputStyle}
                  value={formData.title ?? ''}
                  onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. CEO"
                />
              </div>
              <div>
                <label style={labelStyle}>Role Type</label>
                <select
                  style={inputStyle}
                  value={formData.role_type ?? 'officer'}
                  onChange={e => setFormData(p => ({ ...p, role_type: e.target.value as ControlPerson['role_type'] }))}
                >
                  <option value="officer">Officer</option>
                  <option value="director">Director</option>
                  <option value="owner">Owner</option>
                  <option value="key_individual">Key Individual</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Ownership %</label>
                <input
                  style={inputStyle}
                  type="number"
                  min={0}
                  max={100}
                  value={formData.ownership_pct ?? ''}
                  onChange={e => setFormData(p => ({ ...p, ownership_pct: e.target.value ? parseFloat(e.target.value) : undefined }))}
                  placeholder="e.g. 25"
                />
              </div>
              <div>
                <label style={labelStyle}>Background Check Status</label>
                <input
                  style={inputStyle}
                  value={formData.background_check_status ?? ''}
                  onChange={e => setFormData(p => ({ ...p, background_check_status: e.target.value }))}
                  placeholder="e.g. Cleared"
                />
              </div>
              <div>
                <label style={labelStyle}>Credit Report Date</label>
                <input
                  style={inputStyle}
                  type="date"
                  value={formData.credit_report_date ?? ''}
                  onChange={e => setFormData(p => ({ ...p, credit_report_date: e.target.value }))}
                />
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select
                  style={inputStyle}
                  value={formData.status ?? 'active'}
                  onChange={e => setFormData(p => ({ ...p, status: e.target.value }))}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
              <button
                onClick={() => setShowModal(false)}
                style={{ padding: '8px 16px', fontSize: 13, fontWeight: 500, background: '#F3F4F6', color: '#374151', border: 'none', borderRadius: 6, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !formData.person_name?.trim()}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '8px 18px', fontSize: 13, fontWeight: 600,
                  background: saving ? '#93A8C0' : '#1B3A5C', color: 'white',
                  border: 'none', borderRadius: 6, cursor: saving ? 'not-allowed' : 'pointer',
                }}
              >
                {saving && <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />}
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#374151',
  marginBottom: 4,
  fontFamily: 'Inter, sans-serif',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  fontSize: 13,
  border: '1px solid #D1D5DB',
  borderRadius: 6,
  fontFamily: 'Inter, sans-serif',
  color: '#111827',
  background: 'white',
  boxSizing: 'border-box',
}
