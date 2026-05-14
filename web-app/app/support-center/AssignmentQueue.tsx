'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, User, Mail, Clock, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { formatRelativeTime } from '@/lib/utils'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import { mapServiceOrderToCategory } from '@/lib/tickets/utils/service-helpers'

interface ServiceOrder {
  id: string
  type: 'SERVICE' | 'COMPANY_LICENSE' | 'MLO_LICENSE'
  displayName: string
  detail: string
  status: string
}

interface Client {
  id: string
  name: string
}

export default function AssignmentQueue() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [clients, setClients] = useState<Client[]>([])
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
  const [loadingClients, setLoadingClients] = useState(false)
  const [loadingServiceOrders, setLoadingServiceOrders] = useState(false)
  const [assigningClient, setAssigningClient] = useState(false)
  const [assigningServiceOrder, setAssigningServiceOrder] = useState(false)
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [selectedServiceOrderId, setSelectedServiceOrderId] = useState<string>('')

  const selectedTicket = (tickets ?? []).find(t => t.id === selectedTicketId)

  // Fetch PENDING_ASSIGNMENT tickets
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/tickets?status=PENDING_ASSIGNMENT')
      if (response.ok) {
        const data = await response.json()
        const ticketArr = Array.isArray(data) ? data : (data?.tickets ?? data?.items ?? data?.data ?? [])
        setTickets(ticketArr)
        // Auto-select first ticket if none selected
        if (!selectedTicketId && ticketArr.length > 0) {
          setSelectedTicketId(ticketArr[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching tickets:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedTicketId])

  // Fetch clients for assignment
  const fetchClients = useCallback(async () => {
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
  }, [])

  // Fetch service orders for selected client
  const fetchServiceOrders = useCallback(async (clientId: string) => {
    if (!clientId) {
      setServiceOrders([])
      return
    }
    try {
      setLoadingServiceOrders(true)
      const response = await fetch(`/api/clients/${clientId}/service-orders?includeLicensingOrders=true`)
      if (response.ok) {
        const data = await response.json()
        setServiceOrders(data.serviceOrders || [])
      }
    } catch (error) {
      console.error('Error fetching service orders:', error)
      setServiceOrders([])
    } finally {
      setLoadingServiceOrders(false)
    }
  }, [])

  useEffect(() => {
    fetchTickets()
    fetchClients()
  }, [fetchTickets, fetchClients])

  // Fetch service orders when client is selected
  useEffect(() => {
    if (selectedClientId) {
      fetchServiceOrders(selectedClientId)
    } else {
      setServiceOrders([])
      setSelectedServiceOrderId('')
    }
  }, [selectedClientId, fetchServiceOrders])

  // Reset assignment fields when ticket changes
  useEffect(() => {
    if (selectedTicket) {
      // Only set client if it's not the system "Unassigned" client
      const isSystemClient = selectedTicket.client?.name === 'Unassigned (System)' || 
                            selectedTicket.client?.name?.includes('Unassigned')
      setSelectedClientId(isSystemClient ? '' : (selectedTicket.client_id || ''))
      setSelectedServiceOrderId('')
      if (selectedTicket.client_id && !isSystemClient) {
        fetchServiceOrders(selectedTicket.client_id)
      }
    } else {
      setSelectedClientId('')
      setSelectedServiceOrderId('')
    }
  }, [selectedTicket, fetchServiceOrders])

  // Filter tickets by search
  const filteredTickets = (tickets ?? []).filter(ticket => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    return (
      ticket.subject.toLowerCase().includes(query) ||
      ticket.description?.toLowerCase().includes(query) ||
      ticket.client?.name.toLowerCase().includes(query) ||
      ticket.id.toLowerCase().includes(query)
    )
  })

  const handleAssignClient = async () => {
    if (!selectedTicketId || !selectedClientId) return

    try {
      setAssigningClient(true)
      const response = await fetch(`/api/tickets/${selectedTicketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: selectedClientId })
      })

      if (response.ok) {
        toastSuccess('Client assigned successfully')
        // Refresh tickets and fetch service orders for the assigned client
        await fetchTickets()
        await fetchServiceOrders(selectedClientId)
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to assign client' }))
        toastError(errorData.error || 'Failed to assign client')
      }
    } catch (error: any) {
      console.error('Error assigning client:', error)
      toastError(error.message || 'Failed to assign client')
    } finally {
      setAssigningClient(false)
    }
  }

  const handleAssignServiceOrder = async () => {
    if (!selectedTicketId || !selectedServiceOrderId) return

    const selectedServiceOrder = (serviceOrders ?? []).find(so => so.id === selectedServiceOrderId)
    if (!selectedServiceOrder) return

    // Determine related_type and related_id
    let related_type = null
    let related_id = selectedServiceOrderId

    if (selectedServiceOrder.type === 'SERVICE') {
      related_type = 'SERVICE'
    } else if (selectedServiceOrder.type === 'COMPANY_LICENSE') {
      related_type = 'COMPANY_LICENSE_ORDER'
    } else if (selectedServiceOrder.type === 'MLO_LICENSE') {
      related_type = 'MLO_LICENSE_ORDER'
    }

    // Map service order to category (service ID)
    const categoryValue = mapServiceOrderToCategory(
      selectedServiceOrder.type as 'SERVICE' | 'COMPANY_LICENSE' | 'MLO_LICENSE',
      selectedServiceOrder.type === 'SERVICE' ? selectedServiceOrder.id : undefined
    )

    try {
      setAssigningServiceOrder(true)
      const response = await fetch(`/api/tickets/${selectedTicketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          related_type,
          related_id,
          category: categoryValue, // Set category to service ID
          status: 'NEW' // Move from PENDING_ASSIGNMENT to NEW
        })
      })

      if (response.ok) {
        toastSuccess('Service order assigned. Ticket moved to main queue.')
        // Remove ticket from list (it's no longer PENDING_ASSIGNMENT)
        setTickets(prev => (prev ?? []).filter(t => t.id !== selectedTicketId))
        setSelectedTicketId(null)
        setSelectedClientId('')
        setSelectedServiceOrderId('')
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to assign service order' }))
        toastError(errorData.error || 'Failed to assign service order')
      }
    } catch (error: any) {
      console.error('Error assigning service order:', error)
      toastError(error.message || 'Failed to assign service order')
    } finally {
      setAssigningServiceOrder(false)
    }
  }

  const getMessagePreview = (ticket: Ticket) => {
    if (ticket.messages && ticket.messages.length > 0) {
      const lastMessage = ticket.messages[ticket.messages.length - 1]!
      return lastMessage.body_text.substring(0, 100) + (lastMessage.body_text.length > 100 ? '...' : '')
    }
    return ticket.description?.substring(0, 100) || 'No message preview'
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
              Assignment Queue
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'} pending assignment
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search tickets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Two-panel layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Ticket List */}
        <div className="w-80 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
          {filteredTickets.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              <p className="text-sm">No tickets pending assignment</p>
              {searchQuery && (
                <p className="text-xs mt-2">Try adjusting your search</p>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredTickets.map((ticket) => {
                const isSelected = selectedTicketId === ticket.id
                const preview = getMessagePreview(ticket)
                const fromEmail = ticket.messages?.[0]?.author_contact?.email || 
                                 ticket.messages?.[0]?.author_user?.email || 
                                 'Unknown'
                const receivedAt = ticket.messages?.[0]?.created_at || ticket.created_at

                return (
                  <button
                    key={ticket.id}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                      isSelected ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {fromEmail}
                          </span>
                        </div>
                        <h3 className={`font-medium text-sm ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white'} line-clamp-1`}>
                          {ticket.subject}
                        </h3>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                      {preview}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <Clock className="w-3 h-3" />
                      <span>{formatRelativeTime(receivedAt)}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Assignment Interface */}
        <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
          {selectedTicket ? (
            <div className="p-6">
              {/* Email Content Preview */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {selectedTicket.subject}
                    </h2>
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 dark:text-gray-400">
                      <Mail className="w-4 h-4" />
                      <span>
                        {selectedTicket.messages?.[0]?.author_contact?.email || 
                         selectedTicket.messages?.[0]?.author_user?.email || 
                         'Unknown sender'}
                      </span>
                      <span>•</span>
                      <Clock className="w-4 h-4" />
                      <span>{formatRelativeTime(selectedTicket.messages?.[0]?.created_at || selectedTicket.created_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {selectedTicket.messages?.[0]?.body_text || selectedTicket.description || 'No content'}
                  </p>
                </div>
              </div>

              {/* Assignment Steps */}
              <div className="space-y-6">
                {/* Step 1: Assign Client */}
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${
                      selectedTicket.client_id && selectedTicket.client_id !== 'Unassigned (System)' 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {selectedTicket.client_id && selectedTicket.client_id !== 'Unassigned (System)' ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        '1'
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                      Assign Client
                    </h3>
                  </div>

                  {selectedTicket.client_id && selectedTicket.client?.name && 
                   selectedTicket.client.name !== 'Unassigned (System)' && 
                   !selectedTicket.client.name.includes('Unassigned') ? (
                    <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                      <User className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="text-sm font-medium text-green-900 dark:text-green-200">
                          Assigned to: {selectedTicket.client.name}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Select Client
                      </label>
                      {loadingClients ? (
                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Loading clients...
                        </div>
                      ) : (
                        <select
                          value={selectedClientId}
                          onChange={(e) => setSelectedClientId(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Select a client...</option>
                          {clients.map(client => (
                            <option key={client.id} value={client.id}>
                              {client.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        onClick={handleAssignClient}
                        disabled={!selectedClientId || assigningClient || loadingClients}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {assigningClient ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Assigning...
                          </>
                        ) : (
                          <>
                            <User className="w-4 h-4" />
                            Assign Client
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Step 2: Assign Service Order */}
                {selectedTicket.client_id && selectedTicket.client?.name && 
                 selectedTicket.client.name !== 'Unassigned (System)' && 
                 !selectedTicket.client.name.includes('Unassigned') && (
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                    <div className="flex items-center gap-2 mb-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${
                        selectedTicket.related_id 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {selectedTicket.related_id ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : (
                          '2'
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        Assign Service Order
                      </h3>
                    </div>

                    {selectedTicket.related_id ? (
                      <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <div>
                          <p className="text-sm font-medium text-green-900 dark:text-green-200">
                            Service order assigned
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Select Service Order
                        </label>
                        {loadingServiceOrders ? (
                          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Loading service orders...
                          </div>
                        ) : serviceOrders.length === 0 ? (
                          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-700">
                            <p className="text-sm text-yellow-800 dark:text-yellow-200">
                              This client has no active service orders. Please add a service order first.
                            </p>
                          </div>
                        ) : (
                          <>
                            <select
                              value={selectedServiceOrderId}
                              onChange={(e) => setSelectedServiceOrderId(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                              <option value="">Select a service order...</option>
                              {serviceOrders.map(order => (
                                <option key={`${order.type}-${order.id}`} value={order.id}>
                                  {order.displayName} {order.detail && `(${order.detail})`}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={handleAssignServiceOrder}
                              disabled={!selectedServiceOrderId || assigningServiceOrder || loadingServiceOrders}
                              className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                              {assigningServiceOrder ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Completing Assignment...
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="w-4 h-4" />
                                  Complete Assignment
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <Mail className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-sm">Select a ticket to assign client and service order</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}



