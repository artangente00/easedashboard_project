'use client'

import type { Ticket, TicketStatus, TicketCategory } from '@/lib/tickets/domain/ticket.types'

interface SupportCenterStatsProps {
  tickets: Ticket[]
  onFilterClick: (filter: Partial<{ status: TicketStatus[]; category: TicketCategory[]; assigned_to: any[] }>) => void
}

export default function SupportCenterStats({ tickets, onFilterClick }: SupportCenterStatsProps) {
  const safeTickets = tickets ?? []
  const totalTickets = safeTickets.length

  const statusCounts = {
    NEW: safeTickets.filter(t => t.status === 'NEW').length,
    OPEN: safeTickets.filter(t => t.status === 'OPEN').length,
    PENDING_CLIENT: safeTickets.filter(t => t.status === 'PENDING_CLIENT').length,
    PENDING_INTERNAL: safeTickets.filter(t => t.status === 'PENDING_INTERNAL').length,
    ESCALATED: safeTickets.filter(t => t.status === 'ESCALATED').length,
    RESOLVED: safeTickets.filter(t => t.status === 'RESOLVED').length,
    CLOSED: safeTickets.filter(t => t.status === 'CLOSED').length,
  }

  const slaBreached = safeTickets.filter(t => t.sla?.is_breached).length
  const unassigned = safeTickets.filter(t => !t.owner_user_id).length

  const stats = [
    { label: 'Total Tickets', value: totalTickets, onClick: () => onFilterClick({}) },
    { label: 'New', value: statusCounts.NEW, onClick: () => onFilterClick({ status: ['NEW' as TicketStatus] }) },
    { label: 'Open', value: statusCounts.OPEN, onClick: () => onFilterClick({ status: ['OPEN' as TicketStatus] }) },
    { label: 'Pending', value: statusCounts.PENDING_CLIENT + statusCounts.PENDING_INTERNAL, onClick: () => onFilterClick({ status: ['PENDING_CLIENT' as TicketStatus, 'PENDING_INTERNAL' as TicketStatus] }) },
    { label: 'Escalated', value: statusCounts.ESCALATED, onClick: () => onFilterClick({ status: ['ESCALATED' as TicketStatus] }) },
    { label: 'Unassigned', value: unassigned, onClick: () => onFilterClick({ assigned_to: [null] }) },
    { label: 'SLA Breached', value: slaBreached, onClick: () => {} },
  ]

  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {stats.map((s) => (
        <div
          key={s.label}
          onClick={s.onClick}
          style={{
            flex: 1,
            background: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: 8,
            padding: '10px 14px',
            cursor: 'pointer',
            minWidth: 0,
          }}
        >
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: '#6B7280',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {s.label}
          </div>
          <div style={{
            fontSize: 22,
            fontWeight: 700,
            color: '#1B3A5C',
            marginTop: 2,
            lineHeight: 1,
          }}>
            {s.value}
          </div>
        </div>
      ))}
    </div>
  )
}
