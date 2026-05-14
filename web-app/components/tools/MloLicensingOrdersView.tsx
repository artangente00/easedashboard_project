'use client'

import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Plus, Search, Filter, Download, X, Upload, Send, FileText, CheckCircle, Clock, AlertCircle, Calendar, User, Edit, Mail, Phone, ExternalLink } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

// Type definitions
export type MloOrderOverallStatus =
  | 'New'
  | 'In Progress'
  | 'Awaiting LO'
  | 'Awaiting State'
  | 'Deficiency'
  | 'Approved'
  | 'Closed'

export type MloOrderType = 'New State License' | 'Transfer' | 'Reactivation' | 'Sponsorship'

export interface MloLicensingOrder {
  id: string
  clientId: string
  loanOfficerName: string
  loanOfficerNmlsId: string
  loanOfficerEmail?: string
  loanOfficerPhone?: string
  stateCode: string
  stateName: string
  orderType: MloOrderType
  overallStatus: MloOrderOverallStatus
  dueDate?: string
  easeOwner: string
  updatedAt: string
  completionPct: number
  linkedPersonExists: boolean
}

// Mock data
const mockMloOrders: MloLicensingOrder[] = [
  {
    id: '1',
    clientId: 'client-1',
    loanOfficerName: 'John Smith',
    loanOfficerNmlsId: '123456',
    loanOfficerEmail: 'john.smith@example.com',
    loanOfficerPhone: '(555) 123-4567',
    stateCode: 'CO',
    stateName: 'Colorado',
    orderType: 'New State License',
    overallStatus: 'In Progress',
    dueDate: '2025-03-15',
    easeOwner: 'Victor',
    updatedAt: '2025-01-20T10:30:00Z',
    completionPct: 65,
    linkedPersonExists: true
  },
  {
    id: '2',
    clientId: 'client-1',
    loanOfficerName: 'Sarah Johnson',
    loanOfficerNmlsId: '234567',
    loanOfficerEmail: 'sarah.johnson@example.com',
    loanOfficerPhone: '(555) 234-5678',
    stateCode: 'MI',
    stateName: 'Michigan',
    orderType: 'Transfer',
    overallStatus: 'Deficiency',
    dueDate: '2025-02-28',
    easeOwner: 'Miriam',
    updatedAt: '2025-01-18T14:20:00Z',
    completionPct: 45,
    linkedPersonExists: true
  },
  {
    id: '3',
    clientId: 'client-1',
    loanOfficerName: 'Michael Brown',
    loanOfficerNmlsId: '345678',
    loanOfficerEmail: 'michael.brown@example.com',
    loanOfficerPhone: '(555) 345-6789',
    stateCode: 'CA',
    stateName: 'California',
    orderType: 'New State License',
    overallStatus: 'Approved',
    dueDate: '2025-04-10',
    easeOwner: 'Tim',
    updatedAt: '2025-01-10T09:15:00Z',
    completionPct: 100,
    linkedPersonExists: false
  },
  {
    id: '4',
    clientId: 'client-1',
    loanOfficerName: 'Emily Davis',
    loanOfficerNmlsId: '456789',
    loanOfficerEmail: 'emily.davis@example.com',
    loanOfficerPhone: '(555) 456-7890',
    stateCode: 'FL',
    stateName: 'Florida',
    orderType: 'Reactivation',
    overallStatus: 'Awaiting LO',
    dueDate: '2025-05-01',
    easeOwner: 'Victor',
    updatedAt: '2025-01-05T11:00:00Z',
    completionPct: 30,
    linkedPersonExists: true
  },
  {
    id: '5',
    clientId: 'client-1',
    loanOfficerName: 'David Wilson',
    loanOfficerNmlsId: '567890',
    loanOfficerEmail: 'david.wilson@example.com',
    loanOfficerPhone: '(555) 567-8901',
    stateCode: 'TX',
    stateName: 'Texas',
    orderType: 'New State License',
    overallStatus: 'Awaiting State',
    dueDate: '2025-03-20',
    easeOwner: 'Miriam',
    updatedAt: '2025-01-22T16:45:00Z',
    completionPct: 75,
    linkedPersonExists: false
  },
  {
    id: '6',
    clientId: 'client-1',
    loanOfficerName: 'Jessica Martinez',
    loanOfficerNmlsId: '678901',
    loanOfficerEmail: 'jessica.martinez@example.com',
    loanOfficerPhone: '(555) 678-9012',
    stateCode: 'NY',
    stateName: 'New York',
    orderType: 'Transfer',
    overallStatus: 'New',
    dueDate: '2025-04-05',
    easeOwner: 'Tim',
    updatedAt: '2025-01-25T13:30:00Z',
    completionPct: 20,
    linkedPersonExists: true
  },
  {
    id: '7',
    clientId: 'client-1',
    loanOfficerName: 'Robert Taylor',
    loanOfficerNmlsId: '789012',
    loanOfficerEmail: 'robert.taylor@example.com',
    loanOfficerPhone: '(555) 789-0123',
    stateCode: 'AZ',
    stateName: 'Arizona',
    orderType: 'Sponsorship',
    overallStatus: 'Deficiency',
    dueDate: '2025-02-15',
    easeOwner: 'Victor',
    updatedAt: '2025-01-19T08:20:00Z',
    completionPct: 35,
    linkedPersonExists: false
  },
  {
    id: '8',
    clientId: 'client-1',
    loanOfficerName: 'Amanda Anderson',
    loanOfficerNmlsId: '890123',
    loanOfficerEmail: 'amanda.anderson@example.com',
    loanOfficerPhone: '(555) 890-1234',
    stateCode: 'GA',
    stateName: 'Georgia',
    orderType: 'New State License',
    overallStatus: 'In Progress',
    dueDate: '2025-03-30',
    easeOwner: 'Miriam',
    updatedAt: '2025-01-21T15:10:00Z',
    completionPct: 55,
    linkedPersonExists: true
  }
]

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
          className="h-full bg-[#3b82f6] transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[3rem] text-right">
        {percent}%
      </span>
    </div>
  )
}

interface MloLicensingOrdersViewProps {
  clientId: string
}

export default function MloLicensingOrdersView({ clientId }: MloLicensingOrdersViewProps) {
  const { user } = useAuth()
  const [orders, setOrders] = useState<MloLicensingOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<MloLicensingOrder | null>(null)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showCompleted, setShowCompleted] = useState(false)
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [loFilter, setLoFilter] = useState<string>('all')
  const [stateFilter, setStateFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [ownerFilter, setOwnerFilter] = useState<string>('all')

  // Load orders from API
  useEffect(() => {
    loadOrders()
  }, [clientId, showCompleted])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (showCompleted) params.append('includeClosed', 'true')

      const response = await fetch(`/api/mlo-licensing/${clientId}?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        // Map API response to component format
        const mappedOrders = data.orders.map((o: any) => ({
          id: o.id,
          clientId: o.clientId,
          loanOfficerName: o.loanOfficerName,
          loanOfficerNmlsId: o.loanOfficerNmlsId,
          loanOfficerEmail: o.loanOfficerEmail,
          loanOfficerPhone: o.loanOfficerPhone,
          stateCode: o.stateCode,
          stateName: o.stateName,
          orderType: o.orderType,
          overallStatus: o.overallStatus,
          dueDate: o.dueDate,
          easeOwner: o.easeOwner || o.easeOwnerId,
          updatedAt: o.updatedAt,
          completionPct: o.completionPct,
          linkedPersonExists: o.linkedPersonExists
        }))
        setOrders(mappedOrders)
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
    const owners = new Set(orders.map(o => o.easeOwner).filter(Boolean))
    return Array.from(owners).sort()
  }, [orders])

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = searchQuery === '' ||
        order.loanOfficerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.loanOfficerNmlsId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.stateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.stateCode.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesLo = loFilter === 'all' || order.loanOfficerName === loFilter
      const matchesState = stateFilter === 'all' || order.stateName === stateFilter
      const matchesStatus = statusFilter === 'all' || order.overallStatus === statusFilter
      const matchesOwner = ownerFilter === 'all' || order.easeOwner === ownerFilter

      return matchesSearch && matchesLo && matchesState && matchesStatus && matchesOwner
    })
  }, [orders, searchQuery, loFilter, stateFilter, statusFilter, ownerFilter])

  const handleRowClick = async (order: MloLicensingOrder) => {
    try {
      // Fetch full order details with activities and documents
      const response = await fetch(`/api/mlo-licensing/order/${order.id}`)
      if (response.ok) {
        const data = await response.json()
        setSelectedOrder(data.order)
        setShowDetailDrawer(true)
      } else {
        console.error('Error loading order details:', await response.text())
        // Fallback to basic order data
        setSelectedOrder(order)
        setShowDetailDrawer(true)
      }
    } catch (error) {
      console.error('Error loading order details:', error)
      // Fallback to basic order data
      setSelectedOrder(order)
      setShowDetailDrawer(true)
    }
  }

  const handleCloseDrawer = () => {
    setShowDetailDrawer(false)
    setSelectedOrder(null)
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">MLO Licensing Orders</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage state license applications and transfers for loan officers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className={`px-4 py-2 border rounded-lg text-sm transition-colors ${
              showCompleted
                ? 'bg-[#3b82f6] text-white border-[#3b82f6]'
                : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            {showCompleted ? 'Show Active Orders' : 'Show Completed Orders'}
          </button>
        </div>
        {!isClientViewer && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => console.log('Filter clicked')}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filter
            </button>
            <button
              onClick={() => console.log('Export clicked')}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-[#3b82f6] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add New MLO License Order
            </button>
          </div>
        )}
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by LO name, NMLS ID, or state"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
        <select
          value={loFilter}
          onChange={(e) => setLoFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
        >
          <option value="all">Loan Officer [All]</option>
          {allLoanOfficers.map(lo => (
            <option key={lo} value={lo}>{lo}</option>
          ))}
        </select>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
        >
          <option value="all">State [All]</option>
          {allStates.map(state => (
            <option key={state} value={state}>{state}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
        >
          <option value="all">Status [All]</option>
          {allStatuses.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
        >
          <option value="all">Assigned To [All]</option>
          {allOwners.map(owner => (
            <option key={owner} value={owner}>{owner}</option>
          ))}
        </select>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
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
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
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
                      {order.easeOwner}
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

      {/* Detail Drawer */}
      {showDetailDrawer && selectedOrder && (
        <MloOrderDetailDrawer
          order={selectedOrder}
          onClose={handleCloseDrawer}
          onUpdate={(updatedOrder) => {
            setSelectedOrder(updatedOrder)
            // Update in list
            setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o))
            // Reload to get fresh data
            loadOrders()
          }}
        />
      )}

      {/* Add Modal Placeholder */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add New MLO License Order</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              Add MLO License Order form will be implemented in Phase 2.
            </p>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Detail Drawer Component
function MloOrderDetailDrawer({
  order,
  onClose,
  onUpdate
}: {
  order: MloLicensingOrder & { activities?: any[]; documents?: any[]; internalNotes?: string; clientNotes?: string }
  onClose: () => void
  onUpdate?: (updatedOrder: MloLicensingOrder) => void
}) {
  const [internalNotes, setInternalNotes] = useState(order.internalNotes || '')
  const [clientNotes, setClientNotes] = useState(order.clientNotes || '')
  const [overallStatus, setOverallStatus] = useState<MloOrderOverallStatus>(order.overallStatus as MloOrderOverallStatus)
  const [completionPct, setCompletionPct] = useState(order.completionPct || 0)
  const [saving, setSaving] = useState(false)

  // Mock data for components
  const componentStatuses = {
    applicationDraft: 'In Progress',
    preLicensingEducation: 'Completed',
    safeExam: 'Completed',
    backgroundChecks: 'In Progress',
    stateSpecificRequirements: 'Not Started',
    sponsorship: 'Pending',
    additionalDocs: 'Not Started'
  }

  // Mock existing licensed states
  const existingLicensedStates = ['MI', 'FL', 'TX', 'CA']

  // Mock checklist items
  const [checklistItems, setChecklistItems] = useState([
    { id: '1', title: 'Collect LO personal information form', completed: true },
    { id: '2', title: 'Upload ID (driver\'s license / passport)', completed: true },
    { id: '3', title: 'Confirm PE completion & certificates', completed: true },
    { id: '4', title: 'Confirm SAFE exam passed', completed: true },
    { id: '5', title: 'Confirm background & credit check cleared', completed: false },
    { id: '6', title: 'Submit MU4 and state-specific forms', completed: false },
    { id: '7', title: 'Confirm sponsorship active in NMLS', completed: false },
    { id: '8', title: 'Confirm license shows Active in NMLS', completed: false }
  ])

  const handleStatusChange = async (newStatus: MloOrderOverallStatus) => {
    setOverallStatus(newStatus)
    try {
      setSaving(true)
      const response = await fetch(`/api/mlo-licensing/order/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          overallStatus: newStatus
        })
      })

      if (response.ok) {
        const data = await response.json()
        if (onUpdate) {
          onUpdate(data.order)
        }
      } else {
        // Revert on error
        setOverallStatus(order.overallStatus as MloOrderOverallStatus)
        const error = await response.json()
        alert(error.error || 'Failed to update status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      setOverallStatus(order.overallStatus as MloOrderOverallStatus)
      alert('Failed to update status')
    } finally {
      setSaving(false)
    }
  }

  const handleNotesSave = async (type: 'internal' | 'client') => {
    try {
      const response = await fetch(`/api/mlo-licensing/order/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          internalNotes: type === 'internal' ? internalNotes : undefined,
          clientNotes: type === 'client' ? clientNotes : undefined
        })
      })

      if (response.ok) {
        const data = await response.json()
        if (onUpdate) {
          onUpdate(data.order)
        }
      }
    } catch (error) {
      console.error('Error saving notes:', error)
    }
  }

  const handleChecklistToggle = async (itemId: string) => {
    const updatedItems = checklistItems.map(item =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    )
    setChecklistItems(updatedItems)

    const completed = updatedItems.filter(item => item.completed).length
    const total = updatedItems.length
    const newPct = Math.round((completed / total) * 100)
    setCompletionPct(newPct)

    try {
      await fetch(`/api/mlo-licensing/order/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          completionPct: newPct
        })
      })
    } catch (error) {
      console.error('Error updating completion:', error)
    }
  }

  const activities = order.activities || []
  const documents = order.documents || []
  const completedSteps = checklistItems.filter(item => item.completed).length
  const totalSteps = checklistItems.length

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      <div className="ml-auto w-full max-w-3xl bg-white dark:bg-gray-800 h-full overflow-y-auto shadow-xl">
        {/* Drawer Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{order.loanOfficerName}</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">NMLS #{order.loanOfficerNmlsId}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-4">
            <div className="flex items-center gap-2">
              <span className="font-medium">{order.stateName}</span>
              <span className="px-1.5 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded">
                {order.stateCode}
              </span>
            </div>
            <span>{order.orderType}</span>
            <select
              value={overallStatus}
              onChange={(e) => handleStatusChange(e.target.value as MloOrderOverallStatus)}
              disabled={saving}
              className="px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50"
            >
              {['New', 'In Progress', 'Awaiting LO', 'Awaiting State', 'Deficiency', 'Approved', 'Closed'].map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            {order.dueDate && <span>Due: {new Date(order.dueDate).toLocaleDateString()}</span>}
            {order.easeOwner && <span>Owner: {order.easeOwner}</span>}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => console.log('Send Update to LO clicked')}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Send className="w-4 h-4" />
              Send Update to LO
            </button>
            <button
              onClick={() => console.log('Send Update to Client clicked')}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Send className="w-4 h-4" />
              Send Update to Client
            </button>
            <button
              onClick={() => console.log('Upload Document clicked')}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Upload Document
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Header Summary Card */}
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Linked to People:</span>
                {order.linkedPersonExists ? (
                  <span className="ml-2 text-[#3b82f6] hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer">
                    Yes (View Person)
                  </span>
                ) : (
                  <span className="ml-2 text-gray-900 dark:text-white">
                    No – LO will be added to People when approved.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* LO Snapshot */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Loan Officer Snapshot</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Name</div>
                <div className="text-sm font-medium text-gray-900 dark:text-white">{order.loanOfficerName}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">NMLS ID</div>
                <div className="text-sm font-medium text-gray-900 dark:text-white">{order.loanOfficerNmlsId}</div>
              </div>
              {order.loanOfficerEmail && (
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Email</div>
                  <div className="text-sm font-medium text-gray-900 dark:text-white">{order.loanOfficerEmail}</div>
                </div>
              )}
              {order.loanOfficerPhone && (
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Phone</div>
                  <div className="text-sm font-medium text-gray-900 dark:text-white">{order.loanOfficerPhone}</div>
                </div>
              )}
              <div className="col-span-2">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Existing Licensed States</div>
                <div className="flex flex-wrap gap-2">
                  {existingLicensedStates.map(state => (
                    <span
                      key={state}
                      className="px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded"
                    >
                      {state}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Component Status Grid */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Licensing Steps for {order.stateCode}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Application Draft (MU4)</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.applicationDraft}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pre-Licensing Education (PE)</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.preLicensingEducation}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Testing / SAFE Exam</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.safeExam}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Background & Credit Checks</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.backgroundChecks}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">State-Specific Requirements</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.stateSpecificRequirements}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sponsorship in NMLS</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.sponsorship}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Additional Docs / Attestations</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Status: {componentStatuses.additionalDocs}</div>
              </div>
            </div>
          </div>

          {/* Requirements Checklist */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Requirements Checklist</h3>
            <div className="space-y-3">
              {checklistItems.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => handleChecklistToggle(item.id)}
                    className="mt-1 h-4 w-4 text-[#3b82f6] border-gray-300 rounded focus:ring-[#3b82f6]"
                  />
                  <div className="flex-1 text-sm font-medium text-gray-900 dark:text-white">
                    {item.title}
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => console.log('Add Custom Task clicked')}
              className="mt-4 flex items-center gap-2 text-sm text-[#3b82f6] hover:text-blue-700 dark:hover:text-blue-400"
            >
              <Plus className="w-4 h-4" />
              Add Custom Task
            </button>
          </div>

          {/* Documents */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Documents</h3>
            <div
              className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center cursor-pointer hover:border-[#A3CF58] transition-colors mb-4"
              onClick={() => console.log('Upload area clicked')}
            >
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 dark:text-gray-400">Drop files here or click to upload (placeholder – Phase 2)</p>
            </div>
            <div className="space-y-2">
              {documents.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No documents uploaded yet.</p>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{doc.fileName}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {doc.fileType || 'Document'} • {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : 'Unknown date'}
                        </div>
                      </div>
                    </div>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#3b82f6] hover:text-blue-700 dark:hover:text-blue-400"
                    >
                      View
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Internal Notes (EASE Only)
              </label>
              <textarea
                rows={6}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                onBlur={() => handleNotesSave('internal')}
                placeholder="Internal notes visible only to EASE team."
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                LO / Client-Facing Notes
              </label>
              <textarea
                rows={6}
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                onBlur={() => handleNotesSave('client')}
                placeholder="Notes that may be visible to LO or client."
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              />
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Timeline</h3>
            <div className="space-y-4">
              {activities.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No activities recorded yet.</p>
              ) : (
                activities.map((activity, index) => (
                  <div key={activity.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 bg-[#3b82f6] rounded-full mt-1" />
                      {index < activities.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-200 dark:bg-gray-700 mt-2" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {activity.message}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {activity.timestamp ? new Date(activity.timestamp).toLocaleDateString() : 'Unknown date'}
                        {activity.userName && ` by ${activity.userName}`}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Completion Summary */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Completion Summary</h3>
            <div className="flex items-center gap-6">
              <div className="flex-shrink-0">
                <div className="relative w-24 h-24">
                  <svg className="transform -rotate-90 w-24 h-24">
                    <circle
                      cx="48"
                      cy="48"
                      r="44"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className="text-gray-200 dark:text-gray-700"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r="44"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${(completionPct / 100) * 276.46} 276.46`}
                      className="text-[#3b82f6]"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">{completionPct}%</span>
                  </div>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {completedSteps} of {totalSteps} steps completed
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Overall progress: {completionPct}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

