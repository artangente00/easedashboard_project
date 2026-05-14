'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Filter, Download, X, Upload, Send, FileText, ExternalLink } from 'lucide-react'
import Header from '@/components/Header'
import MloLicensingOrdersView from '@/components/tools/MloLicensingOrdersView'

// Type definitions matching MloLicensingOrdersView
export type MloOrderOverallStatus =
  | 'New'
  | 'In Progress'
  | 'Awaiting LO'
  | 'Awaiting State'
  | 'Deficiency'
  | 'Approved'
  | 'Closed'

export interface MloLicensingOrder {
  id: string
  clientId: string
  clientName: string
  loanOfficerName: string
  loanOfficerNmlsId: string
  loanOfficerEmail?: string
  loanOfficerPhone?: string
  stateCode: string
  stateName: string
  orderType: string
  overallStatus: MloOrderOverallStatus
  dueDate?: string
  easeOwner: string | null
  updatedAt: string
  completionPct: number
  linkedPersonExists: boolean
}

// Status Badge Component
function MloStatusBadge({ status }: { status: MloOrderOverallStatus }) {
  const getStatusColor = (status: MloOrderOverallStatus) => {
    switch (status) {
      case 'Deficiency':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'In Progress':
      case 'Awaiting LO':
      case 'Awaiting State':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'Approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'New':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'Closed':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(status)}`}>
      {status}
    </span>
  )
}

// Completion Bar Component
function MloCompletionBar({ percent }: { percent: number }) {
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

export default function MloLicensingOrdersQueue() {
  const router = useRouter()
  const [orders, setOrders] = useState<MloLicensingOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<MloLicensingOrder | null>(null)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showCompleted, setShowCompleted] = useState(false)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [loFilter, setLoFilter] = useState<string>('all')
  const [stateFilter, setStateFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [clientFilter, setClientFilter] = useState<string>('all')

  // Load orders from API
  useEffect(() => {
    loadOrders()
  }, [showCompleted, statusFilter, ownerFilter, clientFilter])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (showCompleted) params.append('includeClosed', 'true')
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (ownerFilter !== 'all') params.append('ownerId', ownerFilter)
      if (clientFilter !== 'all') params.append('clientId', clientFilter)
      if (searchQuery) params.append('search', searchQuery)

      const response = await fetch(`/api/mlo-licensing-orders/all?${params.toString()}`)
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

  // Get unique values for filters
  const allLoanOfficers = useMemo(() => {
    const los = new Set(orders.map(o => o.loanOfficerName))
    return Array.from(los).sort()
  }, [orders])

  const allStates = useMemo(() => {
    const states = new Set(orders.map(o => o.stateName))
    return Array.from(states).sort()
  }, [orders])

  const allStatuses: MloOrderOverallStatus[] = ['New', 'In Progress', 'Awaiting LO', 'Awaiting State', 'Deficiency', 'Approved', 'Closed']

  const allOwners = useMemo(() => {
    const owners = new Set(orders.map(o => o.easeOwner).filter((owner): owner is string => owner !== null && owner !== undefined))
    return Array.from(owners).sort()
  }, [orders])

  const allClients = useMemo(() => {
    const clients = new Set(orders.map(o => o.clientName))
    return Array.from(clients).sort()
  }, [orders])

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = searchQuery === '' ||
        order.loanOfficerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.loanOfficerNmlsId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.stateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.stateCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.clientName.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesLo = loFilter === 'all' || order.loanOfficerName === loFilter
      const matchesState = stateFilter === 'all' || order.stateName === stateFilter
      const matchesStatus = statusFilter === 'all' || order.overallStatus === statusFilter
      const matchesOwner = ownerFilter === 'all' || order.easeOwner === ownerFilter
      const matchesClient = clientFilter === 'all' || order.clientName === clientFilter

      return matchesSearch && matchesLo && matchesState && matchesStatus && matchesOwner && matchesClient
    })
  }, [orders, searchQuery, loFilter, stateFilter, statusFilter, ownerFilter, clientFilter])

  // Reload when search changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) {
        loadOrders()
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleRowClick = async (order: MloLicensingOrder) => {
    // Navigate to client profile with MLO licensing tab open
    router.push(`/clients/${order.clientId}?tab=licensing&mloOrderId=${order.id}`)
  }

  const handleViewClient = (e: React.MouseEvent, clientId: string) => {
    e.stopPropagation()
    router.push(`/clients/${clientId}`)
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="MLO Licensing Orders" 
        subtitle="Centralized queue for all MLO licensing orders across all clients"
      />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">MLO Licensing Orders Queue</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Manage all MLO licensing orders from a centralized location. Click any order to view details and make updates.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCompleted(!showCompleted)}
                className={`px-4 py-2 border rounded-lg text-sm transition-colors ${
                  showCompleted
                    ? 'bg-[#035F9E] text-white border-[#035F9E]'
                    : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {showCompleted ? 'Show Active Orders' : 'Show Completed Orders'}
              </button>
              <button
                onClick={() => console.log('Export clicked')}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>
          </div>

          {/* Filter Row */}
          <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by LO name, NMLS ID, state, or client"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Client [All]</option>
              {allClients.map(client => (
                <option key={client} value={client}>{client}</option>
              ))}
            </select>
            <select
              value={loFilter}
              onChange={(e) => setLoFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Loan Officer [All]</option>
              {allLoanOfficers.map(lo => (
                <option key={lo} value={lo}>{lo}</option>
              ))}
            </select>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">State [All]</option>
              {allStates.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Status [All]</option>
              {allStatuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Assigned To [All]</option>
              {allOwners.map(owner => (
                <option key={owner} value={owner || ''}>{owner || ''}</option>
              ))}
            </select>
          </div>

          {/* Main Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Client</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Loan Officer</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">State</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Order Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Overall Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">EASE Owner</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">% Complete</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No MLO license orders found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        onClick={() => handleRowClick(order)}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {order.clientName}
                            </span>
                            <button
                              onClick={(e) => handleViewClient(e, order.clientId)}
                              className="text-[#035F9E] hover:text-blue-700 dark:hover:text-blue-400"
                              title="View Client Profile"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {order.loanOfficerName}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            NMLS #{order.loanOfficerNmlsId}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">{order.stateName}</span>
                            <span className="px-1.5 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded">
                              {order.stateCode}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {order.orderType}
                        </td>
                        <td className="px-4 py-3">
                          <MloStatusBadge status={order.overallStatus} />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {order.dueDate ? new Date(order.dueDate).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {order.easeOwner || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <MloCompletionBar percent={order.completionPct} />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {new Date(order.updatedAt).toLocaleDateString()}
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
  )
}





