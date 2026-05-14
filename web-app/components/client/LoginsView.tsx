'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Eye, EyeOff, Copy, Check, Key, Lock, Globe, Building2, Loader2, Search, X } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'

// ── Design tokens ──────────────────────────────────────────────────────────
const C = {
  navy:   '#1B3A5C',
  blue:   '#035F9E',
  green:  '#28A745',
  orange: '#F5A623',
  red:    '#DC3545',
  border: '#E2E8F0',
  bg:     '#F8FAFC',
  white:  '#FFFFFF',
  text:   '#1E293B',
  muted:  '#64748B',
  light:  '#F1F5F9',
}

interface LoginsViewProps {
  clientId: string
}

interface LoginCredential {
  id: string
  service: string
  platform: string
  username?: string
  password?: string
  url?: string
  notes?: string
  lastUpdated?: string
}

export default function LoginsView({ clientId }: LoginsViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [credentials, setCredentials] = useState<LoginCredential[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingCredential, setEditingCredential] = useState<LoginCredential | null>(null)
  const [showPasswords, setShowPasswords] = useState<{ [key: string]: boolean }>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  // Plaintext passwords are fetched on demand via ?reveal=true (F-023).
  // The default GET returns password=null so plaintext only crosses the
  // wire when the user explicitly asks to see, edit, or copy a password.
  const [revealed, setRevealed] = useState<Record<string, string>>({})
  const [revealing, setRevealing] = useState(false)

  useEffect(() => {
    if (clientId) fetchCredentials()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId])

  const fetchCredentials = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${clientId}/credentials`)
      if (response.ok) {
        const data = await response.json()
        setCredentials(data)
      } else {
        setCredentials([])
      }
    } catch (error) {
      console.error('Error fetching credentials:', error)
      setCredentials([])
    } finally {
      setLoading(false)
    }
  }

  // Fetch decrypted passwords on first user action that needs them. The
  // backend audit-logs each reveal, so this is the wire-side counterpart
  // of the user's "show / edit / copy" intent.
  const ensureRevealed = async (): Promise<Record<string, string>> => {
    if (Object.keys(revealed).length > 0) return revealed
    if (revealing) return revealed
    setRevealing(true)
    try {
      const response = await fetch(`/api/clients/${clientId}/credentials?reveal=true`)
      if (!response.ok) return {}
      const data: LoginCredential[] = await response.json()
      const map: Record<string, string> = {}
      data.forEach(c => { if (c.password) map[c.id] = c.password })
      setRevealed(map)
      return map
    } catch (error) {
      console.error('Error revealing credentials:', error)
      return {}
    } finally {
      setRevealing(false)
    }
  }

  const handleAdd = () => {
    setEditingCredential(null)
    setShowAddModal(true)
  }

  const handleEdit = async (credential: LoginCredential) => {
    const map = await ensureRevealed()
    setEditingCredential({ ...credential, password: map[credential.id] || '' })
    setShowAddModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this password?')) return
    try {
      const response = await fetch(`/api/clients/${clientId}/credentials/${id}`, { method: 'DELETE' })
      if (response.ok) {
        setCredentials(credentials.filter(c => c.id !== id))
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to delete: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error deleting credential:', error)
      alert('Failed to delete. Please try again.')
    }
  }

  const handleSave = async (credential: Omit<LoginCredential, 'id' | 'lastUpdated'>) => {
    if (!credential.service.trim()) {
      alert('Password name is required')
      return
    }
    try {
      setSaving(true)
      if (editingCredential) {
        const response = await fetch(`/api/clients/${clientId}/credentials/${editingCredential.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credential),
        })
        if (response.ok) {
          const updated = await response.json()
          setCredentials(credentials.map(c => c.id === editingCredential.id ? updated : c))
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to update: ${errorData.error || 'Unknown error'}`)
          return
        }
      } else {
        const response = await fetch(`/api/clients/${clientId}/credentials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credential),
        })
        if (response.ok) {
          const newCred = await response.json()
          setCredentials([newCred, ...credentials])
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to create: ${errorData.error || 'Unknown error'}`)
          return
        }
      }
      setShowAddModal(false)
      setEditingCredential(null)
    } catch (error) {
      console.error('Error saving credential:', error)
      alert('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const togglePasswordVisibility = async (id: string) => {
    if (!revealed[id]) await ensureRevealed()
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const copyPassword = async (id: string) => {
    const map = revealed[id] ? revealed : await ensureRevealed()
    const plaintext = map[id]
    if (!plaintext) return
    await copyToClipboard(plaintext, `password-${id}`)
  }

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const getServiceIcon = (service: string) => {
    const lower = service.toLowerCase()
    if (lower.includes('nmls')) return Lock
    if (lower.includes('los')) return Building2
    if (lower.includes('website') || lower.includes('web')) return Globe
    return Key
  }

  const filteredCredentials = credentials.filter(c =>
    c.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.platform && c.platform.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (c.url && c.url.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  if (!client) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: C.muted }}>
        Client not found
      </div>
    )
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Passwords & Logins"
        subtitle="Shared credentials for this client's systems"
        actions={
          !isClientViewer ? (
            <button onClick={handleAdd} style={clientPrimaryButtonStyle}>
              <Plus size={15} /> Add Password
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 24 }}>
      {/* Search */}
      {credentials.length > 0 && (
        <div style={{ marginBottom: 16, position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.muted }} />
          <input
            type="text"
            placeholder="Search passwords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 32px',
              border: `1px solid ${C.border}`,
              borderRadius: 6,
              fontSize: 13,
              outline: 'none',
              boxSizing: 'border-box',
              fontFamily: 'Inter, sans-serif',
            }}
          />
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: C.muted }}>
          <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: 12 }} />
          <p>Loading passwords...</p>
        </div>
      ) : credentials.length === 0 ? (
        <div style={{
          background: C.white,
          borderRadius: 8,
          border: `1px solid ${C.border}`,
          padding: 48,
          textAlign: 'center',
        }}>
          <Key size={40} style={{ color: '#d1d5db', marginBottom: 12 }} />
          <p style={{ fontSize: 15, fontWeight: 500, color: C.text, marginBottom: 4 }}>No passwords stored yet</p>
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 16 }}>Add your first password to get started</p>
          {!isClientViewer && (
            <button
              onClick={handleAdd}
              style={{
                padding: '8px 18px',
                background: C.blue,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Add First Password
            </button>
          )}
        </div>
      ) : filteredCredentials.length === 0 ? (
        <div style={{
          background: C.white,
          borderRadius: 8,
          border: `1px solid ${C.border}`,
          padding: 48,
          textAlign: 'center',
        }}>
          <Search size={40} style={{ color: '#d1d5db', marginBottom: 12 }} />
          <p style={{ fontSize: 14, color: C.muted }}>No passwords match your search</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 16,
        }}>
          {filteredCredentials.map((credential) => {
            const Icon = getServiceIcon(credential.service)
            const showPassword = showPasswords[credential.id]

            return (
              <div
                key={credential.id}
                style={{
                  background: C.white,
                  borderRadius: 8,
                  border: `1px solid ${C.border}`,
                  padding: 20,
                  transition: 'box-shadow 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)')}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
              >
                {/* Card header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: 6,
                      background: C.light,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Icon size={16} style={{ color: C.blue }} />
                    </div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, color: C.navy, margin: 0 }}>{credential.service}</h3>
                  </div>
                  {!isClientViewer && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        onClick={() => handleEdit(credential)}
                        style={{ padding: 4, background: 'none', border: 'none', cursor: 'pointer', color: C.muted, borderRadius: 4 }}
                        title="Edit"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(credential.id)}
                        style={{ padding: 4, background: 'none', border: 'none', cursor: 'pointer', color: C.muted, borderRadius: 4 }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Card body */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                  {credential.platform && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: C.muted, minWidth: 70 }}>Platform</span>
                      <span style={{ color: C.text, fontWeight: 500 }}>{credential.platform}</span>
                    </div>
                  )}
                  {credential.url && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: C.muted, minWidth: 70 }}>URL</span>
                      <a
                        href={credential.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: C.blue, textDecoration: 'none', fontWeight: 500 }}
                      >
                        {credential.url.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                  {credential.username && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: C.muted, minWidth: 70 }}>Username</span>
                      <span style={{ color: C.text, fontFamily: 'monospace', fontSize: 12, fontWeight: 500 }}>{credential.username}</span>
                      <button
                        onClick={() => copyToClipboard(credential.username!, `username-${credential.id}`)}
                        style={{ padding: 2, background: 'none', border: 'none', cursor: 'pointer', color: C.muted }}
                        title="Copy username"
                      >
                        {copiedId === `username-${credential.id}` ? <Check size={12} style={{ color: C.green }} /> : <Copy size={12} />}
                      </button>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: C.muted, minWidth: 70 }}>Password</span>
                    <span style={{ color: C.text, fontFamily: 'monospace', fontSize: 12, flex: 1, fontWeight: 500 }}>
                      {showPassword && !isClientViewer && revealed[credential.id] ? revealed[credential.id] : '••••••••'}
                    </span>
                    {!isClientViewer && (
                      <>
                        <button
                          onClick={() => togglePasswordVisibility(credential.id)}
                          style={{ padding: 2, background: 'none', border: 'none', cursor: 'pointer', color: C.muted }}
                          title={showPassword ? 'Hide' : 'Show'}
                          disabled={revealing}
                        >
                          {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        <button
                          onClick={() => copyPassword(credential.id)}
                          style={{ padding: 2, background: 'none', border: 'none', cursor: 'pointer', color: C.muted }}
                          title="Copy password"
                          disabled={revealing}
                        >
                          {copiedId === `password-${credential.id}` ? <Check size={12} style={{ color: C.green }} /> : <Copy size={12} />}
                        </button>
                      </>
                    )}
                  </div>
                  {credential.notes && (
                    <div style={{ paddingTop: 8, marginTop: 4, borderTop: `1px solid ${C.border}` }}>
                      <p style={{ color: C.muted, fontSize: 12, margin: 0 }}>{credential.notes}</p>
                    </div>
                  )}
                  {credential.lastUpdated && (
                    <div style={{ paddingTop: 8, marginTop: 4, borderTop: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: C.green, display: 'inline-block' }} />
                      <span style={{ fontSize: 12, fontWeight: 500, color: C.muted }}>
                        Updated {new Date(credential.lastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showAddModal && (
        <CredentialModal
          credential={editingCredential}
          saving={saving}
          isClientViewer={isClientViewer}
          onClose={() => { setShowAddModal(false); setEditingCredential(null) }}
          onSave={handleSave}
        />
      )}
      </div>
    </div>
  )
}

// ── Modal ──────────────────────────────────────────────────────────────────

interface CredentialModalProps {
  credential: LoginCredential | null
  onClose: () => void
  onSave: (credential: Omit<LoginCredential, 'id' | 'lastUpdated'>) => void
  saving?: boolean
  isClientViewer?: boolean
}

function CredentialModal({ credential, onClose, onSave, saving = false, isClientViewer = false }: CredentialModalProps) {
  const [formData, setFormData] = useState({
    service: credential?.service || '',
    platform: credential?.platform || '',
    username: credential?.username || '',
    password: credential?.password || '',
    url: credential?.url || '',
    notes: credential?.notes || '',
  })

  useEffect(() => {
    if (credential) {
      setFormData({
        service: credential.service || '',
        platform: credential.platform || '',
        username: credential.username || '',
        password: credential.password || '',
        url: credential.url || '',
        notes: credential.notes || '',
      })
    } else {
      setFormData({ service: '', platform: '', username: '', password: '', url: '', notes: '' })
    }
  }, [credential])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.service.trim()) { alert('Password name is required'); return }
    let normalizedUrl = formData.url.trim()
    if (normalizedUrl && !normalizedUrl.match(/^https?:\/\//i)) normalizedUrl = `https://${normalizedUrl}`
    onSave({ ...formData, url: normalizedUrl || undefined })
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: C.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 10px',
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    fontSize: 14,
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    boxSizing: 'border-box',
    ...(isClientViewer ? { background: '#f9fafb', color: C.muted } : {}),
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.4)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: 16,
    }}>
      <div style={{
        background: C.white,
        borderRadius: 10,
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
        maxWidth: 540,
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}>
        {/* Modal Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: `1px solid ${C.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: C.navy, margin: 0 }}>
            {credential ? 'Edit Password' : 'Add Password'}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={labelStyle}>Password Name *</label>
            <input
              type="text"
              value={formData.service}
              onChange={(e) => setFormData({ ...formData, service: e.target.value })}
              placeholder="e.g., NMLS Login, LOS Access, Website Admin"
              required
              readOnly={isClientViewer}
              disabled={isClientViewer}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Platform</label>
            <input
              type="text"
              value={formData.platform}
              onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
              placeholder="e.g., NMLS.org, Encompass, Calyx"
              readOnly={isClientViewer}
              disabled={isClientViewer}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>URL</label>
            <input
              type="text"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="example.com or https://example.com"
              readOnly={isClientViewer}
              disabled={isClientViewer}
              style={inputStyle}
            />
            <p style={{ marginTop: 4, fontSize: 11, color: C.muted }}>
              https:// will be added automatically if missing
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={labelStyle}>Username</label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                readOnly={isClientViewer}
                disabled={isClientViewer}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                readOnly={isClientViewer}
                disabled={isClientViewer}
                style={inputStyle}
              />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              placeholder="Additional notes or instructions..."
              readOnly={isClientViewer}
              disabled={isClientViewer}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 20px',
                background: 'transparent',
                color: C.muted,
                border: `1px solid ${C.border}`,
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: 13,
              }}
            >
              {isClientViewer ? 'Close' : 'Cancel'}
            </button>
            {!isClientViewer && (
              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: '8px 20px',
                  background: saving ? '#93c5fd' : C.blue,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {saving && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
                {credential ? 'Save Changes' : 'Add Password'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
