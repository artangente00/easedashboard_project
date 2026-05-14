'use client'

import { useState, useEffect } from 'react'
import { Mail, Plus, Search, Filter, X, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import TicketListPanel from './TicketListPanel'
import TicketDetailPanel from '@/components/tickets/TicketDetailPanel'
import SupportCenterStats from './SupportCenterStats'
import AssignmentQueue from './AssignmentQueue'
import LicensingOrdersView from './LicensingOrdersView'
import InboxSidebar from '@/components/support/InboxSidebar'
import InboxView from '@/components/support/InboxView'
import type { InboxStatsResponse } from '@/components/support/InboxSidebar'
import { allServicesList } from '@/components/client/servicesData'
import { api } from '@/lib/api-client'
import type { Ticket, TicketFilters, TicketStatus, TicketCategory } from '@/lib/tickets/domain/ticket.types'
import { TICKET_CATEGORIES, TICKET_CATEGORY_LABELS } from '@/lib/tickets/constants'
import SendEmailModal from '@/components/tickets/SendEmailModal'
import NewTicketModal from '@/components/tickets/NewTicketModal'

interface Client {
  id: string
  name: string
}

export default function SupportCenterClient() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<TicketFilters>({})
  const [showFilters, setShowFilters] = useState(false)
  const [clients, setClients] = useState<Client[]>([])
  const [loadingClients, setLoadingClients] = useState(false)
  const [isListCollapsed, setIsListCollapsed] = useState(false)
  const [activeView, setActiveView] = useState<'tickets' | 'queue' | 'licensing-orders'>('tickets')
  const [pendingAssignmentCount, setPendingAssignmentCount] = useState(0)
  const [licensingOrdersCount, setLicensingOrdersCount] = useState(0)
  const [selectedInbox, setSelectedInbox] = useState('all')
  const [inboxStats, setInboxStats] = useState<InboxStatsResponse | null>(null)
  const [showNewTicketModal, setShowNewTicketModal] = useState(false)
  const [showComposeEmail, setShowComposeEmail] = useState(false)
  const [composeClientId, setComposeClientId] = useState<string | null>(null)

  // Check if user is EASE team member (check both isEaseTeam flag AND role)
  const isEase = user?.isEaseTeam
    || ['super_admin', 'admin', 'team_member'].includes(user?.role || '')
    || false

  useEffect(() => {
    if (authLoading) return  // wait for auth to load
    if (!user) return        // user not resolved yet — don't redirect prematurely
    if (!isEase) {
      // Redirect client users away from support center
      router.push('/dashboard')
      return
    }
    fetchClients()
  }, [isEase, authLoading, user, router])

  useEffect(() => {
    if (!authLoading && isEase) {
      fetchTickets()
    }
  }, [isEase, authLoading, filters, searchQuery])

  useEffect(() => {
    if (!authLoading && isEase) {
      fetchLicensingOrdersCount()
    }
  }, [isEase, authLoading, activeView])

  const refreshInboxStats = () => {
    api.get<InboxStatsResponse>('/tickets/inbox-stats')
      .then(setInboxStats)
      .catch(() => {})
  }

  useEffect(() => {
    if (!authLoading && isEase) {
      refreshInboxStats()
    }
  }, [isEase, authLoading])

  const fetchLicensingOrdersCount = async () => {
    try {
      const response = await fetch('/api/company-licensing-orders/all')
      if (!response.ok) return
      const data = await response.json()
      // Count orders that have active/outstanding status (not Closed)
      const activeCount = data.orders?.filter((order: any) => 
        order.overallStatus !== 'Closed'
      ).length || 0
      setLicensingOrdersCount(activeCount)
    } catch {
      // silent — don't crash the component
    }
  }

  const fetchClients = async () => {
    try {
      setLoadingClients(true)
      const response = await fetch('/api/clients')
      if (response.ok) {
        const data = await response.json()
        setClients(data.clients || data || [])
      }
    } catch (error) {
      console.error('Error fetching clients:', error)
    } finally {
      setLoadingClients(false)
    }
  }

  const fetchTickets = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()

      // Don't include clientId for EASE team - get all tickets
      if (searchQuery) {
        params.set('search', searchQuery)
      }

      if (filters.status && filters.status.length > 0) {
        params.set('status', filters.status.join(','))
      }

      if (filters.category && filters.category.length > 0) {
        params.set('category', filters.category.join(','))
      }

      if (filters.priority && filters.priority.length > 0) {
        params.set('priority', filters.priority.join(','))
      }

      if (filters.related_type) {
        params.set('relatedType', filters.related_type)
      }

      if (filters.assigned_to && filters.assigned_to.length > 0) {
        const assignedTo = filters.assigned_to[0] ?? ''
        if (assignedTo === 'me') {
          params.set('assignedTo', 'me')
        } else if (assignedTo === null) {
          params.set('assignedTo', 'unassigned')
        } else {
          params.set('assignedTo', assignedTo)
        }
      }

      if (filters.client_id) {
        params.set('clientId', filters.client_id)
      }

      const response = await fetch(`/api/tickets?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        const ticketArr = Array.isArray(data) ? data : (data?.tickets ?? data?.items ?? data?.data ?? [])
        setTickets(ticketArr)

        // Auto-select first ticket if none selected
        if (!selectedTicketId && ticketArr.length > 0) {
          setSelectedTicketId(ticketArr[0].id)
        }
      }

      // Fetch pending assignment count
      const pendingResponse = await fetch('/api/tickets?status=PENDING_ASSIGNMENT')
      if (pendingResponse.ok) {
        const pendingData = await pendingResponse.json()
        const pendingArr = Array.isArray(pendingData) ? pendingData : (pendingData?.tickets ?? pendingData?.items ?? pendingData?.data ?? [])
        setPendingAssignmentCount(pendingArr.length || 0)
      }
    } catch (error) {
      console.error('Error fetching tickets:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTicketUpdate = (updatedTicket: Ticket) => {
    setTickets(prev => (prev ?? []).map(t => t.id === updatedTicket.id ? updatedTicket : t))
  }

  const clearFilters = () => {
    setFilters({})
    setSearchQuery('')
  }

  const hasActiveFilters = searchQuery || 
    (filters.status && filters.status.length > 0) ||
    (filters.category && filters.category.length > 0) ||
    (filters.priority && filters.priority.length > 0) ||
    filters.related_type ||
    filters.assigned_to ||
    filters.client_id

  // Build filter options for related type
  const relatedTypeOptions = [
    { value: '', label: 'All Types' },
    { value: 'project', label: 'Projects' },
    { value: 'task', label: 'Tasks' },
    { value: 'billing', label: 'Billing' },
    { value: 'general_compliance', label: 'General Compliance' },
    { value: 'general', label: 'General/Other' },
    ...allServicesList.map(service => ({
      value: service.id,
      label: service.name,
      group: 'Service Orders'
    }))
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    )
  }

  if (!isEase) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-lg font-medium text-gray-900">Access Denied</p>
          <p className="text-sm text-gray-600 mt-2">This page is only available to EASE team members.</p>
        </div>
      </div>
    )
  }

  const selectedTicket = (tickets ?? []).find(t => t.id === selectedTicketId)

  const headerActions = (
    <div className="flex items-center gap-2">
      <button
        onClick={() => {
          setComposeClientId(filters.client_id || null)
          setShowComposeEmail(true)
        }}
        className="px-3 py-1.5 bg-white border border-[#035F9E] text-[#035F9E] rounded-lg hover:bg-blue-50 flex items-center gap-2 text-sm"
      >
        <Mail className="w-4 h-4" />
        Send Email
      </button>
      <button
        onClick={() => setShowNewTicketModal(true)}
        className="px-3 py-1.5 bg-[#035F9E] text-white rounded-lg hover:bg-[#035f9e] flex items-center gap-2 text-sm"
      >
        <Plus className="w-4 h-4" />
        New Ticket
      </button>
    </div>
  )

  return (
    <div className="h-full flex flex-col">
      <Header title="Client Support" actions={headerActions} />

      <div className="bg-white border-b border-gray-200 px-6 py-3">
        {/* Stats */}
        <SupportCenterStats tickets={tickets} onFilterClick={(filter) => {
          setFilters(prev => ({ ...prev, ...filter }))
        }} />

        {/* Search and Filters */}
        <div className="mt-3 flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-gray-600 hover:text-gray-900 flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap gap-2">
            {filters.related_type && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2">
                {relatedTypeOptions.find(opt => opt.value === filters.related_type)?.label || filters.related_type}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, related_type: undefined }))}
                  className="hover:text-blue-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.status && filters.status.length > 0 && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2">
                Status: {filters.status.join(', ')}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, status: undefined }))}
                  className="hover:text-blue-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.category && filters.category.length > 0 && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2">
                Category: {filters.category.map(c => TICKET_CATEGORY_LABELS[c] || c).join(', ')}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, category: undefined }))}
                  className="hover:text-blue-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.priority && filters.priority.length > 0 && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2">
                Priority: {filters.priority.join(', ')}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, priority: undefined }))}
                  className="hover:text-blue-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.client_id && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2">
                Client: {(clients ?? []).find(c => c.id === filters.client_id)?.name || filters.client_id}
                <button
                  onClick={() => setFilters(prev => ({ ...prev, client_id: undefined }))}
                  className="hover:text-blue-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Filters Panel */}
        {showFilters && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Related Type
                </label>
                <select
                  value={filters.related_type || ''}
                  onChange={(e) => {
                    setFilters(prev => ({ 
                      ...prev, 
                      related_type: e.target.value || undefined 
                    }))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <optgroup label="General">
                    <option value="">All Types</option>
                    <option value="project">Projects</option>
                    <option value="task">Tasks</option>
                    <option value="billing">Billing</option>
                    <option value="general_compliance">General Compliance</option>
                    <option value="general">General/Other</option>
                  </optgroup>
                  <optgroup label="Service Orders">
                    {allServicesList.map(service => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  multiple
                  value={filters.category || []}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    setFilters(prev => ({ ...prev, category: selected.length > 0 ? selected as any : undefined }))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  size={Math.min(TICKET_CATEGORIES.length, 6)}
                >
                  {TICKET_CATEGORIES.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Hold ⌘/Ctrl to select multiple.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  multiple
                  value={filters.status || []}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    setFilters(prev => ({ ...prev, status: selected.length > 0 ? selected as any : undefined }))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="NEW">New</option>
                  <option value="OPEN">Open</option>
                  <option value="PENDING_ASSIGNMENT">Pending Assignment</option>
                  <option value="PENDING_CLIENT">Pending Client</option>
                  <option value="PENDING_INTERNAL">Pending Internal</option>
                  <option value="ESCALATED">Escalated</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <select
                  multiple
                  value={filters.priority || []}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    setFilters(prev => ({ ...prev, priority: selected.length > 0 ? selected as any : undefined }))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="LOW">Low</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assignment
                </label>
                <select
                  value={filters.assigned_to?.[0] === 'me' ? 'me' : filters.assigned_to?.[0] === null ? 'unassigned' : filters.assigned_to?.[0] || ''}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === 'me') {
                      setFilters(prev => ({ ...prev, assigned_to: ['me' as any] }))
                    } else if (value === 'unassigned') {
                      setFilters(prev => ({ ...prev, assigned_to: [null as any] }))
                    } else if (value === '') {
                      setFilters(prev => ({ ...prev, assigned_to: undefined }))
                    } else {
                      setFilters(prev => ({ ...prev, assigned_to: [value] }))
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="">All Tickets</option>
                  <option value="me">My Tickets</option>
                  <option value="unassigned">Unassigned</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Client
                </label>
                <select
                  value={filters.client_id || ''}
                  onChange={(e) => {
                    setFilters(prev => ({ 
                      ...prev, 
                      client_id: e.target.value || undefined 
                    }))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  disabled={loadingClients}
                >
                  <option value="">All Clients</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* View Tabs */}
      <div className="border-b border-gray-200 bg-white">
        <div className="px-6">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveView('tickets')}
              className={`px-4 py-2 text-sm border-b-2 transition-colors relative ${
                activeView === 'tickets'
                  ? 'border-[#035F9E] text-[#035F9E] font-semibold'
                  : 'border-transparent text-gray-500 font-normal hover:text-gray-700'
              }`}
            >
              Tickets
              {(inboxStats?.totals?.unread ?? 0) > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1.5 flex items-center justify-center text-[10px] font-semibold rounded-full bg-green-500 text-white shadow-sm"
                  title="Unread tickets"
                >
                  {(inboxStats?.totals?.unread ?? 0) > 99 ? '99+' : (inboxStats?.totals?.unread ?? 0)}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveView('queue')}
              className={`px-4 py-2 text-sm border-b-2 transition-colors relative ${
                activeView === 'queue'
                  ? 'border-[#035F9E] text-[#035F9E] font-semibold'
                  : 'border-transparent text-gray-500 font-normal hover:text-gray-700'
              }`}
            >
              Assignment Queue
              {pendingAssignmentCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1.5 flex items-center justify-center text-[10px] font-semibold rounded-full bg-red-500 text-white shadow-sm">
                  {pendingAssignmentCount > 99 ? '99+' : pendingAssignmentCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveView('licensing-orders')}
              className={`px-4 py-2 text-sm border-b-2 transition-colors relative ${
                activeView === 'licensing-orders'
                  ? 'border-[#035F9E] text-[#035F9E] font-semibold'
                  : 'border-transparent text-gray-500 font-normal hover:text-gray-700'
              }`}
            >
              Licensing Orders
              {licensingOrdersCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1.5 flex items-center justify-center text-[10px] font-semibold rounded-full bg-green-500 text-white shadow-sm">
                  {licensingOrdersCount > 99 ? '99+' : licensingOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content based on active view */}
      {activeView === 'queue' ? (
        <AssignmentQueue />
      ) : activeView === 'licensing-orders' ? (
        <LicensingOrdersView />
      ) : (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Left: Inbox Sidebar */}
          <InboxSidebar
            selectedInbox={selectedInbox}
            onSelectInbox={setSelectedInbox}
          />
          {/* Right: Inbox View */}
          <InboxView
            selectedInbox={selectedInbox}
            inboxStats={inboxStats?.inboxes ?? null}
            totals={inboxStats?.totals ?? null}
            onRead={refreshInboxStats}
          />
        </div>
      )}

      {showComposeEmail && (
        <SendEmailModal
          isOpen={showComposeEmail}
          onClose={() => {
            setShowComposeEmail(false)
            setComposeClientId(null)
          }}
          onSuccess={() => {
            setShowComposeEmail(false)
            setComposeClientId(null)
            fetchTickets()
          }}
          clientId={composeClientId || ''}
        />
      )}

      {showNewTicketModal && (
        <NewTicketModal
          clientId={filters.client_id || undefined}
          clients={clients}
          onClose={() => setShowNewTicketModal(false)}
          onCreated={() => { setShowNewTicketModal(false); fetchTickets() }}
        />
      )}
    </div>
  )
}

