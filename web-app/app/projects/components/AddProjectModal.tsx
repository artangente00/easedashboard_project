'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ClientDropdown from './ClientDropdown'
import UserPicker from './UserPicker'

const PROJECT_TYPES = [
  'SOFTWARE_BUILDOUT',
  'BSA_AML_AUDIT',
  'POLICIES_PROCEDURE',
  'MARKETING_BRANDING',
  'TRAINING',
  'CONFERENCE_EVENT',
  'SPECIAL_PROJECTS',
  'OTHER',
]

const PROJECT_STATUSES = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'BLOCKED',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
]

const PRIORITIES = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
]

// Helper function to format enum values to Title Case
const toTitleCase = (str: string): string => {
  return str
    .replace(/_/g, ' ')
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

interface AddProjectModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  initialData?: any // For editing
  canEdit?: boolean // Whether the project can be edited (for view-only mode)
}

interface ServiceOrder {
  id: string
  type: 'COMPANY_LICENSE' | 'MLO_LICENSE'
  displayName: string
  detail: string
  status: string
}

export default function AddProjectModal({ isOpen, onClose, onSuccess, initialData, canEdit = true }: AddProjectModalProps) {
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
  const [loadingServiceOrders, setLoadingServiceOrders] = useState(false)
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    projectDetails: initialData?.projectDetails || '',
    projectNotes: initialData?.projectNotes || '',
    clientId: initialData?.clientId || '',
    clientName: initialData?.clientName || '',
    projectType: initialData?.projectType || 'OTHER',
    isInternal: initialData?.isInternal || false,
    projectOwnerId: initialData?.projectOwnerId || user?.id || '',
    projectOwnerName: initialData?.projectOwnerName || (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '') || '',
    status: initialData?.status || 'NOT_STARTED',
    priority: initialData?.priority || 'MEDIUM',
    healthStatus: initialData?.healthStatus || 'UNKNOWN',
    startDate: initialData?.startDate ? initialData.startDate.split('T')[0] : '',
    dueDate: initialData?.dueDate ? initialData.dueDate.split('T')[0] : '',
    riskLevel: initialData?.riskLevel || 'MEDIUM',
    riskSummary: initialData?.riskSummary || '',
    linkedServiceOrderIds: initialData?.linkedServiceOrderIds || [],
    tags: initialData?.tags || [],
    serviceOrderId: initialData?.serviceOrderId || '',
    serviceOrderType: initialData?.serviceOrderType || '',
    serviceOrderName: initialData?.serviceOrderName || '',
  })
  
  // Only consider it editing if initialData has an id (existing project)
  const isEditing = !!(initialData && initialData.id)
  
  // Reset form data when modal opens/closes or initialData changes
  useEffect(() => {
    if (isOpen) {
      // Clean initialData to remove any invalid fields like 'new'
      const cleanInitialData = initialData ? { ...initialData } : {}
      if ('new' in cleanInitialData) {
        delete cleanInitialData.new
        console.warn('[AddProjectModal] Removed "new" field from initialData')
      }
      
      setFormData({
        name: cleanInitialData?.name || '',
        projectDetails: cleanInitialData?.projectDetails || '',
        projectNotes: cleanInitialData?.projectNotes || '',
        clientId: cleanInitialData?.clientId || '',
        clientName: cleanInitialData?.clientName || '',
        projectType: cleanInitialData?.projectType || 'OTHER',
        isInternal: cleanInitialData?.isInternal || false,
        projectOwnerId: cleanInitialData?.projectOwnerId || user?.id || '',
        projectOwnerName: cleanInitialData?.projectOwnerName || (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '') || '',
        status: cleanInitialData?.status || 'NOT_STARTED',
        priority: cleanInitialData?.priority || 'MEDIUM',
        healthStatus: cleanInitialData?.healthStatus || 'UNKNOWN',
        startDate: cleanInitialData?.startDate ? cleanInitialData.startDate.split('T')[0] : '',
        dueDate: cleanInitialData?.dueDate ? cleanInitialData.dueDate.split('T')[0] : '',
        riskLevel: cleanInitialData?.riskLevel || 'MEDIUM',
        riskSummary: cleanInitialData?.riskSummary || '',
        linkedServiceOrderIds: cleanInitialData?.linkedServiceOrderIds || [],
        tags: cleanInitialData?.tags || [],
        serviceOrderId: cleanInitialData?.serviceOrderId || '',
        serviceOrderType: cleanInitialData?.serviceOrderType || '',
        serviceOrderName: cleanInitialData?.serviceOrderName || '',
      })
      setSaving(false)
    }
  }, [isOpen, initialData, user])
  
  // Fetch service orders when client is selected and not internal
  useEffect(() => {
    const fetchServiceOrders = async () => {
      // Always fetch if we have a client ID (even when editing)
      if (formData.clientId && !formData.isInternal) {
        setLoadingServiceOrders(true)
        try {
          const response = await fetch(`/api/clients/${formData.clientId}/service-orders`)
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
      } else {
        setServiceOrders([])
        // Reset service order selection when switching to internal or removing client
        if (formData.isInternal || !formData.clientId) {
          setFormData(prev => ({
            ...prev,
            serviceOrderId: '',
            serviceOrderType: '',
            serviceOrderName: '',
            linkedServiceOrderIds: [],
          }))
        }
      }
    }
    
    fetchServiceOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.clientId, formData.isInternal, isOpen])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return
    
    // Validate service order for client projects
    if (formData.clientId && !formData.isInternal && !formData.serviceOrderId) {
      alert('Please select a service order for client projects')
      return
    }
    
    setSaving(true)
    try {
      const userId = user?.id || '1'
      const userName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User'
      
      // Define whitelist of valid fields - ONLY these fields will be included
      const validFields = [
        'name', 'projectDetails', 'projectNotes', 'clientId', 'clientName',
        'projectType', 'isInternal', 'projectOwnerId', 'projectOwnerName',
        'status', 'priority', 'healthStatus', 'startDate', 'dueDate',
        'riskLevel', 'riskSummary', 'linkedServiceOrderIds', 'tags',
        'serviceOrderId', 'serviceOrderType', 'serviceOrderName',
        'createdById', 'createdByName', 'lastModifiedById', 'lastModifiedByName',
      ]
      
      // Build payload using ONLY whitelisted fields from formData
      const payload: Record<string, any> = {}
      
      // Map formData fields to payload
      if (validFields.includes('name')) payload.name = formData.name
      if (validFields.includes('projectDetails')) payload.projectDetails = formData.projectDetails || null
      if (validFields.includes('projectNotes')) payload.projectNotes = formData.projectNotes || null
      if (validFields.includes('clientId')) payload.clientId = formData.clientId || null
      if (validFields.includes('clientName')) payload.clientName = formData.clientName || null
      if (validFields.includes('projectType')) payload.projectType = formData.projectType
      if (validFields.includes('isInternal')) payload.isInternal = formData.isInternal
      if (validFields.includes('projectOwnerId')) payload.projectOwnerId = formData.projectOwnerId || null
      if (validFields.includes('projectOwnerName')) payload.projectOwnerName = formData.projectOwnerName || null
      if (validFields.includes('status')) payload.status = formData.status
      if (validFields.includes('priority')) payload.priority = formData.priority
      if (validFields.includes('healthStatus')) payload.healthStatus = formData.healthStatus
      if (validFields.includes('startDate')) payload.startDate = formData.startDate || null
      if (validFields.includes('dueDate')) payload.dueDate = formData.dueDate || null
      if (validFields.includes('riskLevel')) payload.riskLevel = formData.riskLevel || null
      if (validFields.includes('riskSummary')) payload.riskSummary = formData.riskSummary || null
      if (validFields.includes('linkedServiceOrderIds')) payload.linkedServiceOrderIds = formData.linkedServiceOrderIds || []
      if (validFields.includes('tags')) payload.tags = formData.tags || []
      if (validFields.includes('serviceOrderId')) payload.serviceOrderId = formData.serviceOrderId || null
      if (validFields.includes('serviceOrderType')) payload.serviceOrderType = formData.serviceOrderType || null
      if (validFields.includes('serviceOrderName')) payload.serviceOrderName = formData.serviceOrderName || null
      if (validFields.includes('createdById')) payload.createdById = userId
      if (validFields.includes('createdByName')) payload.createdByName = userName
      if (validFields.includes('lastModifiedById')) payload.lastModifiedById = userId
      if (validFields.includes('lastModifiedByName')) payload.lastModifiedByName = userName
      
      // Final safety check - ensure no 'new' field exists
      const payloadKeys = Object.keys(payload)
      if (payloadKeys.includes('new')) {
        delete payload.new
        console.error('[AddProjectModal] CRITICAL: "new" field found in payload after whitelist!', payloadKeys)
      }
      
      console.log('[AddProjectModal] Sending payload with keys:', payloadKeys)
      
      const url = isEditing ? `/api/projects/${initialData.id}` : '/api/projects'
      const method = isEditing ? 'PATCH' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      
      if (response.ok) {
        // Show success notification
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess(isEditing ? 'Project updated successfully' : 'Project created successfully')
        if (onSuccess) onSuccess()
        onClose()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save project')
      }
    } catch (error) {
      console.error('Error saving project:', error)
      alert('Failed to save project')
    } finally {
      setSaving(false)
    }
  }
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {isEditing ? 'Edit Project' : 'Add New Project'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Basic Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Project Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                disabled={!canEdit}
                className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                placeholder="Enter project name"
              />
            </div>
          </div>
          
          {/* Client Info - Must come first so service orders can be loaded */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Client Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Broker's Shop / Client
              </label>
              <ClientDropdown
                value={formData.clientId || undefined}
                onChange={(clientId, clientName) => {
                  if (canEdit) {
                    setFormData({
                      ...formData,
                      clientId: clientId || '',
                      clientName: clientName || '',
                      // Reset service order when client changes
                      serviceOrderId: '',
                      serviceOrderType: '',
                      serviceOrderName: '',
                      linkedServiceOrderIds: [],
                    })
                  }
                }}
                allowInternal={true}
                onInternalToggle={(isInternal) => {
                  if (canEdit) {
                    setFormData({
                      ...formData,
                      isInternal,
                      // Reset service order when switching to internal
                      serviceOrderId: '',
                      serviceOrderType: '',
                      serviceOrderName: '',
                      linkedServiceOrderIds: [],
                    })
                  }
                }}
                isInternal={formData.isInternal}
                disabled={!canEdit}
              />
            </div>
          </div>
          
          {/* Project Details - Depends on client selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Project Details</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {formData.clientId && !formData.isInternal ? 'Service Order *' : 'Project Type'}
              </label>
              {formData.clientId && !formData.isInternal ? (
                  <select
                    required
                    value={formData.serviceOrderId}
                    onChange={(e) => {
                      if (canEdit) {
                        const selected = serviceOrders.find(so => so.id === e.target.value)
                        setFormData({
                          ...formData,
                          serviceOrderId: e.target.value,
                          serviceOrderType: selected?.type || '',
                          serviceOrderName: selected?.displayName || '',
                          // Also update linkedServiceOrderIds to include this
                          linkedServiceOrderIds: e.target.value && !formData.linkedServiceOrderIds.includes(e.target.value)
                            ? [...formData.linkedServiceOrderIds, e.target.value]
                            : formData.linkedServiceOrderIds,
                        })
                      }
                    }}
                    disabled={!canEdit || loadingServiceOrders}
                    className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${(!canEdit || loadingServiceOrders) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <option value="">Select service order...</option>
                    {serviceOrders.map(order => (
                      <option key={order.id} value={order.id}>
                        {order.displayName} {order.type === 'COMPANY_LICENSE' ? '(Company)' : order.type === 'MLO_LICENSE' ? '(MLO)' : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={formData.projectType}
                    onChange={(e) => canEdit && setFormData({ ...formData, projectType: e.target.value })}
                    disabled={!canEdit}
                    className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {PROJECT_TYPES.map(type => (
                      <option key={type} value={type}>{toTitleCase(type)}</option>
                    ))}
                  </select>
                )}
                {loadingServiceOrders && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading service orders...</p>
                )}
                {formData.clientId && !formData.isInternal && serviceOrders.length === 0 && !loadingServiceOrders && (
                  <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">No active service orders found for this client</p>
                )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => canEdit && setFormData({ ...formData, status: e.target.value })}
                  disabled={!canEdit}
                  className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {PROJECT_STATUSES.map(status => (
                    <option key={status} value={status}>{toTitleCase(status)}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => canEdit && setFormData({ ...formData, priority: e.target.value })}
                  disabled={!canEdit}
                  className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {PRIORITIES.map(priority => (
                    <option key={priority} value={priority}>{toTitleCase(priority)}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Health Status
              </label>
              <select
                value={formData.healthStatus}
                onChange={(e) => canEdit && setFormData({ ...formData, healthStatus: e.target.value })}
                disabled={!canEdit}
                className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <option value="UNKNOWN">Unknown</option>
                <option value="ON_TRACK">On Track</option>
                <option value="AT_RISK">At Risk</option>
                <option value="OFF_TRACK">Off Track</option>
              </select>
            </div>
          </div>
          
          {/* Dates */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Timeline</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => canEdit && setFormData({ ...formData, startDate: e.target.value })}
                  disabled={!canEdit}
                  className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => canEdit && setFormData({ ...formData, dueDate: e.target.value })}
                  disabled={!canEdit}
                  className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>
            </div>
          </div>
          
          {/* Owner */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Project Owner</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Project Owner
              </label>
              <UserPicker
                value={formData.projectOwnerId || undefined}
                onChange={(userId, userName) => {
                  if (canEdit) {
                    setFormData({
                      ...formData,
                      projectOwnerId: userId || '',
                      projectOwnerName: userName || '',
                    })
                  }
                }}
                placeholder="Select project owner..."
                disabled={!canEdit}
              />
            </div>
          </div>
          
          {/* Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Project Details</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Project Overview
              </label>
              <textarea
                value={formData.projectDetails}
                onChange={(e) => canEdit && setFormData({ ...formData, projectDetails: e.target.value })}
                rows={6}
                disabled={!canEdit}
                className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                placeholder="Enter project details, playbook steps, etc."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Project Notes
              </label>
              <textarea
                value={formData.projectNotes}
                onChange={(e) => canEdit && setFormData({ ...formData, projectNotes: e.target.value })}
                rows={4}
                disabled={!canEdit}
                className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                placeholder="Additional notes"
              />
            </div>
          </div>
          
          {/* Risk */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Risk Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Risk Level
              </label>
              <select
                value={formData.riskLevel}
                onChange={(e) => canEdit && setFormData({ ...formData, riskLevel: e.target.value })}
                disabled={!canEdit}
                className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Risk Summary
              </label>
              <textarea
                value={formData.riskSummary}
                onChange={(e) => canEdit && setFormData({ ...formData, riskSummary: e.target.value })}
                rows={3}
                disabled={!canEdit}
                className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
                placeholder="Brief risk summary"
              />
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canEdit || saving || !formData.name.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              {saving ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Changes' : 'Create Project')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

