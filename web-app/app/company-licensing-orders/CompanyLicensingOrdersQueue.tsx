'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Filter, Download, ExternalLink, AlertCircle, Users, ArrowUpDown, HelpCircle, ChevronUp, ChevronDown } from 'lucide-react'
import OrdersMap from './components/OrdersMap'

// Type definitions
export interface CompanyLicenseOrder {
  id: string
  clientId: string
  clientName: string
  state: string
  licenseName: string
  overallStatus: string
  dueDate: string | null
  easeOwner: string | null
  updatedAt: string | null
  completionPercent: number
}

// Status Badge Component
function StatusBadge({ status }: { status: string }) {
  const getStatusColor = (status: string) => {
    const redStatuses = ['Not Submitted', 'Outstanding Items', 'Not Ordered', 'Action Needed']
    const yellowStatuses = ['Pending', 'App in Progress', 'State Conditions Pending', 'Ordered']
    const greenStatuses = ['Submitted', 'Approved', 'Received', 'No Action/Same License']
    const grayStatuses = ['Not Required', 'Approved-Inactive', 'Deficiency']

    if (redStatuses.includes(status)) {
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    }
    if (yellowStatuses.includes(status)) {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
    }
    if (greenStatuses.includes(status)) {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    }
    if (grayStatuses.includes(status)) {
      return 'bg-gray-500 text-white dark:bg-gray-600 dark:text-white'
    }
    return 'bg-gray-500 text-white dark:bg-gray-600 dark:text-white'
  }

  return (
    <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(status)}`}>
      {status}
    </span>
  )
}

// Completion Bar Component
function CompletionBar({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
        <div
          className="h-full bg-[#035F9E] transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[3rem] text-right">
        {percent}%
      </span>
    </div>
  )
}

export default function CompanyLicensingOrdersQueue() {
  const router = useRouter()
  const [orders, setOrders] = useState<CompanyLicenseOrder[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [clientFilter, setClientFilter] = useState<string>('all')
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'all-orders' | 'deficiencies' | 'pending' | 'approved'>('all-orders')
  
  // Sorting state
  const [sortField, setSortField] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Load orders from API
  const loadOrders = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (ownerFilter !== 'all') params.append('ownerId', ownerFilter)
      if (clientFilter !== 'all') params.append('clientId', clientFilter)
      if (searchQuery) params.append('search', searchQuery)

      const response = await fetch(`/api/company-licensing-orders/all?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setOrders(data.orders)
      } else {
        console.error('Error loading orders:', await response.text())
      }
    } catch (error) {
      console.error('Error loading orders:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, ownerFilter, clientFilter])

  // Get unique values for filters
  const allStatuses = useMemo(() => {
    const statuses = new Set(orders.map(o => o.overallStatus))
    return Array.from(statuses).sort()
  }, [orders])

  const allOwners = useMemo(() => {
    const owners = new Set(orders.map(o => o.easeOwner).filter((owner): owner is string => owner !== null && owner !== undefined))
    return Array.from(owners).sort()
  }, [orders])

  const allClients = useMemo(() => {
    const clients = new Set(orders.map(o => o.clientName))
    return Array.from(clients).sort()
  }, [orders])

  // Handle sorting
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  // Filter and sort orders
  const filteredOrders = useMemo(() => {
    let filtered = orders

    // Apply tab filter
    if (activeTab === 'deficiencies') {
      filtered = filtered.filter(o => o.overallStatus === 'Deficiency')
    } else if (activeTab === 'pending') {
      filtered = filtered.filter(o => o.overallStatus === 'Submitted' || o.overallStatus === 'Pending')
    } else if (activeTab === 'approved') {
      filtered = filtered.filter(o => o.overallStatus === 'Approved')
    }

    // Apply other filters
    filtered = filtered.filter(order => {
      const matchesSearch = searchQuery === '' ||
        order.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.licenseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.overallStatus.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.clientName.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesState = !selectedState || order.state === selectedState
      const matchesStatus = statusFilter === 'all' || order.overallStatus === statusFilter
      const matchesClient = clientFilter === 'all' || order.clientName === clientFilter
      const matchesOwner = ownerFilter === 'all' || order.easeOwner === ownerFilter
      
      return matchesSearch && matchesState && matchesStatus && matchesClient && matchesOwner
    })

    // Apply sorting
    if (sortField) {
      filtered = [...filtered].sort((a, b) => {
        let aVal: any
        let bVal: any
        
        switch (sortField) {
          case 'client':
            aVal = a.clientName || ''
            bVal = b.clientName || ''
            break
          case 'state':
            aVal = a.state || ''
            bVal = b.state || ''
            break
          case 'licenseName':
            aVal = a.licenseName || ''
            bVal = b.licenseName || ''
            break
          case 'status':
            aVal = a.overallStatus || ''
            bVal = b.overallStatus || ''
            break
          case 'dueDate':
            aVal = a.dueDate ? new Date(a.dueDate).getTime() : 0
            bVal = b.dueDate ? new Date(b.dueDate).getTime() : 0
            break
          case 'easeOwner':
            aVal = a.easeOwner || ''
            bVal = b.easeOwner || ''
            break
          case 'completion':
            aVal = a.completionPercent || 0
            bVal = b.completionPercent || 0
            break
          case 'updated':
            aVal = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
            bVal = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
            break
          default:
            return 0
        }
        
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortDirection === 'asc' 
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal)
        } else {
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
        }
      })
    }

    return filtered
  }, [orders, searchQuery, activeTab, selectedState, statusFilter, clientFilter, ownerFilter, sortField, sortDirection])

  // Reload when search changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) {
        loadOrders()
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleRowClick = async (order: CompanyLicenseOrder) => {
    // Navigate to Company Licensing Order Service order page with the specific order open
    router.push(`/clients/${order.clientId}/services/company-licensing?companyOrderId=${order.id}`)
  }

  const handleViewClient = (e: React.MouseEvent<HTMLButtonElement>, clientId: string) => {
    e.stopPropagation()
    router.push(`/clients/${clientId}`)
  }

  // Calculate statistics
  const stats = useMemo(() => {
    const total = orders.length
    const deficiencies = orders.filter(o => o.overallStatus === 'Deficiency').length
    const pending = orders.filter(o => o.overallStatus === 'Submitted' || o.overallStatus === 'Pending').length
    const approved = orders.filter(o => o.overallStatus === 'Approved').length
    const averageCompletion = orders.length > 0
      ? Math.round(orders.reduce((sum, o) => sum + o.completionPercent, 0) / orders.length)
      : 0

    return { total, deficiencies, pending, approved, averageCompletion }
  }, [orders])

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-6 py-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Company Licensing Orders</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Centralized queue for all company licensing orders across all clients
              </p>
            </div>
            <button
              onClick={() => console.log('Add new order')}
              className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors font-medium"
            >
              <Plus className="w-5 h-5" />
              Add Order
            </button>
          </div>
        </div>

        {/* Upper Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Left Panel: Orders Distribution Map */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <OrdersMap
              orders={orders}
              selectedState={selectedState}
              onStateClick={setSelectedState}
            />
          </div>

          {/* Right Panel: Notifications Center */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notifications Center</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {stats.deficiencies} order{stats.deficiencies !== 1 ? 's' : ''} with deficiencies
                  </span>
                </div>
                <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
                  Review
                </button>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {stats.pending} pending order{stats.pending !== 1 ? 's' : ''} require attention
                  </span>
                </div>
                <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
                  Show
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Section: Orders Queue */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
          {/* Tabs */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              {[
                { id: 'all-orders' as const, label: 'All Orders' },
                { id: 'deficiencies' as const, label: 'Deficiencies' },
                { id: 'pending' as const, label: 'Pending' },
                { id: 'approved' as const, label: 'Approved' },
              ].map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      py-4 px-1 border-b-2 font-medium text-sm transition-colors
                      ${
                        isActive
                          ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                      }
                    `}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="p-6">
            {/* Title and Description */}
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Company Licensing Orders Queue</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Manage all company licensing orders from a centralized location. Click any order to view details and make updates.
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Note: Order status is updated in real-time. If you have a correction or a question about the data you see here, please contact us.
              </p>
            </div>

            {/* Search and Filter Bar */}
            <div className="mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Entity
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search company name"
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Jurisdiction
                  </label>
                  <input
                    type="text"
                    value={selectedState || ''}
                    onChange={(e) => setSelectedState(e.target.value || null)}
                    placeholder="Type to search"
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All Statuses</option>
                    {allStatuses.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Client
                  </label>
                  <select
                    value={clientFilter}
                    onChange={(e) => setClientFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All Clients</option>
                    {allClients.map(client => (
                      <option key={client} value={client}>{client}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => console.log('More filters')}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  More Filters
                </button>
                <button
                  onClick={() => {
                    setSearchQuery('')
                    setStatusFilter('all')
                    setClientFilter('all')
                    setSelectedState(null)
                  }}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white underline"
                >
                  Clear Filters
                </button>
                <div className="ml-auto">
                  <button
                    onClick={() => console.log('Export clicked')}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download List
                  </button>
                </div>
              </div>
            </div>

          {/* Main Table */}
          <div className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('client')}
                    >
                      <div className="flex items-center gap-1">
                        CLIENT
                        {sortField === 'client' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('state')}
                    >
                      <div className="flex items-center gap-1">
                        STATE
                        {sortField === 'state' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('licenseName')}
                    >
                      <div className="flex items-center gap-1">
                        LICENSE NAME
                        {sortField === 'licenseName' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('status')}
                    >
                      <div className="flex items-center gap-1">
                        OVERALL STATUS
                        {sortField === 'status' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                        <div title="Current status of the licensing order" className="inline-flex">
                          <HelpCircle className="w-3 h-3 opacity-50 ml-1" />
                        </div>
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('dueDate')}
                    >
                      <div className="flex items-center gap-1">
                        DUE DATE
                        {sortField === 'dueDate' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                        <div title="Date when the order is due" className="inline-flex">
                          <HelpCircle className="w-3 h-3 opacity-50 ml-1" />
                        </div>
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('easeOwner')}
                    >
                      <div className="flex items-center gap-1">
                        EASE OWNER
                        {sortField === 'easeOwner' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('completion')}
                    >
                      <div className="flex items-center gap-1">
                        % COMPLETE
                        {sortField === 'completion' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                      onClick={() => handleSort('updated')}
                    >
                      <div className="flex items-center gap-1">
                        UPDATED
                        {sortField === 'updated' ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        )}
                        <div title="Last update date" className="inline-flex">
                          <HelpCircle className="w-3 h-3 opacity-50 ml-1" />
                        </div>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                        No license orders found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        onClick={() => handleRowClick(order)}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div>
                              <div className="text-sm font-semibold text-gray-900 dark:text-white">
                                {order.clientName}
                              </div>
                            </div>
                            <button
                              onClick={(e) => handleViewClient(e, order.clientId)}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                              title="View Client Profile"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900 dark:text-white">
                            {order.state}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {order.licenseName}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge status={order.overallStatus} />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {order.dueDate ? new Date(order.dueDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {order.easeOwner || '—'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <CompletionBar percent={order.completionPercent} />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {order.updatedAt ? new Date(order.updatedAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : '—'}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}





