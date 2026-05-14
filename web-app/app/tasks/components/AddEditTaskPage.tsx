'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import Header from '@/components/Header'
import UserPicker from '@/app/projects/components/UserPicker'
import { useClients } from '@/context/ClientContext'
import { allServicesList, getSelectedServices } from '@/components/client/servicesData'
import { FilingType, FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'
import RecurrencePicker, { type RecurrenceConfig } from '@/components/tasks/RecurrencePicker'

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

interface AddEditTaskPageProps {
  initialData?: any
  lockClient?: boolean // Lock client selection (for client-side interface)
  lockAssignee?: boolean // Lock assignee selection (for client-side interface)
  redirectPath?: string // Custom redirect path after save
}

type TaskContext = 'project' | 'client-service-order' | 'internal'

export default function AddEditTaskPage({ initialData, lockClient = false, lockAssignee = false, redirectPath }: AddEditTaskPageProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { clients } = useClients()
  const [projects, setProjects] = useState<Project[]>([])
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
  const [saving, setSaving] = useState(false)
  const [loadingServiceOrders, setLoadingServiceOrders] = useState(false)

  const userId = user?.id || '1'
  const userName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User'
  const isEditing = !!(initialData && initialData.id)

  const getInitialContext = (): TaskContext => {
    // If lockClient is true, force client-service-order context
    if (lockClient) return 'client-service-order'
    if (initialData) {
      if (initialData.taskContext) return initialData.taskContext
      if (initialData.projectId) return 'project'
      if (initialData.clientId) return 'client-service-order'
      if (initialData.isInternal) return 'internal'
    }
    return 'project'
  }

  const [taskContext, setTaskContext] = useState<TaskContext>(getInitialContext())
  const [recurrenceConfig, setRecurrenceConfig] = useState<RecurrenceConfig | null>(() => {
    if (!initialData?.isRecurring) return null
    return {
      isRecurring: true,
      pattern: (initialData.recurrencePattern as RecurrenceConfig['pattern']) || 'WEEKLY',
      interval: initialData.recurrenceInterval ?? 1,
      daysOfWeek: initialData.recurrenceDaysOfWeek ?? [],
      dayOfMonth: initialData.recurrenceDayOfMonth ?? undefined,
      endType: initialData.recurrenceEndDate ? 'on_date' : initialData.recurrenceEndAfterOccurrences ? 'after_occurrences' : 'never',
      endDate: initialData.recurrenceEndDate ?? undefined,
      endAfterOccurrences: initialData.recurrenceEndAfterOccurrences ?? undefined,
    }
  })
  
  // Lock task context if lockClient is true
  useEffect(() => {
    if (lockClient && taskContext !== 'client-service-order') {
      setTaskContext('client-service-order')
    }
  }, [lockClient, taskContext])

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    projectId: initialData?.projectId || '',
    clientId: initialData?.clientId || '',
    clientName: initialData?.clientName || '',
    serviceOrderId: initialData?.serviceOrderId || '',
    serviceOrderName: initialData?.serviceOrderName || '',
    isInternal: initialData?.isInternal || false,
    internalTaskType: initialData?.internalTaskType || '',
    serviceType: initialData?.serviceType || '',
    type: initialData?.type || 'TASK',
    status: initialData?.status || 'NOT_STARTED',
    priority: initialData?.priority || 'MEDIUM',
    dueDate: initialData?.dueDate ? new Date(initialData.dueDate).toISOString().split('T')[0] : '',
    reminderAt: initialData?.reminderAt ? new Date(initialData.reminderAt).toISOString().split('T')[0] : '',
    isBlocked: initialData?.isBlocked || false,
    blockedReason: initialData?.blockedReason || '',
    details: initialData?.details || '',
    assigneeId: initialData?.assigneeId || userId || '',
    assigneeName: initialData?.assigneeName || userName || '',
    requestedBy: initialData?.requestedBy || '',
    category: initialData?.category || '',
    tags: initialData?.tags || [],
    clientImpact: initialData?.clientImpact || '',
    estimatedEffort: initialData?.estimatedEffort || '',
    requiresReview: initialData?.requiresReview || false,
    reviewerId: initialData?.reviewerId || '',
    reviewerName: initialData?.reviewerName || '',
    waitingOn: initialData?.waitingOn || 'NONE',
    waitingSince: initialData?.waitingSince ? new Date(initialData.waitingSince).toISOString().split('T')[0] : '',
    nextStep: initialData?.nextStep || '',
    outcome: initialData?.outcome || '',
    resolutionLink: initialData?.resolutionLink || '',
  })

  useEffect(() => {
    fetchProjects()
  }, [])

  useEffect(() => {
    if (initialData) {
      const ctx = getInitialContext()
      setTaskContext(ctx)
      
      // Update formData when initialData changes (especially for clientId and clientName)
      setFormData(prev => ({
        ...prev,
        clientId: initialData.clientId || prev.clientId,
        clientName: initialData.clientName || prev.clientName,
        assigneeId: initialData.assigneeId || prev.assigneeId,
        assigneeName: initialData.assigneeName || prev.assigneeName,
      }))
      
      if (ctx === 'client-service-order' && initialData.clientId) {
        fetchServiceOrders(initialData.clientId)
      }
    }
  }, [initialData])

  useEffect(() => {
    if (taskContext === 'client-service-order' && formData.clientId) {
      fetchServiceOrders(formData.clientId)
    } else {
      setServiceOrders([])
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
    if (!clientId) { setServiceOrders([]); return }
    setLoadingServiceOrders(true)
    try {
      const selectedServiceIds = await getSelectedServices(clientId)
      // If the client has specific services configured, show only those.
      // Otherwise fall back to the full service list — EASE team should always
      // be able to associate a task with any service type.
      const sourceList = selectedServiceIds.length > 0
        ? allServicesList.filter(s => selectedServiceIds.includes(s.id))
        : allServicesList
      setServiceOrders(sourceList.map(s => ({ id: s.id, name: s.name, type: 'SERVICE' })))
    } catch (error) {
      console.error('Error fetching services:', error)
      // On error, show full list so the form is never blocked
      setServiceOrders(allServicesList.map(s => ({ id: s.id, name: s.name, type: 'SERVICE' })))
    } finally {
      setLoadingServiceOrders(false)
    }
  }

  const handleContextChange = (context: TaskContext) => {
    setTaskContext(context)
    if (context === 'project') {
      setFormData(prev => ({ ...prev, clientId: '', clientName: '', serviceOrderId: '', serviceOrderName: '', isInternal: false, internalTaskType: '', serviceType: '' }))
    } else if (context === 'client-service-order') {
      setFormData(prev => ({ ...prev, projectId: '', isInternal: false, internalTaskType: '', serviceType: '' }))
    } else if (context === 'internal') {
      setFormData(prev => ({ ...prev, projectId: '', clientId: '', clientName: '', serviceOrderId: '', serviceOrderName: '', serviceType: '' }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) { alert('Task name is required'); return }
    if (taskContext === 'project' && !formData.projectId) { alert('Please select a project'); return }
    if (taskContext === 'client-service-order' && !formData.clientId) { alert('Please select a client'); return }
    if (taskContext === 'internal' && !formData.internalTaskType) { alert('Please select an internal task type'); return }

    setSaving(true)
    try {
      const payload: any = {
        name: formData.name.trim(),
        type: formData.type,
        status: formData.status,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
        reminderAt: formData.reminderAt || null,
        isBlocked: formData.isBlocked,
        blockedReason: formData.isBlocked ? formData.blockedReason : null,
        details: formData.details || null,
        assigneeId: formData.assigneeId || null,
        assigneeName: formData.assigneeName || null,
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
        // Recurrence fields
        isRecurring: recurrenceConfig?.isRecurring ?? false,
        recurrencePattern: recurrenceConfig?.pattern ?? null,
        recurrenceInterval: recurrenceConfig?.interval ?? null,
        recurrenceDaysOfWeek: recurrenceConfig?.daysOfWeek ?? null,
        recurrenceDayOfMonth: recurrenceConfig?.dayOfMonth ?? null,
        recurrenceEndDate: recurrenceConfig?.endDate ?? null,
        recurrenceEndAfterOccurrences: recurrenceConfig?.endAfterOccurrences ?? null,
      }

      if (taskContext === 'project') {
        payload.projectId = formData.projectId
        payload.isInternal = false; payload.clientId = null; payload.clientName = null
        payload.serviceOrderId = null; payload.serviceOrderName = null; payload.internalTaskType = null
      } else if (taskContext === 'client-service-order') {
        payload.projectId = null; payload.isInternal = false
        payload.clientId = formData.clientId; payload.clientName = formData.clientName
        payload.serviceOrderId = formData.serviceOrderId || null
        payload.serviceOrderName = formData.serviceOrderName || null; payload.internalTaskType = null
      } else if (taskContext === 'internal') {
        payload.projectId = null; payload.isInternal = true; payload.internalTaskType = formData.internalTaskType
        payload.serviceType = formData.serviceType || null
        payload.clientId = null; payload.clientName = null; payload.serviceOrderId = null; payload.serviceOrderName = null
      }

      const url = isEditing ? `/api/tasks/${initialData.id}` : '/api/tasks'
      const method = isEditing ? 'PATCH' : 'POST'

      const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })

      if (response.ok) {
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess(isEditing ? 'Task updated successfully' : 'Task created successfully')
        
        // If creating a new task with Internal Task Type = Compliance Operations, redirect to company licensing management
        if (!isEditing && taskContext === 'internal' && formData.internalTaskType === 'COMPLIANCE_OPERATIONS') {
          router.push('/company-licensing-management')
        } else {
          router.push(redirectPath || '/tasks')
        }
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save task')
      }
    } catch (error) {
      console.error('Error saving task:', error)
      alert('Failed to save task')
    } finally {
      setSaving(false)
    }
  }

  const internalTaskTypeOptions = [
    { value: 'SOFTWARE_BUILDOUT', label: 'Software Buildout' },
    { value: 'BUSINESS_DEVELOPMENT', label: 'Business Development' },
    { value: 'TRAINING', label: 'Training' },
    { value: 'COMPLIANCE_OPERATIONS', label: 'Compliance Operations' },
    { value: 'HR_ADMIN', label: 'HR Admin' },
    { value: 'MARKETING', label: 'Marketing' },
    { value: 'OTHER', label: 'Other' },
  ]

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header
        title={isEditing ? 'Edit Task' : 'Add New Task'}
        subtitle={isEditing ? 'Update task information' : 'Create a new task'}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-8 py-6">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">

            {/* Task Name & Context */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Basic Information</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Task Name *</label>
                <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="Enter task name" />
              </div>

              {!lockClient && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Task Context *</label>
                  <div className="flex gap-4">
                    {(['project', 'client-service-order', 'internal'] as TaskContext[]).map(ctx => (
                      <label key={ctx} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="taskContext" value={ctx} checked={taskContext === ctx} onChange={() => handleContextChange(ctx)} className="w-4 h-4 text-blue-600" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {ctx === 'project' ? 'Project' : ctx === 'client-service-order' ? 'Client Service Order' : 'Internal'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {taskContext === 'project' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Project *</label>
                  <select required value={formData.projectId} onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    <option value="">Select a project...</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name} {p.clientName && `(${p.clientName})`}</option>)}
                  </select>
                </div>
              )}

              {taskContext === 'client-service-order' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client *</label>
                    <select required value={formData.clientId}
                      onChange={(e) => {
                        if (!lockClient) {
                          const sel = clients.find(c => c.id === e.target.value)
                          setFormData({ ...formData, clientId: e.target.value, clientName: sel?.name || '', serviceOrderId: '', serviceOrderName: '' })
                        }
                      }}
                      disabled={lockClient}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${lockClient ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      <option value="">Select a client...</option>
                      {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service Order *</label>
                    {loadingServiceOrders ? (
                      <div className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-sm text-gray-500">Loading...</div>
                    ) : (
                      <select required value={formData.serviceOrderId} disabled={!formData.clientId}
                        onChange={(e) => {
                          const sel = serviceOrders.find(so => so.id === e.target.value)
                          setFormData({ ...formData, serviceOrderId: e.target.value, serviceOrderName: sel?.name || '' })
                        }}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50">
                        <option value="">{!formData.clientId ? 'Select a client first...' : serviceOrders.length === 0 ? 'No service orders available' : 'Select a service order...'}</option>
                        {serviceOrders.map(so => <option key={so.id} value={so.id}>{so.name}</option>)}
                      </select>
                    )}
                  </div>
                </>
              )}

              {taskContext === 'internal' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Internal Task Type *</label>
                    <select required value={formData.internalTaskType} onChange={(e) => {
                      setFormData({ 
                        ...formData, 
                        internalTaskType: e.target.value,
                        serviceType: '', // Clear service type when internal task type changes
                      })
                    }}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                      <option value="">Select internal task type...</option>
                      {internalTaskTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  {formData.internalTaskType === 'COMPLIANCE_OPERATIONS' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service Type</label>
                      <select value={formData.serviceType} onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                        <option value="">Select service type...</option>
                        {Object.entries(FILING_TYPE_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Select the type of filing service for this compliance task
                      </p>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Blocked & Details */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Description</h3>

              <div>
                <label className="flex items-center gap-2 mb-1">
                  <input type="checkbox" checked={formData.isBlocked} onChange={(e) => setFormData({ ...formData, isBlocked: e.target.checked })} className="w-4 h-4 text-blue-600 border-gray-300 rounded" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Task is Blocked</span>
                </label>
                {formData.isBlocked && (
                  <textarea value={formData.blockedReason} onChange={(e) => setFormData({ ...formData, blockedReason: e.target.value })} placeholder="Why is this task blocked?" rows={2}
                    className="w-full mt-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Details</label>
                <textarea value={formData.details} onChange={(e) => setFormData({ ...formData, details: e.target.value })} rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="Enter task details..." />
              </div>
            </section>

            {/* Workflow Information */}
            <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Workflow Information</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Requested By</label>
                  <input type="text" value={formData.requestedBy} onChange={(e) => setFormData({ ...formData, requestedBy: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="Person's name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    <option value="">Select category...</option>
                    {['LICENSING','AUDIT','POLICIES','EXAM','INTERNAL_OPS','COMPLIANCE','TRAINING','MARKETING','HR','OTHER'].map(c => (
                      <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tags (comma-separated)</label>
                <input type="text" value={formData.tags.join(', ')}
                  onChange={(e) => { const tags = e.target.value.split(',').map(t => t.trim()).filter(t => t); setFormData({ ...formData, tags }) }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="tag1, tag2, tag3" />
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.tags.map((tag: string, idx: number) => (
                      <span key={idx} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded text-sm flex items-center gap-1">
                        {tag}
                        <button type="button" onClick={() => setFormData({ ...formData, tags: formData.tags.filter((_: string, i: number) => i !== idx) })} className="text-blue-600 hover:text-blue-800">×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client Impact</label>
                  <select value={formData.clientImpact} onChange={(e) => setFormData({ ...formData, clientImpact: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    <option value="">Select impact...</option>
                    <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estimated Effort</label>
                  <select value={formData.estimatedEffort} onChange={(e) => setFormData({ ...formData, estimatedEffort: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    <option value="">Select effort...</option>
                    <option value="QUICK">Quick</option><option value="SHORT">Short</option><option value="MEDIUM">Medium</option><option value="LONG">Long</option><option value="EXTENDED">Extended</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 mb-1">
                    <input type="checkbox" checked={formData.requiresReview} onChange={(e) => setFormData({ ...formData, requiresReview: e.target.checked })} className="w-4 h-4 text-blue-600 border-gray-300 rounded" />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Requires Review</span>
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reviewer</label>
                  <UserPicker value={formData.reviewerId} onChange={(id, name) => setFormData({ ...formData, reviewerId: id || '', reviewerName: name || '' })} placeholder="Select reviewer..." />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Waiting On</label>
                  <select value={formData.waitingOn}
                    onChange={(e) => {
                      const w = e.target.value
                      setFormData({ ...formData, waitingOn: w, waitingSince: w !== 'NONE' && !formData.waitingSince ? new Date().toISOString().split('T')[0] : w === 'NONE' ? '' : formData.waitingSince })
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    <option value="NONE">None</option><option value="CLIENT">Client</option><option value="REGULATOR">Regulator</option><option value="VENDOR">Vendor</option><option value="INTERNAL">Internal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Waiting Since</label>
                  <input type="date" value={formData.waitingSince} onChange={(e) => setFormData({ ...formData, waitingSince: e.target.value })} disabled={formData.waitingOn === 'NONE'}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Next Step</label>
                <textarea value={formData.nextStep} onChange={(e) => setFormData({ ...formData, nextStep: e.target.value })} rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="What's the next step?" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Outcome / Resolution</label>
                  <textarea value={formData.outcome} onChange={(e) => setFormData({ ...formData, outcome: e.target.value })} rows={2}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="Task outcome" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Resolution Link</label>
                  <input type="url" value={formData.resolutionLink} onChange={(e) => setFormData({ ...formData, resolutionLink: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" placeholder="https://..." />
                </div>
              </div>
            </section>
              </div>

              {/* Sidebar: Task Details + Timeline */}
              <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
                <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Task Details</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                    <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                      <option value="TASK">Task</option>
                      <option value="MILESTONE">Milestone</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                    <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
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
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
                    <select value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assignee</label>
                    <UserPicker
                      value={formData.assigneeId}
                      onChange={(id, name) => {
                        if (!lockAssignee) {
                          setFormData({ ...formData, assigneeId: id || '', assigneeName: name || '' })
                        }
                      }}
                      placeholder="Select assignee..."
                      disabled={lockAssignee}
                    />
                  </div>
                </section>

                <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Timeline</h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Due Date</label>
                    <input type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reminder</label>
                    <input type="date" value={formData.reminderAt} onChange={(e) => setFormData({ ...formData, reminderAt: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recurrence</label>
                    <RecurrencePicker value={recurrenceConfig} onChange={setRecurrenceConfig} />
                  </div>
                </section>
              </aside>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-6 pb-8">
              <button type="button" onClick={() => router.back()}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300">
                Cancel
              </button>
              <button type="submit" disabled={saving || !formData.name.trim()}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 transition-colors">
                {saving ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Update Task' : 'Create Task')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}