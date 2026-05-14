'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'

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

interface TicketListPanelProps {
  tickets: Ticket[]
  selectedTicketId: string | null
  onSelectTicket: (ticketId: string) => void
  loading: boolean
}

export default function TicketListPanel({
  tickets,
  selectedTicketId,
  onSelectTicket,
  loading
}: TicketListPanelProps) {
  const [expandedTickets, setExpandedTickets] = useState<Set<string>>(new Set())

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
        <p>Loading tickets...</p>
      </div>
    )
  }

  if (tickets.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
        <p>No tickets found</p>
        <p className="text-sm mt-2">Create a new ticket to get started</p>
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

  const getLastMessagePreview = (ticket: Ticket) => {
    if (ticket.messages && ticket.messages.length > 0) {
      const lastMessage = ticket.messages[ticket.messages.length - 1]!
      return lastMessage.body_text.substring(0, 100) + (lastMessage.body_text.length > 100 ? '...' : '')
    }
    return ticket.description?.substring(0, 100) || 'No messages yet'
  }

  const toggleExpanded = (ticketId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setExpandedTickets(prev => {
      const next = new Set(prev)
      if (next.has(ticketId)) {
        next.delete(ticketId)
      } else {
        next.add(ticketId)
      }
      return next
    })
  }

  const isExpanded = (ticketId: string) => expandedTickets.has(ticketId)

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-700">
      {tickets.map((ticket) => {
        const isSelected = selectedTicketId === ticket.id
        const lastMessage = getLastMessagePreview(ticket)
        const lastActivity = ticket.last_activity_at 
          ? formatRelativeTime(ticket.last_activity_at)
          : formatRelativeTime(ticket.created_at)

        const expanded = isExpanded(ticket.id)

        return (
          <div
            key={ticket.id}
            className={`w-full ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-[#035F9E]' : ''}`}
          >
            <button
              onClick={() => onSelectTicket(ticket.id)}
              className={`w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    onClick={(e) => toggleExpanded(ticket.id, e)}
                    className="flex-shrink-0 p-0.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                    aria-label={expanded ? 'Collapse' : 'Expand'}
                  >
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    )}
                  </button>
                  <h3 className={`font-medium text-sm flex-1 min-w-0 truncate ${isSelected ? 'text-[#035F9E]' : 'text-gray-900 dark:text-white'}`}>
                    {ticket.subject}
                  </h3>
                </div>
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full flex-shrink-0 ${getStatusColor(ticket.status)}`}>
                  {ticket.status.replace('_', ' ')}
                </span>
              </div>
              
              {expanded && (
                <>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
                    {lastMessage}
                  </p>

                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                      <span className="text-gray-400">•</span>
                      <span>{getServiceName(ticket.category)}</span>
                    </div>
                    <span>{lastActivity}</span>
                  </div>

                  {ticket.sla?.is_breached && (
                    <div className="mt-2 text-xs text-red-600 dark:text-red-400 font-medium">
                      SLA Breached
                    </div>
                  )}
                </>
              )}

              {!expanded && (
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500 mt-1">
                  <div className="flex items-center gap-2">
                    <span className={`font-medium ${getPriorityColor(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                    <span className="text-gray-400">•</span>
                    <span>{ticket.category}</span>
                  </div>
                  <span>{lastActivity}</span>
                </div>
              )}
            </button>
          </div>
        )
      })}
    </div>
  )
}

