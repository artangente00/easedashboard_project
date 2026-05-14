'use client'

import { useState, useEffect } from 'react'
import { Mail, Plus, Search, Filter, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import TicketListPanel from '../tickets/TicketListPanel'
import TicketDetailPanel from '../tickets/TicketDetailPanel'
import NewTicketModal from '../tickets/NewTicketModal'
import type { Ticket, TicketFilters } from '@/lib/tickets/domain/ticket.types'

interface TicketsViewProps {
  clientId: string
}

export default function TicketsView({ clientId }: TicketsViewProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showNewTicketModal, setShowNewTicketModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<TicketFilters>({})
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    fetchTickets()
  }, [clientId, filters, searchQuery])

  const fetchTickets = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        clientId
      })

      if (searchQuery) {
        params.set('search', searchQuery)
      }

      if (filters.status && filters.status.length > 0) {
        params.set('status', filters.status.join(','))
      }

      if (filters.queue && filters.queue.length > 0) {
        params.set('queue', filters.queue.join(','))
      }

      if (filters.priority && filters.priority.length > 0) {
        params.set('priority', filters.priority.join(','))
      }

      const response = await fetch(`/api/tickets?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setTickets(data)
        
        // Auto-select first ticket if none selected
        if (!selectedTicketId && data.length > 0) {
          setSelectedTicketId(data[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching tickets:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTicketCreated = (ticket: Ticket) => {
    setTickets(prev => [ticket, ...prev])
    setSelectedTicketId(ticket.id)
    setShowNewTicketModal(false)
  }

  const handleTicketUpdate = (updatedTicket: Ticket) => {
    setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
  }

  const clearFilters = () => {
    setFilters({})
    setSearchQuery('')
  }

  const hasActiveFilters = searchQuery || 
    (filters.status && filters.status.length > 0) ||
    (filters.queue && filters.queue.length > 0) ||
    (filters.priority && filters.priority.length > 0)

  return (
    <div className="h-full flex flex-col">
      {/* Header with Search and Actions */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isClientViewer}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <div className="flex items-center gap-2">
            {!isClientViewer && (
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            )}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Clear
              </button>
            )}
            {!isClientViewer && (
              <button
                onClick={() => setShowNewTicketModal(true)}
                className="px-4 py-2 bg-[#3b82f6] text-white rounded-lg hover:bg-[#2563eb] flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                New Ticket
              </button>
            )}
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  multiple
                  value={filters.status || []}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    setFilters(prev => ({ ...prev, status: selected.length > 0 ? selected as any : undefined }))
                  }}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="NEW">New</option>
                  <option value="OPEN">Open</option>
                  <option value="PENDING_CLIENT">Pending Client</option>
                  <option value="PENDING_INTERNAL">Pending Internal</option>
                  <option value="ESCALATED">Escalated</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Queue
                </label>
                <select
                  multiple
                  value={filters.queue || []}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    setFilters(prev => ({ ...prev, queue: selected.length > 0 ? selected as any : undefined }))
                  }}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="LICENSING">Licensing</option>
                  <option value="COMPLIANCE">Compliance</option>
                  <option value="HELPDESK">Helpdesk</option>
                  <option value="BILLING">Billing</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  multiple
                  value={filters.priority || []}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    setFilters(prev => ({ ...prev, priority: selected.length > 0 ? selected as any : undefined }))
                  }}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="LOW">Low</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Outlook-style Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Ticket List */}
        <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
          <TicketListPanel
            tickets={tickets}
            selectedTicketId={selectedTicketId}
            onSelectTicket={setSelectedTicketId}
            loading={loading}
          />
        </div>

        {/* Right Panel: Ticket Detail */}
        <div className="flex-1 overflow-y-auto">
          {selectedTicketId ? (
            <TicketDetailPanel
              ticketId={selectedTicketId}
              clientId={clientId}
              onUpdate={handleTicketUpdate}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <Mail className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Select a ticket to view details</p>
                <p className="text-sm mt-2">Or create a new ticket to get started</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Ticket Modal */}
      {showNewTicketModal && (
        <NewTicketModal
          clientId={clientId}
          onClose={() => setShowNewTicketModal(false)}
          onCreated={handleTicketCreated}
        />
      )}
    </div>
  )
}




