'use client'

import { useState, useEffect } from 'react'
import { Building, User, Calendar, FileText, CheckCircle, Clock, XCircle, Edit2, Save, X, Loader2 } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'
import { toastSuccess, toastError } from '@/components/ui/Toast'

interface CompanyLicenseOrder {
  id: string
  clientId: string
  clientName?: string
  state: string
  licenseName: string
  licenseType?: string | null
  overallStatus: string
  dueDate?: string | null
  easeOwner?: string | null
  completionPercent: number
  updatedAt: string | null
  createdAt: string | null
  internalNotes?: string | null
  clientNotes?: string | null
  components?: {
    mortgageLicense: string
    nmlsAcn: string
    sosNameChange: string
    nonDelActivity: string
    qualifiedIndividual: string
    foreignEntity: string
    suretyBond: string
  }
}

interface LicensingOrderDetailsSidebarProps {
  order: CompanyLicenseOrder
  onDueDateChange?: (dueDate: string | null) => Promise<void>
  onComponentStatusChange?: (componentKey: string, newStatus: string) => Promise<void>
  onNotesChange?: (type: 'internal' | 'client', notes: string) => Promise<void>
  isEditing?: {
    dueDate?: boolean
    components?: Record<string, boolean>
    notes?: { internal?: boolean; client?: boolean }
  }
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  'Not Started': <Clock className="w-3 h-3 text-gray-400" />,
  'In Progress': <Clock className="w-3 h-3 text-blue-400" />,
  'Deficiency': <XCircle className="w-3 h-3 text-red-400" />,
  'Submitted': <FileText className="w-3 h-3 text-yellow-400" />,
  'Approved': <CheckCircle className="w-3 h-3 text-green-400" />,
  'Closed': <CheckCircle className="w-3 h-3 text-gray-400" />
}

export default function LicensingOrderDetailsSidebar({ 
  order, 
  onDueDateChange,
  onComponentStatusChange,
  onNotesChange,
  isEditing = {}
}: LicensingOrderDetailsSidebarProps) {
  const [editingDueDate, setEditingDueDate] = useState(false)
  const [dueDateValue, setDueDateValue] = useState(order.dueDate ? new Date(order.dueDate).toISOString().split('T')[0] : '')
  const [savingDueDate, setSavingDueDate] = useState(false)
  
  const [editingNotes, setEditingNotes] = useState<{ internal?: boolean; client?: boolean }>({})
  const [internalNotesValue, setInternalNotesValue] = useState(order.internalNotes || '')
  const [clientNotesValue, setClientNotesValue] = useState(order.clientNotes || '')
  const [savingNotes, setSavingNotes] = useState<{ internal?: boolean; client?: boolean }>({})

  // Sync local state when order prop changes
  useEffect(() => {
    setDueDateValue(order.dueDate ? new Date(order.dueDate).toISOString().split('T')[0] : '')
    setInternalNotesValue(order.internalNotes || '')
    setClientNotesValue(order.clientNotes || '')
    setEditingDueDate(false)
    setEditingNotes({})
  }, [order.dueDate, order.internalNotes, order.clientNotes])

  // Component status options matching client view
  const allComponentStatuses = [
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

  const formatOrderId = (id: string) => {
    return id.substring(0, 8).toUpperCase()
  }

  const getComponentStatus = (status: string) => {
    if (!status || status === 'Not Submitted' || status === 'Not Started') {
      return { color: 'text-gray-600 dark:text-gray-400', icon: <Clock className="w-3 h-3" /> }
    }
    if (status.includes('Progress') || status === 'Pending') {
      return { color: 'text-blue-600 dark:text-blue-400', icon: <Clock className="w-3 h-3" /> }
    }
    if (status === 'Approved' || status === 'Completed' || status === 'Received') {
      return { color: 'text-green-600 dark:text-green-400', icon: <CheckCircle className="w-3 h-3" /> }
    }
    if (status.includes('Deficiency') || status === 'Action Needed' || status === 'Outstanding Items') {
      return { color: 'text-red-600 dark:text-red-400', icon: <XCircle className="w-3 h-3" /> }
    }
    if (status === 'Submitted') {
      return { color: 'text-yellow-600 dark:text-yellow-400', icon: <FileText className="w-3 h-3" /> }
    }
    return { color: 'text-gray-600 dark:text-gray-400', icon: <Clock className="w-3 h-3" /> }
  }

  const handleDueDateSave = async () => {
    if (!onDueDateChange) return
    try {
      setSavingDueDate(true)
      const dateValue = dueDateValue ? new Date(dueDateValue).toISOString() : null
      await onDueDateChange(dateValue)
      setEditingDueDate(false)
      toastSuccess('Due date updated successfully')
    } catch (error) {
      toastError('Failed to update due date')
    } finally {
      setSavingDueDate(false)
    }
  }

  const handleDueDateCancel = () => {
    setDueDateValue(order.dueDate ? new Date(order.dueDate).toISOString().split('T')[0] : '')
    setEditingDueDate(false)
  }

  const handleComponentChange = async (componentKey: string, newStatus: string) => {
    if (!onComponentStatusChange) return
    try {
      await onComponentStatusChange(componentKey, newStatus)
    } catch (error) {
      toastError('Failed to update component status')
    }
  }

  const handleNotesEdit = (type: 'internal' | 'client') => {
    setEditingNotes(prev => ({ ...prev, [type]: true }))
  }

  const handleNotesSave = async (type: 'internal' | 'client') => {
    if (!onNotesChange) return
    try {
      setSavingNotes(prev => ({ ...prev, [type]: true }))
      await onNotesChange(type, type === 'internal' ? internalNotesValue : clientNotesValue)
      setEditingNotes(prev => ({ ...prev, [type]: false }))
      toastSuccess(`${type === 'internal' ? 'Internal' : 'Client'} notes saved successfully`)
    } catch (error) {
      toastError(`Failed to save ${type === 'internal' ? 'internal' : 'client'} notes`)
    } finally {
      setSavingNotes(prev => ({ ...prev, [type]: false }))
    }
  }

  const handleNotesCancel = (type: 'internal' | 'client') => {
    if (type === 'internal') {
      setInternalNotesValue(order.internalNotes || '')
    } else {
      setClientNotesValue(order.clientNotes || '')
    }
    setEditingNotes(prev => ({ ...prev, [type]: false }))
  }

  return (
    <div
      className="w-80 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col h-full"
      role="complementary"
      aria-label="Order details"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Case Details</h3>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6">
          {/* Order Details Section */}
          <div className="space-y-4">
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Case Number</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">L-{formatOrderId(order.id)}</p>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Case Owner</p>
              <p className="text-sm text-gray-900 dark:text-white">
                {order.easeOwner || <span className="text-gray-400 italic">Unassigned</span>}
              </p>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Status</p>
              <div className="flex items-center gap-2">
                {STATUS_ICONS[order.overallStatus] || <Clock className="w-4 h-4 text-gray-400" />}
                <p className="text-sm font-medium text-gray-900 dark:text-white">{order.overallStatus}</p>
              </div>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Priority</p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                NORMAL
              </span>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Category</p>
              <p className="text-sm text-gray-900 dark:text-white">Company Licensing Orders</p>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Subject</p>
              <p className="text-sm text-gray-900 dark:text-white leading-relaxed">
                {order.state} - {order.licenseName}
                {order.licenseType && (
                  <span className="text-gray-500 dark:text-gray-400"> ({order.licenseType})</span>
                )}
              </p>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Description</p>
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                License Order: {order.state} {order.licenseName}
                {order.licenseType ? ` (${order.licenseType})` : ''}
                {order.dueDate ? `\nDue Date: ${new Date(order.dueDate).toLocaleDateString()}` : ''}
                {`\nOverall Status: ${order.overallStatus}`}
                {`\nCompletion: ${order.completionPercent}%`}
              </p>
            </div>
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Created</p>
              <p className="text-sm text-gray-900 dark:text-white">
                {order.createdAt ? formatRelativeTime(order.createdAt) : <span className="text-gray-400">Unknown</span>}
              </p>
            </div>
            {order.updatedAt && (
              <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Last Activity</p>
                <p className="text-sm text-gray-900 dark:text-white">
                  {formatRelativeTime(order.updatedAt)}
                </p>
              </div>
            )}
            <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Due Date</p>
              {editingDueDate ? (
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={dueDateValue}
                    onChange={(e) => setDueDateValue(e.target.value)}
                    className="flex-1 text-sm px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={savingDueDate}
                    autoFocus
                  />
                  <button
                    onClick={handleDueDateSave}
                    disabled={savingDueDate}
                    className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-md disabled:opacity-50 transition-colors"
                    aria-label="Save due date"
                  >
                    {savingDueDate ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={handleDueDateCancel}
                    disabled={savingDueDate}
                    className="p-1.5 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md disabled:opacity-50 transition-colors"
                    aria-label="Cancel editing due date"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div 
                  className="flex items-center gap-2 group cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-md px-2 py-1 -mx-2 transition-colors"
                  onClick={() => setEditingDueDate(true)}
                >
                  <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <p className="text-sm text-gray-900 dark:text-white flex-1">
                    {order.dueDate ? new Date(order.dueDate).toLocaleDateString() : <span className="text-gray-400 italic">Not set</span>}
                  </p>
                  {onDueDateChange && (
                    <Edit2 className="w-3.5 h-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  )}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Completion</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-500 transition-all"
                    style={{ width: `${order.completionPercent}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-gray-900 dark:text-white min-w-[3rem] text-right">
                  {order.completionPercent}%
                </span>
              </div>
            </div>
          </div>

          {/* Client/Account Section */}
          {order.clientName && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Account
              </h3>
              <div className="pb-3 border-b border-gray-100 dark:border-gray-700/50">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Account Name</p>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{order.clientName}</p>
                </div>
              </div>
            </div>
          )}

          {/* Components Section */}
          {order.components && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Components
              </h3>
              <div className="space-y-2.5">
                {Object.entries(order.components).map(([key, status]) => {
                  const statusInfo = getComponentStatus(status)
                  const isComponentSaving = isEditing?.components?.[key] || false
                  const componentLabel = key.replace(/([A-Z])/g, ' $1').trim()
                  return (
                    <div key={key} className="pb-2.5 border-b border-gray-100 dark:border-gray-700/50 last:border-0 last:pb-0">
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5 capitalize">
                        {componentLabel}
                      </p>
                      {onComponentStatusChange ? (
                        <div className="flex items-center gap-2">
                          {isComponentSaving && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400 flex-shrink-0" />
                          )}
                          <select
                            value={status || 'Not Submitted'}
                            onChange={(e) => handleComponentChange(key, e.target.value)}
                            disabled={isComponentSaving}
                            className={`flex-1 text-sm px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 ${statusInfo.color}`}
                          >
                            {allComponentStatuses.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className={`flex items-center gap-2 ${statusInfo.color}`}>
                          <span className="flex-shrink-0">{statusInfo.icon}</span>
                          <span className="text-sm font-medium">{status}</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Notes Section */}
          {(order.internalNotes || order.clientNotes || onNotesChange) && (
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Notes
              </h3>
              <div className="space-y-4">
                {/* Internal Notes */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Internal Notes</p>
                    {!editingNotes.internal && onNotesChange && (
                      <button
                        onClick={() => handleNotesEdit('internal')}
                        className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Edit internal notes"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {editingNotes.internal ? (
                    <div className="space-y-2">
                      <textarea
                        value={internalNotesValue}
                        onChange={(e) => setInternalNotesValue(e.target.value)}
                        rows={5}
                        className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                        placeholder="Add internal notes..."
                        autoFocus
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleNotesSave('internal')}
                          disabled={savingNotes.internal}
                          className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {savingNotes.internal ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="w-3.5 h-3.5" />
                              Save
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleNotesCancel('internal')}
                          disabled={savingNotes.internal}
                          className="px-3 py-1.5 text-xs font-medium border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="group">
                      <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap min-h-[2rem] leading-relaxed bg-gray-50 dark:bg-gray-900/50 rounded-md px-3 py-2 border border-gray-200 dark:border-gray-700">
                        {order.internalNotes || <span className="text-gray-400 italic">No internal notes</span>}
                      </p>
                    </div>
                  )}
                </div>

                {/* Client Notes */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">Client Notes</p>
                    {!editingNotes.client && onNotesChange && (
                      <button
                        onClick={() => handleNotesEdit('client')}
                        className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Edit client notes"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {editingNotes.client ? (
                    <div className="space-y-2">
                      <textarea
                        value={clientNotesValue}
                        onChange={(e) => setClientNotesValue(e.target.value)}
                        rows={5}
                        className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                        placeholder="Add client notes..."
                        autoFocus
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleNotesSave('client')}
                          disabled={savingNotes.client}
                          className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {savingNotes.client ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="w-3.5 h-3.5" />
                              Save
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleNotesCancel('client')}
                          disabled={savingNotes.client}
                          className="px-3 py-1.5 text-xs font-medium border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="group">
                      <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap min-h-[2rem] leading-relaxed bg-gray-50 dark:bg-gray-900/50 rounded-md px-3 py-2 border border-gray-200 dark:border-gray-700">
                        {order.clientNotes || <span className="text-gray-400 italic">No client notes</span>}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

