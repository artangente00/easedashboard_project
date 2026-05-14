'use client'

import { useState, useEffect } from 'react'
import { Mail, Plus, ArrowRight, AlertCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import NewTicketModal from './NewTicketModal'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'

interface RelatedTicketsCardProps {
  relatedType: string
  relatedId: string
  clientId: string
  isReadOnly?: boolean
}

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

export default function RelatedTicketsCard({
  relatedType,
  relatedId,
  clientId,
  isReadOnly = false
}: RelatedTicketsCardProps) {
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewTicketModal, setShowNewTicketModal] = useState(false)

  useEffect(() => {
    fetchRelatedTickets()
  }, [relatedType, relatedId])

  const fetchRelatedTickets = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tickets/related?type=${relatedType}&id=${relatedId}`)
      if (response.ok) {
        const data = await response.json()
        setTickets(data)
      }
    } catch (error) {
      console.error('Error fetching related tickets:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTicketCreated = (ticket: Ticket) => {
    setTickets(prev => [ticket, ...prev])
    setShowNewTicketModal(false)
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

  const handleViewTicket = (ticketId: string) => {
    router.push(`/clients/${clientId}?tab=tickets&ticketId=${ticketId}`)
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Related Tickets
          </h3>
        </div>
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#035F9E] mx-auto mb-2"></div>
          <p className="text-sm">Loading tickets...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Related Tickets
            {tickets.length > 0 && (
              <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                ({tickets.length})
              </span>
            )}
          </h3>
          {!isReadOnly && (
            <button
              onClick={() => setShowNewTicketModal(true)}
              className="px-3 py-1.5 bg-[#035F9E] text-white text-sm rounded-lg hover:bg-[#035f9e] flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New Ticket
            </button>
          )}
        </div>

        {tickets.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Mail className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm">No related tickets</p>
            {!isReadOnly && (
              <button
                onClick={() => setShowNewTicketModal(true)}
                className="mt-4 text-[#035F9E] hover:text-[#035f9e] text-sm font-medium"
              >
                Create one now
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer"
                onClick={() => handleViewTicket(ticket.id)}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900 dark:text-white text-sm flex-1">
                    {ticket.subject}
                  </h4>
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-2">
                    <span>{getServiceName(ticket.category)}</span>
                    {ticket.sla?.is_breached && (
                      <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                        <AlertCircle className="w-3 h-3" />
                        SLA Breached
                      </span>
                    )}
                  </div>
                  <span>{formatRelativeTime(ticket.last_activity_at || ticket.created_at)}</span>
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs text-[#035F9E] hover:text-[#035f9e]">
                  <span>View ticket</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showNewTicketModal && (
        <NewTicketModal
          clientId={clientId}
          onClose={() => setShowNewTicketModal(false)}
          onCreated={handleTicketCreated}
        />
      )}
    </>
  )
}




