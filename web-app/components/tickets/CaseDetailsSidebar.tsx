'use client'

import { useState, useEffect } from 'react'
import { Building, User, Mail, Phone, Clock, FileText } from 'lucide-react'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'
import { formatRelativeTime } from '@/lib/utils'

interface CaseDetailsSidebarProps {
  ticket: Ticket
}

interface RelatedTicket {
  id: string
  subject: string
  status: string
  created_at: string
}

export default function CaseDetailsSidebar({ ticket }: CaseDetailsSidebarProps) {
  const [relatedTickets, setRelatedTickets] = useState<RelatedTicket[]>([])
  const [loadingRelatedTickets, setLoadingRelatedTickets] = useState(false)

  useEffect(() => {
    if (ticket.contact_id) {
      fetchRelatedTickets()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket.contact_id])

  const fetchRelatedTickets = async () => {
    if (!ticket.contact_id) return
    setLoadingRelatedTickets(true)
    try {
      // Fetch tickets for this contact (excluding current ticket)
      const response = await fetch(`/api/tickets?clientId=${ticket.client_id}`)
      if (response.ok) {
        const allTickets = await response.json()
        // Filter by contact_id and exclude current ticket
        const filtered = allTickets
          .filter((t: Ticket) => t.contact_id === ticket.contact_id && t.id !== ticket.id)
          .slice(0, 5) // Limit to 5 most recent
          .map((t: Ticket) => ({
            id: t.id,
            subject: t.subject,
            status: t.status,
            created_at: t.created_at
          }))
        setRelatedTickets(filtered)
      }
    } catch (error) {
      console.error('Error fetching related tickets:', error)
      setRelatedTickets([])
    } finally {
      setLoadingRelatedTickets(false)
    }
  }

  const formatTicketId = (id: string) => {
    return id.substring(0, 8).toUpperCase()
  }

  return (
    <div 
      className="w-80 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-y-auto"
      role="complementary"
      aria-label="Case details"
    >
      {/* Case Details Section */}
      <div className="p-4 space-y-4">
        <div>
          <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3 tracking-wide">
            Case Details
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Case Number</p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{formatTicketId(ticket.id)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Case Owner</p>
              <p className="text-sm text-gray-900 dark:text-white">
                {ticket.owner ? `${ticket.owner.first_name} ${ticket.owner.last_name}` : 'Unassigned'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Status</p>
              <p className="text-sm text-gray-900 dark:text-white">{ticket.status.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Priority</p>
              <p className="text-sm text-gray-900 dark:text-white">{ticket.priority}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Category</p>
              <p className="text-sm text-gray-900 dark:text-white">{getServiceName(ticket.category)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Subject</p>
              <p className="text-sm text-gray-900 dark:text-white">{ticket.subject}</p>
            </div>
            {ticket.description && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Description</p>
                <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">{ticket.description}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Created</p>
              <p className="text-sm text-gray-900 dark:text-white">
                {formatRelativeTime(ticket.created_at)}
              </p>
            </div>
            {ticket.last_activity_at && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Last Activity</p>
                <p className="text-sm text-gray-900 dark:text-white">
                  {formatRelativeTime(ticket.last_activity_at)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Contact Details Section */}
        {ticket.contact && (
          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3 tracking-wide">
              Contact Details
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Name</p>
                <p className="text-sm text-gray-900 dark:text-white">{ticket.contact.name}</p>
              </div>
              {ticket.contact.email && (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Email</p>
                  <div className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-gray-400" />
                    <p className="text-sm text-gray-900 dark:text-white">{ticket.contact.email}</p>
                  </div>
                </div>
              )}
              {ticket.contact.phone && (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Phone</p>
                  <div className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-gray-400" />
                    <p className="text-sm text-gray-900 dark:text-white">{ticket.contact.phone}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Client/Account Section */}
        {ticket.client && (
          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3 tracking-wide">
              Account
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Account Name</p>
                <div className="flex items-center gap-1">
                  <Building className="w-3 h-3 text-gray-400" />
                  <p className="text-sm text-gray-900 dark:text-white">{ticket.client.name}</p>
                </div>
              </div>
              {ticket.client.email && (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Account Email</p>
                  <div className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-gray-400" />
                    <p className="text-sm text-gray-900 dark:text-white">{ticket.client.email}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Cases for Parent Contact */}
        {ticket.contact && (
          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3 tracking-wide">
              Cases for Parent Contact ({relatedTickets.length})
            </h3>
            <div className="space-y-2">
              {loadingRelatedTickets ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">Loading cases...</p>
              ) : relatedTickets.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">No other cases for this contact</p>
              ) : (
                relatedTickets.map((relatedTicket) => (
                  <a
                    key={relatedTicket.id}
                    href={`/support-center?ticketId=${relatedTicket.id}`}
                    className="block p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="w-3 h-3 text-gray-400" />
                      <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                        {formatTicketId(relatedTicket.id)}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        relatedTicket.status === 'CLOSED' || relatedTicket.status === 'RESOLVED'
                          ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                          : relatedTicket.status === 'ESCALATED'
                          ? 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-200'
                          : 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200'
                      }`}>
                        {relatedTicket.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-gray-900 dark:text-white truncate">{relatedTicket.subject}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {formatRelativeTime(relatedTicket.created_at)}
                    </p>
                  </a>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

