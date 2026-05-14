'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Plus,
  X,
  RefreshCw,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  ChevronDown,
} from 'lucide-react'

interface CCCDBAsProps {
  clientId: string
}

interface DBA {
  id: string
  client_id?: string
  dba_name?: string
  name?: string
  state_jurisdictions?: string[]
  is_active?: boolean
  nmls_id?: string
  state?: string
  registration_status?: string
  registration_date?: string
  expiration_date?: string
  registration_number?: string
  entity_name?: string
  registration_name?: string
  assigned_to_name?: string
  effective_date?: string
  filing_office_name?: string
  filing_office_url?: string
  county_or_locality?: string
  nmls_mu1_reference?: string
  renewal_requirements?: string
  created_at?: string
  updated_at?: string
}

interface License {
  id: string
  state?: string
  status?: string
  license_name?: string
  license_type?: string
  expiration_date?: string
}

interface AddDBAForm {
  dba_name: string
  state: string
  registration_number: string
  registration_date: string
  expiration_date: string
  registration_status: string
}

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN',
  'IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH',
  'NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT',
  'VT','VA','WA','WV','WI','WY',
]

const STATE_NAMES: Record<string, string> = {
  AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',
  CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',
  HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',
  LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',
  MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',
  NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',
  OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',
  SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',
  WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',
}

function daysUntil(dateStr?: string | null): number | null {
  if (!dateStr) return null
  try {
    return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000)
  } catch { return null }
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function StatusBadge({ status, expirationDate }: { status: string; expirationDate?: string | null }) {
  const s = (status || '').toLowerCase()
  const days = daysUntil(expirationDate)

  // If active, check expiration proximity for color
  if (s === 'active') {
    if (days !== null && days < 0) {
      return (
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
          background: '#F8D7DA', color: '#721C24',
        }}>
          <XCircle size={11} />
          Expired
        </span>
      )
    }
    if (days !== null && days <= 90) {
      return (
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
          background: '#FFF3CD', color: '#856404',
        }}>
          <Clock size={11} />
          Renewal Due
        </span>
      )
    }
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
        background: '#D4EDDA', color: '#155724',
      }}>
        <CheckCircle size={11} />
        Active
      </span>
    )
  }
  if (s === 'pending') {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
        background: '#FFF3CD', color: '#856404',
      }}>
        <Clock size={11} />
        Pending
      </span>
    )
  }
  if (s === 'expired') {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
        background: '#F8D7DA', color: '#721C24',
      }}>
        <XCircle size={11} />
        Expired
      </span>
    )
  }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
      background: 'transparent', color: '#6C757D',
      border: '1.5px dashed #ADB5BD',
    }}>
      Missing
    </span>
  )
}

export default function CCCDBAs({ clientId }: CCCDBAsProps) {
  const router = useRouter()
  const [dbas, setDbas] = useState<DBA[]>([])
  const [licenses, setLicenses] = useState<License[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [form, setForm] = useState<AddDBAForm>({
    dba_name: '',
    state: '',
    registration_number: '',
    registration_date: '',
    expiration_date: '',
    registration_status: 'pending',
  })

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [dbaRes, licRes] = await Promise.all([
        fetch(`/api/clients/${clientId}/dbas`),
        fetch(`/api/clients/${clientId}/licenses?per_page=500`),
      ])

      const dbaData = dbaRes.ok ? await dbaRes.json() : []
      const licData = licRes.ok ? await licRes.json() : []

      // Handle paginated response or plain array
      const dbaArr = Array.isArray(dbaData) ? dbaData : (dbaData.items || [])
      const licArr = Array.isArray(licData) ? licData : (licData.items || [])

      setDbas(dbaArr)
      setLicenses(licArr)
    } catch (e: any) {
      setError(e.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { fetchData() }, [fetchData])

  // Gap detection
  const licensedStates: string[] = licenses
    .filter((l) => l.status === 'active' || l.status === 'Active')
    .map((l) => l.state)
    .filter((s, i, arr): s is string => Boolean(s) && arr.indexOf(s) === i)
    .sort()

  // Extract states from DBAs (handles both schema styles)
  const dbaStates: string[] = dbas.flatMap((d) => {
    // compliance style: single state field
    if (d.state) return [d.state]
    // branding style: state_jurisdictions array
    if (d.state_jurisdictions && Array.isArray(d.state_jurisdictions)) return d.state_jurisdictions
    return []
  }).filter(Boolean)

  const gapStates = licensedStates.filter((s) => !dbaStates.includes(s))

  // Sort DBAs by state ascending
  const sortedDbas = [...dbas].sort((a, b) => {
    const sa = a.state || (a.state_jurisdictions?.[0]) || ''
    const sb = b.state || (b.state_jurisdictions?.[0]) || ''
    return sa.localeCompare(sb)
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.dba_name.trim() || !form.state) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/dbas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dba_name: form.dba_name.trim(),
          state: form.state,
          registration_number: form.registration_number || null,
          registration_date: form.registration_date || null,
          expiration_date: form.expiration_date || null,
          registration_status: form.registration_status || 'pending',
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Request failed (${res.status})`)
      }
      setShowModal(false)
      setForm({ dba_name: '', state: '', registration_number: '', registration_date: '', expiration_date: '', registration_status: 'pending' })
      fetchData()
    } catch (e: any) {
      setSubmitError(e.message || 'Failed to create DBA')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', color: '#1B3A5C' }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1B3A5C' }}>
            DBA List
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6C757D' }}>
            DBA / trade name registrations across all jurisdictions
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={fetchData}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 6, border: '1px solid #DEE2E6',
              background: '#FFF', color: '#495057', fontSize: 13, fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            onClick={() => setShowModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 6, border: 'none',
              background: '#035F9E', color: '#FFF', fontSize: 13, fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            Add DBA
          </button>
        </div>
      </div>

      {/* Gap Detection Panel */}
      {!loading && gapStates.length > 0 && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 12,
          padding: '14px 16px', borderRadius: 8,
          background: '#FFFBEB', border: '1px solid #F5A623',
          marginBottom: 20,
        }}>
          <AlertTriangle size={18} style={{ color: '#F5A623', flexShrink: 0, marginTop: 1 }} />
          <div>
            <p style={{ margin: 0, fontWeight: 600, fontSize: 13, color: '#92400E' }}>
              {gapStates.length} state{gapStates.length !== 1 ? 's' : ''} with active licenses but no DBA registered
            </p>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#78350F' }}>
              {gapStates.join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10 }}>
          <Loader2 size={20} style={{ color: '#035F9E', animation: 'spin 1s linear infinite' }} />
          <span style={{ fontSize: 13, color: '#6C757D' }}>Loading DBA registrations...</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div style={{
          padding: '12px 16px', borderRadius: 8,
          background: '#F8D7DA', border: '1px solid #F5C6CB',
          color: '#721C24', fontSize: 13, marginBottom: 20,
        }}>
          {error}
        </div>
      )}

      {/* Table */}
      {!loading && !error && sortedDbas.length > 0 && (
        <div style={{
          border: '1px solid #DEE2E6', borderRadius: 8, overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8F9FA', borderBottom: '1px solid #DEE2E6' }}>
                {['Entity', 'DBA', 'Jurisdiction', 'County', 'Filing Date', 'Expiration', 'Renewal Due', 'Status'].map((col) => (
                  <th key={col} style={{
                    padding: '10px 14px', textAlign: 'left', fontWeight: 600,
                    color: '#495057', fontSize: 12, whiteSpace: 'nowrap',
                  }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedDbas.map((dba, i) => {
                const entity = dba.entity_name || '—'
                const name = dba.dba_name || dba.name || '—'
                const state = dba.state || (dba.state_jurisdictions?.[0]) || '—'
                const status = dba.registration_status || (dba.is_active === true ? 'active' : dba.is_active === false ? 'inactive' : 'pending')
                const effDate = dba.effective_date || dba.registration_date
                const expDate = dba.expiration_date
                const county = dba.county_or_locality || '—'

                return (
                  <tr
                    key={dba.id || i}
                    style={{
                      borderBottom: i < sortedDbas.length - 1 ? '1px solid #F1F3F5' : 'none',
                      background: i % 2 === 0 ? '#FFF' : '#FAFAFA',
                      cursor: 'default',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F0F7FF' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = i % 2 === 0 ? '#FFF' : '#FAFAFA' }}
                  >
                    <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12, maxWidth: 160 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {entity}
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileText size={14} style={{ color: '#4BACC6', flexShrink: 0 }} />
                        {name}
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {state !== '—' ? (
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                          background: '#E9ECEF', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px',
                        }}>
                          {state}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12 }}>
                      {county}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#6C757D' }}>
                      {formatDate(effDate)}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {(() => {
                        const days = daysUntil(expDate)
                        const clr = days === null ? '#6C757D' : days < 0 ? '#DC3545' : days <= 90 ? '#D97706' : '#6C757D'
                        return (
                          <div>
                            <div style={{ fontSize: 12, color: clr, fontWeight: days !== null && days <= 90 ? 600 : 400 }}>
                              {formatDate(expDate)}
                            </div>
                            {days !== null && days <= 90 && days >= 0 && (
                              <div style={{ fontSize: 11, color: clr }}>{days}d remaining</div>
                            )}
                            {days !== null && days < 0 && (
                              <div style={{ fontSize: 11, color: clr }}>{Math.abs(days)}d overdue</div>
                            )}
                          </div>
                        )
                      })()}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {(() => {
                        const days = daysUntil(expDate)
                        if (days === null) return <span style={{ color: '#6C757D', fontSize: 11 }}>—</span>
                        if (days < 0) return (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                            background: '#F8D7DA', color: '#721C24',
                          }}>
                            <XCircle size={11} />
                            Overdue
                          </span>
                        )
                        if (days <= 30) return (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                            background: '#F8D7DA', color: '#721C24',
                          }}>
                            <AlertTriangle size={11} />
                            {days}d
                          </span>
                        )
                        if (days <= 90) return (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                            background: '#FFF3CD', color: '#856404',
                          }}>
                            <Clock size={11} />
                            {days}d
                          </span>
                        )
                        return (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                            background: '#D4EDDA', color: '#155724',
                          }}>
                            <CheckCircle size={11} />
                            {days}d
                          </span>
                        )
                      })()}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <StatusBadge status={status} expirationDate={expDate} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && sortedDbas.length === 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '56px 24px', border: '2px dashed #DEE2E6', borderRadius: 8,
          textAlign: 'center',
        }}>
          <FileText size={40} style={{ color: '#ADB5BD', marginBottom: 16 }} />
          <p style={{ margin: 0, fontWeight: 600, fontSize: 15, color: '#495057' }}>
            No DBA registrations found
          </p>
          <p style={{ margin: '8px 0 20px', fontSize: 13, color: '#6C757D', maxWidth: 400, lineHeight: 1.5 }}>
            Add your first DBA registration or use gap detection above to identify states requiring registration.
          </p>
          <button
            onClick={() => setShowModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 18px', borderRadius: 6, border: 'none',
              background: '#035F9E', color: '#FFF', fontSize: 13, fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            Add DBA Registration
          </button>
        </div>
      )}

      {/* Add DBA Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 16,
        }}>
          <div style={{
            background: '#FFF', borderRadius: 12, width: '100%', maxWidth: 480,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            {/* Modal header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '18px 24px', borderBottom: '1px solid #DEE2E6',
            }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1B3A5C' }}>
                Add DBA Registration
              </h3>
              <button
                onClick={() => { setShowModal(false); setSubmitError(null) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#6C757D' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleSubmit}>
              <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {submitError && (
                  <div style={{
                    padding: '10px 14px', borderRadius: 6,
                    background: '#F8D7DA', border: '1px solid #F5C6CB',
                    color: '#721C24', fontSize: 13,
                  }}>
                    {submitError}
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                    DBA / Trade Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.dba_name}
                    onChange={(e) => setForm({ ...form, dba_name: e.target.value })}
                    placeholder="Enter DBA name"
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 6,
                      border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                      State *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <select
                        required
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        style={{
                          width: '100%', padding: '8px 32px 8px 12px', borderRadius: 6,
                          border: '1px solid #CED4DA', fontSize: 13,
                          background: '#FFF', appearance: 'none', cursor: 'pointer', boxSizing: 'border-box',
                        }}
                      >
                        <option value="">Select state</option>
                        {US_STATES.map((s) => (
                          <option key={s} value={s}>{s} — {STATE_NAMES[s]}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        color: '#6C757D', pointerEvents: 'none',
                      }} />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                      Status
                    </label>
                    <div style={{ position: 'relative' }}>
                      <select
                        value={form.registration_status}
                        onChange={(e) => setForm({ ...form, registration_status: e.target.value })}
                        style={{
                          width: '100%', padding: '8px 32px 8px 12px', borderRadius: 6,
                          border: '1px solid #CED4DA', fontSize: 13,
                          background: '#FFF', appearance: 'none', cursor: 'pointer', boxSizing: 'border-box',
                        }}
                      >
                        <option value="pending">Pending</option>
                        <option value="active">Active</option>
                        <option value="expired">Expired</option>
                      </select>
                      <ChevronDown size={14} style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        color: '#6C757D', pointerEvents: 'none',
                      }} />
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                    Registration Number
                  </label>
                  <input
                    type="text"
                    value={form.registration_number}
                    onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
                    placeholder="e.g. DBA-2024-001234"
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 6,
                      border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                      Registration Date
                    </label>
                    <input
                      type="date"
                      value={form.registration_date}
                      onChange={(e) => setForm({ ...form, registration_date: e.target.value })}
                      style={{
                        width: '100%', padding: '8px 12px', borderRadius: 6,
                        border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                      Expiration Date
                    </label>
                    <input
                      type="date"
                      value={form.expiration_date}
                      onChange={(e) => setForm({ ...form, expiration_date: e.target.value })}
                      style={{
                        width: '100%', padding: '8px 12px', borderRadius: 6,
                        border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Modal footer */}
              <div style={{
                display: 'flex', justifyContent: 'flex-end', gap: 10,
                padding: '16px 24px', borderTop: '1px solid #DEE2E6',
              }}>
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setSubmitError(null) }}
                  style={{
                    padding: '8px 18px', borderRadius: 6, border: '1px solid #DEE2E6',
                    background: '#FFF', color: '#495057', fontSize: 13, fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 20px', borderRadius: 6, border: 'none',
                    background: submitting ? '#93BFFF' : '#035F9E',
                    color: '#FFF', fontSize: 13, fontWeight: 600,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting && <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />}
                  {submitting ? 'Saving...' : 'Add DBA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
