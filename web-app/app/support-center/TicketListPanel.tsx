'use client'

import { useState, useMemo, useEffect } from 'react'
import { Search, ChevronDown, ChevronLeft, ChevronRight, Mail, FileText, AlertCircle, Clock, User } from 'lucide-react'
import type { Ticket, TicketStatus, TicketCategory, TicketPriority } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'
import Link from 'next/link'
import { formatRelativeTime } from '@/lib/utils'
import { TicketListSkeleton } from '@/components/ui/Skeleton'

function getRelatedObjectLink(ticket: Ticket): { label: string; href: string } | null {
  if (!ticket.related_type) return null

  const clientId = ticket.client_id

  if (ticket.related_type === 'project') {
    return {
      label: `Project: ${ticket.related_id?.substring(0, 8) || 'Unknown'}`,
      href: `/projects/${ticket.related_id}`
    }
  }

  if (ticket.related_type === 'task') {
    return {
      label: `Task: ${ticket.related_id?.substring(0, 8) || 'Unknown'}`,
      href: `/tasks/${ticket.related_id}`
    }
  }

  if (ticket.related_type === 'billing') {
    return {
      label: 'Billing',
      href: `/clients/${clientId}?tab=billing`
    }
  }

  if (ticket.related_type === 'general_compliance' || ticket.related_type === 'compliance') {
    return {
      label: 'General Compliance',
      href: `/clients/${clientId}?tab=compliance`
    }
  }

  // Service order
  const serviceName = getServiceName(ticket.related_type)
  if (ticket.related_type === 'company-licensing') {
    return {
      label: `Service: ${serviceName}`,
      href: `/clients/${clientId}?tab=licensing&orderId=${ticket.related_id || ''}`
    }
  }
  if (ticket.related_type === 'mlo-licensing') {
    return {
      label: `Service: ${serviceName}`,
      href: `/clients/${clientId}?tab=licensing&mloOrderId=${ticket.related_id || ''}`
    }
  }
  // Handle both AUTO_COMPANY_LICENSE_ORDER and COMPANY_LICENSE_ORDER
  if (ticket.related_type === 'AUTO_COMPANY_LICENSE_ORDER' || ticket.related_type === 'COMPANY_LICENSE_ORDER') {
    return {
      label: `License Order`,
      href: `/clients/${clientId}?tab=licensing&orderId=${ticket.related_id || ''}`
    }
  }

  return {
    label: `Service: ${serviceName}`,
    href: `/clients/${clientId}?tab=services&serviceId=${ticket.related_type}`
  }
}

interface TicketListPanelProps {
  tickets: Ticket[]
  selectedTicketId: string | null
  onSelectTicket: (ticketId: string) => void
  loading: boolean
  searchQuery?: string
  onSearchChange?: (query: string) => void
  filters?: {
    status?: TicketStatus[]
    category?: TicketCategory[]
    priority?: TicketPriority[]
  }
  onFilterChange?: (filters: any) => void
  onCollapseChange?: (collapsed: boolean) => void
}

export default function TicketListPanel({
  tickets,
  selectedTicketId,
  onSelectTicket,
  loading,
  searchQuery = '',
  onSearchChange,
  filters,
  onFilterChange,
  onCollapseChange
}: TicketListPanelProps) {
  const [showSavedViews, setShowSavedViews] = useState(false)
  const [localSearch, setLocalSearch] = useState(searchQuery)
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Notify parent when collapse state changes
  useEffect(() => {
    onCollapseChange?.(isCollapsed)
  }, [isCollapsed, onCollapseChange])

  // Saved views
  const savedViews = useMemo(() => [
    { id: 'my_tickets', label: 'My Tickets', filter: { assigned_to: ['me'] } },
    { id: 'unassigned', label: 'Unassigned', filter: { assigned_to: [null] } },
    { id: 'new', label: 'New', filter: { status: ['NEW'] } },
    { id: 'pending', label: 'Pending', filter: { status: ['PENDING_CLIENT', 'PENDING_INTERNAL'] } },
    { id: 'breached_sla', label: 'Breached SLA', filter: { sla_breached: true } },
    { id: 'all_open', label: 'All Open', filter: { status: ['NEW', 'OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL'] } }
  ], [])

  const handleSearchChange = (value: string) => {
    setLocalSearch(value)
    if (onSearchChange) {
      onSearchChange(value)
    }
  }

  const handleViewSelect = (view: typeof savedViews[0]) => {
    if (onFilterChange) {
      onFilterChange(view.filter)
    }
    setShowSavedViews(false)
  }

  // Filter tickets by search query
  const filteredTickets = useMemo(() => {
    if (!localSearch.trim()) return tickets ?? []

    const query = localSearch.toLowerCase()
    return (tickets ?? []).filter(ticket => 
      ticket.subject.toLowerCase().includes(query) ||
      ticket.description?.toLowerCase().includes(query) ||
      ticket.client?.name.toLowerCase().includes(query) ||
      ticket.id.toLowerCase().includes(query)
    )
  }, [tickets, localSearch])

  if (isCollapsed) {
    return (
      <div className="w-10 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col items-center py-4">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
          title="Expand ticket list"
          aria-label="Expand ticket list"
        >
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Tickets</h2>
            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title="Collapse ticket list"
              aria-label="Collapse ticket list"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
          <div className="relative mb-3">
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
          </div>
          <div className="relative">
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <TicketListSkeleton />
        </div>
      </div>
    )
  }

  if ((tickets ?? []).length === 0) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Tickets</h2>
            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title="Collapse ticket list"
              aria-label="Collapse ticket list"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          <p>No tickets found</p>
          <p className="text-sm mt-2">Create a new ticket to get started</p>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'OPEN':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'PENDING_CLIENT':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'PENDING_INTERNAL':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
      case 'ESCALATED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'RESOLVED':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
      case 'CLOSED':
        return 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'text-red-600 dark:text-red-400'
      case 'HIGH':
        return 'text-orange-600 dark:text-orange-400'
      case 'NORMAL':
        return 'text-blue-600 dark:text-blue-400'
      case 'LOW':
        return 'text-gray-600 dark:text-gray-400'
      default:
        return 'text-gray-600 dark:text-gray-400'
    }
  }

  const getQueueColor = (category: string) => {
    // Special category: BILLING
    if (category === 'BILLING') {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
    }
    // Licensing-related services
    if (category === 'company-licensing' || category === 'mlo-licensing') {
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    }
    // Default color for all other services
    return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
  }

  const getLastMessagePreview = (ticket: Ticket) => {
    if (ticket.messages && ticket.messages.length > 0) {
      const lastMessage = ticket.messages[ticket.messages.length - 1]!
      return lastMessage.body_text.substring(0, 100) + (lastMessage.body_text.length > 100 ? '...' : '')
    }
    return ticket.description?.substring(0, 100) || 'No messages yet'
  }

  const getLastActivityType = (ticket: Ticket) => {
    if (ticket.messages && ticket.messages.length > 0) {
      const lastMessage = ticket.messages[ticket.messages.length - 1]!
      if (lastMessage.direction === 'INBOUND') return 'email_in'
      if (lastMessage.direction === 'OUTBOUND') return 'email_out'
      if (lastMessage.direction === 'INTERNAL') return 'internal_note'
    }
    return 'system'
  }

  const hasUnreadClientReply = (ticket: Ticket): boolean => {
    if (!ticket.messages || ticket.messages.length === 0) return false
    const lastMessage = ticket.messages[ticket.messages.length - 1]!
    // Check if last message is INBOUND and created within last 24 hours
    if (lastMessage.direction === 'INBOUND') {
      const messageDate = new Date(lastMessage.created_at)
      const now = new Date()
      const hoursDiff = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60)
      return hoursDiff < 24
    }
    return false
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'email_in':
      case 'email_out':
        return <Mail className="w-2.5 h-2.5 text-gray-500 dark:text-gray-400" />
      case 'internal_note':
        return <FileText className="w-2.5 h-2.5 text-gray-500 dark:text-gray-400" />
      default:
        return <Clock className="w-2.5 h-2.5 text-gray-500 dark:text-gray-400" />
    }
  }

  const getSLABadge = (ticket: Ticket) => {
    if (ticket.sla_paused_at) {
      return (
        <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
          SLA Paused
        </span>
      )
    }
    if (!ticket.sla) {
      return (
        <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
          No SLA
        </span>
      )
    }
    if (ticket.sla.is_breached) {
      return (
        <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 flex items-center gap-1">
          <AlertCircle className="w-2.5 h-2.5" />
          Breached
        </span>
      )
    }
    return (
      <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
        Active
      </span>
    )
  }

  if (isCollapsed) {
    return (
      <div className="h-full flex flex-col border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="p-2 border-b border-gray-200 dark:border-gray-700 flex items-center justify-center">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
            title="Expand ticket list"
            aria-label="Expand ticket list"
          >
            <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-500 dark:text-gray-400 text-sm">
            <p>Ticket list collapsed</p>
            <p className="text-xs mt-1">Click to expand</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Saved Views and Search */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Tickets</h2>
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
            title="Collapse ticket list"
            aria-label="Collapse ticket list"
          >
            <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Saved Views Dropdown */}
        <div className="relative mb-3">
          <button
            onClick={() => setShowSavedViews(!showSavedViews)}
            className="w-full px-3 py-2 text-left text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 flex items-center justify-between"
          >
            <span>Saved Views</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showSavedViews ? 'rotate-180' : ''}`} />
          </button>
          {showSavedViews && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10">
              {savedViews.map(view => (
                <button
                  key={view.id}
                  onClick={() => handleViewSelect(view)}
                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  {view.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Fast Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search tickets..."
            value={localSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Ticket List */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700">
        {filteredTickets.length === 0 ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
            {localSearch ? 'No tickets match your search' : 'No tickets found'}
          </div>
        ) : (
          filteredTickets.map((ticket) => {
        const isSelected = selectedTicketId === ticket.id
        const lastMessage = getLastMessagePreview(ticket)
        const lastActivity = ticket.last_activity_at 
          ? formatRelativeTime(ticket.last_activity_at)
          : formatRelativeTime(ticket.created_at)
        const relatedLink = getRelatedObjectLink(ticket)
        const clientName = (ticket as any).client?.name || 'Unknown Client'

        const isUnassigned = !(ticket as any).owner
        const lastActivityType = getLastActivityType(ticket)
        const hasUnread = hasUnreadClientReply(ticket)

        return (
          <button
            key={ticket.id}
            onClick={() => onSelectTicket(ticket.id)}
            className={`w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
              isSelected ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-[#035F9E]' : ''
            }`}
          >
            <div className="flex items-start justify-between mb-1.5">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  {/* Unassigned Warning */}
                  {isUnassigned && (
                    <span title="Unassigned">
                      <AlertCircle className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 flex-shrink-0" />
                    </span>
                  )}
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                    {clientName}
                  </span>
                  {relatedLink && (
                    <Link
                      href={relatedLink.href}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {relatedLink.label}
                    </Link>
                  )}
                </div>
                <h3 className={`font-medium text-sm ${hasUnread ? 'font-semibold' : ''} ${isSelected ? 'text-[#035F9E]' : 'text-gray-900 dark:text-white'}`}>
                  {ticket.subject}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className={`px-1.5 py-0.5 text-xs font-medium rounded-full ${getStatusColor(ticket.status)}`}>
                  {ticket.status.replace('_', ' ')}
                </span>
                {getSLABadge(ticket)}
              </div>
            </div>
            
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5 line-clamp-1">
              {lastMessage}
            </p>

            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500 mb-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${getQueueColor(ticket.category)}`}>
                  {getServiceName(ticket.category)}
                </span>
                <span className={`font-medium ${getPriorityColor(ticket.priority)}`}>
                  {ticket.priority}
                </span>
                {(ticket as any).owner && (
                  <>
                    <span className="text-gray-400">•</span>
                    <span className="text-xs">
                      {(ticket as any).owner.first_name} {(ticket as any).owner.last_name}
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1">
                {getActivityIcon(lastActivityType)}
                <span>{lastActivity}</span>
              </div>
            </div>
          </button>
        )
      }))}
      </div>
    </div>
  )
}

