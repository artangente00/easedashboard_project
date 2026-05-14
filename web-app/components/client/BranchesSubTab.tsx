'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Loader2, GitBranch } from 'lucide-react'

interface Branch {
  id: string
  branch_name: string
  nmls_number?: string
  city?: string
  state?: string
  address?: string
  manager_name?: string
  status: 'active' | 'inactive' | 'pending'
}

interface BranchesSubTabProps {
  clientId: string
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  active:   { bg: '#D1FAE5', color: '#065F46' },
  inactive: { bg: '#F3F4F6', color: '#6B7280' },
  pending:  { bg: '#FEF3C7', color: '#92400E' },
}

const emptyForm = (): Partial<Branch> => ({
  branch_name: '',
  nmls_number: '',
  city: '',
  state: '',
  address: '',
  manager_name: '',
  status: 'active',
})

export default function BranchesSubTab({ clientId }: BranchesSubTabProps) {
  const [items, setItems] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<Partial<Branch>>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchItems()
  }, [clientId])

  const fetchItems = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/branches`)
      if (res.ok) {
        const raw = await res.json()
        // branches proxy may return {branches: [...]} or []
        const list = Array.isArray(raw) ? raw : (raw?.branches ?? raw?.items ?? [])
        setItems(list)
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
    if (!formData.branch_name?.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/branches`, {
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

  const StatusBadge = ({ status }: { status: string }) => {
    const cfg = STATUS_COLORS[status] ?? { bg: '#F3F4F6', color: '#6B7280' }
    return (
      <span style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        textTransform: 'capitalize',
        fontFamily: 'Inter, sans-serif',
      }}>
        {status}
      </span>
    )
  }

  return (
    <div style={{ padding: '24px', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Branches & Teams</h3>
          <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
            Registered branch locations and teams associated with this client.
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
          <Plus size={14} /> Add Branch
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
          <GitBranch size={32} style={{ margin: '0 auto 12px', opacity: 0.4, display: 'block' }} />
          No branches registered.
        </div>
      ) : (
        <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Branch Name', 'NMLS #', 'Location', 'Manager', 'Status'].map(col => (
                  <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280', whiteSpace: 'nowrap' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={item.id} style={{ borderBottom: i < items.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: '#111827' }}>{item.branch_name}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.nmls_number || '—'}</td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>
                    {[item.city, item.state].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#374151' }}>{item.manager_name || '—'}</td>
                  <td style={{ padding: '10px 14px' }}><StatusBadge status={item.status ?? 'active'} /></td>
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
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Add Branch</h4>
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
                <label style={labelStyle}>Branch Name *</label>
                <input
                  style={inputStyle}
                  value={formData.branch_name ?? ''}
                  onChange={e => setFormData(p => ({ ...p, branch_name: e.target.value }))}
                  placeholder="e.g. Downtown Office"
                />
              </div>
              <div>
                <label style={labelStyle}>NMLS Number</label>
                <input
                  style={inputStyle}
                  value={formData.nmls_number ?? ''}
                  onChange={e => setFormData(p => ({ ...p, nmls_number: e.target.value }))}
                  placeholder="e.g. 123456"
                />
              </div>
              <div>
                <label style={labelStyle}>Manager Name</label>
                <input
                  style={inputStyle}
                  value={formData.manager_name ?? ''}
                  onChange={e => setFormData(p => ({ ...p, manager_name: e.target.value }))}
                  placeholder="Full name"
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Address</label>
                <input
                  style={inputStyle}
                  value={formData.address ?? ''}
                  onChange={e => setFormData(p => ({ ...p, address: e.target.value }))}
                  placeholder="Street address"
                />
              </div>
              <div>
                <label style={labelStyle}>City</label>
                <input
                  style={inputStyle}
                  value={formData.city ?? ''}
                  onChange={e => setFormData(p => ({ ...p, city: e.target.value }))}
                  placeholder="City"
                />
              </div>
              <div>
                <label style={labelStyle}>State</label>
                <input
                  style={inputStyle}
                  value={formData.state ?? ''}
                  onChange={e => setFormData(p => ({ ...p, state: e.target.value }))}
                  placeholder="e.g. CA"
                  maxLength={2}
                />
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select
                  style={inputStyle}
                  value={formData.status ?? 'active'}
                  onChange={e => setFormData(p => ({ ...p, status: e.target.value as Branch['status'] }))}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="pending">Pending</option>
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
                disabled={saving || !formData.branch_name?.trim()}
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
