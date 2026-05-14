'use client'

import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Plus, Search, Filter, Download, X, Upload, Send, FileText, CheckCircle, Clock, AlertCircle, Calendar, User, Edit, ChevronDown, Trash2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import CompanyLicenseOrderEmailModal from './CompanyLicenseOrderEmailModal'

// Type definitions
export type ComponentStatus =
  | 'Not Submitted'
  | 'App in Progress'
  | 'State Conditions Pending'
  | 'Submitted'
  | 'Approved'
  | 'Outstanding Items'
  | 'Approved-Inactive'
  | 'Not Ordered'
  | 'Ordered'
  | 'Not Required'
  | 'Received'
  | 'Pending'
  | 'Reapply for Lender'
  | 'No Action/Same License'
  | 'Broker & Lender Required'
  | 'Action Needed'

export interface LicenseComponents {
  mortgageLicense: ComponentStatus
  nmlsAcn: ComponentStatus
  sosNameChange: ComponentStatus
  nonDelActivity: ComponentStatus
  qualifiedIndividual: ComponentStatus
  foreignEntity: ComponentStatus
  suretyBond: ComponentStatus
}

export interface CompanyLicenseOrder {
  id: string
  state: string
  licenseName: string
  overallStatus: string
  dueDate: string | null // ISO string
  easeOwner: string | null
  updatedAt: string | null
  completionPercent: number
  components: LicenseComponents
  internalNotes?: string | null
  clientNotes?: string | null
  activities?: Array<{
    id: string
    timestamp: string | null
    userName: string | null
    message: string
  }>
  documents?: Array<{
    id: string
    fileName: string
    fileType: string | null
    url: string
    uploadedAt: string | null
  }>
}

// Mock data
const mockCompanyLicenseOrders: CompanyLicenseOrder[] = [
  {
    id: '1',
    state: 'MI',
    licenseName: 'First Mortgage Broker License',
    overallStatus: 'App in Progress',
    dueDate: '2025-03-15',
    easeOwner: 'Victor',
    updatedAt: '2025-01-20T10:30:00Z',
    completionPercent: 65,
    components: {
      mortgageLicense: 'App in Progress',
      nmlsAcn: 'Submitted',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Pending',
      qualifiedIndividual: 'Outstanding Items',
      foreignEntity: 'Not Required',
      suretyBond: 'Received'
    }
  },
  {
    id: '2',
    state: 'TX',
    licenseName: 'Mortgage Company License',
    overallStatus: 'Outstanding Items',
    dueDate: '2025-02-28',
    easeOwner: 'Miriam',
    updatedAt: '2025-01-18T14:20:00Z',
    completionPercent: 45,
    components: {
      mortgageLicense: 'Outstanding Items',
      nmlsAcn: 'Submitted',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Not Submitted',
      qualifiedIndividual: 'Outstanding Items',
      foreignEntity: 'Not Required',
      suretyBond: 'Ordered'
    }
  },
  {
    id: '3',
    state: 'CA',
    licenseName: 'DFPI Residential Mortgage Lender',
    overallStatus: 'Approved',
    dueDate: '2025-04-10',
    easeOwner: 'Tim',
    updatedAt: '2025-01-10T09:15:00Z',
    completionPercent: 100,
    components: {
      mortgageLicense: 'Approved',
      nmlsAcn: 'Approved',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Approved',
      qualifiedIndividual: 'Approved',
      foreignEntity: 'Not Required',
      suretyBond: 'Received'
    }
  },
  {
    id: '4',
    state: 'FL',
    licenseName: 'Mortgage Broker License',
    overallStatus: 'Not Submitted',
    dueDate: '2025-05-01',
    easeOwner: 'Victor',
    updatedAt: '2025-01-05T11:00:00Z',
    completionPercent: 20,
    components: {
      mortgageLicense: 'Not Submitted',
      nmlsAcn: 'Not Submitted',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Not Submitted',
      qualifiedIndividual: 'Not Submitted',
      foreignEntity: 'Not Required',
      suretyBond: 'Not Ordered'
    }
  },
  {
    id: '5',
    state: 'NY',
    licenseName: 'Mortgage Banker License',
    overallStatus: 'State Conditions Pending',
    dueDate: '2025-03-20',
    easeOwner: 'Miriam',
    updatedAt: '2025-01-22T16:45:00Z',
    completionPercent: 75,
    components: {
      mortgageLicense: 'State Conditions Pending',
      nmlsAcn: 'Submitted',
      sosNameChange: 'Submitted',
      nonDelActivity: 'Pending',
      qualifiedIndividual: 'Submitted',
      foreignEntity: 'Not Required',
      suretyBond: 'Received'
    }
  },
  {
    id: '6',
    state: 'CO',
    licenseName: 'Mortgage Broker License',
    overallStatus: 'Submitted',
    dueDate: '2025-04-05',
    easeOwner: 'Tim',
    updatedAt: '2025-01-25T13:30:00Z',
    completionPercent: 90,
    components: {
      mortgageLicense: 'Submitted',
      nmlsAcn: 'Submitted',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Submitted',
      qualifiedIndividual: 'Submitted',
      foreignEntity: 'Not Required',
      suretyBond: 'Received'
    }
  },
  {
    id: '7',
    state: 'AZ',
    licenseName: 'Mortgage Broker License',
    overallStatus: 'Action Needed',
    dueDate: '2025-02-15',
    easeOwner: 'Victor',
    updatedAt: '2025-01-19T08:20:00Z',
    completionPercent: 35,
    components: {
      mortgageLicense: 'Action Needed',
      nmlsAcn: 'Not Submitted',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Not Submitted',
      qualifiedIndividual: 'Action Needed',
      foreignEntity: 'Not Required',
      suretyBond: 'Not Ordered'
    }
  },
  {
    id: '8',
    state: 'GA',
    licenseName: 'Mortgage Lender License',
    overallStatus: 'Pending',
    dueDate: '2025-03-30',
    easeOwner: 'Miriam',
    updatedAt: '2025-01-21T15:10:00Z',
    completionPercent: 55,
    components: {
      mortgageLicense: 'Pending',
      nmlsAcn: 'Ordered',
      sosNameChange: 'Not Required',
      nonDelActivity: 'Pending',
      qualifiedIndividual: 'Pending',
      foreignEntity: 'Not Required',
      suretyBond: 'Ordered'
    }
  }
]

// Status Badge Component
function StatusBadge({ status }: { status: string }) {
  const getStatusColor = (status: string) => {
    const redStatuses = ['Not Submitted', 'Outstanding Items', 'Not Ordered', 'Action Needed']
    const yellowStatuses = ['Pending', 'App in Progress', 'State Conditions Pending', 'Ordered']
    const greenStatuses = ['Submitted', 'Approved', 'Received', 'No Action/Same License']
    const grayStatuses = ['Not Required', 'Approved-Inactive']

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
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
    return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(status)}`}>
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

interface CompanyLicensingOrdersViewProps {
  clientId: string
  initialOrderId?: string
}

export default function CompanyLicensingOrdersView({ clientId, initialOrderId }: CompanyLicensingOrdersViewProps) {
  const { user } = useAuth()
  const [orders, setOrders] = useState<CompanyLicenseOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<CompanyLicenseOrder | null>(null)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [loading, setLoading] = useState(true)
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'
  
  // Track if we've already processed the initialOrderId to prevent reopening
  const processedInitialOrderId = useRef<string | null>(null)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [ownerFilter, setOwnerFilter] = useState<string>('all')

  // Load orders from API
  useEffect(() => {
    loadOrders()
  }, [clientId, statusFilter, ownerFilter])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (ownerFilter !== 'all') params.append('ownerId', ownerFilter)
      if (searchQuery) params.append('search', searchQuery)

      const response = await fetch(`/api/company-licensing/${clientId}?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        // Map API response to component format
        const mappedOrders = data.orders.map((o: any) => ({
          id: o.id,
          state: o.state,
          licenseName: o.licenseName,
          overallStatus: o.overallStatus,
          dueDate: o.dueDate,
          easeOwner: o.easeOwner || o.easeOwnerId,
          updatedAt: o.updatedAt,
          completionPercent: o.completionPercent,
          components: o.components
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
  const allStatuses = useMemo(() => {
    const statuses = new Set(orders.map(o => o.overallStatus))
    return Array.from(statuses).sort()
  }, [orders])

  const allOwners = useMemo(() => {
    const owners = new Set(orders.map(o => o.easeOwner).filter((owner): owner is string => Boolean(owner)))
    return Array.from(owners).sort()
  }, [orders])

  // Filter orders (search is now handled server-side, but we can filter client-side too)
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // Extract state from license name for accurate filtering
      const extractedState = extractStateFromLicenseName(order.licenseName) || order.state
      const matchesSearch = searchQuery === '' ||
        extractedState.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.licenseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.overallStatus.toLowerCase().includes(searchQuery.toLowerCase())
      
      return matchesSearch
    })
  }, [orders, searchQuery])

  // Reload when search changes (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery || statusFilter !== 'all' || ownerFilter !== 'all') {
        loadOrders()
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, statusFilter, ownerFilter])

  // Auto-open drawer if initialOrderId is provided (only once per initialOrderId)
  useEffect(() => {
    if (initialOrderId && !loading && !showDetailDrawer && processedInitialOrderId.current !== initialOrderId) {
      const openOrder = async () => {
        try {
          // Mark this initialOrderId as processed
          processedInitialOrderId.current = initialOrderId
          
          // Fetch full order details with activities and documents
          const response = await fetch(`/api/company-licensing/order/${initialOrderId}`)
          if (response.ok) {
            const data = await response.json()
            setSelectedOrder(data.order)
            setShowDetailDrawer(true)
          } else {
            console.error('Error loading initial order details:', await response.text())
            // Try to find the order in the loaded orders list as fallback
            const orderInList = orders.find(o => o.id === initialOrderId)
            if (orderInList) {
              setSelectedOrder(orderInList)
              setShowDetailDrawer(true)
            }
          }
        } catch (error) {
          console.error('Error loading initial order details:', error)
          // Try to find the order in the loaded orders list as fallback
          const orderInList = orders.find(o => o.id === initialOrderId)
          if (orderInList) {
            setSelectedOrder(orderInList)
            setShowDetailDrawer(true)
          }
        }
      }
      openOrder()
    }
  }, [initialOrderId, loading, showDetailDrawer, orders])

  const handleRowClick = async (order: CompanyLicenseOrder) => {
    try {
      // Fetch full order details with activities and documents
      const response = await fetch(`/api/company-licensing/order/${order.id}`)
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Company Licensing Orders</h1>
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
              className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add New Company License Order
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
            placeholder="Search by state, license name, or status"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
        >
          <option value="all">Overall Status [All]</option>
          {allStatuses.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
        >
          <option value="all">EASE Owner [All]</option>
          {allOwners.map(owner => (
            <option key={owner || 'null'} value={owner || ''}>{owner || 'Unassigned'}</option>
          ))}
        </select>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">State</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">License Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Overall Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">EASE Owner</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">% Complete</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No license orders found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  // Extract state from license name to ensure it matches
                  const extractedState = extractStateFromLicenseName(order.licenseName) || order.state
                  return (
                    <tr
                      key={order.id}
                      onClick={() => handleRowClick(order)}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                        {extractedState}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {order.licenseName}
                      </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.overallStatus} />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {order.dueDate ? new Date(order.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {order.easeOwner}
                    </td>
                    <td className="px-4 py-3">
                      <CompletionBar percent={order.completionPercent} />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {order.updatedAt ? new Date(order.updatedAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Drawer */}
      {showDetailDrawer && selectedOrder && (
        <LicenseOrderDetailDrawer
          order={selectedOrder}
          clientId={clientId}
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

      {/* Add Modal */}
      {showAddModal && (
        <AddLicenseOrderModal
          clientId={clientId}
          onClose={() => setShowAddModal(false)}
          onSave={async (newOrder) => {
            try {
              const response = await fetch('/api/company-licensing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  clientId: clientId,
                  state: newOrder.state,
                  licenseName: newOrder.licenseName,
                  licenseType: newOrder.licenseType || null,
                  dueDate: newOrder.dueDate || null,
                  easeOwnerId: newOrder.easeOwnerId || null
                })
              })

              if (response.ok) {
                await loadOrders()
                setShowAddModal(false)
              } else {
                const error = await response.json()
                toastError(error.error || 'Failed to create license order')
              }
            } catch (error) {
              console.error('Error creating license order:', error)
              toastError('Failed to create license order')
            }
          }}
        />
      )}
    </div>
  )
}

// Detail Drawer Component
function LicenseOrderDetailDrawer({
  order,
  clientId,
  onClose,
  onUpdate
}: {
  order: CompanyLicenseOrder
  clientId: string
  onClose: () => void
  onUpdate?: (updatedOrder: CompanyLicenseOrder) => void
}) {
  const [internalNotes, setInternalNotes] = useState(order.internalNotes || '')
  const [clientNotes, setClientNotes] = useState(order.clientNotes || '')
  const [components, setComponents] = useState<LicenseComponents>(order.components)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [documents, setDocuments] = useState(order.documents || [])
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null)
  const [sendingUpdate, setSendingUpdate] = useState(false)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [checklistItems, setChecklistItems] = useState<Array<{
    id: string
    title: string
    description?: string | null
    completed: boolean
    completedAt?: string | null
    order: number
  }>>([])
  const [loadingChecklist, setLoadingChecklist] = useState(false)
  const [showAddChecklistModal, setShowAddChecklistModal] = useState(false)
  const [newChecklistTitle, setNewChecklistTitle] = useState('')
  const [newChecklistDescription, setNewChecklistDescription] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [conflictNotification, setConflictNotification] = useState<{
    show: boolean
    message: string
  }>({ show: false, message: '' })

  // Load checklist items
  useEffect(() => {
    loadChecklistItems()
  }, [order.id])

  // Polling for updates from support center (every 8 seconds)
  useEffect(() => {
    if (!order.id) return

    const lastUpdatedAt = order.updatedAt
    const orderId = order.id
    const isUserEditing = saving || uploading || sendingUpdate

    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/company-licensing/order/${orderId}`)
        if (response.ok) {
          const data = await response.json()
          const updatedOrder = data.order
          
          // Only update if order was actually updated (check updated_at timestamp)
          if (updatedOrder.updatedAt !== lastUpdatedAt) {
            // If user is editing, show conflict notification instead of auto-updating
            if (isUserEditing) {
              setConflictNotification({
                show: true,
                message: 'Order was updated by another user. Refresh to see latest changes?'
              })
            } else {
              // Auto-update if user is not editing
              setInternalNotes(updatedOrder.internalNotes || '')
              setClientNotes(updatedOrder.clientNotes || '')
              setComponents(updatedOrder.components || order.components)
              
              // Notify parent to update order in list
              if (onUpdate) {
                onUpdate(updatedOrder)
              }
            }
          }
        }
      } catch (error) {
        // Silently fail - don't spam console with poll errors
        console.error('Polling error:', error)
      }
    }, 8000) // Poll every 8 seconds

    return () => clearInterval(pollInterval)
  }, [order.id, order.updatedAt, saving, uploading, sendingUpdate, onUpdate])

  const loadChecklistItems = async () => {
    try {
      setLoadingChecklist(true)
      const response = await fetch(`/api/company-licensing/order/${order.id}/checklist`)
      if (response.ok) {
        const data = await response.json()
        setChecklistItems(data.items || [])
      } else {
        console.error('Failed to load checklist items')
      }
    } catch (error) {
      console.error('Error loading checklist items:', error)
    } finally {
      setLoadingChecklist(false)
    }
  }

  const componentLabels: Record<keyof LicenseComponents, string> = {
    mortgageLicense: 'Mortgage License',
    nmlsAcn: 'NMLS ACN',
    sosNameChange: 'SOS Name Change',
    nonDelActivity: 'Non-Del Activity',
    qualifiedIndividual: 'Qualified Individual',
    foreignEntity: 'Foreign Entity',
    suretyBond: 'Surety Bond'
  }

  const allComponentStatuses: ComponentStatus[] = [
    'Not Submitted',
    'App in Progress',
    'State Conditions Pending',
    'Submitted',
    'Approved',
    'Outstanding Items',
    'Approved-Inactive',
    'Not Ordered',
    'Ordered',
    'Not Required',
    'Received',
    'Pending',
    'Reapply for Lender',
    'No Action/Same License',
    'Broker & Lender Required',
    'Action Needed'
  ]

  const handleChecklistToggle = async (itemId: string, currentCompleted: boolean) => {
    try {
      const response = await fetch(`/api/company-licensing/order/${order.id}/checklist/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          completed: !currentCompleted,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setChecklistItems((prev) =>
          prev.map((item) => (item.id === itemId ? data.item : item))
        )
        toastSuccess(`Checklist item ${!currentCompleted ? 'completed' : 'marked incomplete'}`)
        
        // Refresh order to get updated activities
        if (onUpdate) {
          const orderResponse = await fetch(`/api/company-licensing/order/${order.id}`)
          if (orderResponse.ok) {
            const orderData = await orderResponse.json()
            onUpdate(orderData.order)
          }
        }
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to update checklist item')
      }
    } catch (error: any) {
      console.error('Error updating checklist item:', error)
      toastError('Failed to update checklist item')
    }
  }

  const handleAddChecklistItem = async () => {
    if (!newChecklistTitle.trim()) {
      toastError('Please enter a title for the checklist item')
      return
    }

    try {
      const response = await fetch(`/api/company-licensing/order/${order.id}/checklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newChecklistTitle,
          description: newChecklistDescription || null,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setChecklistItems((prev) => [...prev, data.item])
        setNewChecklistTitle('')
        setNewChecklistDescription('')
        setShowAddChecklistModal(false)
        toastSuccess('Checklist item added successfully')
        
        // Refresh order to get updated activities
        if (onUpdate) {
          const orderResponse = await fetch(`/api/company-licensing/order/${order.id}`)
          if (orderResponse.ok) {
            const orderData = await orderResponse.json()
            onUpdate(orderData.order)
          }
        }
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to add checklist item')
      }
    } catch (error: any) {
      console.error('Error adding checklist item:', error)
      toastError('Failed to add checklist item')
    }
  }

  const handleDeleteChecklistItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this checklist item?')) {
      return
    }

    try {
      const response = await fetch(`/api/company-licensing/order/${order.id}/checklist/${itemId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setChecklistItems((prev) => prev.filter((item) => item.id !== itemId))
        toastSuccess('Checklist item deleted successfully')
        
        // Refresh order to get updated activities
        if (onUpdate) {
          const orderResponse = await fetch(`/api/company-licensing/order/${order.id}`)
          if (orderResponse.ok) {
            const orderData = await orderResponse.json()
            onUpdate(orderData.order)
          }
        }
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to delete checklist item')
      }
    } catch (error: any) {
      console.error('Error deleting checklist item:', error)
      toastError('Failed to delete checklist item')
    }
  }

  const handleComponentStatusChange = async (componentKey: keyof LicenseComponents, newStatus: ComponentStatus) => {
    const updatedComponents = {
      ...components,
      [componentKey]: newStatus
    }
    setComponents(updatedComponents)

    try {
      setSaving(true)
      const response = await fetch(`/api/company-licensing/order/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          components: {
            [componentKey]: newStatus
          }
        })
      })

      if (response.ok) {
        const data = await response.json()
        if (onUpdate) {
          onUpdate(data.order)
        }
      } else {
        // Revert on error
        setComponents(components)
        const error = await response.json()
        toastError(error.error || 'Failed to update component status')
      }
    } catch (error) {
      console.error('Error updating component status:', error)
      setComponents(components) // Revert on error
      toastError('Failed to update component status')
    } finally {
      setSaving(false)
    }
  }

  const handleNotesSave = async (type: 'internal' | 'client') => {
    try {
      const response = await fetch(`/api/company-licensing/order/${order.id}`, {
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
        toastSuccess('Notes saved successfully')
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to save notes')
      }
    } catch (error) {
      console.error('Error saving notes:', error)
      toastError('Failed to save notes')
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await handleFileUpload(file)
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const file = e.dataTransfer.files[0]
    if (file) {
      await handleFileUpload(file)
    }
  }

  const handleFileUpload = async (file: File) => {
    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      toastError('File size exceeds 10MB limit')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`/api/company-licensing/order/${order.id}/document/upload`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setDocuments(prev => [...prev, data.document])
        toastSuccess('Document uploaded successfully')
        
        // Refresh order to get updated documents and activities
        if (onUpdate) {
          const orderResponse = await fetch(`/api/company-licensing/order/${order.id}`)
          if (orderResponse.ok) {
            const orderData = await orderResponse.json()
            onUpdate(orderData.order)
          }
        }
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to upload document')
      }
    } catch (error: any) {
      console.error('Error uploading document:', error)
      toastError(error.message || 'Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDocument = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return
    }

    setDeletingDocId(documentId)
    try {
      const response = await fetch(`/api/company-licensing/order/${order.id}/document/${documentId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setDocuments(prev => prev.filter(doc => doc.id !== documentId))
        toastSuccess('Document deleted successfully')
        
        // Refresh order to get updated activities
        if (onUpdate) {
          const orderResponse = await fetch(`/api/company-licensing/order/${order.id}`)
          if (orderResponse.ok) {
            const orderData = await orderResponse.json()
            onUpdate(orderData.order)
          }
        }
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to delete document')
      }
    } catch (error: any) {
      console.error('Error deleting document:', error)
      toastError(error.message || 'Failed to delete document')
    } finally {
      setDeletingDocId(null)
    }
  }

  const handleSendUpdate = () => {
    setShowEmailModal(true)
  }

  const handleEmailSuccess = async () => {
    // Refresh order to get updated activities
    if (onUpdate) {
      const orderResponse = await fetch(`/api/company-licensing/order/${order.id}`)
      if (orderResponse.ok) {
        const orderData = await orderResponse.json()
        onUpdate(orderData.order)
      }
    }
  }

  // Update documents when order changes
  useEffect(() => {
    setDocuments(order.documents || [])
  }, [order.documents])

  const activities = order.activities || []

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      <div className="ml-auto w-full max-w-3xl bg-white dark:bg-gray-800 h-full overflow-y-auto shadow-xl">
        {/* Conflict Notification Banner */}
        {conflictNotification.show && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800 px-4 py-2 sticky top-0 z-20">
            <div className="flex items-center justify-between">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">{conflictNotification.message}</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    try {
                      const response = await fetch(`/api/company-licensing/order/${order.id}`)
                      if (response.ok) {
                        const data = await response.json()
                        const updatedOrder = data.order
                        setInternalNotes(updatedOrder.internalNotes || '')
                        setClientNotes(updatedOrder.clientNotes || '')
                        setComponents(updatedOrder.components || order.components)
                        if (onUpdate) {
                          onUpdate(updatedOrder)
                        }
                        setConflictNotification({ show: false, message: '' })
                      }
                    } catch (error) {
                      console.error('Error refreshing order:', error)
                    }
                  }}
                  className="px-3 py-1 text-xs bg-yellow-600 text-white rounded hover:bg-yellow-700"
                >
                  Refresh Now
                </button>
                <button
                  onClick={() => setConflictNotification({ show: false, message: '' })}
                  className="px-3 py-1 text-xs border border-yellow-300 dark:border-yellow-700 rounded hover:bg-yellow-100 dark:hover:bg-yellow-900/40"
                >
                  Continue Editing
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Drawer Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-10">
          {/* Header Top Bar */}
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-shrink-0">
                    <StatusBadge status={order.state} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white truncate">
                      {order.licenseName}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                      {order.state} License Order
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="flex-shrink-0 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Header Info Bar */}
          <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900/50">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Status</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    <StatusBadge status={order.overallStatus} />
                  </div>
                </div>
              </div>
              
              {order.dueDate && (
                <div className="flex items-center gap-2">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Due Date</div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {new Date(order.dueDate).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </div>
                  </div>
                </div>
              )}

              {order.easeOwner && (
                <div className="flex items-center gap-2">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                    <User className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Owner</div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                      {order.easeOwner}
                    </div>
                  </div>
                </div>
              )}

              {order.updatedAt && (
                <div className="flex items-center gap-2">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Last Updated</div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {new Date(order.updatedAt).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Bar */}
          <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="flex items-center gap-3">
              <button
                onClick={handleSendUpdate}
                disabled={sendingUpdate}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                <Send className="w-4 h-4" />
                {sendingUpdate ? 'Sending...' : 'Send Update'}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload Document'}
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Component Status Grid */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Component Status</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(Object.keys(componentLabels) as Array<keyof LicenseComponents>).map((key) => (
                <div
                  key={key}
                  className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                >
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {componentLabels[key]}
                  </div>
                  <select
                    value={components[key] || 'Not Submitted'}
                    onChange={(e) => handleComponentStatusChange(key, e.target.value as ComponentStatus)}
                    disabled={saving}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50"
                  >
                    {allComponentStatuses.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Requirements Checklist */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Requirements Checklist</h3>
            {loadingChecklist ? (
              <div className="text-center py-4">
                <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Loading checklist...</p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {checklistItems.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No checklist items yet. Add your first item below.</p>
                  ) : (
                    checklistItems.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 group">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => handleChecklistToggle(item.id, item.completed)}
                          disabled={saving}
                          className="mt-1 h-4 w-4 text-[#035F9E] border-gray-300 rounded focus:ring-[#035F9E] disabled:opacity-50"
                        />
                        <div className="flex-1">
                          <div className={`text-sm font-medium ${item.completed ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}>
                            {item.title}
                          </div>
                          {item.description && (
                            <div className={`text-xs mt-1 ${item.completed ? 'text-gray-400 dark:text-gray-500' : 'text-gray-500 dark:text-gray-400'}`}>
                              {item.description}
                            </div>
                          )}
                          {item.completed && item.completedAt && (
                            <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                              Completed {new Date(item.completedAt).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteChecklistItem(item.id)}
                          disabled={saving}
                          className="opacity-0 group-hover:opacity-100 p-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-opacity disabled:opacity-50"
                          title="Delete item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                {showAddChecklistModal ? (
                  <div className="mt-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Title *
                        </label>
                        <input
                          type="text"
                          value={newChecklistTitle}
                          onChange={(e) => setNewChecklistTitle(e.target.value)}
                          placeholder="e.g., Prepare MU1 form"
                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                          autoFocus
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Description (optional)
                        </label>
                        <input
                          type="text"
                          value={newChecklistDescription}
                          onChange={(e) => setNewChecklistDescription(e.target.value)}
                          placeholder="e.g., Complete and review MU1 application form"
                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={handleAddChecklistItem}
                          disabled={!newChecklistTitle.trim() || saving}
                          className="px-3 py-1.5 text-sm bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Add Item
                        </button>
                        <button
                          onClick={() => {
                            setShowAddChecklistModal(false)
                            setNewChecklistTitle('')
                            setNewChecklistDescription('')
                          }}
                          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddChecklistModal(true)}
                    className="mt-4 flex items-center gap-2 text-sm text-[#035F9E] hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    <Plus className="w-4 h-4" />
                    Add Custom Task
                  </button>
                )}
              </>
            )}
          </div>

          {/* Documents */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Documents</h3>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt"
              disabled={uploading}
            />
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors mb-4 ${
                isDragOver
                  ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-[#A3CF58]'
              } ${uploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
            >
              {uploading ? (
                <>
                  <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Uploading...</p>
                </>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 dark:text-gray-400">Drag and drop files here, or click to browse</p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    PDF, Word, Excel, Images (Max 10MB)
                  </p>
                </>
              )}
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
                      <FileTypeIcon fileName={doc.fileName} className="w-5 h-5" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{doc.fileName}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {doc.fileType || 'Document'} • {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : 'Unknown date'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-[#035F9E] hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        View
                      </a>
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        disabled={deletingDocId === doc.id}
                        className="p-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                        title="Delete document"
                      >
                        {deletingDocId === doc.id ? (
                          <div className="w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full animate-spin"></div>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Internal Notes
              </label>
              <textarea
                rows={6}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                onBlur={() => handleNotesSave('internal')}
                placeholder="Internal notes visible only to EASE team."
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Notes
              </label>
              <textarea
                rows={6}
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                onBlur={() => handleNotesSave('client')}
                placeholder="Notes that may be visible to client."
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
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
                      <div className="w-2 h-2 bg-[#035F9E] rounded-full mt-1" />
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
        </div>
      </div>

      {/* Email Preview/Edit Modal */}
      {showEmailModal && (
        <CompanyLicenseOrderEmailModal
          isOpen={showEmailModal}
          onClose={() => setShowEmailModal(false)}
          onSuccess={handleEmailSuccess}
          orderId={order.id}
          clientId={clientId}
          order={{
            state: order.state,
            licenseName: order.licenseName,
            overallStatus: order.overallStatus,
            completionPercent: order.completionPercent,
            dueDate: order.dueDate,
            clientNotes: order.clientNotes || null,
            components: order.components,
          }}
          clientName="Client" // Will be fetched in modal
        />
      )}
    </div>
  )
}

// US States for state extraction
const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

/**
 * Extract state code from license name
 * Handles: "Connecticut Mortgage Lender License" -> "CT", "Nevada Mortgage Company License" -> "NV"
 */
function extractStateFromLicenseName(licenseName: string): string | null {
  if (!licenseName) return null
  
  const upperName = licenseName.toUpperCase().trim()
  
  // Sort states by name length (longest first) to match multi-word states first
  // e.g., "District of Columbia" before "District", "New York" before "New"
  const sortedStates = [...US_STATES].sort((a, b) => {
    // Prioritize multi-word state names
    const aWords = a.name.split(' ').length
    const bWords = b.name.split(' ').length
    if (aWords !== bWords) return bWords - aWords
    return b.name.length - a.name.length
  })
  
  // Try to match state names anywhere in the license name
  for (const state of sortedStates) {
    const upperStateName = state.name.toUpperCase()
    const upperStateCode = state.code.toUpperCase()
    
    // Check if state name appears at the start (most common case)
    if (upperName.startsWith(upperStateName + ' ') || 
        upperName.startsWith(upperStateName + '-') ||
        upperName.startsWith(upperStateName + ':')) {
      return state.code
    }
    
    // Check if state code appears at the start
    if (upperName.startsWith(upperStateCode + ' ') ||
        upperName.startsWith(upperStateCode + '-') ||
        upperName.startsWith(upperStateCode + ':')) {
      return state.code
    }
    
    // Check if state name appears as a whole word anywhere (for edge cases)
    // Escape special regex characters in state name
    const escapedStateName = upperStateName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const stateNameRegex = new RegExp(`\\b${escapedStateName.replace(/\s+/g, '\\s+')}\\b`)
    if (stateNameRegex.test(upperName)) {
      return state.code
    }
  }
  
  return null
}

// License types data (same as Client Profile Licensing section)
const LICENSE_TYPES = [
  { value: 'alabama_consumer_credit_license', label: 'Alabama Consumer Credit License' },
  { value: 'alabama_mortgage_brokers_license', label: 'Alabama Mortgage Brokers License' },
  { value: 'alaska_mortgage_broker_lender_license', label: 'Alaska Mortgage Broker/Lender License' },
  { value: 'arizona_mortgage_banker_license', label: 'Arizona Mortgage Banker License' },
  { value: 'arizona_mortgage_broker_license', label: 'Arizona Mortgage Broker License' },
  { value: 'arkansas_combination_mortgage_banker_broker_servicer_license', label: 'Arkansas Combination Mortgage Banker-Broker-Servicer License' },
  { value: 'arkansas_mortgage_banker_license', label: 'Arkansas Mortgage Banker License' },
  { value: 'arkansas_mortgage_broker_license', label: 'Arkansas Mortgage Broker License' },
  { value: 'california_dfpi_financing_law_license', label: 'California - DFPI Financing Law License' },
  { value: 'california_dre_real_estate_corporation_license_mortgage_loan_originator_mlo_license_endorsement', label: 'California - DRE Real Estate Corporation License Mortgage Loan Originator (MLO) License Endorsement' },
  { value: 'colorado_mortgage_company_registration', label: 'Colorado Mortgage Company Registration' },
  { value: 'connecticut_mortgage_broker_license', label: 'Connecticut Mortgage Broker License' },
  { value: 'connecticut_mortgage_correspondent_lender_license', label: 'Connecticut Mortgage Correspondent Lender License' },
  { value: 'connecticut_mortgage_lender_license', label: 'Connecticut Mortgage Lender License' },
  { value: 'connecticut_mortgage_servicer_license', label: 'Connecticut Mortgage Servicer License' },
  { value: 'delaware_broker_license', label: 'Delaware Broker License' },
  { value: 'delaware_lender_license', label: 'Delaware Lender License' },
  { value: 'district_of_columbia_mortgage_broker_license', label: 'District of Columbia Mortgage Broker License' },
  { value: 'district_of_columbia_mortgage_dual_authority_license', label: 'District of Columbia Mortgage Dual Authority License' },
  { value: 'district_of_columbia_mortgage_lender_license', label: 'District of Columbia Mortgage Lender License' },
  { value: 'florida_mortgage_broker_license', label: 'Florida Mortgage Broker License' },
  { value: 'florida_mortgage_lender_license', label: 'Florida Mortgage Lender License' },
  { value: 'florida_mortgage_lender_servicer_license', label: 'Florida Mortgage Lender Servicer License' },
  { value: 'georgia_mortgage_broker_processor_license_registration', label: 'Georgia Mortgage Broker/Processor License/Registration' },
  { value: 'georgia_mortgage_lender_license', label: 'Georgia Mortgage Lender License' },
  { value: 'hawaii_mortgage_loan_originator_company_license', label: 'Hawaii Mortgage Loan Originator Company License' },
  { value: 'hawaii_mortgage_servicer_license', label: 'Hawaii Mortgage Servicer License' },
  { value: 'idaho_exempt_entity_registration', label: 'Idaho Exempt Entity Registration' },
  { value: 'idaho_money_transmitters', label: 'Idaho Money Transmitters' },
  { value: 'idaho_mortgage_broker_lender_license', label: 'Idaho Mortgage Broker/Lender License' },
  { value: 'idaho_regulated_lender_license', label: 'Idaho Regulated Lender License' },
  { value: 'illinois_exempt_entity_processor_registration', label: 'Illinois Exempt Entity Processor Registration' },
  { value: 'illinois_residential_mortgage_license', label: 'Illinois Residential Mortgage License' },
  { value: 'indiana_dfi_mortgage_lending_license', label: 'Indiana-DFI Mortgage Lending License' },
  { value: 'indiana_sos_loan_broker_license', label: 'Indiana-SOS Loan Broker License' },
  { value: 'indiana_sos_loan_processing_company_registration', label: 'Indiana-SOS Loan Processing Company Registration' },
  { value: 'iowa_mortgage_broker_license', label: 'Iowa Mortgage Broker License' },
  { value: 'kansas_mortgage_company_license', label: 'Kansas Mortgage Company License' },
  { value: 'kentucky_mortgage_broker_license', label: 'Kentucky Mortgage Broker License' },
  { value: 'kentucky_mortgage_company_license', label: 'Kentucky Mortgage Company License' },
  { value: 'louisiana_residential_mortgage_lending_license', label: 'Louisiana Residential Mortgage Lending License' },
  { value: 'maine_loan_broker_license', label: 'Maine Loan Broker License' },
  { value: 'maine_supervised_lender_license', label: 'Maine Supervised Lender License' },
  { value: 'maryland_mortgage_lender_license', label: 'Maryland Mortgage Lender License' },
  { value: 'massachusetts_mortgage_broker_license', label: 'Massachusetts Mortgage Broker License' },
  { value: 'massachusetts_mortgage_lender_license', label: 'Massachusetts Mortgage Lender License' },
  { value: 'michigan_1st_mortgage_broker_license', label: 'Michigan 1st Mortgage Broker License' },
  { value: 'michigan_1st_mortgage_broker_lender_license', label: 'Michigan 1st Mortgage Broker/Lender License' },
  { value: 'michigan_1st_mortgage_broker_lender_servicer_license', label: 'Michigan 1st Mortgage Broker/Lender/Servicer License' },
  { value: 'michigan_2nd_mortgage_broker_registrant', label: 'Michigan 2nd Mortgage Broker Registrant' },
  { value: 'michigan_2nd_mortgage_broker_lender_license', label: 'Michigan 2nd Mortgage Broker/Lender License' },
  { value: 'michigan_2nd_mortgage_broker_lender_registrant', label: 'Michigan 2nd Mortgage Broker/Lender Registrant' },
  { value: 'michigan_2nd_mortgage_broker_lender_servicer_license', label: 'Michigan 2nd Mortgage Broker/Lender/Servicer License' },
  { value: 'michigan_2nd_mortgage_broker_lender_servicer_registrant', label: 'Michigan 2nd Mortgage Broker/Lender/Servicer Registrant' },
  { value: 'minnesota_residential_mortgage_originator_license', label: 'Minnesota Residential Mortgage Originator License' },
  { value: 'mississippi_mortgage_broker_license', label: 'Mississippi Mortgage Broker License' },
  { value: 'mississippi_mortgage_lender_license', label: 'Mississippi Mortgage Lender License' },
  { value: 'missouri_mortgage_company_license', label: 'Missouri Mortgage Company License' },
  { value: 'montana_mortgage_broker_license', label: 'Montana Mortgage Broker License' },
  { value: 'montana_mortgage_lender_license', label: 'Montana Mortgage Lender License' },
  { value: 'nebraska_mortgage_banker_license', label: 'Nebraska Mortgage Banker License' },
  { value: 'nevada_mortgage_company_license', label: 'Nevada Mortgage Company License' },
  { value: 'new_hampshire_mortgage_banker_license', label: 'New Hampshire Mortgage Banker License' },
  { value: 'new_hampshire_mortgage_broker_license', label: 'New Hampshire Mortgage Broker License' },
  { value: 'new_jersey_residential_mortgage_broker_license', label: 'New Jersey Residential Mortgage Broker License' },
  { value: 'new_jersey_residential_mortgage_lender_license', label: 'New Jersey Residential Mortgage Lender License' },
  { value: 'new_mexico_mortgage_loan_company_license', label: 'New Mexico Mortgage Loan Company License' },
  { value: 'new_york_mortgage_banker_license', label: 'New York Mortgage Banker License' },
  { value: 'new_york_mortgage_broker_registration', label: 'New York Mortgage Broker Registration' },
  { value: 'north_carolina_mortgage_broker_license', label: 'North Carolina Mortgage Broker License' },
  { value: 'north_carolina_mortgage_lender_license', label: 'North Carolina Mortgage Lender License' },
  { value: 'north_carolina_reverse_mortgage_lender_license', label: 'North Carolina Reverse Mortgage Lender License' },
  { value: 'north_dakota_money_broker_license', label: 'North Dakota Money Broker License' },
  { value: 'north_dakota_residential_mortgage_lender', label: 'North Dakota Residential Mortgage Lender' },
  { value: 'ohio_residential_mortgage_lending_act_certificate_of_registration', label: 'Ohio Residential Mortgage Lending Act Certificate of Registration' },
  { value: 'ohio_third_party_processing_and_or_underwriting_company_exemption', label: 'Ohio Third Party Processing and/or Underwriting Company Exemption' },
  { value: 'oklahoma_mortgage_lender_license', label: 'Oklahoma Mortgage Lender License' },
  { value: 'oregon_mortgage_lending_license', label: 'Oregon Mortgage Lending License' },
  { value: 'pennsylvania_mortgage_broker_license', label: 'Pennsylvania Mortgage Broker License' },
  { value: 'rhode_island_lender_license', label: 'Rhode Island Lender License' },
  { value: 'rhode_island_loan_broker_license', label: 'Rhode Island Loan Broker License' },
  { value: 'south_carolina_mortgage_lender_servicer_license', label: 'South Carolina Mortgage Lender / Servicer License' },
  { value: 'south_carolina_dca_mortgage_broker_license', label: 'South Carolina-DCA Mortgage Broker License' },
  { value: 'south_dakota_mortgage_brokerage_license', label: 'South Dakota Mortgage Brokerage License' },
  { value: 'tennessee_mortgage_license', label: 'Tennessee Mortgage License' },
  { value: 'texas_auxiliary_mortgage_loan_activity_license', label: 'Texas Auxiliary Mortgage Loan Activity License' },
  { value: 'texas_financial_services_company_registration', label: 'Texas Financial Services Company Registration' },
  { value: 'texas_mortgage_banker_registration', label: 'Texas Mortgage Banker Registration' },
  { value: 'texas_mortgage_company_license', label: 'Texas Mortgage Company License' },
  { value: 'texas_regulated_lender_company_license', label: 'Texas Regulated Lender Company License' },
  { value: 'texas_residential_mortgage_loan_servicer_registration', label: 'Texas Residential Mortgage Loan Servicer Registration' },
  { value: 'utah_commercial_financing_registration', label: 'Utah Commercial Financing Registration' },
  { value: 'utah_consumer_credit_notification', label: 'Utah Consumer Credit Notification' },
  { value: 'utah_deferred_deposit_lender_registration', label: 'Utah Deferred Deposit Lender Registration' },
  { value: 'utah_escrow_agency_registration', label: 'Utah Escrow Agency Registration' },
  { value: 'utah_money_transmitter_license', label: 'Utah Money Transmitter License' },
  { value: 'utah_mortgage_entity_license', label: 'Utah Mortgage Entity License' },
  { value: 'utah_residential_first_mortgage_notification', label: 'Utah Residential First Mortgage Notification' },
  { value: 'utah_title_lender_registration', label: 'Utah Title Lender Registration' },
  { value: 'vermont_lender_license', label: 'Vermont Lender License' },
  { value: 'vermont_mortgage_broker_license', label: 'Vermont Mortgage Broker License' },
  { value: 'virginia_broker_license', label: 'Virginia Broker License' },
  { value: 'virginia_lender_license', label: 'Virginia Lender License' },
  { value: 'washington_consumer_loan_company_license', label: 'Washington Consumer Loan Company License' },
  { value: 'washington_mortgage_broker_license', label: 'Washington Mortgage Broker License' },
  { value: 'west_virginia_mortgage_broker_license', label: 'West Virginia Mortgage Broker License' },
  { value: 'west_virginia_mortgage_lender_license', label: 'West Virginia Mortgage Lender License' },
  { value: 'wisconsin_mortgage_banker_license', label: 'Wisconsin Mortgage Banker License' },
  { value: 'wisconsin_mortgage_broker_license', label: 'Wisconsin Mortgage Broker License' },
  { value: 'wyoming_mortgage_broker_license', label: 'Wyoming Mortgage Broker License' },
  { value: 'wyoming_mortgage_lender_broker_license', label: 'Wyoming Mortgage Lender/Broker License' },
]

// Map state codes to state name patterns used in license type values
const getStatePattern = (stateCode: string): string[] => {
  const stateMap: Record<string, string[]> = {
    'AL': ['alabama'],
    'AK': ['alaska'],
    'AZ': ['arizona'],
    'AR': ['arkansas'],
    'CA': ['california'],
    'CO': ['colorado'],
    'CT': ['connecticut'],
    'DE': ['delaware'],
    'DC': ['district_of_columbia', 'district of columbia'],
    'FL': ['florida'],
    'GA': ['georgia'],
    'HI': ['hawaii'],
    'ID': ['idaho'],
    'IL': ['illinois'],
    'IN': ['indiana'],
    'IA': ['iowa'],
    'KS': ['kansas'],
    'KY': ['kentucky'],
    'LA': ['louisiana'],
    'ME': ['maine'],
    'MD': ['maryland'],
    'MA': ['massachusetts'],
    'MI': ['michigan'],
    'MN': ['minnesota'],
    'MS': ['mississippi'],
    'MO': ['missouri'],
    'MT': ['montana'],
    'NE': ['nebraska'],
    'NV': ['nevada'],
    'NH': ['new_hampshire', 'new hampshire'],
    'NJ': ['new_jersey', 'new jersey'],
    'NM': ['new_mexico', 'new mexico'],
    'NY': ['new_york', 'new york'],
    'NC': ['north_carolina', 'north carolina'],
    'ND': ['north_dakota', 'north dakota'],
    'OH': ['ohio'],
    'OK': ['oklahoma'],
    'OR': ['oregon'],
    'PA': ['pennsylvania'],
    'RI': ['rhode_island', 'rhode island'],
    'SC': ['south_carolina', 'south carolina'],
    'SD': ['south_dakota', 'south dakota'],
    'TN': ['tennessee'],
    'TX': ['texas'],
    'UT': ['utah'],
    'VT': ['vermont'],
    'VA': ['virginia'],
    'WA': ['washington'],
    'WV': ['west_virginia', 'west virginia'],
    'WI': ['wisconsin'],
    'WY': ['wyoming'],
  }
  return stateMap[stateCode] || []
}

// Add License Order Modal Component
function AddLicenseOrderModal({
  clientId,
  onClose,
  onSave
}: {
  clientId: string
  onClose: () => void
  onSave: (order: { state: string; licenseName: string; licenseType?: string; dueDate?: string; easeOwnerId?: string }) => void
}) {
  const [formData, setFormData] = useState({
    state: '',
    licenseName: '',
    dueDate: '',
    easeOwnerId: ''
  })
  const [saving, setSaving] = useState(false)
  const [licenseSearchQuery, setLicenseSearchQuery] = useState('')
  const [isLicenseDropdownOpen, setIsLicenseDropdownOpen] = useState(false)
  const licenseDropdownRef = useRef<HTMLDivElement>(null)

  const US_STATES = [
    { code: 'AL', name: 'Alabama' },
    { code: 'AK', name: 'Alaska' },
    { code: 'AZ', name: 'Arizona' },
    { code: 'AR', name: 'Arkansas' },
    { code: 'CA', name: 'California' },
    { code: 'CO', name: 'Colorado' },
    { code: 'CT', name: 'Connecticut' },
    { code: 'DE', name: 'Delaware' },
    { code: 'DC', name: 'District of Columbia' },
    { code: 'FL', name: 'Florida' },
    { code: 'GA', name: 'Georgia' },
    { code: 'HI', name: 'Hawaii' },
    { code: 'ID', name: 'Idaho' },
    { code: 'IL', name: 'Illinois' },
    { code: 'IN', name: 'Indiana' },
    { code: 'IA', name: 'Iowa' },
    { code: 'KS', name: 'Kansas' },
    { code: 'KY', name: 'Kentucky' },
    { code: 'LA', name: 'Louisiana' },
    { code: 'ME', name: 'Maine' },
    { code: 'MD', name: 'Maryland' },
    { code: 'MA', name: 'Massachusetts' },
    { code: 'MI', name: 'Michigan' },
    { code: 'MN', name: 'Minnesota' },
    { code: 'MS', name: 'Mississippi' },
    { code: 'MO', name: 'Missouri' },
    { code: 'MT', name: 'Montana' },
    { code: 'NE', name: 'Nebraska' },
    { code: 'NV', name: 'Nevada' },
    { code: 'NH', name: 'New Hampshire' },
    { code: 'NJ', name: 'New Jersey' },
    { code: 'NM', name: 'New Mexico' },
    { code: 'NY', name: 'New York' },
    { code: 'NC', name: 'North Carolina' },
    { code: 'ND', name: 'North Dakota' },
    { code: 'OH', name: 'Ohio' },
    { code: 'OK', name: 'Oklahoma' },
    { code: 'OR', name: 'Oregon' },
    { code: 'PA', name: 'Pennsylvania' },
    { code: 'RI', name: 'Rhode Island' },
    { code: 'SC', name: 'South Carolina' },
    { code: 'SD', name: 'South Dakota' },
    { code: 'TN', name: 'Tennessee' },
    { code: 'TX', name: 'Texas' },
    { code: 'UT', name: 'Utah' },
    { code: 'VT', name: 'Vermont' },
    { code: 'VA', name: 'Virginia' },
    { code: 'WA', name: 'Washington' },
    { code: 'WV', name: 'West Virginia' },
    { code: 'WI', name: 'Wisconsin' },
    { code: 'WY', name: 'Wyoming' },
  ]

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (licenseDropdownRef.current && !licenseDropdownRef.current.contains(event.target as Node)) {
        setIsLicenseDropdownOpen(false)
      }
    }

    if (isLicenseDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isLicenseDropdownOpen])

  // Filter license types based on selected state and search query
  const filteredLicenseTypes = useMemo(() => {
    let filtered = LICENSE_TYPES

    // Filter by state if selected
    if (formData.state) {
      const statePatterns = getStatePattern(formData.state)
      
      // Build list of all state patterns that can start a license value
      const allStateStartPatterns = [
        'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 
        'connecticut', 'delaware', 'district_of_columbia', 'district of columbia',
        'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa',
        'kansas', 'kentucky', 'louisiana', 'maine', 'maryland', 'massachusetts',
        'michigan', 'minnesota', 'mississippi', 'missouri', 'montana', 'nebraska',
        'nevada', 'new_hampshire', 'new hampshire', 'new_jersey', 'new jersey',
        'new_mexico', 'new mexico', 'new_york', 'new york', 'north_carolina',
        'north carolina', 'north_dakota', 'north dakota', 'ohio', 'oklahoma',
        'oregon', 'pennsylvania', 'rhode_island', 'rhode island', 'south_carolina',
        'south carolina', 'south_dakota', 'south dakota', 'tennessee', 'texas',
        'utah', 'vermont', 'virginia', 'washington', 'west_virginia', 'west virginia',
        'wisconsin', 'wyoming'
      ]
      
      filtered = filtered.filter(license => {
        const licenseValue = license.value.toLowerCase()
        const licenseLabel = license.label.toLowerCase()
        
        // Check if license matches selected state patterns
        const matchesState = statePatterns.some(pattern => 
          licenseValue.startsWith(pattern + '_') || licenseValue.startsWith(pattern + ' ')
        )
        
        // Check if license is generic (doesn't start with any state name)
        const isGeneric = !allStateStartPatterns.some(pattern => 
          licenseValue.startsWith(pattern + '_') || licenseValue.startsWith(pattern + ' ')
        )
        
        return matchesState || isGeneric
      })
    }

    // Filter by search query if provided
    if (licenseSearchQuery) {
      const query = licenseSearchQuery.toLowerCase()
      filtered = filtered.filter(license => 
        license.label.toLowerCase().includes(query) ||
        license.value.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [formData.state, licenseSearchQuery])

  // Get the selected license label
  const selectedLicenseLabel = useMemo(() => {
    if (!formData.licenseName) return ''
    const license = LICENSE_TYPES.find(l => l.value === formData.licenseName || l.label === formData.licenseName)
    return license ? license.label : formData.licenseName
  }, [formData.licenseName])

  const handleLicenseSelect = (licenseValue: string, licenseLabel: string) => {
    setFormData({ ...formData, licenseName: licenseLabel })
    setLicenseSearchQuery('')
    setIsLicenseDropdownOpen(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.state || !formData.licenseName) {
      toastError('Please fill in all required fields (State and License Name)')
      return
    }

    setSaving(true)
    try {
      onSave({
        state: formData.state,
        licenseName: formData.licenseName,
        licenseType: formData.licenseName || undefined, // Use licenseName as licenseType
        dueDate: formData.dueDate || undefined,
        easeOwnerId: formData.easeOwnerId || undefined
      })
    } catch (error) {
      console.error('Error saving license order:', error)
      toastError('Failed to save license order')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add New Company License Order</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State *
            </label>
            <select
              required
              value={formData.state}
              onChange={(e) => {
                setFormData({ ...formData, state: e.target.value, licenseName: '' })
                setLicenseSearchQuery('')
              }}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select State</option>
              {US_STATES.map((state) => (
                <option key={state.code} value={state.code}>
                  {state.code} - {state.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative" ref={licenseDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              License Name *
            </label>
            <div className="relative">
              <div className="relative">
                <input
                  type="text"
                  required
                  value={isLicenseDropdownOpen ? licenseSearchQuery : selectedLicenseLabel}
                  onChange={(e) => {
                    setLicenseSearchQuery(e.target.value)
                    setIsLicenseDropdownOpen(true)
                  }}
                  onFocus={() => {
                    setIsLicenseDropdownOpen(true)
                    setLicenseSearchQuery(selectedLicenseLabel)
                  }}
                  className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Search or select license name..."
                />
                <button
                  type="button"
                  onClick={() => setIsLicenseDropdownOpen(!isLicenseDropdownOpen)}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <ChevronDown className={`w-5 h-5 transition-transform ${isLicenseDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {isLicenseDropdownOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-auto">
                  {filteredLicenseTypes.length > 0 ? (
                    filteredLicenseTypes.map((license) => (
                      <button
                        key={license.value}
                        type="button"
                        onClick={() => handleLicenseSelect(license.value, license.label)}
                        className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm text-gray-900 dark:text-white"
                      >
                        {license.label}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                      No license types found
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Due Date
            </label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              EASE Owner (User ID)
            </label>
            <input
              type="text"
              value={formData.easeOwnerId}
              onChange={(e) => setFormData({ ...formData, easeOwnerId: e.target.value })}
              placeholder="Optional - User ID of the owner"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Leave empty if not assigning an owner yet
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Creating...' : 'Create License Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

