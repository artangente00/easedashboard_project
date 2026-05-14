'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Plus,
  X,
  RefreshCw,
  Shield,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  ChevronDown,
  Building2,
  BadgeCheck,
  ExternalLink,
  FileCheck,
} from 'lucide-react'
import { AddRAChoiceModal } from './AddRAChoiceModal'
import NewServiceOrderWizard from '@/components/elite-ra/NewServiceOrderWizard'

interface CCCRegisteredAgentsProps {
  clientId: string
}

interface RegisteredAgent {
  id: string
  state?: string
  agent_name?: string
  provider?: string
  entity_type?: string
  entity_status?: string
  registration_date?: string
  agent_address?: string
  agent_phone?: string
  agent_email?: string
  is_ease_provided?: boolean
  is_elite_ra?: boolean
  annual_fee?: number | null
  renewal_date?: string
  renewal_status?: string
  status?: string
  registration_number?: string
  effective_date?: string
  next_annual_report_due?: string
  assignee_name?: string
  filing_office?: string
  sos_website?: string
  domestic_or_foreign?: string
  sos_entity_id?: string
  formation_date?: string
}

interface License {
  id: string
  state?: string
  status?: string
}

interface AddAgentForm {
  state: string
  agent_name: string
  agent_address: string
  is_ease_provided: boolean
  annual_fee: string
  renewal_date: string
}

interface ServiceOrder {
  id: string
  filing_type: string
  jurisdiction_code: string
  jurisdiction_name?: string
  status: string
  speed_tier: string
  total_amount?: number
  due_date?: string
  created_at: string
  entity_name?: string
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

const ORDER_STATUS_BADGES: Record<string, { label: string; bg: string; color: string }> = {
  pending_approval: { label: 'Pending Approval', bg: '#FFF3CD', color: '#856404' },
  pending_invoice: { label: 'Pending Invoice', bg: '#FFF3CD', color: '#856404' },
  invoice_sent: { label: 'Invoice Sent', bg: '#CCE5FF', color: '#004085' },
  paid: { label: 'Paid', bg: '#D4EDDA', color: '#155724' },
  ready_to_file: { label: 'Ready to File', bg: '#D4EDDA', color: '#155724' },
  assigned: { label: 'Assigned', bg: '#CCE5FF', color: '#004085' },
  in_progress: { label: 'In Progress', bg: '#CCE5FF', color: '#004085' },
  submitted_to_state: { label: 'Submitted', bg: '#E2D9F3', color: '#563D7C' },
  on_hold: { label: 'On Hold', bg: '#F8F9FA', color: '#6C757D' },
  overdue: { label: 'Overdue', bg: '#F8D7DA', color: '#721C24' },
}

import { SERVICE_ORDER_FILING_TYPE_LABELS } from '@/lib/constants/filing-types'

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function formatCurrency(amount?: number | null): string {
  if (amount == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
}

function isExpiringSoon(dateStr?: string | null): boolean {
  if (!dateStr) return false
  try {
    const renewal = new Date(dateStr)
    const now = new Date()
    const ninetyDaysOut = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
    return renewal > now && renewal <= ninetyDaysOut
  } catch {
    return false
  }
}

function isExpired(dateStr?: string | null): boolean {
  if (!dateStr) return false
  try {
    return new Date(dateStr) < new Date()
  } catch {
    return false
  }
}

function deriveStatus(agent: RegisteredAgent): 'covered' | 'expiring_soon' | 'expired' {
  if (agent.status) {
    const s = agent.status.toLowerCase()
    if (s === 'expiring_soon' || s === 'expiring soon') return 'expiring_soon'
    if (s === 'expired') return 'expired'
    return 'covered'
  }
  const renewalDate = agent.renewal_date
  if (isExpired(renewalDate)) return 'expired'
  if (isExpiringSoon(renewalDate)) return 'expiring_soon'
  return 'covered'
}

function AgentStatusBadge({ agent }: { agent: RegisteredAgent }) {
  const status = deriveStatus(agent)

  if (status === 'covered') {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
        background: '#D4EDDA', color: '#155724',
      }}>
        <CheckCircle size={11} />
        Covered
      </span>
    )
  }
  if (status === 'expiring_soon') {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
        background: '#FFF3CD', color: '#856404',
      }}>
        <Clock size={11} />
        Expiring Soon
      </span>
    )
  }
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

function EASEBadge({ provided }: { provided: boolean }) {
  if (provided) {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
        background: '#E3F2FD', color: '#1565C0', border: '1px solid #BBDEFB',
      }}>
        <BadgeCheck size={11} />
        EASE
      </span>
    )
  }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
      background: '#F8F9FA', color: '#6C757D', border: '1px solid #DEE2E6',
    }}>
      Self
    </span>
  )
}

export default function CCCRegisteredAgents({ clientId }: CCCRegisteredAgentsProps) {
  const [agents, setAgents] = useState<RegisteredAgent[]>([])
  const [licenses, setLicenses] = useState<License[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showChoiceModal, setShowChoiceModal] = useState(false)
  const [showWizard, setShowWizard] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<RegisteredAgent | null>(null)
  const router = useRouter()
  const [orders, setOrders] = useState<ServiceOrder[]>([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [form, setForm] = useState<AddAgentForm>({
    state: '',
    agent_name: '',
    agent_address: '',
    is_ease_provided: false,
    annual_fee: '',
    renewal_date: '',
  })

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [agentRes, licRes] = await Promise.all([
        fetch(`/api/clients/${clientId}/registered-agents`),
        fetch(`/api/clients/${clientId}/licenses?per_page=500`),
      ])

      const agentData = agentRes.ok ? await agentRes.json() : []
      const licData = licRes.ok ? await licRes.json() : []

      // Handle paginated response or plain array
      const agentArr = Array.isArray(agentData) ? agentData : (agentData.items || [])
      const licArr = Array.isArray(licData) ? licData : (licData.items || [])

      setAgents(agentArr)
      setLicenses(licArr)
    } catch (e: any) {
      setError(e.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [clientId])

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true)
    try {
      const res = await fetch(`/api/service-orders?client_id=${clientId}&per_page=50`)
      if (res.ok) {
        const data = await res.json()
        const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []
        setOrders(items)
      }
    } catch {
      // silent
    } finally {
      setOrdersLoading(false)
    }
  }, [clientId])

  useEffect(() => { fetchData(); fetchOrders() }, [fetchData, fetchOrders])

  // License is "active coverage" if its status starts with Approved (excluding
  // explicit Deficient) or equals Active. Matches normalizeStatus() in CCCView
  // so the license-map count ("50 active licenses") and this component's
  // licensedStates derivation stay consistent. Without this, licenses with
  // status "Approved" (the common case) were filtered out, causing the
  // "No licensed states yet" empty state to render even when the client has
  // many approved licenses.
  const isCoverageActive = (status?: string) => {
    const u = (status || '').toUpperCase()
    if (u.startsWith('APPROVED') && u.includes('DEFICIENT')) return false
    return u.startsWith('APPROVED') || u === 'ACTIVE'
  }

  // Gap detection
  const licensedStates: string[] = licenses
    .filter((l) => isCoverageActive(l.status))
    .map((l) => l.state)
    .filter((s, i, arr): s is string => Boolean(s) && arr.indexOf(s) === i)
    .sort()

  const agentStates = agents.map((a) => a.state).filter(Boolean)

  const gapStates = licensedStates.filter((s) => !agentStates.includes(s))

  // Count licenses per state for the table column
  const licensesPerState = licenses
    .filter((l) => isCoverageActive(l.status))
    .reduce<Record<string, number>>((acc, l) => {
      if (l.state) acc[l.state] = (acc[l.state] || 0) + 1
      return acc
    }, {})

  // Sort agents by state ascending
  const sortedAgents = [...agents].sort((a, b) =>
    (a.state || '').localeCompare(b.state || '')
  )

  const activeOrders = orders.filter(o => o.status !== 'completed')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.state) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      const res = await fetch(`/api/clients/${clientId}/registered-agents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: form.state,
          agent_name: form.agent_name || null,
          agent_address: form.agent_address || null,
          is_ease_provided: form.is_ease_provided,
          annual_fee: form.annual_fee ? parseFloat(form.annual_fee) : null,
          renewal_date: form.renewal_date || null,
          // legacy fields expected by existing proxy
          provider: form.agent_name || '',
          notes: '',
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Request failed (${res.status})`)
      }
      setShowModal(false)
      setForm({ state: '', agent_name: '', agent_address: '', is_ease_provided: false, annual_fee: '', renewal_date: '' })
      fetchData()
    } catch (e: any) {
      setSubmitError(e.message || 'Failed to create registered agent')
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
            Registered Agents
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6C757D' }}>
            State registered agent coverage and renewal tracking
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
            onClick={() => setShowChoiceModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 6, border: 'none',
              background: '#035F9E', color: '#FFF', fontSize: 13, fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            Add Registered Agent
          </button>
        </div>
      </div>

      {/* Gap Detection Panel */}
      {!loading && gapStates.length > 0 && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 12,
          padding: '14px 16px', borderRadius: 8,
          background: '#FFF5F5', border: '1px solid #DC3545',
          marginBottom: 20,
        }}>
          <AlertTriangle size={18} style={{ color: '#DC3545', flexShrink: 0, marginTop: 1 }} />
          <div>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: '#721C24' }}>
              {gapStates.length} state{gapStates.length !== 1 ? 's' : ''} missing registered agents
            </p>
            <p style={{ margin: '4px 0 8px', fontSize: 13, color: '#721C24' }}>
              {gapStates.join(', ')}
            </p>
            <p style={{ margin: 0, fontSize: 12, color: '#6C757D' }}>
              These states have active licenses but no registered agent assigned. This may create compliance exposure.
            </p>
          </div>
        </div>
      )}

      {/* No gaps banner — only when coverage actually exists */}
      {!loading && !error && gapStates.length === 0 && licensedStates.length > 0 && agents.length > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '12px 16px', borderRadius: 8,
          background: '#D4EDDA', border: '1px solid #C3E6CB',
          marginBottom: 20,
        }}>
          <CheckCircle size={16} style={{ color: '#28A745', flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#155724' }}>
            All licensed states have registered agents assigned.
          </p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10 }}>
          <Loader2 size={20} style={{ color: '#035F9E', animation: 'spin 1s linear infinite' }} />
          <span style={{ fontSize: 13, color: '#6C757D' }}>Loading registered agents...</span>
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

      {/* Table — show gap rows + registered agent rows */}
      {!loading && !error && (sortedAgents.length > 0 || gapStates.length > 0) && (
        <div style={{
          border: '1px solid #DEE2E6', borderRadius: 8, overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8F9FA', borderBottom: '1px solid #DEE2E6' }}>
                {['Jurisdiction', 'Reg #', 'Effective Date', 'Status', 'Next Annual Report', 'Assignee', 'Elite RA', 'Annual Fee', 'Renewal Date', 'Renewal Status'].map((col) => (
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
              {/* Registered agent rows */}
              {sortedAgents.map((agent, i) => {
                const isElite = agent.is_elite_ra ?? agent.is_ease_provided ?? false
                const annualDue = agent.next_annual_report_due
                const annualDays = annualDue ? Math.ceil((new Date(annualDue).getTime() - Date.now()) / 86400000) : null

                return (
                  <tr
                    key={agent.id || i}
                    onClick={() => setSelectedAgent(agent)}
                    style={{
                      borderBottom: '1px solid #F1F3F5',
                      background: i % 2 === 0 ? '#FFF' : '#FAFAFA',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F0F7FF' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = i % 2 === 0 ? '#FFF' : '#FAFAFA' }}
                  >
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                        background: '#E9ECEF', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px',
                      }}>
                        {agent.state || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12 }}>
                      {agent.registration_number || agent.sos_entity_id || '—'}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>
                      {formatDate(agent.effective_date || agent.registration_date)}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <AgentStatusBadge agent={agent} />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontSize: 12, color: annualDays !== null && annualDays <= 60 ? '#D97706' : '#6C757D' }}>
                        {formatDate(annualDue)}
                      </div>
                      {annualDays !== null && annualDays <= 60 && annualDays >= 0 && (
                        <div style={{ fontSize: 11, color: '#D97706' }}>{annualDays}d left</div>
                      )}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12 }}>
                      {agent.assignee_name || '—'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <EASEBadge provided={isElite} />
                    </td>
                    <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12, fontWeight: 500 }}>
                      {formatCurrency(agent.annual_fee)}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>
                      {formatDate(agent.renewal_date)}
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: 12 }}>
                      {(() => {
                        const renewDays = agent.renewal_date
                          ? Math.ceil((new Date(agent.renewal_date).getTime() - Date.now()) / 86400000)
                          : null
                        const label = renewDays === null
                          ? (agent.renewal_status || '—')
                          : renewDays < 0 ? 'Lapsed' : renewDays <= 14 ? 'At Risk' : renewDays <= 30 ? 'Pending Renewal' : 'Active'
                        const bg = renewDays === null
                          ? '#F8F9FA'
                          : renewDays < 0 ? '#F8D7DA' : renewDays <= 14 ? '#F8D7DA' : renewDays <= 30 ? '#FFF3CD' : '#D4EDDA'
                        const clr = renewDays === null
                          ? '#6C757D'
                          : renewDays < 0 ? '#721C24' : renewDays <= 14 ? '#721C24' : renewDays <= 30 ? '#856404' : '#155724'
                        return label !== '—' ? (
                          <span style={{
                            display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                            background: bg, color: clr,
                          }}>{label}</span>
                        ) : '—'
                      })()}
                    </td>
                  </tr>
                )
              })}

              {/* Gap rows — states with no agent */}
              {gapStates.map((state, i) => {
                const rowIdx = sortedAgents.length + i
                return (
                  <tr
                    key={`gap-${state}`}
                    style={{
                      borderBottom: i < gapStates.length - 1 ? '1px solid #F1F3F5' : 'none',
                      background: rowIdx % 2 === 0 ? '#FFF' : '#FAFAFA',
                    }}
                  >
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                        background: '#FDEEEE', fontSize: 12, fontWeight: 600,
                        letterSpacing: '0.5px', color: '#DC3545',
                      }}>
                        {state}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#ADB5BD', fontStyle: 'italic' }} colSpan={8}>
                      No registered agent assigned — {licensesPerState[state] || 0} active license{(licensesPerState[state] || 0) !== 1 ? 's' : ''}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                        background: '#F8D7DA', color: '#721C24',
                        border: '1px solid #F5C6CB',
                      }}>
                        <XCircle size={11} />
                        Missing
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Empty State — no agents on record */}
      {!loading && !error && sortedAgents.length === 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '56px 24px', border: '2px dashed #DEE2E6', borderRadius: 8,
          textAlign: 'center',
        }}>
          <Shield size={40} style={{ color: '#ADB5BD', marginBottom: 16 }} />
          <p style={{ margin: 0, fontWeight: 600, fontSize: 15, color: '#495057' }}>
            {licensedStates.length === 0
              ? 'No licensed states yet'
              : 'No registered agents recorded yet'}
          </p>
          <p style={{ margin: '8px 0 20px', fontSize: 13, color: '#6C757D', maxWidth: 420, lineHeight: 1.5 }}>
            {licensedStates.length === 0 ? (
              'Add licenses on the License List tab. Each licensed state needs a registered agent.'
            ) : (
              <>
                This client is licensed in {licensedStates.length} state{licensedStates.length !== 1 ? 's' : ''}
                {' '}({licensedStates.slice(0, 5).join(', ')}{licensedStates.length > 5 ? ', …' : ''}).
                Every licensed state needs a registered agent on record.
              </>
            )}
          </p>
          {licensedStates.length > 0 && (
            <button
              onClick={() => setShowChoiceModal(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 18px', borderRadius: 6, border: 'none',
                background: '#035F9E', color: '#FFF', fontSize: 13, fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Plus size={14} />
              Add Registered Agent
            </button>
          )}
        </div>
      )}

      {/* Active & Pending Orders */}
      {!loading && (
        <div style={{ marginTop: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1B3A5C' }}>
                Active & Pending Orders
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6C757D' }}>
                Filing service orders for this client
              </p>
            </div>
          </div>

          {ordersLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 }}>
              <Loader2 size={16} style={{ color: '#035F9E', animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: 13, color: '#6C757D' }}>Loading orders...</span>
            </div>
          ) : activeOrders.length === 0 ? (
            <div style={{
              padding: '24px 16px', border: '1px dashed #DEE2E6', borderRadius: 8,
              textAlign: 'center',
            }}>
              <FileCheck size={28} style={{ color: '#ADB5BD', margin: '0 auto 8px' }} />
              <p style={{ margin: 0, fontSize: 13, color: '#6C757D' }}>No active orders</p>
            </div>
          ) : (
            <div style={{ border: '1px solid #DEE2E6', borderRadius: 8, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#F8F9FA', borderBottom: '1px solid #DEE2E6' }}>
                    {['Filing Type', 'Jurisdiction', 'Status', 'Speed Tier', 'Total Cost', 'Due Date', 'Created'].map(col => (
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
                  {activeOrders.map((order, i) => {
                    const badge = ORDER_STATUS_BADGES[order.status] || { label: order.status, bg: '#F8F9FA', color: '#6C757D' }
                    return (
                      <tr
                        key={order.id}
                        onClick={() => router.push(`/elite-registered-agent?tab=queue&order=${order.id}`)}
                        style={{
                          borderBottom: i < activeOrders.length - 1 ? '1px solid #F1F3F5' : 'none',
                          background: i % 2 === 0 ? '#FFF' : '#FAFAFA',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F0F7FF' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = i % 2 === 0 ? '#FFF' : '#FAFAFA' }}
                      >
                        <td style={{ padding: '10px 14px', fontWeight: 500 }}>
                          {FILING_TYPE_LABELS[order.filing_type] || order.filing_type}
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{
                            display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                            background: '#E9ECEF', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px',
                          }}>
                            {order.jurisdiction_code}
                          </span>
                          {order.jurisdiction_name && (
                            <span style={{ marginLeft: 6, fontSize: 12, color: '#6C757D' }}>
                              {order.jurisdiction_name}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                            background: badge.bg, color: badge.color,
                          }}>
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12, textTransform: 'capitalize' }}>
                          {order.speed_tier || 'standard'}
                        </td>
                        <td style={{ padding: '10px 14px', fontWeight: 500 }}>
                          {order.total_amount != null
                            ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(order.total_amount))
                            : '—'}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>
                          {order.due_date ? formatDate(order.due_date) : '—'}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>
                          {formatDate(order.created_at)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Detail Drawer */}
      {selectedAgent && (
        <div style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, width: 480,
          background: '#fff', boxShadow: '-4px 0 20px rgba(0,0,0,0.08)', zIndex: 50,
          display: 'flex', flexDirection: 'column', borderLeft: '1px solid #E5E7EB',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '16px 20px', borderBottom: '1px solid #E5E7EB',
          }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#1B3A5C' }}>
                {selectedAgent.state} — Registered Agent
              </div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                {selectedAgent.agent_name || selectedAgent.provider || 'No agent name'}
              </div>
            </div>
            <button onClick={() => setSelectedAgent(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
              <X size={18} style={{ color: '#6B7280' }} />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
            {/* Agent Details */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Registration Details
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { label: 'Status', value: selectedAgent.status || selectedAgent.entity_status || '—' },
                  { label: 'Registration #', value: selectedAgent.registration_number || selectedAgent.sos_entity_id || '—' },
                  { label: 'Effective Date', value: formatDate(selectedAgent.effective_date || selectedAgent.registration_date) },
                  { label: 'Entity Type', value: selectedAgent.entity_type || '—' },
                  { label: 'Domestic/Foreign', value: selectedAgent.domestic_or_foreign || '—' },
                  { label: 'Formation Date', value: formatDate(selectedAgent.formation_date) },
                  { label: 'Elite RA', value: (selectedAgent.is_elite_ra ?? selectedAgent.is_ease_provided) ? 'Yes' : 'No' },
                  { label: 'Annual Fee', value: formatCurrency(selectedAgent.annual_fee) },
                ].map(f => (
                  <div key={f.label} style={{ padding: '8px 10px', background: '#F9FAFB', borderRadius: 6 }}>
                    <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 2 }}>{f.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{f.value}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Renewal & Annual Report */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Renewal & Annual Report
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { label: 'Renewal Date', value: formatDate(selectedAgent.renewal_date) },
                  { label: 'Renewal Status', value: selectedAgent.renewal_status || '—' },
                  { label: 'Next Annual Report Due', value: formatDate(selectedAgent.next_annual_report_due) },
                  { label: 'Assignee', value: selectedAgent.assignee_name || '—' },
                ].map(f => (
                  <div key={f.label} style={{ padding: '8px 10px', background: '#F9FAFB', borderRadius: 6 }}>
                    <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 2 }}>{f.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{f.value}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Contact & Filing Info */}
            {(selectedAgent.agent_address || selectedAgent.agent_phone || selectedAgent.agent_email || selectedAgent.filing_office || selectedAgent.sos_website) && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Agent & Filing Info
                </div>
                <div style={{ padding: '10px 12px', background: '#F9FAFB', borderRadius: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {selectedAgent.agent_address && <div style={{ fontSize: 12, color: '#374151' }}>{selectedAgent.agent_address}</div>}
                  {selectedAgent.agent_phone && <div style={{ fontSize: 12, color: '#6B7280' }}>{selectedAgent.agent_phone}</div>}
                  {selectedAgent.agent_email && <div style={{ fontSize: 12, color: '#2563EB' }}>{selectedAgent.agent_email}</div>}
                  {selectedAgent.filing_office && <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Filing Office: {selectedAgent.filing_office}</div>}
                  {selectedAgent.sos_website && <div style={{ fontSize: 12, color: '#2563EB', marginTop: 2 }}>SoS: {selectedAgent.sos_website}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Registered Agent Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 16,
        }}>
          <div style={{
            background: '#FFF', borderRadius: 12, width: '100%', maxWidth: 500,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            {/* Modal header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '18px 24px', borderBottom: '1px solid #DEE2E6',
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1B3A5C' }}>
                  Track Current Registered Agent
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6C757D' }}>
                  Record an existing RA (EASE or third party). No billing created.
                </p>
              </div>
              <button
                onClick={() => { setShowModal(false); setSubmitError(null) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#6C757D' }}
              >
                <X size={18} />
              </button>
            </div>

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
                    Agent Name
                  </label>
                  <input
                    type="text"
                    value={form.agent_name}
                    onChange={(e) => setForm({ ...form, agent_name: e.target.value })}
                    placeholder="e.g. CT Corporation System"
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 6,
                      border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                    Agent Address
                  </label>
                  <input
                    type="text"
                    value={form.agent_address}
                    onChange={(e) => setForm({ ...form, agent_address: e.target.value })}
                    placeholder="Street, City, State ZIP"
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 6,
                      border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                    }}
                  />
                </div>

                {/* EASE Provided toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#495057' }}>EASE Provided</p>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6C757D' }}>
                      EASE manages this registered agent on behalf of the client
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, is_ease_provided: !form.is_ease_provided })}
                    style={{
                      width: 44, height: 24, borderRadius: 12, border: 'none',
                      background: form.is_ease_provided ? '#035F9E' : '#CED4DA',
                      cursor: 'pointer', position: 'relative', flexShrink: 0,
                      transition: 'background 0.2s',
                    }}
                  >
                    <span style={{
                      position: 'absolute', top: 3,
                      left: form.is_ease_provided ? 22 : 3,
                      width: 18, height: 18, borderRadius: '50%',
                      background: '#FFF', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      transition: 'left 0.2s',
                    }} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                      Annual Fee ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.annual_fee}
                      onChange={(e) => setForm({ ...form, annual_fee: e.target.value })}
                      placeholder="0.00"
                      style={{
                        width: '100%', padding: '8px 12px', borderRadius: 6,
                        border: '1px solid #CED4DA', fontSize: 13, boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#495057' }}>
                      Renewal Date
                    </label>
                    <input
                      type="date"
                      value={form.renewal_date}
                      onChange={(e) => setForm({ ...form, renewal_date: e.target.value })}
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
                  {submitting ? 'Saving...' : 'Add Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Step-1 choice modal: track existing vs order Elite RA service */}
      <AddRAChoiceModal
        open={showChoiceModal}
        onClose={() => setShowChoiceModal(false)}
        onTrackCurrent={() => {
          setShowChoiceModal(false)
          setShowModal(true)
        }}
        onOrderService={() => {
          setShowChoiceModal(false)
          setShowWizard(true)
        }}
      />

      {/* NewServiceOrderWizard: client preselected via initialClientId */}
      <NewServiceOrderWizard
        open={showWizard}
        onClose={() => setShowWizard(false)}
        onCreated={() => {
          setShowWizard(false)
          fetchData()
          fetchOrders()
        }}
        initialClientId={clientId}
      />

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
