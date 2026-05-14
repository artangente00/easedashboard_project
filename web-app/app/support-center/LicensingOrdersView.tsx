'use client'

import { useState, useEffect, useCallback } from 'react'
import { FileText } from 'lucide-react'
import LicensingOrderListPanel from './LicensingOrderListPanel'
import LicensingOrderDetailPanel from './LicensingOrderDetailPanel'

interface CompanyLicenseOrder {
  id: string
  clientId: string
  clientName: string
  state: string
  licenseName: string
  licenseType?: string | null
  overallStatus: string
  dueDate?: string | null
  easeOwner: string | null
  completionPercent: number
  updatedAt: string | null
  createdAt: string | null
}

export default function LicensingOrdersView() {
  const [orders, setOrders] = useState<CompanyLicenseOrder[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<{ status?: string[] }>({})
  const [isListCollapsed, setIsListCollapsed] = useState(false)

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filters.status && filters.status.length > 0) {
        params.append('status', filters.status[0] ?? '') // API accepts single status
      }

      const response = await fetch(`/api/company-licensing-orders/all?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        const fetchedOrders = data.orders || []
        setOrders(fetchedOrders)

        // Auto-select first order if none selected
        setSelectedOrderId(prev => {
          if (!prev && fetchedOrders.length > 0) {
            return fetchedOrders[0].id
          }
          return prev
        })
      } else {
        console.error('Failed to fetch licensing orders:', response.status, response.statusText)
        setOrders([])
      }
    } catch (error) {
      console.error('Error loading licensing orders:', error)
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const handleOrderUpdate = useCallback(() => {
    // Reload orders when an order is updated
    loadOrders()
  }, [loadOrders])

  return (
    <div className="flex-1 flex overflow-hidden bg-white dark:bg-gray-900">
      {/* Left Panel: Order List */}
      <div className={`${isListCollapsed ? 'w-10' : 'w-80'} flex-shrink-0 border-r border-gray-200 dark:border-gray-700`}>
        <LicensingOrderListPanel
          orders={orders}
          selectedOrderId={selectedOrderId}
          onSelectOrder={setSelectedOrderId}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filters={filters}
          onFilterChange={(newFilters) => setFilters(prev => ({ ...prev, ...newFilters }))}
          onCollapseChange={setIsListCollapsed}
        />
      </div>

      {/* Right Panel: Order Detail */}
      <div className="flex-1 overflow-hidden">
        {selectedOrderId ? (
          <LicensingOrderDetailPanel
            orderId={selectedOrderId}
            clientId={orders.find(o => o.id === selectedOrderId)?.clientId || ''}
            onUpdate={handleOrderUpdate}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900">
            <div className="text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">Select a licensing order to view details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
