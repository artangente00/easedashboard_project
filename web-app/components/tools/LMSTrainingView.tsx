'use client'

import { useState, useEffect, useMemo } from 'react'
import { 
  RefreshCw, 
  User, 
  BookOpen, 
  CheckCircle2, 
  Clock,
  AlertCircle,
  Download,
  Search,
  Loader2
} from 'lucide-react'
import { formatTime, formatPercentage } from '@/lib/lms-training/metrics'
import { useAuth } from '@/context/AuthContext'

interface LMSTrainingViewProps {
  clientId: string
}

interface TrainingUser {
  id: string
  talentlms_user_id: string
  login: string
  first_name: string | null
  last_name: string | null
  email: string | null
  status: string | null
  level: string | null
  points: number
}

interface TrainingCourse {
  id: string
  talentlms_course_id: string
  name: string
  code: string | null
  description: string | null
  status: string | null
}

interface TrainingProgress {
  id: string
  talentlms_user_id: string
  talentlms_course_id: string
  course_name: string
  progress_percent: number
  completed: boolean
  completed_on: string | null
  last_accessed: string | null
  time_spent: number
}

interface TrainingMetrics {
  totalUsers: number
  totalCourses: number
  totalProgressRecords: number
  completedCoursesCount: number
  inProgressCoursesCount: number
  overallCompletionRate: number
  averageTimeSpent: number
  usersWith100PercentCompletion: number
  recentActivity7Days: number
  recentActivity30Days: number
  calculatedAt: string | null
}

interface LastSync {
  status: string
  startedAt: string
  completedAt: string | null
  usersSynced: number
  coursesSynced: number
  progressRecordsSynced: number
  errorMessage: string | null
}

export default function LMSTrainingView({ clientId }: LMSTrainingViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [users, setUsers] = useState<TrainingUser[]>([])
  const [courses, setCourses] = useState<TrainingCourse[]>([])
  const [progress, setProgress] = useState<TrainingProgress[]>([])
  const [metrics, setMetrics] = useState<TrainingMetrics | null>(null)
  const [lastSync, setLastSync] = useState<LastSync | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCompleted, setFilterCompleted] = useState<'all' | 'completed' | 'incomplete'>('all')

  // Check if credentials are configured and load data
  useEffect(() => {
    loadData()
    // Auto-refresh every 60 seconds when page is active
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData(false) // Don't show loading spinner on auto-refresh
      }
    }, 60000)

    return () => clearInterval(interval)
  }, [clientId])

  const loadData = async (showLoading = true) => {
    try {
      if (showLoading) setIsLoading(true)
      setError(null)
      
      const response = await fetch(`/api/clients/${clientId}/talentlms`)
      
      if (response.status === 503) {
        setError('TalentLMS is not configured at system level. Please contact your administrator.')
        setIsLoading(false)
        return
      }
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to load training data')
      }

      const data = await response.json()
      setUsers(data.users || [])
      setCourses(data.courses || [])
      setProgress(data.progress || [])
      setMetrics(data.metrics)
      setLastSync(data.lastSync)
    } catch (err: any) {
      console.error('Error loading training data:', err)
      setError(err.message || 'Failed to load training records')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSync = async () => {
    try {
      setIsSyncing(true)
      setError(null)
      
      const response = await fetch(`/api/clients/${clientId}/talentlms/sync`, {
        method: 'POST',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.details || 'Failed to sync')
      }

      // Reload data after sync
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to sync training data')
    } finally {
      setIsSyncing(false)
    }
  }


  const exportToCSV = () => {
    const headers = ['User', 'Email', 'Course', 'Progress %', 'Status', 'Time Spent', 'Last Accessed']
    const rows = filteredProgress.map(p => {
      const user = users.find(u => u.talentlms_user_id === p.talentlms_user_id)
      const userName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || user.login : 'Unknown'
      const userEmail = user?.email || ''
      return [
        userName,
        userEmail,
        p.course_name,
        `${p.progress_percent}%`,
        p.completed ? 'Completed' : 'In Progress',
        formatTime(p.time_spent),
        p.last_accessed ? new Date(p.last_accessed).toLocaleDateString() : 'Never',
      ]
    })

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lms-training-records-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  // Filter training records
  const filteredProgress = useMemo(() => {
    return progress.filter((record) => {
      // Search filter
      const user = users.find(u => u.talentlms_user_id === record.talentlms_user_id)
      const userName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || user.login : ''
      const userEmail = user?.email || ''
      
      const matchesSearch = 
        userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.course_name.toLowerCase().includes(searchQuery.toLowerCase())

      // Completion filter
      const matchesCompletion = 
        filterCompleted === 'all' ||
        (filterCompleted === 'completed' && record.completed) ||
        (filterCompleted === 'incomplete' && !record.completed)

      return matchesSearch && matchesCompletion
    })
  }, [progress, users, searchQuery, filterCompleted])

  // Group progress by user for table display
  const groupedProgress = useMemo(() => {
    const grouped = new Map<string, { user: TrainingUser; progress: TrainingProgress[] }>()
    
    filteredProgress.forEach(p => {
      const user = users.find(u => u.talentlms_user_id === p.talentlms_user_id)
      if (user) {
        if (!grouped.has(user.id)) {
          grouped.set(user.id, { user, progress: [] })
        }
        grouped.get(user.id)!.progress.push(p)
      }
    })

    return Array.from(grouped.values())
  }, [filteredProgress, users])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <span className="ml-3 text-gray-600 dark:text-gray-400">Loading training records...</span>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            LMS Training Records
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Real-time training data from TalentLMS
            {lastSync && (
              <span className="ml-2">
                • Last synced: {new Date(lastSync.startedAt).toLocaleString()}
              </span>
            )}
          </p>
        </div>
        {!isClientViewer && (
          <div className="flex items-center gap-3">
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSyncing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Sync Now
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Statistics */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 mb-1">
              <User className="w-4 h-4" />
              <span className="text-sm">Total Users</span>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {metrics.totalUsers}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 mb-1">
              <BookOpen className="w-4 h-4" />
              <span className="text-sm">Total Courses</span>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {metrics.totalCourses}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm">Completion Rate</span>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatPercentage(metrics.overallCompletionRate)}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 mb-1">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Avg Time</span>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatTime(metrics.averageTimeSpent)}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or course..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>
        <select
          value={filterCompleted}
          onChange={(e) => setFilterCompleted(e.target.value as any)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
        >
          <option value="all">All Courses</option>
          <option value="completed">Completed Only</option>
          <option value="incomplete">In Progress Only</option>
        </select>
        {!isClientViewer && (
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        )}
      </div>

      {/* Training Records Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Course
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Time Spent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Last Accessed
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {groupedProgress.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    {progress.length === 0
                      ? 'No training records found. Click "Sync Now" to fetch data from TalentLMS.'
                      : 'No records match your filters.'}
                  </td>
                </tr>
              ) : (
                groupedProgress.flatMap((group) =>
                  group.progress.map((p, idx) => (
                    <tr
                      key={`${group.user.id}-${p.talentlms_course_id}-${idx}`}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      {idx === 0 && (
                        <td
                          rowSpan={group.progress.length}
                          className="px-6 py-4 whitespace-nowrap"
                        >
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {group.user.first_name || group.user.last_name
                                ? `${group.user.first_name || ''} ${group.user.last_name || ''}`.trim()
                                : group.user.email || group.user.login}
                            </div>
                            {group.user.email && (
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {group.user.email}
                              </div>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {p.course_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mr-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all"
                              style={{ width: `${p.progress_percent}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {p.progress_percent}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {p.completed ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                            <Clock className="w-3 h-3 mr-1" />
                            In Progress
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {formatTime(p.time_spent)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {p.last_accessed
                          ? new Date(p.last_accessed).toLocaleDateString()
                          : 'Never'}
                      </td>
                    </tr>
                  ))
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

