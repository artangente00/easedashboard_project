'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Header from '@/components/Header'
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

const toTitleCase = (str: string): string => {
  return str
    .replace(/_/g, ' ')
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

interface AddProjectPageProps {
  initialData?: any
  canEdit?: boolean
  onSuccess?: () => void
  redirectPath?: string
  lockClient?: boolean // Lock client selection (for client-side interface)
}

interface ServiceOrder {
  id: string
  type: 'COMPANY_LICENSE' | 'MLO_LICENSE'
  displayName: string
  detail: string
  status: string
}

export default function AddProjectPage({ initialData, canEdit = true, onSuccess, redirectPath, lockClient = false }: AddProjectPageProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
  const [loadingServiceOrders, setLoadingServiceOrders] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    projectDetails: '',
    projectNotes: '',
    clientId: '',
    clientName: '',
    projectType: 'OTHER',
    isInternal: false,
    projectOwnerId: '',
    projectOwnerName: '',
    status: 'NOT_STARTED',
    priority: 'MEDIUM',
    healthStatus: 'UNKNOWN',
    startDate: '',
    dueDate: '',
    riskLevel: 'MEDIUM',
    riskSummary: '',
    linkedServiceOrderIds: [] as string[],
    tags: [] as string[],
    serviceOrderId: '',
    serviceOrderType: '',
    serviceOrderName: '',
  })

  const isEditing = !!(initialData && initialData.id)

  useEffect(() => {
    const cleanInitialData = initialData ? { ...initialData } : {}
    if ('new' in cleanInitialData) {
      delete cleanInitialData.new
    }

    // If lockClient is true, ensure isInternal is false (client projects can't be internal)
    const shouldBeInternal = lockClient ? false : (cleanInitialData?.isInternal || false)

    setFormData({
      name: cleanInitialData?.name || '',
      projectDetails: cleanInitialData?.projectDetails || '',
      projectNotes: cleanInitialData?.projectNotes || '',
      clientId: cleanInitialData?.clientId || '',
      clientName: cleanInitialData?.clientName || '',
      projectType: cleanInitialData?.projectType || 'OTHER',
      isInternal: shouldBeInternal,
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
  }, [initialData, user, lockClient])

  useEffect(() => {
    const fetchServiceOrders = async () => {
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
  }, [formData.clientId, formData.isInternal])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    if (formData.clientId && !formData.isInternal && !formData.serviceOrderId) {
      alert('Please select a service order for client projects')
      return
    }

    setSaving(true)
    try {
      const userId = user?.id || '1'
      const userName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User'

      const payload: Record<string, any> = {
        name: formData.name,
        projectDetails: formData.projectDetails || null,
        projectNotes: formData.projectNotes || null,
        clientId: formData.clientId || null,
        clientName: formData.clientName || null,
        projectType: formData.projectType,
        isInternal: formData.isInternal,
        projectOwnerId: formData.projectOwnerId || null,
        projectOwnerName: formData.projectOwnerName || null,
        status: formData.status,
        priority: formData.priority,
        healthStatus: formData.healthStatus,
        startDate: formData.startDate || null,
        dueDate: formData.dueDate || null,
        riskLevel: formData.riskLevel || null,
        riskSummary: formData.riskSummary || null,
        linkedServiceOrderIds: formData.linkedServiceOrderIds || [],
        tags: formData.tags || [],
        serviceOrderId: formData.serviceOrderId || null,
        serviceOrderType: formData.serviceOrderType || null,
        serviceOrderName: formData.serviceOrderName || null,
        createdById: userId,
        createdByName: userName,
        lastModifiedById: userId,
        lastModifiedByName: userName,
      }

      if ('new' in payload) delete payload.new

      const url = isEditing ? `/api/projects/${initialData.id}` : '/api/projects'
      const method = isEditing ? 'PATCH' : 'POST'

      // Create an AbortController for timeout
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

      try {
        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        if (response.ok) {
          alert(`✓ ${isEditing ? 'Project updated successfully!' : 'Project created successfully!'}`)
          if (onSuccess) {
            onSuccess()
          } else {
            router.push(redirectPath || '/projects')
          }
        } else {
          let errorMessage = 'Failed to save project'
          try {
            const error = await response.json()
            errorMessage = error.error || errorMessage
          } catch (e) {
            // If response is not JSON, try to get text
            try {
              const text = await response.text()
              if (text) errorMessage = text.substring(0, 200)
            } catch (e2) {
              // Ignore
            }
          }
          alert(`Error: ${errorMessage}`)
        }
      } catch (error: any) {
        clearTimeout(timeoutId)
        if (error.name === 'AbortError') {
          alert('Request timed out. Please try again. The project may have been saved - please check.')
        } else {
          console.error('Error saving project:', error)
          alert(`Failed to save project: ${error.message || 'Unknown error'}`)
        }
      }
    } catch (error: any) {
      // Handle any errors in payload creation or setup
      console.error('Error preparing project save:', error)
      alert(`Failed to prepare project save: ${error.message || 'Unknown error'}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header
        title={isEditing ? 'Edit Project' : 'Add New Project'}
        subtitle={isEditing ? 'Update project information' : 'Create a new project'}

      />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl px-8 py-6">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Info */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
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
            </section>

            {/* Client Info */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Client Information</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Broker's Shop / Client
                </label>
                <ClientDropdown
                  value={formData.clientId || undefined}
                  onChange={(clientId, clientName) => {
                    if (canEdit && !lockClient) {
                      setFormData({
                        ...formData,
                        clientId: clientId || '',
                        clientName: clientName || '',
                        serviceOrderId: '',
                        serviceOrderType: '',
                        serviceOrderName: '',
                        linkedServiceOrderIds: [],
                      })
                    }
                  }}
                  allowInternal={!lockClient}
                  onInternalToggle={(isInternal) => {
                    if (canEdit && !lockClient) {
                      setFormData({
                        ...formData,
                        isInternal,
                        serviceOrderId: '',
                        serviceOrderType: '',
                        serviceOrderName: '',
                        linkedServiceOrderIds: [],
                      })
                    }
                  }}
                  isInternal={formData.isInternal}
                  disabled={!canEdit || lockClient}
                />
              </div>
            </section>

            {/* Project Details */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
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
            </section>

            {/* Timeline */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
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
            </section>

            {/* Owner */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Project Owner</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Project Owner
                </label>
                <UserPicker
                  value={formData.projectOwnerId || undefined}
                  onChange={(userId, userName) => {
                    if (canEdit && !lockClient) {
                      setFormData({
                        ...formData,
                        projectOwnerId: userId || '',
                        projectOwnerName: userName || '',
                      })
                    }
                  }}
                  placeholder="Select project owner..."
                  disabled={!canEdit || lockClient}
                />
              </div>
            </section>

            {/* Description */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Description</h3>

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
            </section>

            {/* Risk */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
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
            </section>

            {/* Actions */}
            <div className="flex justify-end gap-3 pb-8">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
              {canEdit && (
                <button
                  type="submit"
                  disabled={saving || !formData.name.trim()}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 transition-colors"
                >
                  {saving ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Changes' : 'Create Project')}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}