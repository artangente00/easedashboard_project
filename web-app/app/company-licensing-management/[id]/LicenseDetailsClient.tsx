'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { ArrowLeft, Edit, X, CheckCircle, Calendar, Clock, Save, Plus, AlertTriangle } from 'lucide-react'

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

const emptyToNull = (val: any): string | null => {
  if (val === null || val === undefined) return null
  if (typeof val === 'string' && val.trim() === '') return null
  return String(val)
}

const toNumberOrNull = (val: any): number | null => {
  if (val === null || val === undefined || val === '') return null
  const num = Number(val)
  return isNaN(num) ? null : num
}

export default function LicenseDetailsClient() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const id = params?.id as string
  const editParam = searchParams?.get('edit') === 'true'
  
  const [licenseData, setLicenseData] = useState<any>(null)
  const [orderData, setOrderData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isOrder, setIsOrder] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedLicense, setEditedLicense] = useState<any>(null)
  const [editedOrder, setEditedOrder] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  // Compute if we should show Save/Cancel buttons - only ONE can be true
  // Use useMemo to ensure this is only computed once per render
  // MUST be called before any conditional returns (React Rules of Hooks)
  const showSaveCancelButtons = useMemo(() => {
    if (!isEditing) return false
    // Only show for orders - strict check
    if (isOrder === true && orderData && editedOrder && !licenseData && !editedLicense) {
      return true
    }
    // Only show for licenses - strict check
    if (isOrder === false && licenseData && editedLicense && !orderData && !editedOrder) {
      return true
    }
    return false
  }, [isEditing, isOrder, orderData, editedOrder, licenseData, editedLicense])

  useEffect(() => {
    if (id) {
      fetchData()
    }
  }, [id])

  // Enable edit mode if edit query parameter is present
  useEffect(() => {
    if (editParam && !loading && (licenseData || orderData)) {
      if (isOrder && orderData) {
        setEditedOrder({ ...orderData })
        setIsEditing(true)
      } else if (licenseData) {
        setEditedLicense({ ...licenseData })
        setIsEditing(true)
      }
    }
  }, [editParam, loading, licenseData, orderData, isOrder])

  // Debug: Log when buttons should show (only in development)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && showSaveCancelButtons) {
      console.log('Save/Cancel buttons should render:', {
        isEditing,
        isOrder,
        hasOrderData: !!orderData,
        hasEditedOrder: !!editedOrder,
        hasLicenseData: !!licenseData,
        hasEditedLicense: !!editedLicense
      })
    }
  }, [showSaveCancelButtons, isEditing, isOrder, orderData, editedOrder, licenseData, editedLicense])

  const fetchData = async () => {
    setLoading(true)
    try {
      // Try to fetch as order first
      const orderResponse = await fetch(`/api/company-licensing-orders/all`)
      if (orderResponse.ok) {
        const orderData = await orderResponse.json()
        const order = orderData.orders?.find((o: any) => o.id === id)
        if (order) {
          // Fetch full order details
          const orderDetailsResponse = await fetch(`/api/company-licensing/order/${id}`)
          if (orderDetailsResponse.ok) {
            const orderDetails = await orderDetailsResponse.json()
            setOrderData(orderDetails.order)
            setIsOrder(true)
            setLicenseData(null) // Clear license data when it's an order
            setLoading(false)
            return
          }
        }
      }

      // If not an order, try to fetch as license
      const licenseResponse = await fetch(`/api/company-licenses/all`)
      if (licenseResponse.ok) {
        const licenses = await licenseResponse.json()
        const license = licenses.find((l: any) => l.id === id)
        if (license) {
          setLicenseData(license)
          setIsOrder(false)
          setOrderData(null) // Clear order data when it's a license
        } else {
          // Not found
          router.push('/company-licensing-management')
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'Expired':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      case 'Inactive':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'Not Started':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
      case 'Deficiency':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      case 'Submitted':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'Approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'Closed':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const handleFieldChange = (field: string, value: any) => {
    if (isOrder && editedOrder) {
      // Handle component field changes
      if (field.startsWith('component.')) {
        const componentKey = field.replace('component.', '')
        const updated = {
          ...editedOrder,
          components: {
            ...editedOrder.components,
            [componentKey]: value
          }
        }
        setEditedOrder(updated)
      } else {
        const updated = { ...editedOrder, [field]: value }
        setEditedOrder(updated)
      }
    } else if (editedLicense) {
      setEditedLicense({ ...editedLicense, [field]: value })
    }
  }

  // Component status options
  const componentStatusOptions = [
    'Not Submitted',
    'App in Progress',
    'State Conditions Pending',
    'Submitted',
    'Approved',
    'Outstanding Items',
    'Approved Inactive',
    'Not Ordered',
    'Ordered',
    'Not Required',
    'Received',
    'Pending',
    'Reapply for Lender',
    'No Action Same License',
    'Broker and Lender Required',
    'Action Needed'
  ]

  // Helper to convert enum value to display label
  const formatComponentStatus = (value: string | null | undefined): string => {
    if (!value) return 'Not Submitted'
    // Convert enum format (Not_Submitted) to display format (Not Submitted)
    return value.replace(/_/g, ' ')
  }

  // Helper to convert display label to enum format
  const toEnumFormat = (value: string): string => {
    return value.replace(/\s+/g, '_')
  }

  // Helper to convert MM/DD to date input format (YYYY-MM-DD) using current year
  const mmddToDateInput = (mmdd: string | null | undefined): string => {
    if (!mmdd) return ''
    const parts = mmdd.split('/')
    if (parts.length !== 2) return ''
    const month = (parts[0] ?? '').padStart(2, '0')
    const day = (parts[1] ?? '').padStart(2, '0')
    const currentYear = new Date().getFullYear()
    return `${currentYear}-${month}-${day}`
  }

  // Helper to convert date input format (YYYY-MM-DD) to MM/DD
  const dateInputToMmdd = (dateInput: string): string => {
    if (!dateInput) return ''
    const date = new Date(dateInput)
    if (isNaN(date.getTime())) return ''
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${month}/${day}`
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditedLicense(null)
    setEditedOrder(null)
  }

  const handleSave = async () => {
    if (!editedLicense && !editedOrder) return

    setSaving(true)
    try {
      if (isOrder && editedOrder) {
        // Prepare components for API - API expects camelCase keys with display format values
        const componentsForApi: any = {}
        if (editedOrder.components) {
          Object.keys(editedOrder.components).forEach((key) => {
            const value = editedOrder.components[key]
            // Convert enum format (Not_Submitted) to display format (Not Submitted) for API
            // API will convert it back to enum format internally
            if (value && typeof value === 'string') {
              componentsForApi[key] = value.includes('_') ? formatComponentStatus(value) : value
            } else {
              componentsForApi[key] = value
            }
          })
        }
        
        // Prepare update payload for order
        const updatePayload: Record<string, any> = {
          dueDate: editedOrder.dueDate,
          easeOwnerId: editedOrder.easeOwnerId,
          internalNotes: editedOrder.internalNotes,
          clientNotes: editedOrder.clientNotes,
          components: componentsForApi,
          // RA fields - will be stored in raw_data
          easeRA: editedOrder.easeRA === true || editedOrder.easeRA === 'Yes' ? true : false,
          renewalStatus: emptyToNull(editedOrder.renewalStatus),
          raOwner: emptyToNull(editedOrder.raOwner),
          raStatus: emptyToNull(editedOrder.raStatus),
          raDue: emptyToNull(editedOrder.raDue),
          dbas: toNumberOrNull(editedOrder.dbas),
          nextStateDue: emptyToNull(editedOrder.nextStateDue),
          risk: emptyToNull(editedOrder.risk),
        }
        Object.keys(updatePayload).forEach((key) => {
          if (updatePayload[key] === undefined) delete updatePayload[key]
        })
        
        console.log('Sending order update payload:', JSON.stringify(updatePayload, null, 2))
        
        // Update order
        const response = await fetch(`/api/company-licensing/order/${id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatePayload),
        })

        if (response.ok) {
          const updated = await response.json()
          // Update order data with the response which includes the recomputed overallStatus
          setOrderData(updated.order)
          setIsEditing(false)
          setEditedOrder(null)
          // Refresh data to ensure everything is in sync
          await fetchData()
          // Show success notification
          alert('✓ Order updated successfully!')
        } else {
          const error = await response.json()
          alert(`Failed to update order: ${error.error || 'Unknown error'}`)
        }
      } else if (editedLicense) {
        const clientId = editedLicense?.clientId || licenseData?.clientId
        if (!clientId) {
          console.error('No clientId found:', editedLicense, licenseData)
          alert('Error: Could not determine client ID. Please refresh and try again.')
          setSaving(false)
          return
        }
        
        // Prepare update payload
        // Note: state, licenseNameType, licenseNumber, and status are required fields - don't convert to null
        const updatePayload: Record<string, any> = {
          state: editedLicense.state || '',
          licenseNameType: editedLicense.licenseNameType || '',
          licenseNumber: editedLicense.licenseNumber || '',
          status: editedLicense.status || '',
          effective: emptyToNull(editedLicense.effective),
          expires: emptyToNull(editedLicense.expires),
          easeRA: editedLicense.easeRA === true || editedLicense.easeRA === 'Yes' ? true : false,
          renewalStatus: emptyToNull(editedLicense.renewalStatus),
          raOwner: emptyToNull(editedLicense.raOwner),
          raStatus: emptyToNull(editedLicense.raStatus),
          raDue: emptyToNull(editedLicense.raDue),
          dbas: toNumberOrNull(editedLicense.dbas),
          nextStateDue: emptyToNull(editedLicense.nextStateDue),
          risk: emptyToNull(editedLicense.risk),
        }
        Object.keys(updatePayload).forEach((key) => {
          if (updatePayload[key] === undefined) delete updatePayload[key]
        })
        
        console.log('Sending update payload:', JSON.stringify(updatePayload, null, 2))
        
        // Update license
        const response = await fetch(`/api/clients/${clientId}/licenses/${id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatePayload),
        })

        if (response.ok) {
          const updated = await response.json()
          console.log('License update response:', updated)
          setLicenseData({ ...licenseData, ...updated })
          setIsEditing(false)
          setEditedLicense(null)
          // Refresh data
          await fetchData()
          // Show success notification
          alert('✓ License updated successfully!')
        } else {
          const error = await response.json()
          console.error('License update error:', error)
          alert(`Failed to update license: ${error.error || 'Unknown error'}`)
        }
      }
    } catch (error: any) {
      console.error('Error saving:', error)
      alert(`Failed to save: ${error.message || 'Unknown error'}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-8 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="ml-3 text-sm text-gray-500 dark:text-gray-400">Loading details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!licenseData && !orderData) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-8 py-8">
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">License or order not found.</p>
            <button
              onClick={() => router.push('/company-licensing-management')}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              Back to License List
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-7xl mx-auto px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => router.push('/company-licensing-management')}
              className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to License List
            </button>
            {!isEditing && (
              <button
                onClick={() => {
                  if (isOrder === true && orderData && !licenseData) {
                    // Deep copy to ensure all nested objects (like components) are properly copied
                    const orderCopy = {
                      ...orderData,
                      components: orderData.components ? { ...orderData.components } : {}
                    }
                    setEditedOrder(orderCopy)
                    setEditedLicense(null) // Ensure license is cleared
                    setIsEditing(true)
                  } else if (isOrder === false && licenseData && !orderData) {
                    setEditedLicense({ ...licenseData })
                    setEditedOrder(null) // Ensure order is cleared
                    setIsEditing(true)
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
            )}
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {isOrder ? orderData?.licenseName : 'License Details'}
          </h1>
          {isOrder && orderData && (
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {orderData.state} License Order
            </p>
          )}
        </div>

        {/* Content */}
        {isOrder === true && orderData && !licenseData && (
          <div className="space-y-6">
            {/* Status and Completion Overview */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md border-2 border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Status</span>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      orderData.overallStatus === 'Approved' 
                        ? 'bg-green-500 text-white'
                        : orderData.overallStatus === 'In_Progress' || orderData.overallStatus === 'In Progress'
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {orderData.overallStatus === 'Approved' ? 'Approved' : orderData.overallStatus}
                    </span>
                  </div>
                  {orderData.dueDate && (
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Due Date</span>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {new Date(orderData.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  )}
                  {orderData.updatedAt && (
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Last Updated</span>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {new Date(orderData.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Completion</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${orderData.completionPercent || 0}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {orderData.completionPercent || 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Basic Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Basic Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Company
                  </label>
                  <p className="text-sm text-gray-900 dark:text-white">
                    {orderData.clientName || 'Unknown Client'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    State
                  </label>
                  <p className="text-sm text-gray-900 dark:text-white">
                    {orderData.state}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    License Name
                  </label>
                  <p className="text-sm text-gray-900 dark:text-white">
                    {orderData.licenseName}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Due Date
                  </label>
                  {isEditing && editedOrder ? (
                    <input
                      type="date"
                      value={editedOrder.dueDate ? new Date(editedOrder.dueDate).toISOString().split('T')[0] : ''}
                      onChange={(e) => handleFieldChange('dueDate', e.target.value ? new Date(e.target.value).toISOString() : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.dueDate ? new Date(orderData.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    EASE Owner
                  </label>
                  {isEditing && editedOrder ? (
                    <input
                      type="text"
                      value={editedOrder.easeOwner || ''}
                      onChange={(e) => handleFieldChange('easeOwner', e.target.value)}
                      placeholder="EASE Owner name"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.easeOwner || '-'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Component Status */}
            {orderData.components && (
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md border-2 border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Component Status
                </h2>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    {['mortgageLicense', 'sosNameChange', 'qualifiedIndividual', 'suretyBond'].map((key) => {
                      const value = (isEditing && editedOrder ? editedOrder.components : orderData.components)?.[key]
                      const labels: Record<string, string> = {
                        mortgageLicense: 'Mortgage License',
                        sosNameChange: 'SOS Name Change',
                        qualifiedIndividual: 'Qualified Individual',
                        suretyBond: 'Surety Bond'
                      }
                      const displayValue = formatComponentStatus(value)
                      const isNotOrdered = value === 'Not_Ordered' || value === 'Not Ordered'
                      
                      return (
                        <div key={key} className="flex items-center gap-3">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isNotOrdered ? 'bg-orange-500' : 'bg-orange-500'
                          }`} />
                          <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                              {labels[key]}
                            </label>
                            {isEditing && editedOrder ? (
                              <select
                                value={displayValue}
                                onChange={(e) => handleFieldChange(`component.${key}`, toEnumFormat(e.target.value))}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              >
                                {componentStatusOptions.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-sm text-gray-900 dark:text-white">
                                {isNotOrdered ? 'Not Ordered' : displayValue}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="space-y-4">
                    {['nmlsAcn', 'nonDelActivity', 'foreignEntity'].map((key) => {
                      const value = (isEditing && editedOrder ? editedOrder.components : orderData.components)?.[key]
                      const labels: Record<string, string> = {
                        nmlsAcn: 'NMLS ACN',
                        nonDelActivity: 'NMLS DU Activity',
                        foreignEntity: 'Foreign Entity'
                      }
                      const defaultDisplay = key === 'nonDelActivity' ? 'Not Run' : key === 'foreignEntity' ? 'Not Required' : 'Not Submitted'
                      const displayValue = value ? formatComponentStatus(value) : defaultDisplay
                      
                      return (
                        <div key={key}>
                          <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                            {labels[key]}
                          </label>
                          {isEditing && editedOrder ? (
                            <select
                              value={displayValue}
                              onChange={(e) => handleFieldChange(`component.${key}`, toEnumFormat(e.target.value))}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                              {componentStatusOptions.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-sm text-gray-900 dark:text-white">
                              {displayValue}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md border-2 border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Notes
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Internal Notes
                  </label>
                  {isEditing && editedOrder ? (
                    <textarea
                      value={editedOrder.internalNotes || ''}
                      onChange={(e) => handleFieldChange('internalNotes', e.target.value)}
                      rows={5}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                      placeholder="Enter internal notes..."
                    />
                  ) : (
                    <div className="min-h-[100px] p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                      <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                        {orderData.internalNotes || 'No internal notes.'}
                      </p>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Client Notes
                  </label>
                  {isEditing && editedOrder ? (
                    <textarea
                      value={editedOrder.clientNotes || ''}
                      onChange={(e) => handleFieldChange('clientNotes', e.target.value)}
                      rows={5}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                      placeholder="Enter client notes..."
                    />
                  ) : (
                    <div className="min-h-[100px] p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                      <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                        {orderData.clientNotes || 'No client notes.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Additional Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    EASE Registered Agent
                  </label>
                  {isEditing && editedOrder ? (
                    <select
                      value={editedOrder.easeRA ? 'Yes' : 'No'}
                      onChange={(e) => handleFieldChange('easeRA', e.target.value === 'Yes')}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.easeRA ? 'Yes' : 'No'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Renewal Status
                  </label>
                  {isEditing && editedOrder ? (
                    <select
                      value={editedOrder.renewalStatus || ''}
                      onChange={(e) => handleFieldChange('renewalStatus', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="Approved">Approved</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Not Submitted">Not Submitted</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.renewalStatus || '-'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Registered Agent Information */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md border-2 border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Registered Agent Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    RA Owner
                  </label>
                  {isEditing && editedOrder ? (
                    <select
                      value={editedOrder.raOwner || ''}
                      onChange={(e) => handleFieldChange('raOwner', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="EASE">EASE</option>
                      <option value="Client">Client</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.raOwner || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    RA Status
                  </label>
                  {isEditing && editedOrder ? (
                    <select
                      value={editedOrder.raStatus || ''}
                      onChange={(e) => handleFieldChange('raStatus', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="Active">Active</option>
                      <option value="Mismatch">Mismatch</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.raStatus || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    RA Due
                  </label>
                  {isEditing && editedOrder ? (
                    <input
                      type="date"
                      value={mmddToDateInput(editedOrder.raDue)}
                      onChange={(e) => handleFieldChange('raDue', e.target.value ? dateInputToMmdd(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.raDue || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Next State Due
                  </label>
                  {isEditing && editedOrder ? (
                    <input
                      type="date"
                      value={mmddToDateInput(editedOrder.nextStateDue)}
                      onChange={(e) => handleFieldChange('nextStateDue', e.target.value ? dateInputToMmdd(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.nextStateDue || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    DBAs
                  </label>
                  {isEditing && editedOrder ? (
                    <input
                      type="number"
                      value={editedOrder.dbas !== undefined && editedOrder.dbas !== null ? editedOrder.dbas : ''}
                      onChange={(e) => handleFieldChange('dbas', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {orderData.dbas !== null && orderData.dbas !== undefined ? orderData.dbas : '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Risk
                  </label>
                  {isEditing && editedOrder ? (
                    <select
                      value={editedOrder.risk || ''}
                      onChange={(e) => handleFieldChange('risk', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="yellow">Yellow</option>
                      <option value="red">Red</option>
                      <option value="gray">Gray</option>
                      <option value="orange">Orange</option>
                    </select>
                  ) : orderData.risk ? (
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded-full ${
                        orderData.risk === 'yellow' ? 'bg-yellow-500' :
                        orderData.risk === 'red' ? 'bg-red-500' :
                        orderData.risk === 'gray' ? 'bg-gray-400' :
                        orderData.risk === 'orange' ? 'bg-orange-500' :
                        'bg-gray-300'
                      }`} />
                      <span className="text-sm text-gray-900 dark:text-white capitalize">
                        {orderData.risk}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 dark:text-gray-500">-</p>
                  )}
                </div>
              </div>
            </div>

            {/* Timeline */}
            {orderData.activities && orderData.activities.length > 0 && (
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md border-2 border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Timeline
                </h2>
                <div className="space-y-3">
                  {orderData.activities.map((activity: any, index: number) => {
                    const message = activity.message || activity.eventType || ''
                    const isApproved = message.toLowerCase().includes('approved')
                    const isError = message.toLowerCase().includes('failed') || message.toLowerCase().includes('error')
                    const isCreated = message.toLowerCase().includes('created')
                    
                    let icon = <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    if (isApproved) {
                      icon = <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                    } else if (isError) {
                      icon = <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    } else if (isCreated) {
                      icon = <Plus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    }
                    
                    return (
                      <div key={activity.id || index} className="flex items-start gap-3 pb-3 border-b border-gray-200 dark:border-gray-700 last:border-0">
                        <div className="mt-0.5">
                          {icon}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-900 dark:text-white">
                            {message}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {activity.timestamp 
                              ? new Date(activity.timestamp).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })
                              : 'Unknown date'
                            }
                            {activity.userName && ` by ${activity.userName}`}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

          </div>
        )}
        {/* Only render license block if it's definitely NOT an order */}
        {isOrder === false && licenseData && !orderData && (
          <div className="space-y-6">
            {/* Basic Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Basic Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Company
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="text"
                      value={editedLicense.clientName || editedLicense.company || ''}
                      onChange={(e) => handleFieldChange('company', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.clientName || licenseData.company || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    State
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.state}
                      onChange={(e) => handleFieldChange('state', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {US_STATES.map(state => (
                        <option key={state.code} value={state.code}>{state.name}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {US_STATES.find(s => s.code === licenseData.state)?.name || licenseData.state}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    License Type
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="text"
                      value={editedLicense.licenseNameType || ''}
                      onChange={(e) => handleFieldChange('licenseNameType', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.licenseNameType || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    License Number
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="text"
                      value={editedLicense.licenseNumber || ''}
                      onChange={(e) => handleFieldChange('licenseNumber', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white font-mono">
                      {licenseData.licenseNumber || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Status
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.status}
                      onChange={(e) => handleFieldChange('status', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="Active">Active</option>
                      <option value="Pending">Pending</option>
                      <option value="Expired">Expired</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  ) : (
                    <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(licenseData.status)}`}>
                      {licenseData.status}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Important Dates */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Important Dates
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Effective Date
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="date"
                      value={editedLicense.effective || editedLicense.effectiveDate || editedLicense.effective_date || ''}
                      onChange={(e) => handleFieldChange('effective', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.effective || licenseData.effectiveDate || licenseData.effective_date || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Expiration Date
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="date"
                      value={editedLicense.expires || editedLicense.expirationDate || editedLicense.expires_date || ''}
                      onChange={(e) => handleFieldChange('expires', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.expires || licenseData.expirationDate || licenseData.expires_date || '-'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Additional Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    EASE Registered Agent
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.easeRA ? 'Yes' : 'No'}
                      onChange={(e) => handleFieldChange('easeRA', e.target.value === 'Yes')}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.easeRA || licenseData.ease_ra ? 'Yes' : 'No'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Renewal Status
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.renewalStatus || ''}
                      onChange={(e) => handleFieldChange('renewalStatus', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="Approved">Approved</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Not Submitted">Not Submitted</option>
                    </select>
                  ) : licenseData.renewalStatus || licenseData.renewal_status ? (
                    <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                      (licenseData.renewalStatus || licenseData.renewal_status) === 'Approved' 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                        : (licenseData.renewalStatus || licenseData.renewal_status) === 'Submitted'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                    }`}>
                      {licenseData.renewalStatus || licenseData.renewal_status}
                    </span>
                  ) : (
                    <p className="text-sm text-gray-400 dark:text-gray-500">-</p>
                  )}
                </div>
              </div>
            </div>

            {/* Registered Agent Information */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md border-2 border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Registered Agent Information
              </h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    RA Owner
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.raOwner || ''}
                      onChange={(e) => handleFieldChange('raOwner', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="EASE">EASE</option>
                      <option value="Client">Client</option>
                      <option value="Third">Third</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.raOwner || licenseData.ra_owner || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    RA Status
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.raStatus || ''}
                      onChange={(e) => handleFieldChange('raStatus', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="Active">Active</option>
                      <option value="Mismatch">Mismatch</option>
                    </select>
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.raStatus || licenseData.ra_status || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    RA Due
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="date"
                      value={mmddToDateInput(editedLicense.raDue)}
                      onChange={(e) => handleFieldChange('raDue', e.target.value ? dateInputToMmdd(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.raDue || licenseData.ra_due || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Next State Due
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="date"
                      value={mmddToDateInput(editedLicense.nextStateDue)}
                      onChange={(e) => handleFieldChange('nextStateDue', e.target.value ? dateInputToMmdd(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.nextStateDue || licenseData.next_state_due || '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    DBAs
                  </label>
                  {isEditing && editedLicense ? (
                    <input
                      type="number"
                      value={editedLicense.dbas !== undefined ? editedLicense.dbas : ''}
                      onChange={(e) => handleFieldChange('dbas', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-sm text-gray-900 dark:text-white">
                      {licenseData.dbas !== null && licenseData.dbas !== undefined ? licenseData.dbas : '-'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Risk
                  </label>
                  {isEditing && editedLicense ? (
                    <select
                      value={editedLicense.risk || ''}
                      onChange={(e) => handleFieldChange('risk', e.target.value || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">-</option>
                      <option value="yellow">Yellow</option>
                      <option value="red">Red</option>
                      <option value="gray">Gray</option>
                      <option value="orange">Orange</option>
                    </select>
                  ) : licenseData.risk ? (
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded-full ${
                        licenseData.risk === 'yellow' ? 'bg-yellow-500' :
                        licenseData.risk === 'red' ? 'bg-red-500' :
                        licenseData.risk === 'gray' ? 'bg-gray-400' :
                        licenseData.risk === 'orange' ? 'bg-orange-500' :
                        'bg-gray-300'
                      }`} />
                      <span className="text-sm text-gray-900 dark:text-white capitalize">
                        {licenseData.risk}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 dark:text-gray-500">-</p>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}
        
        {/* Unified Save/Cancel Buttons - Only ONE section that renders based on type */}
        {/* Ensure only ONE instance renders by using a stable key and strict condition */}
        {showSaveCancelButtons && (
          <div 
            key={`save-cancel-unified-${id}`}
            id={`save-cancel-buttons-${id}`}
            className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700 mt-6"
            suppressHydrationWarning
          >
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
