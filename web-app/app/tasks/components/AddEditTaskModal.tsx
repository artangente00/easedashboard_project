'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import UserPicker from '@/app/projects/components/UserPicker'
import { useClients } from '@/context/ClientContext'
import { allServicesList, getSelectedServices } from '@/components/client/servicesData'
import { FilingType, FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'

interface Project {
  id: string
  name: string
  clientName?: string | null
  isInternal?: boolean
}

interface ServiceOrder {
  id: string
  name: string
  type: string
}

interface Task {
  id?: string
  name: string
  projectId?: string | null
  clientId?: string | null
  clientName?: string | null
  serviceOrderId?: string | null
  serviceOrderName?: string | null
  isInternal?: boolean
  internalTaskType?: string | null
  type: string
  status: string
  priority: string
  isBlocked: boolean
  details?: string | null
  dueDate?: string | null
  reminderAt?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  blockedReason?: string | null
}

interface AddEditTaskModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  task?: Task | null
  userId: string
  userName: string
  initialClientId?: string
  initialClientName?: string
  asPage?: boolean // If true, renders as a page instead of a modal
}

type TaskContext = 'project' | 'client-service-order' | 'internal'

export default function AddEditTaskModal({
  isOpen,
  onClose,
  onSuccess,
  task,
  userId,
  userName,
  initialClientId,
  initialClientName,
  asPage = false,
}: AddEditTaskModalProps) {
  const { clients } = useClients()
  const [projects, setProjects] = useState<Project[]>([])
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingServiceOrders, setLoadingServiceOrders] = useState(false)
  
  // Determine initial context from task
  const getInitialContext = (): TaskContext => {
    if (task) {
      if (task.projectId) return 'project'
      if (task.clientId) return 'client-service-order'
      if (task.isInternal) return 'internal'
    }
    return 'project' // Default
  }
  
  const [taskContext, setTaskContext] = useState<TaskContext>(getInitialContext())
  
  const [formData, setFormData] = useState({
    name: task?.name || '',
    projectId: task?.projectId || '',
    clientId: task?.clientId || '',
    clientName: task?.clientName || '',
    serviceOrderId: task?.serviceOrderId || '',
    serviceOrderName: task?.serviceOrderName || '',
    isInternal: task?.isInternal || false,
    internalTaskType: task?.internalTaskType || '',
    serviceType: (task as any)?.serviceType || '',
    type: task?.type || 'TASK',
    status: task?.status || 'NOT_STARTED',
    priority: task?.priority || 'MEDIUM',
    dueDate: task?.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
    reminderAt: task?.reminderAt ? new Date(task.reminderAt).toISOString().split('T')[0] : '',
    isBlocked: task?.isBlocked || false,
    blockedReason: task?.blockedReason || '',
    details: task?.details || '',
    assigneeId: task?.assigneeId || userId || '', // Auto-assign new tasks to current user
    assigneeName: task?.assigneeName || userName || '', // Auto-assign new tasks to current user
    // New workflow fields
    requestedBy: (task as any)?.requestedBy || '',
    category: (task as any)?.category || '',
    tags: (task as any)?.tags || [],
    clientImpact: (task as any)?.clientImpact || '',
    estimatedEffort: (task as any)?.estimatedEffort || '',
    requiresReview: (task as any)?.requiresReview || false,
    reviewerId: (task as any)?.reviewerId || '',
    reviewerName: (task as any)?.reviewerName || '',
    waitingOn: (task as any)?.waitingOn || 'NONE',
    waitingSince: (task as any)?.waitingSince ? new Date((task as any).waitingSince).toISOString().split('T')[0] : '',
    nextStep: (task as any)?.nextStep || '',
    outcome: (task as any)?.outcome || '',
    resolutionLink: (task as any)?.resolutionLink || '',
  })

  useEffect(() => {
    if (isOpen) {
      fetchProjects()
      const context = getInitialContext()
      setTaskContext(context)
      
      if (task) {
        setFormData({
          name: task.name || '',
          projectId: task.projectId || '',
          clientId: task.clientId || '',
          clientName: task.clientName || '',
          serviceOrderId: task.serviceOrderId || '',
          serviceOrderName: task.serviceOrderName || '',
          isInternal: task.isInternal || false,
          internalTaskType: task.internalTaskType || '',
          serviceType: (task as any).serviceType || '',
          type: task.type || 'TASK',
          status: task.status || 'NOT_STARTED',
          priority: task.priority || 'MEDIUM',
          dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
          reminderAt: task.reminderAt ? new Date(task.reminderAt).toISOString().split('T')[0] : '',
          isBlocked: task.isBlocked || false,
          blockedReason: (task as any).blockedReason || '',
          details: task.details || '',
          assigneeId: task.assigneeId || '',
          assigneeName: task.assigneeName || '',
          // New workflow fields
          requestedBy: (task as any).requestedBy || '',
          category: (task as any).category || '',
          tags: (task as any).tags || [],
          clientImpact: (task as any).clientImpact || '',
          estimatedEffort: (task as any).estimatedEffort || '',
          requiresReview: (task as any).requiresReview || false,
          reviewerId: (task as any).reviewerId || '',
          reviewerName: (task as any).reviewerName || '',
          waitingOn: (task as any).waitingOn || 'NONE',
          waitingSince: (task as any).waitingSince ? new Date((task as any).waitingSince).toISOString().split('T')[0] : '',
          nextStep: (task as any).nextStep || '',
          outcome: (task as any).outcome || '',
          resolutionLink: (task as any).resolutionLink || '',
        })
        
        // Fetch service orders if editing a client service order task
        if (context === 'client-service-order' && task.clientId) {
          fetchServiceOrders(task.clientId)
        }
      } else {
        // Creating new task - check if initial client info provided
        const hasInitialClient = initialClientId && initialClientName
        setFormData({
          name: '',
          projectId: '',
          clientId: initialClientId || '',
          clientName: initialClientName || '',
          serviceOrderId: '',
          serviceOrderName: '',
          isInternal: false,
          internalTaskType: '',
          serviceType: '',
          type: 'TASK',
          status: 'NOT_STARTED',
          priority: 'MEDIUM',
          dueDate: '',
          reminderAt: '',
          isBlocked: false,
          blockedReason: '',
          details: '',
          assigneeId: userId || '', // Auto-assign to current user
          assigneeName: userName || '', // Auto-assign to current user
          // New workflow fields - defaults
          requestedBy: '',
          category: '',
          tags: [],
          clientImpact: '',
          estimatedEffort: '',
          requiresReview: false,
          reviewerId: '',
          reviewerName: '',
          waitingOn: 'NONE',
          waitingSince: '',
          nextStep: '',
          outcome: '',
          resolutionLink: '',
        })
        // Set context based on whether we have initial client info
        setTaskContext(hasInitialClient ? 'client-service-order' : 'project')
      }
    }
  }, [isOpen, task, initialClientId, initialClientName])

  useEffect(() => {
    // Fetch service orders when client is selected
    if (taskContext === 'client-service-order' && formData.clientId) {
      fetchServiceOrders(formData.clientId)
    } else {
      setServiceOrders([])
      // Clear service order selection when context changes or client is cleared
      if (taskContext !== 'client-service-order' || !formData.clientId) {
        setFormData(prev => ({
          ...prev,
          serviceOrderId: '',
          serviceOrderName: '',
        }))
      }
    }
  }, [taskContext, formData.clientId])

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects')
      if (response.ok) {
        const data = await response.json()
        setProjects(data)
      }
    } catch (error) {
      console.error('Error fetching projects:', error)
    }
  }

  const fetchServiceOrders = async (clientId: string) => {
    // Always offer the full canonical services list — clients shouldn't be
    // gated on what they happen to have contracted, since tasks may be
    // scoped to a service before any onboarding selections.
    if (!clientId) {
      setServiceOrders([])
      return
    }
    setLoadingServiceOrders(true)
    try {
      setServiceOrders(allServicesList.map(s => ({ id: s.id, name: s.name, type: 'SERVICE' as const })))
    } finally {
      setLoadingServiceOrders(false)
    }
  }

  const handleContextChange = (context: TaskContext) => {
    setTaskContext(context)
    // Clear context-specific fields when switching
    if (context === 'project') {
      setFormData({
        ...formData,
        clientId: '',
        clientName: '',
        serviceOrderId: '',
        serviceOrderName: '',
        isInternal: false,
        internalTaskType: '',
      })
    } else if (context === 'client-service-order') {
      setFormData({
        ...formData,
        projectId: '',
        isInternal: false,
        internalTaskType: '',
      })
    } else if (context === 'internal') {
      setFormData({
        ...formData,
        projectId: '',
        clientId: '',
        clientName: '',
        serviceOrderId: '',
        serviceOrderName: '',
        serviceType: '', // Clear service type when switching context
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate task name
    if (!formData.name.trim()) {
      alert('Task name is required')
      return
    }
    
    // Validate context-specific fields
    if (taskContext === 'project') {
      if (!formData.projectId) {
        alert('Please select a project to create this task')
        return
      }
    }
    
    if (taskContext === 'client-service-order') {
      if (!formData.clientId && !initialClientId) {
        alert('Please select a client to create this task')
        return
      }
      // Service Order is optional - tasks can be created for a client without a service order
    }
    
    if (taskContext === 'internal') {
      if (!formData.internalTaskType) {
        alert('Please select an internal task type')
        return
      }
    }
    
    // Final validation: ensure at least one context is set
    const hasProject = taskContext === 'project' && formData.projectId
    const hasClient = taskContext === 'client-service-order' && (formData.clientId || initialClientId)
    const isInternal = taskContext === 'internal' && formData.internalTaskType
    
    if (!hasProject && !hasClient && !isInternal) {
      alert('Task must be associated with a Project, Client, or be Internal. Please select one.')
      return
    }

    setLoading(true)
    try {
      const payload: any = {
        name: formData.name.trim(),
        type: formData.type,
        status: formData.status,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
        reminderAt: formData.reminderAt || null,
        isBlocked: formData.isBlocked,
        details: formData.details || null,
        assigneeId: formData.assigneeId || null,
        assigneeName: formData.assigneeName || null,
        // New workflow fields
        requestedBy: formData.requestedBy || null,
        category: formData.category || null,
        tags: formData.tags || [],
        clientImpact: formData.clientImpact || null,
        estimatedEffort: formData.estimatedEffort || null,
        requiresReview: formData.requiresReview || false,
        reviewerId: formData.reviewerId || null,
        reviewerName: formData.reviewerName || null,
        waitingOn: formData.waitingOn || 'NONE',
        waitingSince: formData.waitingOn !== 'NONE' && formData.waitingSince ? formData.waitingSince : null,
        nextStep: formData.nextStep || null,
        outcome: formData.outcome || null,
        resolutionLink: formData.resolutionLink || null,
        createdById: userId,
        createdByName: userName,
        modifiedById: userId,
        modifiedByName: userName,
      }

      // Set context-specific fields
      if (taskContext === 'project') {
        payload.projectId = formData.projectId
        payload.isInternal = false
        payload.clientId = null
        payload.clientName = null
        payload.serviceOrderId = null
        payload.serviceOrderName = null
        payload.internalTaskType = null
      } else if (taskContext === 'client-service-order') {
        payload.projectId = null
        payload.isInternal = false
        // Ensure clientId is always set - use formData or fallback to initialClientId
        payload.clientId = formData.clientId || initialClientId || null
        payload.clientName = formData.clientName || initialClientName || null
        payload.serviceOrderId = formData.serviceOrderId || null
        payload.serviceOrderName = formData.serviceOrderName || null
        payload.internalTaskType = null
        
        // Log warning if clientId is missing
        if (!payload.clientId) {
          console.warn('[AddEditTaskModal] WARNING: Creating client-service-order task without clientId!', {
            formData,
            initialClientId,
            initialClientName,
            taskContext,
          })
        }
      } else if (taskContext === 'internal') {
        payload.projectId = null
        payload.isInternal = true
        payload.internalTaskType = formData.internalTaskType
        payload.serviceType = formData.serviceType || null
        payload.clientId = null
        payload.clientName = null
        payload.serviceOrderId = null
        payload.serviceOrderName = null
      }

      // Final validation before sending
      if (!payload.projectId && !payload.clientId && !payload.isInternal) {
        console.error('[AddEditTaskModal] Validation failed: No context set', payload)
        alert('Task must be associated with a Project, Client Service Order, or be Internal. Please check your selections.')
        setLoading(false)
        return
      }

      const url = task?.id ? `/api/tasks/${task.id}` : '/api/tasks'
      const method = task?.id ? 'PATCH' : 'POST'

      console.log('[AddEditTaskModal] Saving task:', {
        method,
        url,
        payload,
        taskContext,
        initialClientId,
        initialClientName,
      })

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const savedTask = await response.json()
        console.log('[AddEditTaskModal] Task saved successfully:', savedTask)
        console.log('[AddEditTaskModal] Saved task clientId:', savedTask.clientId)
        console.log('[AddEditTaskModal] Saved task project clientId:', savedTask.project?.clientId)
        // Show success notification
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess(task?.id ? 'Task updated successfully' : 'Task created successfully')
        onSuccess()
        onClose()
      } else {
        const error = await response.json()
        console.error('[AddEditTaskModal] Failed to save task:', error)
        alert(error.error || 'Failed to save task')
      }
    } catch (error) {
      console.error('Error saving task:', error)
      alert('Failed to save task')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const internalTaskTypeOptions = [
    { value: 'SOFTWARE_BUILDOUT', label: 'Software Buildout' },
    { value: 'BUSINESS_DEVELOPMENT', label: 'Business Development' },
    { value: 'TRAINING', label: 'Training' },
    { value: 'COMPLIANCE_OPERATIONS', label: 'Compliance Operations' },
    { value: 'HR_ADMIN', label: 'HR Admin' },
    { value: 'MARKETING', label: 'Marketing' },
    { value: 'OTHER', label: 'Other' },
  ]

  const renderForm = () => {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
            {/* Task Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Task Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                required
                placeholder="Enter task name"
              />
            </div>

            {/* Task Context */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Task Context <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="taskContext"
                    value="project"
                    checked={taskContext === 'project'}
                    onChange={() => handleContextChange('project')}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Project</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="taskContext"
                    value="client-service-order"
                    checked={taskContext === 'client-service-order'}
                    onChange={() => handleContextChange('client-service-order')}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Client Service Order</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="taskContext"
                    value="internal"
                    checked={taskContext === 'internal'}
                    onChange={() => handleContextChange('internal')}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Internal</span>
                </label>
              </div>
            </div>

            {/* Context-specific fields */}
            {taskContext === 'project' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Project <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select a project...</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} {project.clientName && `(${project.clientName})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {taskContext === 'client-service-order' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Client <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.clientId}
                    onChange={(e) => {
                      const selectedClient = clients.find(c => c.id === e.target.value)
                      setFormData({
                        ...formData,
                        clientId: e.target.value,
                        clientName: selectedClient?.name || '',
                        serviceOrderId: '', // Reset service order when client changes
                        serviceOrderName: '',
                      })
                      // Service orders will be fetched automatically via useEffect
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select a client...</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Service Order <span className="text-red-500">*</span>
                  </label>
                  {loadingServiceOrders ? (
                    <div className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-sm text-gray-500 dark:text-gray-400">
                      Loading service orders...
                    </div>
                  ) : (
                    <select
                      value={formData.serviceOrderId}
                      onChange={(e) => {
                        const selected = serviceOrders.find(so => so.id === e.target.value)
                        setFormData({
                          ...formData,
                          serviceOrderId: e.target.value,
                          serviceOrderName: selected?.name || '',
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                      required
                      disabled={!formData.clientId || loadingServiceOrders}
                    >
                      <option value="">
                        {loadingServiceOrders 
                          ? 'Loading...' 
                          : !formData.clientId 
                            ? 'Select a client first...' 
                            : serviceOrders.length === 0
                              ? 'No service orders available'
                              : 'Select a service order...'}
                      </option>
                      {serviceOrders.map((so) => (
                        <option key={so.id} value={so.id}>
                          {so.name} {so.type === 'COMPANY_LICENSE' ? ' (Company)' : so.type === 'MLO_LICENSE' ? ' (MLO)' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  {!loadingServiceOrders && formData.clientId && serviceOrders.length === 0 && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      No service orders found. Check the browser console for details.
                    </p>
                  )}
                </div>
              </>
            )}

            {taskContext === 'internal' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Internal Task Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.internalTaskType}
                    onChange={(e) => {
                      setFormData({ 
                        ...formData, 
                        internalTaskType: e.target.value,
                        serviceType: '', // Clear service type when internal task type changes
                      })
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select internal task type...</option>
                    {internalTaskTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                {formData.internalTaskType === 'COMPLIANCE_OPERATIONS' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Service Type
                    </label>
                    <select
                      value={formData.serviceType}
                      onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select service type...</option>
                      {Object.entries(FILING_TYPE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Select the type of filing service for this compliance task
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="TASK">Task</option>
                <option value="MILESTONE">Milestone</option>
              </select>
            </div>

            {/* Status and Priority Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="NOT_STARTED">Not Started</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING">Waiting</option>
                  <option value="DONE">Done</option>
                  <option value="CANCELLED">Cancelled</option>
                  {taskContext === 'internal' && formData.internalTaskType === 'COMPLIANCE_OPERATIONS' && (
                    <>
                      <option value="READY_FOR_BILLING">Ready for Billing</option>
                      <option value="INVOICE_CREATED">Invoice Created</option>
                      <option value="INVOICE_SENT">Invoice Sent</option>
                      <option value="PAYMENT_PENDING">Payment Pending</option>
                      <option value="PAID_CLOSED">Paid / Closed</option>
                      <option value="DISPUTED_ADJUSTMENT_NEEDED">Disputed / Adjustment Needed</option>
                      <option value="INTERNAL_REVIEW_HOLD">Internal Review / Hold</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
            </div>

            {/* Assignee */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Assignee
              </label>
              <UserPicker
                value={formData.assigneeId}
                onChange={(id, name) => {
                  setFormData({ ...formData, assigneeId: id || '', assigneeName: name || '' })
                }}
                placeholder="Select assignee..."
              />
            </div>

            {/* Due Date and Reminder Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Reminder
                </label>
                <input
                  type="date"
                  value={formData.reminderAt}
                  onChange={(e) => setFormData({ ...formData, reminderAt: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Blocked */}
            <div>
              <label className="flex items-center gap-2 mb-1">
                <input
                  type="checkbox"
                  checked={formData.isBlocked}
                  onChange={(e) => setFormData({ ...formData, isBlocked: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Task is Blocked
                </span>
              </label>
              {formData.isBlocked && (
                <textarea
                  value={formData.blockedReason}
                  onChange={(e) => setFormData({ ...formData, blockedReason: e.target.value })}
                  placeholder="Why is this task blocked?"
                  rows={2}
                  className="w-full mt-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              )}
            </div>

            {/* Details */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Details
              </label>
              <textarea
                value={formData.details}
                onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Enter task details..."
              />
            </div>

            {/* Workflow Fields Section */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Workflow Information</h3>
              
              {/* Requested By and Category Row */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Requested By
                  </label>
                  <input
                    type="text"
                    value={formData.requestedBy}
                    onChange={(e) => setFormData({ ...formData, requestedBy: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Person's name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select category...</option>
                    <option value="LICENSING">Licensing</option>
                    <option value="AUDIT">Audit</option>
                    <option value="POLICIES">Policies</option>
                    <option value="EXAM">Exam</option>
                    <option value="INTERNAL_OPS">Internal Ops</option>
                    <option value="COMPLIANCE">Compliance</option>
                    <option value="TRAINING">Training</option>
                    <option value="MARKETING">Marketing</option>
                    <option value="HR">HR</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              {/* Tags */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.tags.join(', ')}
                  onChange={(e) => {
                    const tags = e.target.value.split(',').map(t => t.trim()).filter(t => t)
                    setFormData({ ...formData, tags })
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="tag1, tag2, tag3"
                />
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.tags.map((tag: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded text-sm flex items-center gap-1"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => {
                            const newTags = formData.tags.filter((_: string, i: number) => i !== idx)
                            setFormData({ ...formData, tags: newTags })
                          }}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Client Impact and Estimated Effort Row */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Client Impact
                  </label>
                  <select
                    value={formData.clientImpact}
                    onChange={(e) => setFormData({ ...formData, clientImpact: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select impact...</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Estimated Effort
                  </label>
                  <select
                    value={formData.estimatedEffort}
                    onChange={(e) => setFormData({ ...formData, estimatedEffort: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select effort...</option>
                    <option value="QUICK">Quick</option>
                    <option value="SHORT">Short</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LONG">Long</option>
                    <option value="EXTENDED">Extended</option>
                  </select>
                </div>
              </div>

              {/* Requires Review and Reviewer Row */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="flex items-center gap-2 mb-1">
                    <input
                      type="checkbox"
                      checked={formData.requiresReview}
                      onChange={(e) => setFormData({ ...formData, requiresReview: e.target.checked })}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Requires Review
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Reviewer
                  </label>
                  <UserPicker
                    value={formData.reviewerId}
                    onChange={(id, name) => {
                      setFormData({ ...formData, reviewerId: id || '', reviewerName: name || '' })
                    }}
                    placeholder="Select reviewer..."
                  />
                </div>
              </div>

              {/* Waiting On and Waiting Since Row */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Waiting On
                  </label>
                  <select
                    value={formData.waitingOn}
                    onChange={(e) => {
                      const waitingOn = e.target.value
                      setFormData({
                        ...formData,
                        waitingOn,
                        waitingSince: waitingOn !== 'NONE' && !formData.waitingSince 
                          ? new Date().toISOString().split('T')[0] 
                          : waitingOn === 'NONE' 
                            ? '' 
                            : formData.waitingSince
                      })
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="NONE">None</option>
                    <option value="CLIENT">Client</option>
                    <option value="REGULATOR">Regulator</option>
                    <option value="VENDOR">Vendor</option>
                    <option value="INTERNAL">Internal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Waiting Since
                  </label>
                  <input
                    type="date"
                    value={formData.waitingSince}
                    onChange={(e) => setFormData({ ...formData, waitingSince: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    disabled={formData.waitingOn === 'NONE'}
                  />
                </div>
              </div>

              {/* Next Step */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Next Step
                </label>
                <textarea
                  value={formData.nextStep}
                  onChange={(e) => setFormData({ ...formData, nextStep: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="What's the next step for this task?"
                />
              </div>

              {/* Outcome and Resolution Link Row */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Outcome / Resolution
                  </label>
                  <textarea
                    value={formData.outcome}
                    onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Task outcome or resolution"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Resolution Link
                  </label>
                  <input
                    type="url"
                    value={formData.resolutionLink}
                    onChange={(e) => setFormData({ ...formData, resolutionLink: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50"
                disabled={loading}
              >
                {loading ? 'Saving...' : task ? 'Update Task' : 'Create Task'}
              </button>
            </div>
          </form>
    )
  }

  if (asPage) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {task ? 'Edit Task' : 'Add New Task'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          {renderForm()}
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {task ? 'Edit Task' : 'Add New Task'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          {renderForm()}
        </div>
      </div>
    </div>
  )
}
