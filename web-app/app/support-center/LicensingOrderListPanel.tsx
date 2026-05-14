'use client'

import { useState, useMemo, useEffect } from 'react'
import { Search, ChevronDown, ChevronLeft, ChevronRight, AlertCircle, Clock, User, Building2 } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'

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

interface LicensingOrderListPanelProps {
  orders: CompanyLicenseOrder[]
  selectedOrderId: string | null
  onSelectOrder: (orderId: string) => void
  loading: boolean
  searchQuery?: string
  onSearchChange?: (query: string) => void
  filters?: {
    status?: string[]
  }
  onFilterChange?: (filters: any) => void
  onCollapseChange?: (collapsed: boolean) => void
}

export default function LicensingOrderListPanel({
  orders,
  selectedOrderId,
  onSelectOrder,
  loading,
  searchQuery = '',
  onSearchChange,
  filters,
  onFilterChange,
  onCollapseChange
}: LicensingOrderListPanelProps) {
  const [showSavedViews, setShowSavedViews] = useState(false)
  const [localSearch, setLocalSearch] = useState(searchQuery)
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Notify parent when collapse state changes
  useEffect(() => {
    onCollapseChange?.(isCollapsed)
  }, [isCollapsed, onCollapseChange])

  // Saved views for licensing orders
  const savedViews = useMemo(() => [
    { id: 'all_open', label: 'All Open', filter: { status: ['Not Started', 'In Progress', 'Deficiency', 'Submitted'] } },
    { id: 'deficiency', label: 'Deficiency', filter: { status: ['Deficiency'] } },
    { id: 'not_started', label: 'Not Started', filter: { status: ['Not Started'] } },
    { id: 'in_progress', label: 'In Progress', filter: { status: ['In Progress'] } },
    { id: 'submitted', label: 'Submitted', filter: { status: ['Submitted'] } },
    { id: 'approved', label: 'Approved', filter: { status: ['Approved'] } },
    { id: 'all', label: 'All Orders', filter: {} }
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

  // Filter orders by search query
  const filteredOrders = useMemo(() => {
    let filtered = orders
    
    if (localSearch.trim()) {
      const query = localSearch.toLowerCase()
      filtered = filtered.filter(order => 
        order.state.toLowerCase().includes(query) ||
        order.licenseName.toLowerCase().includes(query) ||
        order.clientName.toLowerCase().includes(query) ||
        (order.licenseType && order.licenseType.toLowerCase().includes(query))
      )
    }

    if (filters?.status && filters.status.length > 0) {
      filtered = filtered.filter(order => filters.status!.includes(order.overallStatus))
    }

    return filtered
  }, [orders, localSearch, filters])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Not Started':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'Deficiency':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'Submitted':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'Approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'Closed':
        return 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
    }
  }

  if (isCollapsed) {
    return (
      <div className="w-10 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col items-center py-4">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
          title="Expand order list"
          aria-label="Expand order list"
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
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Licensing Orders</h2>
            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title="Collapse order list"
              aria-label="Collapse order list"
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
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Licensing Orders</h2>
            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title="Collapse order list"
              aria-label="Collapse order list"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          <p>No licensing orders found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Saved Views and Search */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Licensing Orders</h2>
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
            title="Collapse order list"
            aria-label="Collapse order list"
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
            placeholder="Search orders..."
            value={localSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Order List */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700">
        {filteredOrders.length === 0 ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
            {localSearch ? 'No orders match your search' : 'No orders found'}
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isSelected = selectedOrderId === order.id
            const lastActivity = order.updatedAt 
              ? formatRelativeTime(order.updatedAt)
              : formatRelativeTime(order.createdAt || '')
            
            // Build order title/subject
            const orderTitle = `${order.state} - ${order.licenseName}${order.licenseType ? ` (${order.licenseType})` : ''}`
            const hasDeficiency = order.overallStatus === 'Deficiency'
            const isUnassigned = !order.easeOwner

            return (
              <button
                key={order.id}
                onClick={() => onSelectOrder(order.id)}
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
                      {/* Deficiency Warning */}
                      {hasDeficiency && (
                        <span title="Deficiency">
                          <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 flex-shrink-0" />
                        </span>
                      )}
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                        {order.clientName}
                      </span>
                    </div>
                    <h3 className={`font-medium text-sm ${isSelected ? 'text-[#035F9E]' : 'text-gray-900 dark:text-white'}`}>
                      {orderTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className={`px-1.5 py-0.5 text-xs font-medium rounded-full ${getStatusColor(order.overallStatus)}`}>
                      {order.overallStatus}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500 mb-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      Company Licensing Orders
                    </span>
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                      NORMAL
                    </span>
                    {order.easeOwner && (
                      <>
                        <span className="text-gray-400">•</span>
                        <span className="text-xs">
                          {order.easeOwner}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5 text-gray-500 dark:text-gray-400" />
                    <span>{lastActivity}</span>
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}




