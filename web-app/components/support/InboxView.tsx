'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Loader2, Mail, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api-client'
import TicketDetailPanel from '@/components/tickets/TicketDetailPanel'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { INBOX_COLORS } from './InboxSidebar'
import type { InboxStats } from './InboxSidebar'

// ── Types ────────────────────────────────────────────────────────────────────

interface Props {
  selectedInbox: string
  inboxStats: InboxStats[] | null
  totals: { total: number; open: number; unassigned: number; high_priority: number; sla_breached: number } | null
  onRead?: () => void
}

type StatusFilter = 'all' | 'open' | 'in_progress' | 'waiting_on_client' | 'closed'

const STATUS_PILLS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'waiting_on_client', label: 'Waiting' },
  { key: 'closed', label: 'Closed' },
]

const PRIORITY_OPTIONS = [
  { value: '', label: 'All Priorities' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function inboxKeyFromAddress(addr: string | null | undefined): string {
  if (!addr) return 'unknown'
  return (addr.split('@')[0] ?? '').toLowerCase()
}

function inboxLabel(key: string, inboxStats: InboxStats[] | null): string {
  const found = (inboxStats ?? []).find((s) => s.inbox_key === key)
  return found?.label ?? key
}

function inboxEmail(key: string, inboxStats: InboxStats[] | null): string {
  const found = (inboxStats ?? []).find((s) => s.inbox_key === key)
  return found?.from_addr ?? ''
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

function statusColor(status: string): { bg: string; text: string } {
  switch (status) {
    case 'open': return { bg: '#DCFCE7', text: '#16A34A' }
    case 'in_progress': return { bg: '#DBEAFE', text: '#035F9E' }
    case 'waiting_on_client': return { bg: '#FEF9C3', text: '#A16207' }
    case 'closed': return { bg: '#F3F4F6', text: '#6B7280' }
    case 'submitted': return { bg: '#E0E7FF', text: '#4F46E5' }
    default: return { bg: '#F3F4F6', text: '#6B7280' }
  }
}

function priorityColor(priority: string): string {
  switch (priority) {
    case 'critical': return '#DC3545'
    case 'high': return '#EA580C'
    case 'medium': return '#035F9E'
    case 'low': return '#6B7280'
    default: return '#6B7280'
  }
}

function statusLabel(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

// ── Component ────────────────────────────────────────────────────────────────

export default function InboxView({ selectedInbox, inboxStats, totals, onRead }: Props) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // ── Fetch tickets ────────────────────────────────────────────────────────

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = { per_page: '50', page: String(page) }

      // Inbox filter
      if (selectedInbox === 'unassigned') {
        params.unassigned = 'true'
      } else if (selectedInbox === 'high_priority') {
        params.high_priority_only = 'true'
      } else if (selectedInbox === 'sla_breached') {
        params.sla_breached_only = 'true'
      } else if (selectedInbox !== 'all') {
        params.inbox_key = selectedInbox
      }

      // Status filter
      if (statusFilter !== 'all') {
        params.status = statusFilter
      }

      // Priority filter
      if (priorityFilter) {
        params.priority = priorityFilter
      }

      // Search
      if (searchQuery.trim()) {
        params.search = searchQuery.trim()
      }

      const data = await api.get<any>('/tickets', params)
      const items = Array.isArray(data) ? data : (data?.items ?? [])
      setTickets(items)
      setTotalCount(data?.total ?? items.length)
    } catch (err) {
      console.error('Failed to fetch tickets:', err)
      setTickets([])
    } finally {
      setLoading(false)
    }
  }, [selectedInbox, statusFilter, priorityFilter, searchQuery, page])

  useEffect(() => {
    setSelectedTicketId(null)
    setPage(1)
    setStatusFilter('all')
    setPriorityFilter('')
    setSearchQuery('')
  }, [selectedInbox])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  // ── Header info ──────────────────────────────────────────────────────────

  let headerTitle = 'All Inboxes'
  let headerEmail = ''
  let headerCount = totals?.total ?? 0

  if (selectedInbox === 'unassigned') {
    headerTitle = 'Unassigned'
    headerCount = totals?.unassigned ?? 0
  } else if (selectedInbox === 'high_priority') {
    headerTitle = 'High Priority'
    headerCount = totals?.high_priority ?? 0
  } else if (selectedInbox === 'sla_breached') {
    headerTitle = 'SLA Breached'
    headerCount = totals?.sla_breached ?? 0
  } else if (selectedInbox !== 'all') {
    headerTitle = inboxLabel(selectedInbox, inboxStats ?? null)
    headerEmail = inboxEmail(selectedInbox, inboxStats ?? null)
    const found = (inboxStats ?? []).find((s) => s.inbox_key === selectedInbox)
    headerCount = found?.total ?? 0
  }

  // ── Render ───────────────────────────────────────────────────────────────

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', fontFamily: 'Plus Jakarta Sans, sans-serif', overflow: 'hidden' }}>
      {/* Header bar */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid #E5E7EB', background: '#FFFFFF' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#111827' }}>{headerTitle}</h2>
          {headerEmail && (
            <span style={{ fontSize: 12, color: '#6B7280' }}>{headerEmail}</span>
          )}
          <span
            style={{
              height: 20,
              padding: '0 8px',
              borderRadius: 10,
              background: '#F3F4F6',
              color: '#6B7280',
              fontSize: 12,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            {headerCount} tickets
          </span>
        </div>
      </div>

      {/* Filter row */}
      <div style={{ padding: '10px 20px', borderBottom: '1px solid #E5E7EB', background: '#FAFAFA', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        {/* Status pills */}
        <div style={{ display: 'flex', gap: 4 }}>
          {STATUS_PILLS.map((pill) => (
            <button
              key={pill.key}
              onClick={() => { setStatusFilter(pill.key); setPage(1) }}
              style={{
                padding: '4px 12px',
                borderRadius: 6,
                border: '1px solid',
                borderColor: statusFilter === pill.key ? '#035F9E' : '#D1D5DB',
                background: statusFilter === pill.key ? '#035F9E' : '#FFFFFF',
                color: statusFilter === pill.key ? '#FFFFFF' : '#374151',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'Plus Jakarta Sans, sans-serif',
                transition: 'all 0.15s',
              }}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Priority filter */}
        <select
          value={priorityFilter}
          onChange={(e) => { setPriorityFilter(e.target.value); setPage(1) }}
          style={{
            padding: '4px 8px',
            borderRadius: 6,
            border: '1px solid #D1D5DB',
            background: '#FFFFFF',
            color: '#374151',
            fontSize: 12,
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            cursor: 'pointer',
          }}
        >
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
          <Search size={14} color="#9CA3AF" style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search tickets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '5px 8px 5px 28px',
              borderRadius: 6,
              border: '1px solid #D1D5DB',
              background: '#FFFFFF',
              color: '#374151',
              fontSize: 12,
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Content: ticket list + detail */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Ticket list */}
        <div
          style={{
            width: selectedTicketId ? 380 : '100%',
            minWidth: selectedTicketId ? 380 : undefined,
            borderRight: selectedTicketId ? '1px solid #E5E7EB' : 'none',
            overflowY: 'auto',
            background: '#FFFFFF',
          }}
        >
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 40 }}>
              <Loader2 size={20} color="#035F9E" style={{ animation: 'spin 1s linear infinite' }} />
            </div>
          ) : tickets.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 60, color: '#9CA3AF' }}>
              <Mail size={40} color="#D1D5DB" />
              <p style={{ margin: '12px 0 0', fontSize: 14, fontWeight: 500 }}>No tickets found</p>
              <p style={{ margin: '4px 0 0', fontSize: 12 }}>Try changing your filters</p>
            </div>
          ) : (
            tickets.map((ticket) => {
              const isSelected = ticket.id === selectedTicketId
              const sc = statusColor(ticket.status?.toLowerCase?.() ?? 'open')
              const inboxKey = inboxKeyFromAddress(ticket.inbox_address)
              const ic = INBOX_COLORS[inboxKey] || '#6B7280'

              const unread = !!(ticket as any).is_unread
              const senderDisplay =
                ticket.sender_name?.trim()
                  || ticket.sender_email?.trim()
                  || ticket.client?.name
                  || 'Unknown sender'
              const subjectText = ticket.subject || 'No subject'
              const previewText = (ticket.description || '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 140)

              return (
                <div
                  key={ticket.id}
                  onClick={() => {
                    setSelectedTicketId(ticket.id)
                    // Optimistically flip the local row to "read" so the UI
                    // doesn't flash; backend will reconcile on next list fetch.
                    if (unread) {
                      setTickets(prev => prev.map(t =>
                        t.id === ticket.id ? { ...t, is_unread: false } : t
                      ))
                      fetch(`/api/tickets/${ticket.id}/mark-read`, { method: 'POST' })
                        .then(() => { onRead?.() })
                        .catch(() => {})
                    }
                  }}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #E5E7EB',
                    cursor: 'pointer',
                    // Read rows sink visually — darker grey, muted border.
                    // Unread rows stand out — white card with a blue accent
                    // bar on the left, like Outlook/Gmail.
                    background: isSelected
                      ? '#EFF6FF'
                      : (unread ? '#FFFFFF' : '#F3F4F6'),
                    borderLeft: isSelected
                      ? '4px solid #035F9E'
                      : unread
                        ? '4px solid #3B82F6'
                        : '4px solid transparent',
                    boxShadow: unread && !isSelected
                      ? 'inset 0 -1px 0 rgba(0,0,0,0.02)'
                      : 'none',
                    transition: 'background 0.1s',
                  }}
                >
                  {/* Row 1: unread dot + sender + time */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: unread ? '#035F9E' : 'transparent',
                        flexShrink: 0,
                      }}
                      aria-label={unread ? 'Unread' : 'Read'}
                    />
                    <span
                      style={{
                        flex: 1,
                        fontSize: 13,
                        fontWeight: unread ? 700 : 500,
                        color: unread ? '#111827' : '#6B7280',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {senderDisplay}
                    </span>
                    <span style={{ fontSize: 11, color: '#9CA3AF', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      {timeAgo(ticket.created_at)}
                    </span>
                  </div>

                  {/* Row 2: subject */}
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: unread ? 600 : 400,
                      color: unread ? '#111827' : '#6B7280',
                      marginLeft: 16,
                      marginBottom: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {subjectText}
                  </div>

                  {/* Row 3: preview */}
                  {previewText && (
                    <div
                      style={{
                        fontSize: 12,
                        color: unread ? '#6B7280' : '#9CA3AF',
                        marginLeft: 16,
                        marginBottom: 4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {previewText}
                    </div>
                  )}

                  {/* Row 4: status + inbox + priority + SLA chips */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 16, fontSize: 11, color: '#6B7280' }}>
                    <span
                      style={{
                        padding: '1px 6px',
                        borderRadius: 4,
                        background: sc.bg,
                        color: sc.text,
                        fontSize: 10,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {statusLabel(ticket.status?.toLowerCase?.() ?? 'open')}
                    </span>
                    {selectedInbox === 'all' && ticket.inbox_address && (
                      <span
                        style={{
                          padding: '1px 6px',
                          borderRadius: 4,
                          background: `${ic}18`,
                          color: ic,
                          fontSize: 10,
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {inboxLabel(inboxKey, inboxStats)}
                      </span>
                    )}
                    {((ticket.priority as string) === 'high' || (ticket.priority as string) === 'critical' ||
                      ticket.priority === 'HIGH' || ticket.priority === 'URGENT') && (
                      <span
                        style={{
                          padding: '1px 6px',
                          borderRadius: 4,
                          background: '#FEE2E2',
                          color: '#DC3545',
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                      >
                        {(ticket.priority ?? '').toUpperCase()}
                      </span>
                    )}
                    {ticket.sla_due_at && new Date(ticket.sla_due_at) < new Date() &&
                      (ticket.status as string) !== 'closed' && (ticket.status as string) !== 'resolved' &&
                      ticket.status !== 'CLOSED' && ticket.status !== 'RESOLVED' && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: '#D97706',
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                        title="SLA breached"
                      />
                    )}
                    <span style={{ flex: 1 }} />
                    {selectedInbox === 'unassigned' && !ticket.client_id && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedTicketId(ticket.id)
                        }}
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          border: '1px solid #035F9E',
                          background: '#FFFFFF',
                          color: '#035F9E',
                          fontSize: 10,
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontFamily: 'Plus Jakarta Sans, sans-serif',
                        }}
                      >
                        Claim
                      </button>
                    )}
                    <ChevronRight size={14} color="#D1D5DB" style={{ flexShrink: 0 }} />
                  </div>
                </div>
              )
            })
          )}

          {/* Pagination */}
          {totalCount > 50 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 12 }}>
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '4px 12px',
                  borderRadius: 6,
                  border: '1px solid #D1D5DB',
                  background: '#FFFFFF',
                  color: page <= 1 ? '#D1D5DB' : '#374151',
                  fontSize: 12,
                  cursor: page <= 1 ? 'default' : 'pointer',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                }}
              >
                Previous
              </button>
              <span style={{ fontSize: 12, color: '#6B7280', display: 'flex', alignItems: 'center' }}>
                Page {page} of {Math.ceil(totalCount / 50)}
              </span>
              <button
                disabled={page * 50 >= totalCount}
                onClick={() => setPage((p) => p + 1)}
                style={{
                  padding: '4px 12px',
                  borderRadius: 6,
                  border: '1px solid #D1D5DB',
                  background: '#FFFFFF',
                  color: page * 50 >= totalCount ? '#D1D5DB' : '#374151',
                  fontSize: 12,
                  cursor: page * 50 >= totalCount ? 'default' : 'pointer',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                }}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selectedTicketId && (
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <TicketDetailPanel
              ticketId={selectedTicketId}
              clientId={selectedTicket?.client_id || ''}
              onUpdate={(updated: Ticket) => {
                setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
              }}
            />
          </div>
        )}
      </div>

      {/* Spin animation (inline styles can't do @keyframes, so add minimal style tag) */}
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
