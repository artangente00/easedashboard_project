'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import { Plus, Search, Edit, Trash2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface PipelineActivity {
  id: string
  loanNumber: string
  closedLoan: boolean
  nonClosed: boolean
  updatedFees: boolean
  completedBy: string
  completedAt: string
  notes?: string | null
  createdAt: string
}

// Hard-coded list of users (can be wired to authenticated user later)
const USERS = [
  'Tim Pfund',
  'Sara Cole',
  'Danielle Johnson',
  'John Doe',
  'Jane Smith',
]

const CORE_SERVICES = [
  { id: 'closedLoan', label: 'Closed Loan' },
  { id: 'nonClosed', label: 'Non-Closed / Withdrawn' },
  { id: 'updatedFees', label: 'Updated Fees in LOS' },
]

interface PipelineManagementServiceOrderProps {
  hideHeader?: boolean
}

export default function PipelineManagementServiceOrder({ hideHeader = false }: PipelineManagementServiceOrderProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [activities, setActivities] = useState<PipelineActivity[]>([])
  const [loading, setLoading] = useState(false) // Start as false so form shows immediately
  const [submitting, setSubmitting] = useState(false)
  
  // Form state
  const [loanNumber, setLoanNumber] = useState('')
  const [closedLoan, setClosedLoan] = useState(false)
  const [nonClosed, setNonClosed] = useState(false)
  const [updatedFees, setUpdatedFees] = useState(false)
  const [completedBy, setCompletedBy] = useState(USERS[0])
  const [completedAt, setCompletedAt] = useState(() => {
    const now = new Date()
    now.setSeconds(0, 0) // Remove seconds and milliseconds
    return now.toISOString().slice(0, 16) // Format: YYYY-MM-DDTHH:mm
  })
  const [notes, setNotes] = useState('')
  
  // Filter state
  const [filterLoanNumber, setFilterLoanNumber] = useState('')
  const [filterCoreService, setFilterCoreService] = useState('All')
  const [filterUser, setFilterUser] = useState('All')
  
  // Edit state
  const [editingActivity, setEditingActivity] = useState<PipelineActivity | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  const fetchActivities = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filterLoanNumber) params.set('loanNumber', filterLoanNumber)
      if (filterCoreService !== 'All') params.set('coreService', filterCoreService)
      if (filterUser !== 'All') params.set('completedBy', filterUser)

      const response = await fetch(`/api/pipeline-activities?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setActivities(data)
      } else {
        console.error('Error fetching activities:', await response.text())
      }
    } catch (error) {
      console.error('Error fetching activities:', error)
    } finally {
      setLoading(false)
    }
  }

  // Load activities on mount
  useEffect(() => {
    fetchActivities()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Debounce filter changes to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchActivities()
    }, filterLoanNumber ? 500 : 300) // Longer delay for text search
    
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterLoanNumber, filterCoreService, filterUser])

  const handleCheckboxChange = (serviceId: string, checked: boolean) => {
    if (serviceId === 'closedLoan') {
      setClosedLoan(checked)
      if (checked) {
        setNonClosed(false) // Uncheck the other mutually exclusive option
      }
    } else if (serviceId === 'nonClosed') {
      setNonClosed(checked)
      if (checked) {
        setClosedLoan(false) // Uncheck the other mutually exclusive option
      }
    } else if (serviceId === 'updatedFees') {
      setUpdatedFees(checked)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!loanNumber.trim()) {
      alert('Loan # is required')
      return
    }

    if (!closedLoan && !nonClosed && !updatedFees) {
      alert('At least one core service must be selected')
      return
    }

    if (closedLoan && nonClosed) {
      alert('Closed Loan and Non-Closed / Withdrawn cannot both be selected')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch('/api/pipeline-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanNumber: loanNumber.trim(),
          closedLoan,
          nonClosed,
          updatedFees,
          completedBy,
          completedAt: new Date(completedAt).toISOString(),
          notes: notes.trim() || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        alert(error.error || 'Failed to log entry')
        return
      }

      // Clear form (keep user and time defaults)
      setLoanNumber('')
      setClosedLoan(false)
      setNonClosed(false)
      setUpdatedFees(false)
      setNotes('')
      // Keep completedBy and completedAt as defaults

      // Refresh activities
      await fetchActivities()
    } catch (error) {
      console.error('Error submitting activity:', error)
      alert('Failed to log entry')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (activity: PipelineActivity) => {
    setEditingActivity(activity)
    setLoanNumber(activity.loanNumber)
    setClosedLoan(activity.closedLoan)
    setNonClosed(activity.nonClosed)
    setUpdatedFees(activity.updatedFees)
    setCompletedBy(activity.completedBy)
    setCompletedAt(new Date(activity.completedAt).toISOString().slice(0, 16))
    setNotes(activity.notes || '')
    setShowEditModal(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!editingActivity) return

    // Validation
    if (!loanNumber.trim()) {
      alert('Loan # is required')
      return
    }

    if (!closedLoan && !nonClosed && !updatedFees) {
      alert('At least one core service must be selected')
      return
    }

    if (closedLoan && nonClosed) {
      alert('Closed Loan and Non-Closed / Withdrawn cannot both be selected')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch(`/api/pipeline-activities/${editingActivity.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanNumber: loanNumber.trim(),
          closedLoan,
          nonClosed,
          updatedFees,
          completedBy,
          completedAt: new Date(completedAt).toISOString(),
          notes: notes.trim() || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        alert(error.error || 'Failed to update entry')
        return
      }

      setShowEditModal(false)
      setEditingActivity(null)
      await fetchActivities()
    } catch (error) {
      console.error('Error updating activity:', error)
      alert('Failed to update entry')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) {
      return
    }

    try {
      const response = await fetch(`/api/pipeline-activities/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        alert('Failed to delete entry')
        return
      }

      await fetchActivities()
    } catch (error) {
      console.error('Error deleting activity:', error)
      alert('Failed to delete entry')
    }
  }

  const formatCoreServices = (activity: PipelineActivity): string => {
    const services: string[] = []
    if (activity.closedLoan) services.push('Closed Loan')
    if (activity.nonClosed) services.push('Non-Closed / Withdrawn')
    if (activity.updatedFees) services.push('Updated Fees in LOS')
    return services.join(', ')
  }

  const formatDateTime = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const resetForm = () => {
    setLoanNumber('')
    setClosedLoan(false)
    setNonClosed(false)
    setUpdatedFees(false)
    setNotes('')
    setCompletedBy(USERS[0])
    const now = new Date()
    now.setSeconds(0, 0)
    setCompletedAt(now.toISOString().slice(0, 16))
    setEditingActivity(null)
    setShowEditModal(false)
  }

  const isFormValid = loanNumber.trim() !== '' && (closedLoan || nonClosed || updatedFees) && completedBy

  const content = (
    <div className="space-y-6">
        {/* Quick Entry Form */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {showEditModal ? 'Edit Entry' : 'Quick Entry'}
          </h2>
          
          <form onSubmit={showEditModal ? handleUpdate : handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Loan Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Loan # <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={loanNumber}
                  onChange={(e) => setLoanNumber(e.target.value)}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  required
                  autoFocus
                />
              </div>

              {/* Completed By */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Completed By <span className="text-red-500">*</span>
                </label>
                <select
                  value={completedBy}
                  onChange={(e) => setCompletedBy(e.target.value)}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                  required
                >
                  {USERS.map((user) => (
                    <option key={user} value={user}>
                      {user}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Core Service and Notes - Side by Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Core Service Checkboxes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Core Service <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  {CORE_SERVICES.map((service) => (
                    <label key={service.id} className={`flex items-center gap-2 ${isClientViewer ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                      <input
                        type="checkbox"
                        checked={
                          service.id === 'closedLoan' ? closedLoan :
                          service.id === 'nonClosed' ? nonClosed :
                          updatedFees
                        }
                        onChange={(e) => handleCheckboxChange(service.id, e.target.checked)}
                        disabled={isClientViewer}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-gray-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {service.label}
                      </span>
                    </label>
                  ))}
                </div>
                {(closedLoan && nonClosed) && (
                  <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                    Closed Loan and Non-Closed / Withdrawn cannot both be selected
                  </p>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={isClientViewer}
                  rows={3}
                  placeholder="Add any additional notes about this pipeline activity..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Completed On */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Completed On <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={completedAt}
                onChange={(e) => setCompletedAt(e.target.value)}
                disabled={isClientViewer}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 dark:disabled:bg-gray-900/50 disabled:cursor-not-allowed"
                required
              />
            </div>

            {/* Submit Buttons */}
            {!isClientViewer && (
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={!isFormValid || submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {submitting ? 'Saving...' : showEditModal ? 'Save Changes' : 'Log Entry'}
                </button>
                {showEditModal && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Logged Entries Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Logged Pipeline Activities
          </h2>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Filter by Loan #
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={filterLoanNumber}
                  onChange={(e) => setFilterLoanNumber(e.target.value)}
                  placeholder="Search loan number..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Filter by Core Service
              </label>
              <select
                value={filterCoreService}
                onChange={(e) => setFilterCoreService(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All</option>
                <option value="Closed Loan">Closed Loan</option>
                <option value="Non-Closed / Withdrawn">Non-Closed / Withdrawn</option>
                <option value="Updated Fees in LOS">Updated Fees in LOS</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Filter by User
              </label>
              <select
                value={filterUser}
                onChange={(e) => setFilterUser(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All</option>
                {USERS.map((user) => (
                  <option key={user} value={user}>
                    {user}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading activities...</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Loan #
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Core Service(s)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Completed By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Completed On
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Notes
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {activities.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                        No activities found
                      </td>
                    </tr>
                  ) : (
                    activities.map((activity) => (
                      <tr key={activity.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          {activity.loanNumber}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                          {formatCoreServices(activity)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                          {activity.completedBy}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                          {formatDateTime(activity.completedAt)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300 max-w-xs">
                          {activity.notes ? (
                            <div className="truncate" title={activity.notes}>
                              {activity.notes}
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          {!isClientViewer && (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEdit(activity)}
                                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(activity.id)}
                                className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
    </div>
  )

  if (hideHeader) {
    return content
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Pipeline Management"
        subtitle="Log which pipeline services were completed for each loan."
      />
      <div className="flex-1 overflow-y-auto px-8 py-6">
        {content}
      </div>
    </div>
  )
}

