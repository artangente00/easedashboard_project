'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, Filter, ArrowUpDown,
  ChevronDown, ChevronRight, MoreVertical, UserCheck
} from 'lucide-react'

interface Lead {
  id: string
  created_at: string
  updated_at: string
  status: string
  priority: string
  lead_owner_id: string
  lead_owner_name: string | null
  first_name: string
  last_name: string
  full_name: string
  email: string
  cell_phone: string | null
  business_phone: string | null
  company_name: string
  company_website: string | null
  company_nmls_id: string | null
  relationship_type: string
  lead_source: string
  lead_source_detail: string | null
  interested_in: string[]
  priority_tags: string[]
  lead_score: number
  company_size_lo_count: number | null
  states_licensed: string[]
  annual_loan_volume_range: string | null
  next_follow_up_at: string | null
  last_activity_at: string | null
  converted_client_id: string | null
  converted_at: string | null
  proposed_mrr: number | null
}

interface LeadsResponse {
  leads: Lead[]
  pagination: {
    page: number
    per_page: number
    total: number
    total_pages: number
  }
  stats: {
    total: number
    active: number
    follow_ups_due_today: number
    proposals_sent: number
  }
}

const STATUS_ORDER = [
  'LEAD_RECEIVED',
  'CONTACTED',
  'IN_PROGRESS',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'COLD',
  'CONVERTED',
  'NOT_INTERESTED',
]

const STATUS_LABELS: Record<string, string> = {
  LEAD_RECEIVED: 'Lead Received',
  CONTACTED: 'Contacted',
  IN_PROGRESS: 'In Progress',
  PROPOSAL_SENT: 'Proposal Sent',
  NEGOTIATION: 'Negotiation',
  COLD: 'Cold',
  CONVERTED: 'Converted',
  NOT_INTERESTED: 'Not Interested',
}

const PRIORITY_BADGE_STYLES: Record<string, React.CSSProperties> = {
  LOW:    { color: '#9CA3AF', fontWeight: 500 },
  MEDIUM: { color: '#4B5563', fontWeight: 500 },
  HIGH:   { color: '#F97316', fontWeight: 600 },
  HOT:    { color: '#DC3545', fontWeight: 600 },
}

const toTitleCase = (str: string): string =>
  str.replace(/_/g, ' ').toLowerCase().split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return 'Never'
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB',
  borderRadius: 6, background: '#fff', color: '#111827', fontSize: 14,
  outline: 'none', boxSizing: 'border-box',
}

const btnOutlineStyle: React.CSSProperties = {
  padding: '8px 14px', border: '1px solid #D1D5DB', borderRadius: 6,
  background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 13,
  display: 'flex', alignItems: 'center', gap: 6,
}

export default function LeadsList({ initialFilters }: { initialFilters?: { status?: string; dateRange?: string; followUpDueToday?: boolean } | null }) {
  const router = useRouter()
  const [data, setData] = useState<LeadsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(STATUS_ORDER))
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkAction, setBulkAction] = useState<'status' | 'priority' | 'archive' | null>(null)
  const [bulkValue, setBulkValue] = useState('')
  const [bulkUpdating, setBulkUpdating] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetchLeads()
  }, [initialFilters])

  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams()
      params.set('per_page', '50')
      if (search) params.set('search', search)

      if (initialFilters) {
        if (initialFilters.status === 'active') {
          params.set('status', STATUS_ORDER.filter(s => !['CONVERTED', 'NOT_INTERESTED'].includes(s)).join(','))
        } else if (initialFilters.status === 'CONVERTED') {
          params.set('status', 'CONVERTED')
          if (initialFilters.dateRange && initialFilters.dateRange !== 'all') {
            params.set('convertedDateRange', initialFilters.dateRange)
          }
        } else if (initialFilters.followUpDueToday) {
          params.set('follow_up_due_today', 'true')
        }
      }

      const response = await fetch(`/api/leads?${params.toString()}`)
      if (response.ok) {
        const result = await response.json()
        setData(result)
      }
    } catch (error) {
      console.error('Error fetching leads:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleGroup = (status: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      if (next.has(status)) next.delete(status)
      else next.add(status)
      return next
    })
  }

  const groupedLeads = data?.leads.reduce((acc, lead) => {
    if (!acc[lead.status]) acc[lead.status] = []
    acc[lead.status]!.push(lead)
    return acc
  }, {} as Record<string, Lead[]>) || {}

  const allLeadIds = data?.leads.map(l => l.id) || []
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  const toggleSelectAll = () => {
    if (selectedIds.size === allLeadIds.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(allLeadIds))
  }

  const handleBulkAction = async () => {
    if (selectedIds.size === 0 || !bulkAction) return
    setBulkUpdating(true)
    try {
      const payload: any = { lead_ids: Array.from(selectedIds) }
      if (bulkAction === 'status') payload.status = bulkValue
      else if (bulkAction === 'priority') payload.priority = bulkValue
      else if (bulkAction === 'archive') payload.archived = true

      await fetch('/api/leads/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      setSelectedIds(new Set())
      setBulkAction(null)
      setBulkValue('')
      fetchLeads()
    } catch (error) {
      console.error('Bulk update failed:', error)
    } finally {
      setBulkUpdating(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 0' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 48, height: 48, border: '3px solid #E5E7EB',
            borderTopColor: '#035F9E', borderRadius: '50%',
            margin: '0 auto 16px', animation: 'spin 0.8s linear infinite',
          }} />
          <p style={{ color: '#6B7280', fontSize: 14 }}>Loading leads...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Toolbar */}
      <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', padding: 16, border: '1px solid #E5E7EB' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#9CA3AF' }} />
            <input
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') fetchLeads() }}
              style={{ ...inputStyle, paddingLeft: 36 }}
            />
          </div>
          <button style={btnOutlineStyle}>
            <Filter style={{ width: 14, height: 14 }} />
            Filter
          </button>
          <button style={btnOutlineStyle}>
            <ArrowUpDown style={{ width: 14, height: 14 }} />
            Sort
          </button>
        </div>
      </div>

      {/* Grouped Table */}
      <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', border: '1px solid #E5E7EB', overflow: 'hidden' }}>
        {STATUS_ORDER.map((status) => {
          const leads = groupedLeads[status] || []
          const isExpanded = expandedGroups.has(status)

          return (
            <div key={status} style={{ borderBottom: '1px solid #E5E7EB' }}>
              {/* Group Header */}
              <button
                onClick={() => toggleGroup(status)}
                style={{
                  width: '100%', padding: '14px 24px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: 'none', border: 'none', cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {isExpanded
                    ? <ChevronDown style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                    : <ChevronRight style={{ width: 16, height: 16, color: '#9CA3AF' }} />
                  }
                  <span style={{ fontWeight: 600, color: '#374151', fontSize: 14 }}>{STATUS_LABELS[status]}</span>
                  <span style={{ padding: '2px 8px', background: '#F3F4F6', color: '#6B7280', borderRadius: 4, fontSize: 12 }}>
                    {leads.length}
                  </span>
                </div>
              </button>

              {/* Group Content */}
              {isExpanded && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse' }}>
                    <colgroup>
                      <col style={{ width: '36px' }} />
                      {Array(10).fill(null).map((_, i) => (
                        <col key={i} style={{ width: i === 9 ? '1%' : '10.5%' }} />
                      ))}
                    </colgroup>
                    <thead style={{ background: '#F9FAFB' }}>
                      <tr>
                        <th style={{ padding: '12px 8px 12px 16px', textAlign: 'left' }}>
                          <input
                            type="checkbox"
                            checked={allLeadIds.length > 0 && selectedIds.size === allLeadIds.length}
                            onChange={toggleSelectAll}
                            onClick={e => e.stopPropagation()}
                            style={{ accentColor: '#035F9E', cursor: 'pointer' }}
                          />
                        </th>
                        {['Lead', 'Company', 'Interested In', 'Owner', 'Priority', 'Score', 'Next Follow-Up', 'Last Activity', 'Created', ''].map((h, i) => (
                          <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {leads.length === 0 ? (
                        <tr>
                          <td colSpan={11} style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
                            No leads in this status
                          </td>
                        </tr>
                      ) : leads.map(lead => (
                        <tr
                          key={lead.id}
                          onClick={() => router.push(`/leads/${lead.id}`)}
                          style={{ cursor: 'pointer', borderTop: '1px solid #F3F4F6', background: selectedIds.has(lead.id) ? '#EFF6FF' : '' }}
                          onMouseEnter={e => { if (!selectedIds.has(lead.id)) e.currentTarget.style.background = '#F9FAFB' }}
                          onMouseLeave={e => { if (!selectedIds.has(lead.id)) e.currentTarget.style.background = '' }}
                        >
                          <td style={{ padding: '12px 8px 12px 16px', textAlign: 'left' }}>
                            <input
                              type="checkbox"
                              checked={selectedIds.has(lead.id)}
                              onChange={() => toggleSelect(lead.id)}
                              onClick={e => e.stopPropagation()}
                              style={{ accentColor: '#035F9E', cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <div style={{ fontWeight: 500, fontSize: 12, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.full_name}</div>
                            <div style={{ fontSize: 11, color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.email}</div>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <div style={{ fontSize: 12, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.company_name}</div>
                            {lead.company_nmls_id && <div style={{ fontSize: 11, color: '#6B7280' }}>NMLS: {lead.company_nmls_id}</div>}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                              {lead.interested_in.slice(0, 1).map((tag, idx) => (
                                <span key={idx} style={{ padding: '2px 6px', background: '#DBEAFE', color: '#1D4ED8', borderRadius: 4, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                                  {toTitleCase(tag)}
                                </span>
                              ))}
                              {lead.interested_in.length > 1 && (
                                <span style={{ padding: '2px 6px', background: '#F3F4F6', color: '#6B7280', borderRadius: 4, fontSize: 11 }}>
                                  +{lead.interested_in.length - 1}
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <div style={{ width: 20, height: 20, background: '#E5E7EB', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <UserCheck style={{ width: 11, height: 11, color: '#6B7280' }} />
                              </div>
                              <span style={{ fontSize: 12, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {lead.lead_owner_name ? lead.lead_owner_name.split(' ')[0] : 'Unassigned'}
                              </span>
                            </div>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <span style={{
                              fontSize: 12, textTransform: 'uppercase' as const,
                              ...(PRIORITY_BADGE_STYLES[lead.priority] || PRIORITY_BADGE_STYLES.MEDIUM),
                            }}>
                              {lead.priority}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <span style={{ fontSize: 12, fontWeight: 500, color: '#111827' }}>{lead.lead_score}</span>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            {(() => {
                              const isOverdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date()
                              return (
                                <div style={{ fontSize: 12, color: isOverdue ? '#DC3545' : '#111827', fontWeight: isOverdue ? 600 : 400 }}>
                                  {lead.next_follow_up_at
                                    ? new Date(lead.next_follow_up_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                    : '—'}
                                  {isOverdue && <span style={{ fontSize: 10, marginLeft: 4 }}>Overdue</span>}
                                </div>
                              )
                            })()}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            {(() => {
                              const isStale = lead.last_activity_at && (new Date().getTime() - new Date(lead.last_activity_at).getTime()) > 30 * 86400000
                              return (
                                <div style={{ fontSize: 11, color: isStale ? '#F97316' : '#6B7280', fontWeight: isStale ? 500 : 400 }}>
                                  {formatRelativeTime(lead.last_activity_at)}
                                  {isStale && <span style={{ marginLeft: 4, fontSize: 10 }}>30d+</span>}
                                </div>
                              )
                            })()}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left' }}>
                            <div style={{ fontSize: 11, color: '#6B7280' }}>
                              {new Date(lead.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                          </td>
                          <td style={{ padding: '12px 8px', textAlign: 'left' }}>
                            <button
                              onClick={e => e.stopPropagation()}
                              style={{ padding: 4, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 4, opacity: 0.4 }}
                              onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                              onMouseLeave={e => (e.currentTarget.style.opacity = '0.4')}
                            >
                              <MoreVertical style={{ width: 14, height: 14, color: '#6B7280' }} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: '#1B3A5C', borderRadius: 8, padding: '12px 20px',
          display: 'flex', alignItems: 'center', gap: 16,
          boxShadow: '0 4px 20px rgba(0,0,0,0.25)', zIndex: 50, color: '#fff',
        }}>
          <span style={{ fontSize: 13, fontWeight: 500 }}>{selectedIds.size} selected</span>
          <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.3)' }} />

          {/* Change Status */}
          <select
            value={bulkAction === 'status' ? bulkValue : ''}
            onChange={e => { setBulkAction('status'); setBulkValue(e.target.value) }}
            style={{ padding: '5px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer' }}
          >
            <option value="" style={{ color: '#111' }}>Change Status...</option>
            {STATUS_ORDER.map(s => <option key={s} value={s} style={{ color: '#111' }}>{STATUS_LABELS[s]}</option>)}
          </select>

          {/* Change Priority */}
          <select
            value={bulkAction === 'priority' ? bulkValue : ''}
            onChange={e => { setBulkAction('priority'); setBulkValue(e.target.value) }}
            style={{ padding: '5px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', fontSize: 12, cursor: 'pointer' }}
          >
            <option value="" style={{ color: '#111' }}>Change Priority...</option>
            {['LOW', 'MEDIUM', 'HIGH', 'HOT'].map(p => <option key={p} value={p} style={{ color: '#111' }}>{p}</option>)}
          </select>

          {/* Archive */}
          <button
            onClick={() => { setBulkAction('archive'); setBulkValue('true') }}
            style={{
              padding: '5px 12px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.3)',
              background: bulkAction === 'archive' ? 'rgba(255,255,255,0.2)' : 'transparent',
              color: '#fff', fontSize: 12, cursor: 'pointer',
            }}
          >
            Archive
          </button>

          <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.3)' }} />

          {/* Apply */}
          <button
            onClick={handleBulkAction}
            disabled={!bulkAction || bulkUpdating}
            style={{
              padding: '6px 16px', borderRadius: 4, border: 'none',
              background: !bulkAction ? '#6B7280' : '#16A34A',
              color: '#fff', fontSize: 12, fontWeight: 600, cursor: !bulkAction ? 'not-allowed' : 'pointer',
            }}
          >
            {bulkUpdating ? 'Updating...' : 'Apply'}
          </button>

          {/* Cancel */}
          <button
            onClick={() => { setSelectedIds(new Set()); setBulkAction(null); setBulkValue('') }}
            style={{ padding: '6px 12px', borderRadius: 4, border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 12, cursor: 'pointer' }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
