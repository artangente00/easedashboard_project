'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Header from '@/components/Header'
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

export default function NewTicketPageClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialClientId = searchParams.get('clientId') || ''
  
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL')
  const [selectedClientId, setSelectedClientId] = useState(initialClientId)
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
  const [selectedServiceOrder, setSelectedServiceOrder] = useState<{ type: string, id: string } | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<'service' | 'billing'>('service')
  const [loadingServiceOrders, setLoadingServiceOrders] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [serviceOrderError, setServiceOrderError] = useState<string>('')
  const [clients, setClients] = useState<Client[]>([])
  const [loadingClients, setLoadingClients] = useState(false)

  // Fetch clients
  useEffect(() => {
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
    fetchClients()
  }, [])

  // Fetch service orders when client is selected
  useEffect(() => {
    const fetchServiceOrders = async () => {
      const clientIdToUse = selectedClientId || initialClientId
      if (!clientIdToUse) {
        setServiceOrders([])
        return
      }

      try {
        setLoadingServiceOrders(true)
        const response = await fetch(`/api/clients/${clientIdToUse}/service-orders?includeLicensingOrders=true`)
        if (response.ok) {
          const data = await response.json()
          setServiceOrders(data.serviceOrders || [])
        }
      } catch (error) {
        console.error('Error fetching service orders:', error)
      } finally {
        setLoadingServiceOrders(false)
      }
    }

    fetchServiceOrders()
  }, [selectedClientId, initialClientId])

  // Reset service order selection when switching clients
  useEffect(() => {
    setSelectedServiceOrder(null)
  }, [selectedClientId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim()) return
    if (!selectedClientId) {
      alert('Please select a client')
      return
    }

    // Validate based on category selection
    if (selectedCategory === 'service') {
      // Service order is required for service-based tickets
      if (!selectedServiceOrder) {
        setServiceOrderError('Please select a service order')
        alert('A service order is required to create a ticket')
        return
      }

      // Check if client has service orders available
      if (serviceOrders.length === 0 && selectedClientId) {
        setServiceOrderError('This client has no active service orders. Please add a service order before creating a ticket.')
        alert('This client has no active service orders')
        return
      }
    }

    try {
      setSubmitting(true)
      setServiceOrderError('')

      // Determine category and related fields based on selection
      let categoryValue: string
      let related_type: string | null = null
      let related_id: string | null = null

      if (selectedCategory === 'billing') {
        // BILLING category - no service order required
        categoryValue = 'BILLING'
        related_type = null
        related_id = null
      } else {
        // Service-based category - service order is required
        if (!selectedServiceOrder) {
          throw new Error('Service order is required for service-based tickets')
        }
        
        // Map service order to category (service ID)
        categoryValue = mapServiceOrderToCategory(
          selectedServiceOrder.type as 'SERVICE' | 'COMPANY_LICENSE' | 'MLO_LICENSE',
          selectedServiceOrder.type === 'SERVICE' ? selectedServiceOrder.id : undefined
        )
        
        // Set related_type and related_id
        if (selectedServiceOrder.type === 'SERVICE') {
          related_type = 'SERVICE'
          related_id = null
        } else if (selectedServiceOrder.type === 'COMPANY_LICENSE') {
          related_type = 'COMPANY_LICENSE_ORDER'
          related_id = selectedServiceOrder.id
        } else if (selectedServiceOrder.type === 'MLO_LICENSE') {
          related_type = 'MLO_LICENSE_ORDER'
          related_id = selectedServiceOrder.id
        }
      }

      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: selectedClientId,
          subject: subject.trim(),
          description: description.trim() || null,
          priority,
          category: categoryValue,
          related_type,
          related_id
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to create ticket' }))
        throw new Error(errorData.error || 'Failed to create ticket')
      }

      const ticket = await response.json()
      alert('✓ Ticket created successfully!')
      router.push('/support-center')
    } catch (error: any) {
      console.error('Error creating ticket:', error)
      alert(`Failed to create ticket: ${error.message || 'Please try again.'}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header title="Create New Ticket" subtitle="Create a new support ticket" />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mb-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Client Selection */}
              {clients.length > 0 && !initialClientId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Client <span className="text-red-500">*</span>
                  </label>
                  {loadingClients ? (
                    <div className="text-sm text-gray-500 dark:text-gray-400 py-2">
                      Loading clients...
                    </div>
                  ) : (
                    <select
                      value={selectedClientId}
                      onChange={(e) => setSelectedClientId(e.target.value)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select a client</option>
                      {clients.map(client => (
                        <option key={client.id} value={client.id}>
                          {client.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Subject */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter ticket subject"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Enter ticket description"
                />
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="LOW">Low</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>

              {/* Category Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Ticket Type <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                    <input
                      type="radio"
                      name="categoryType"
                      value="service"
                      checked={selectedCategory === 'service'}
                      onChange={() => setSelectedCategory('service')}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">Service Order</span>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Ticket related to a specific service</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                    <input
                      type="radio"
                      name="categoryType"
                      value="billing"
                      checked={selectedCategory === 'billing'}
                      onChange={() => setSelectedCategory('billing')}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">Billing</span>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Billing-related ticket (no service order required)</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Service Order Selection - Only show for service type */}
              {selectedClientId && selectedCategory === 'service' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Service Order <span className="text-red-500">*</span>
                  </label>
                  {loadingServiceOrders ? (
                    <div className="text-sm text-gray-500 dark:text-gray-400 py-2">
                      Loading service orders...
                    </div>
                  ) : serviceOrders.length === 0 ? (
                    <div className="p-3 border border-orange-300 dark:border-orange-700 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                      <p className="text-sm text-orange-800 dark:text-orange-200">
                        This client has no active service orders. Please add a service order before creating a ticket.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-3 bg-gray-50 dark:bg-gray-900/50">
                      {serviceOrders.map((order) => (
                        <label
                          key={`${order.type}-${order.id}`}
                          className="flex items-start gap-3 p-2 hover:bg-white dark:hover:bg-gray-800 rounded cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="serviceOrder"
                            checked={selectedServiceOrder?.type === order.type && selectedServiceOrder?.id === order.id}
                            onChange={() => setSelectedServiceOrder({ type: order.type, id: order.id })}
                            className="text-blue-600 focus:ring-blue-500 mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-gray-900 dark:text-white block">{order.displayName}</span>
                            {order.detail && (
                              <span className="text-xs text-gray-500 dark:text-gray-400 block mt-0.5">{order.detail}</span>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                  {serviceOrderError && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">{serviceOrderError}</p>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    !!submitting || 
                    !subject.trim() || 
                    (selectedCategory === 'service' && !selectedServiceOrder) ||
                    (selectedCategory === 'service' && serviceOrders.length === 0 && !!selectedClientId)
                  }
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
