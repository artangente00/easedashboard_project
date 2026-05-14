'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Loader2, Contact } from 'lucide-react'

interface Contact {
  id: string
  client_id: string
  name: string
  email?: string
  phone?: string
  role: 'primary' | 'billing' | 'compliance' | 'technical' | 'legal'
  notes?: string
}

interface ContactsSubTabProps {
  clientId: string
}

const ROLE_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  primary:    { bg: '#E8EEF4', color: '#1B3A5C', label: 'Primary' },
  billing:    { bg: '#DBEAFE', color: '#035F9E', label: 'Billing' },
  compliance: { bg: '#CCEEF7', color: '#2A7A96', label: 'Compliance' },
  technical:  { bg: '#F3F4F6', color: '#6B7280', label: 'Technical' },
  legal:      { bg: '#FEF3C7', color: '#92400E', label: 'Legal' },
}

const emptyForm = (): Partial<Contact> => ({
  name: '',
  email: '',
  phone: '',
  role: 'primary',
  notes: '',
})

export default function ContactsSubTab({ clientId }: ContactsSubTabProps) {
  const [items, setItems] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<Partial<Contact>>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchItems()
  }, [clientId])

  const fetchItems = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/contacts`)
      if (res.ok) {
        const raw = await res.json()
        setItems(Array.isArray(raw) ? raw : (raw?.items ?? raw?.contacts ?? []))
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
    if (!formData.name?.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/contacts`, {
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
    const cfg = ROLE_COLORS[role] ?? { bg: '#F3F4F6', color: '#6B7280', label: 'Technical' }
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
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Contacts</h3>
          <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
            Billing, compliance, and operational contacts for this client.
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
          <Plus size={14} /> Add Contact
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
          <Contact size={32} style={{ margin: '0 auto 12px', opacity: 0.4, display: 'block' }} />
          No contacts added. Add billing, compliance, and primary contacts here.
        </div>
      ) : (
        <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Name', 'Email', 'Phone', 'Role', 'Notes'].map(col => (
                  <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280', whiteSpace: 'nowrap' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={item.id} style={{ borderBottom: i < items.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: '#111827' }}>{item.name}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>
                    {item.email ? (
                      <a href={`mailto:${item.email}`} style={{ color: '#035F9E', textDecoration: 'none' }}>{item.email}</a>
                    ) : '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.phone || '—'}</td>
                  <td style={{ padding: '10px 14px' }}><RoleBadge role={item.role} /></td>
                  <td style={{ padding: '10px 14px', color: '#6B7280', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.notes || '—'}
                  </td>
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
            background: 'white', borderRadius: 10, padding: 28, width: 480,
            maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Add Contact</h4>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}>
                <X size={18} />
              </button>
            </div>

            {error && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: '8px 12px', color: '#DC2626', fontSize: 13, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>Name *</label>
                <input
                  style={inputStyle}
                  value={formData.name ?? ''}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  placeholder="Full name"
                />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  style={inputStyle}
                  type="email"
                  value={formData.email ?? ''}
                  onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                  placeholder="email@example.com"
                />
              </div>
              <div>
                <label style={labelStyle}>Phone</label>
                <input
                  style={inputStyle}
                  type="tel"
                  value={formData.phone ?? ''}
                  onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))}
                  placeholder="(555) 555-5555"
                />
              </div>
              <div>
                <label style={labelStyle}>Role</label>
                <select
                  style={inputStyle}
                  value={formData.role ?? 'primary'}
                  onChange={e => setFormData(p => ({ ...p, role: e.target.value as Contact['role'] }))}
                >
                  <option value="primary">Primary</option>
                  <option value="billing">Billing</option>
                  <option value="compliance">Compliance</option>
                  <option value="technical">Technical</option>
                  <option value="legal">Legal</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Notes</label>
                <textarea
                  style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }}
                  value={formData.notes ?? ''}
                  onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Optional notes..."
                />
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
                disabled={saving || !formData.name?.trim()}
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
