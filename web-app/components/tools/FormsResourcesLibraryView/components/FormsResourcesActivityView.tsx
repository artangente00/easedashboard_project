'use client'

import { useState, useMemo, useEffect } from 'react'
import { Search, Calendar, User, Filter, X, Clock, FileText, Folder, Upload, Trash2, Edit } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface FormsResourcesActivityViewProps {
  clientId?: string
}

type ActivityType = 
  | 'Document'
  | 'Folder'
  | 'All'

type DateRange = 'Last 7 Days' | 'Last 30 Days' | 'Last 90 Days' | 'All Time'

interface ActivityEvent {
  id: string
  timestamp: Date
  user: string
  userType: 'User' | 'Client (Portal)' | 'System'
  type: ActivityType
  action: string
  description: string
  documentTitle?: string
  folderName?: string
  details?: {
    oldValue?: string | number | boolean
    newValue?: string | number | boolean
    changes?: Record<string, { old: any; new: any }>
  }
}

export default function FormsResourcesActivityView({ clientId }: FormsResourcesActivityViewProps) {
  const { user } = useAuth()
  const isCompanyWide = !clientId
  const [selectedType, setSelectedType] = useState<ActivityType | 'All'>('All')
  const [selectedUser, setSelectedUser] = useState<string>('All')
  const [dateRange, setDateRange] = useState<DateRange>('Last 30 Days')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<ActivityEvent | null>(null)
  const [activities, setActivities] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch activities from API
  useEffect(() => {
    fetchActivities()
  }, [clientId, selectedType, dateRange, selectedUser])

  const fetchActivities = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedType !== 'All') {
        params.append('type', selectedType)
      }
      if (selectedUser !== 'All') {
        params.append('user', selectedUser)
      }
      params.append('dateRange', dateRange)

      const apiUrl = isCompanyWide
        ? `/api/forms-resources/activities?${params.toString()}`
        : `/api/clients/${clientId}/forms-resources/activities?${params.toString()}`

      const response = await fetch(apiUrl)
      if (response.ok) {
        const data = await response.json()
        // Convert timestamp strings back to Date objects
        const activitiesWithDates = data.activities.map((a: any) => ({
          ...a,
          timestamp: new Date(a.timestamp),
        }))
        setActivities(activitiesWithDates)
      } else {
        console.error('Failed to fetch activities')
        setActivities([])
      }
    } catch (error) {
      console.error('Error fetching activities:', error)
      setActivities([])
    } finally {
      setLoading(false)
    }
  }

  // Get unique users from activities
  const uniqueUsers = useMemo(() => {
    const users = new Set(activities.map(a => a.user))
    return ['All', ...Array.from(users).sort()]
  }, [activities])

  // Filter activities based on search query (client-side filtering for search)
  const filteredActivities = useMemo(() => {
    let filtered = [...activities]

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(a =>
        a.description.toLowerCase().includes(query) ||
        a.user.toLowerCase().includes(query) ||
        a.action.toLowerCase().includes(query) ||
        (a.documentTitle && a.documentTitle.toLowerCase().includes(query)) ||
        (a.folderName && a.folderName.toLowerCase().includes(query))
      )
    }

    // Already sorted by API (newest first)
    return filtered
  }, [activities, searchQuery])

  const formatTimestamp = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    }) + ' ' + date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  const getUserTypeColor = (userType: ActivityEvent['userType']) => {
    switch (userType) {
      case 'User':
        return 'text-blue-600 dark:text-blue-400'
      case 'Client (Portal)':
        return 'text-green-600 dark:text-green-400'
      case 'System':
        return 'text-gray-600 dark:text-gray-400'
      default:
        return 'text-gray-600 dark:text-gray-400'
    }
  }

  const getActionIcon = (action: string) => {
    if (action.toLowerCase().includes('upload') || action.toLowerCase().includes('created')) {
      return <Upload className="w-4 h-4" />
    }
    if (action.toLowerCase().includes('delete') || action.toLowerCase().includes('archive') || action.toLowerCase().includes('removed')) {
      return <Trash2 className="w-4 h-4" />
    }
    if (action.toLowerCase().includes('edit') || action.toLowerCase().includes('update')) {
      return <Edit className="w-4 h-4" />
    }
    return <FileText className="w-4 h-4" />
  }

  const activityTypes: (ActivityType | 'All')[] = ['All', 'Document', 'Folder']

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Activity</h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          View activity history for {isCompanyWide ? 'Forms & Resources Library' : 'this client\'s Forms & Resources'}
        </p>
      </div>

      {loading && (
        <div className="text-center py-8 text-gray-600 dark:text-gray-400">
          Loading activities...
        </div>
      )}

      {/* Filters Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-6 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Filters:</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as ActivityType | 'All')}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              {activityTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              (Document, Folder)
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              User
            </label>
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              {uniqueUsers.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Date Range
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="All Time">All Time</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activities..."
                className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Activity Feed Section */}
      {!loading && (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white uppercase mb-2">
          Activity Feed
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Reverse chronological list of events:
        </p>

        {filteredActivities.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            No activities found matching your filters.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredActivities.map((activity) => (
              <div
                key={activity.id}
                onClick={() => setSelectedEvent(activity)}
                className={`p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-[#A3CF58] hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors cursor-pointer ${
                  selectedEvent?.id === activity.id ? 'border-[#A3CF58] bg-blue-50 dark:bg-blue-900/10' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatTimestamp(activity.timestamp)}
                      </span>
                      <span className="text-sm text-gray-400">–</span>
                      <span className={`text-sm font-medium ${getUserTypeColor(activity.userType)}`}>
                        {activity.user}
                      </span>
                      <div className="flex items-center gap-1 text-gray-400">
                        {getActionIcon(activity.action)}
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {activity.description}
                      {activity.documentTitle && (
                        <span className="text-gray-500 dark:text-gray-400"> - {activity.documentTitle}</span>
                      )}
                      {activity.folderName && (
                        <span className="text-gray-500 dark:text-gray-400"> - Folder: {activity.folderName}</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Event Details Panel */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Event Details</h3>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Timestamp</div>
                <div className="text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {formatTimestamp(selectedEvent.timestamp)}
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">User</div>
                <div className={`text-sm font-medium ${getUserTypeColor(selectedEvent.userType)}`}>
                  {selectedEvent.user} ({selectedEvent.userType})
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Type</div>
                <div className="text-sm text-gray-900 dark:text-white">{selectedEvent.type}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Action</div>
                <div className="text-sm text-gray-900 dark:text-white">{selectedEvent.action}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description</div>
                <div className="text-sm text-gray-900 dark:text-white">{selectedEvent.description}</div>
              </div>
              {selectedEvent.documentTitle && (
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Document</div>
                  <div className="text-sm text-gray-900 dark:text-white">{selectedEvent.documentTitle}</div>
                </div>
              )}
              {selectedEvent.folderName && (
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Folder</div>
                  <div className="text-sm text-gray-900 dark:text-white">{selectedEvent.folderName}</div>
                </div>
              )}
              
              {/* Old/New Values */}
              {selectedEvent.details && (
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3">Changes</div>
                  {selectedEvent.details.oldValue !== undefined && selectedEvent.details.newValue !== undefined && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Old Value</div>
                        <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-sm text-gray-900 dark:text-white">
                          {String(selectedEvent.details.oldValue)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">New Value</div>
                        <div className="p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-sm text-gray-900 dark:text-white">
                          {String(selectedEvent.details.newValue)}
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedEvent.details.changes && (
                    <div className="space-y-2">
                      {Object.entries(selectedEvent.details.changes).map(([key, change]) => (
                        <div key={key}>
                          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{key}</div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-xs text-gray-900 dark:text-white">
                              Old: {Array.isArray(change.old) ? change.old.join(', ') : String(change.old)}
                            </div>
                            <div className="p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-xs text-gray-900 dark:text-white">
                              New: {Array.isArray(change.new) ? change.new.join(', ') : String(change.new)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors"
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


