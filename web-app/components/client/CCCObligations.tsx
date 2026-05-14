'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  RefreshCw, Plus, ChevronDown, ChevronRight, X, AlertTriangle,
  CheckCircle, Clock, FileText, Zap
} from 'lucide-react'
import ObligationEvidence from './ObligationEvidence'

// ─── Types ────────────────────────────────────────────────────────────────────

type ComplianceStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Submitted' | 'Filed' | 'Accepted' | 'Waived' | 'overdue'

interface Obligation {
  id: string
  client_id: string
  license_id?: string
  state?: string
  obligation_type?: string
  obligation_name?: string
  description?: string
  frequency?: string
  due_date?: string
  cost?: number
  responsible_party?: string
  evidence_required?: string
  compliance_status?: ComplianceStatus
  trigger_type?: string
  source?: string
  entity_type?: string
  notes?: string
  priority?: string
  assigned_to?: string
}

interface Props {
  clientId: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(d?: string) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function daysUntil(d?: string) {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status?: ComplianceStatus }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    'Not Started':  { bg: '#FEF3C7', color: '#D97706', label: 'Not Started' },
    'In Progress':  { bg: '#DBEAFE', color: '#035F9E', label: 'In Progress' },
    'Completed':    { bg: '#D1FAE5', color: '#28A745', label: 'Completed' },
    'Submitted':    { bg: '#DBEAFE', color: '#035F9E', label: 'Submitted' },
    'Filed':        { bg: '#DBEAFE', color: '#035F9E', label: 'Filed' },
    'Accepted':     { bg: '#D1FAE5', color: '#28A745', label: 'Accepted' },
    'Waived':       { bg: '#F3F4F6', color: '#6B7280', label: 'Waived' },
  }
  const s = map[status || 'Not Started'] ?? { bg: '#FEF3C7', color: '#D97706', label: 'Not Started' }
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 11,
      fontWeight: 600,
      backgroundColor: s.bg,
      color: s.color,
      whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  )
}

// ─── Due Date Cell ────────────────────────────────────────────────────────────

function DueDateCell({ date, status }: { date?: string; status?: ComplianceStatus }) {
  if (!date) return <span style={{ color: '#9CA3AF', fontSize: 12 }}>—</span>
  const d = daysUntil(date)
  let color = '#6B7280'
  if (status === 'overdue' || (d !== null && d < 0)) color = '#DC3545'
  else if (d !== null && d <= 30) color = '#F5A623'
  return (
    <div>
      <div style={{ fontSize: 12, color, fontWeight: d !== null && d <= 30 ? 600 : 400 }}>{fmtDate(date)}</div>
      {d !== null && d <= 60 && (
        <div style={{ fontSize: 11, color }}>
          {d < 0 ? `${Math.abs(d)}d overdue` : `${d}d left`}
        </div>
      )}
    </div>
  )
}

// ─── Add Obligation Modal ─────────────────────────────────────────────────────

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY','DC',
]

const OBLIGATION_TYPES = [
  'Annual Report','MCR Filing','Audit','Training','Surety Bond',
  'License Renewal','State Examination','Continuing Education','Other',
]

function AddObligationModal({
  clientId,
  onClose,
  onSaved,
}: {
  clientId: string
  onClose: () => void
  onSaved: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    obligation_name: '',
    obligation_type: '',
    state: '',
    due_date: '',
    compliance_status: 'Not Started' as ComplianceStatus,
  })

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await fetch(`/api/clients/${clientId}/obligations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      onSaved()
      onClose()
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '6px 10px',
    fontSize: 13,
    border: '1px solid #E5E7EB',
    borderRadius: 4,
    outline: 'none',
    color: '#1B3A5C',
    boxSizing: 'border-box',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: 4,
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)' }} onClick={onClose} />
      <div style={{
        position: 'relative', zIndex: 51,
        background: '#fff', borderRadius: 8,
        width: 480, maxWidth: '90vw',
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid #E5E7EB',
        }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>Add Obligation</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 0 }}>
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={submit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={labelStyle}>Obligation Name *</label>
            <input
              required
              style={inputStyle}
              value={form.obligation_name}
              onChange={e => set('obligation_name', e.target.value)}
              placeholder="e.g. Annual MCR Filing"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Type *</label>
              <select required style={inputStyle} value={form.obligation_type} onChange={e => set('obligation_type', e.target.value)}>
                <option value="">Select type...</option>
                {OBLIGATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>State</label>
              <select style={inputStyle} value={form.state} onChange={e => set('state', e.target.value)}>
                <option value="">All states</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Due Date</label>
              <input
                type="date"
                style={inputStyle}
                value={form.due_date}
                onChange={e => set('due_date', e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <select style={inputStyle} value={form.compliance_status} onChange={e => set('compliance_status', e.target.value as ComplianceStatus)}>
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Submitted">Submitted</option>
                <option value="Filed">Filed</option>
                <option value="Completed">Completed</option>
                <option value="Accepted">Accepted</option>
                <option value="Waived">Waived</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '7px 16px', fontSize: 13, borderRadius: 4,
                border: '1px solid #E5E7EB', background: '#fff',
                color: '#374151', cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '7px 16px', fontSize: 13, fontWeight: 600, borderRadius: 4,
                border: 'none', background: saving ? '#94A3B8' : '#1B3A5C',
                color: '#fff', cursor: saving ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Saving...' : 'Add Obligation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Expanded Row ─────────────────────────────────────────────────────────────

function ExpandedRow({ ob, colSpan }: { ob: Obligation; colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ padding: '0 0 0 40px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ padding: '12px 20px 16px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {ob.description && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Description
                </p>
                <p style={{ fontSize: 12, color: '#374151', lineHeight: 1.5 }}>{ob.description}</p>
              </div>
            )}
            {ob.evidence_required && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Evidence Required
                </p>
                <p style={{ fontSize: 12, color: '#374151', lineHeight: 1.5 }}>{ob.evidence_required}</p>
              </div>
            )}
            {ob.notes && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Notes
                </p>
                <p style={{ fontSize: 12, color: '#374151', lineHeight: 1.5 }}>{ob.notes}</p>
              </div>
            )}
            {ob.frequency && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Frequency
                </p>
                <p style={{ fontSize: 12, color: '#374151' }}>{ob.frequency}</p>
              </div>
            )}
            {ob.cost !== undefined && ob.cost !== null && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Cost
                </p>
                <p style={{ fontSize: 12, color: '#374151' }}>${ob.cost.toLocaleString()}</p>
              </div>
            )}
            {ob.source && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                  Source
                </p>
                <p style={{ fontSize: 12, color: '#374151' }}>{ob.source}</p>
              </div>
            )}
          </div>
          {/* Evidence / Document uploads */}
          <ObligationEvidence obligationId={ob.id} clientId={ob.client_id} />
        </div>
      </td>
    </tr>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CCCObligations({ clientId }: Props) {
  const [obligations, setObligations] = useState<Obligation[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'Active' | 'Completed'>('Active')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterState, setFilterState] = useState('')
  const [filterType, setFilterType] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [showModal, setShowModal] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const handleStatusChange = async (obligationId: string, newStatus: string) => {
    setUpdatingId(obligationId)
    try {
      const r = await fetch(`/api/obligations/${obligationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ compliance_status: newStatus }),
      })
      if (r.ok) {
        await load()
      }
    } catch {
      // silent
    } finally {
      setUpdatingId(null)
    }
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/clients/${clientId}/obligations?per_page=200`)
      const d = await r.json()
      setObligations(Array.isArray(d) ? d : (d.items || []))
    } catch {
      setObligations([])
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  const toggleExpand = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // Filter by active/completed toggle
  const DONE_STATUSES = ['Completed', 'Accepted', 'Filed', 'Submitted', 'Waived']
  const byTab = obligations.filter(ob => {
    if (activeTab === 'Completed') return DONE_STATUSES.includes(ob.compliance_status || '')
    return !DONE_STATUSES.includes(ob.compliance_status || '')
  })

  // Apply filters
  const filtered = byTab.filter(ob => {
    if (filterStatus && ob.compliance_status !== filterStatus) return false
    if (filterState && ob.state !== filterState) return false
    if (filterType && ob.obligation_type !== filterType) return false
    return true
  })

  // Unique values for filters
  const allStates = [...new Set(obligations.map(o => o.state).filter(Boolean))].sort() as string[]
  const allTypes = [...new Set(obligations.map(o => o.obligation_type).filter(Boolean))].sort() as string[]

  const selectStyle: React.CSSProperties = {
    padding: '5px 10px',
    fontSize: 12,
    border: '1px solid #E5E7EB',
    borderRadius: 4,
    color: '#374151',
    background: '#fff',
    cursor: 'pointer',
    outline: 'none',
  }

  const thStyle: React.CSSProperties = {
    padding: '8px 12px',
    fontSize: 11,
    fontWeight: 600,
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    textAlign: 'left',
    borderBottom: '1px solid #E5E7EB',
    whiteSpace: 'nowrap',
    background: '#F9FAFB',
  }

  const tdStyle: React.CSSProperties = {
    padding: '10px 12px',
    fontSize: 12,
    color: '#374151',
    borderBottom: '1px solid #F3F4F6',
    verticalAlign: 'middle',
  }

  const COLS = ['', 'Type', 'Name', 'State', 'Due Date', 'Status', 'Frequency', 'Assigned To', 'Actions']

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px', borderBottom: '1px solid #E5E7EB', background: '#fff',
        flexWrap: 'wrap', gap: 8,
      }}>
        {/* Toggle */}
        <div style={{ display: 'flex', background: '#F3F4F6', borderRadius: 6, padding: 2, gap: 2 }}>
          {(['Active', 'Completed'] as const).map(t => (
            <button
              key={t}
              onClick={() => { setActiveTab(t); setFilterStatus('') }}
              style={{
                padding: '4px 14px',
                fontSize: 12,
                fontWeight: activeTab === t ? 600 : 400,
                borderRadius: 4,
                border: 'none',
                background: activeTab === t ? '#fff' : 'transparent',
                color: activeTab === t ? '#1B3A5C' : '#6B7280',
                cursor: 'pointer',
                boxShadow: activeTab === t ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {activeTab === 'Active' && (
            <select style={selectStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="overdue">Overdue</option>
            </select>
          )}
          <select style={selectStyle} value={filterState} onChange={e => setFilterState(e.target.value)}>
            <option value="">All States</option>
            {allStates.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select style={selectStyle} value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">All Types</option>
            {allTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <button
            onClick={load}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
              borderRadius: 4, background: '#fff', color: '#6B7280', cursor: 'pointer',
            }}
          >
            <RefreshCw size={11} /> Refresh
          </button>
          <button
            onClick={() => setShowModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '5px 12px', fontSize: 12, fontWeight: 600,
              border: 'none', borderRadius: 4, background: '#1B3A5C',
              color: '#fff', cursor: 'pointer',
            }}
          >
            <Plus size={11} /> Add Obligation
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, color: '#9CA3AF', fontSize: 13 }}>
          <RefreshCw size={14} style={{ marginRight: 8, animation: 'spin 1s linear infinite' }} />
          Loading obligations...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Zap size={22} style={{ color: '#035F9E' }} />
            </div>
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>
            {obligations.length === 0
              ? 'No obligations generated yet'
              : 'No obligations match your filters'}
          </p>
          <p style={{ fontSize: 12, color: '#9CA3AF', maxWidth: 340, margin: '0 auto 8px' }}>
            {obligations.length === 0
              ? 'Obligations are auto-created when licenses are activated.'
              : 'Try clearing filters to see all obligations.'}
          </p>
          {obligations.length === 0 && (
            <p style={{ fontSize: 11, color: '#4BACC6', maxWidth: 340, margin: '0 auto' }}>
              The Obligation Engine monitors active licenses and generates compliance tasks automatically based on state requirements and license type.
            </p>
          )}
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {COLS.map(col => (
                  <th key={col} style={thStyle}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(ob => {
                const isExp = expanded.has(ob.id)
                const hasDetail = ob.description || ob.evidence_required || ob.notes || ob.frequency || ob.cost !== undefined || ob.source
                return (
                  <>
                    <tr
                      key={ob.id}
                      onClick={() => hasDetail && toggleExpand(ob.id)}
                      style={{
                        cursor: hasDetail ? 'pointer' : 'default',
                        background: isExp ? '#F0F7FF' : '#fff',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { if (!isExp) (e.currentTarget as HTMLElement).style.background = '#F9FAFB' }}
                      onMouseLeave={e => { if (!isExp) (e.currentTarget as HTMLElement).style.background = '#fff' }}
                    >
                      {/* Expand toggle */}
                      <td style={{ ...tdStyle, width: 32, paddingRight: 4 }}>
                        {hasDetail && (
                          <span style={{ color: '#9CA3AF', display: 'flex', alignItems: 'center' }}>
                            {isExp ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                          </span>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <span style={{
                          display: 'inline-block', padding: '2px 7px', borderRadius: 3,
                          fontSize: 11, fontWeight: 500, background: '#EFF6FF', color: '#035F9E',
                        }}>
                          {ob.obligation_type || 'General'}
                        </span>
                      </td>
                      <td style={{ ...tdStyle, fontWeight: 500, color: '#1B3A5C', maxWidth: 220 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ob.obligation_name || '—'}
                        </div>
                      </td>
                      <td style={tdStyle}>{ob.state || '—'}</td>
                      <td style={tdStyle}>
                        <DueDateCell date={ob.due_date} status={ob.compliance_status} />
                      </td>
                      <td style={tdStyle}>
                        <StatusBadge status={ob.compliance_status} />
                      </td>
                      <td style={{ ...tdStyle, color: '#6B7280' }}>{ob.frequency || '—'}</td>
                      <td style={{ ...tdStyle, color: '#6B7280' }}>{ob.responsible_party || ob.assigned_to || '—'}</td>
                      <td style={tdStyle}>
                        <select
                          value={ob.compliance_status || 'Not Started'}
                          onChange={e => { e.stopPropagation(); handleStatusChange(ob.id, e.target.value) }}
                          onClick={e => e.stopPropagation()}
                          disabled={updatingId === ob.id}
                          style={{
                            padding: '3px 8px', fontSize: 11, borderRadius: 4,
                            border: '1px solid #E5E7EB', background: updatingId === ob.id ? '#F3F4F6' : '#fff',
                            color: '#374151', cursor: updatingId === ob.id ? 'wait' : 'pointer',
                            outline: 'none',
                          }}
                        >
                          <option value="Not Started">Not Started</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Submitted">Submitted</option>
                          <option value="Filed">Filed</option>
                          <option value="Completed">Completed</option>
                          <option value="Accepted">Accepted</option>
                          <option value="Waived">Waived</option>
                        </select>
                      </td>
                    </tr>
                    {isExp && <ExpandedRow key={`${ob.id}-exp`} ob={ob} colSpan={COLS.length} />}
                  </>
                )
              })}
            </tbody>
          </table>

          {/* Footer count */}
          <div style={{
            padding: '8px 16px', borderTop: '1px solid #F3F4F6',
            fontSize: 11, color: '#9CA3AF', background: '#FAFAFA',
          }}>
            {filtered.length} obligation{filtered.length !== 1 ? 's' : ''}
            {(filterStatus || filterState || filterType) && ` (filtered from ${byTab.length})`}
          </div>
        </div>
      )}

      {showModal && (
        <AddObligationModal
          clientId={clientId}
          onClose={() => setShowModal(false)}
          onSaved={load}
        />
      )}
    </div>
  )
}
