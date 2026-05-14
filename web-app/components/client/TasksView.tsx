'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus, Search, Filter, ArrowUpDown, List, Columns,
  Clock, AlertCircle, Calendar, CheckSquare2, User, Inbox, CheckCircle2, Trash,
  ChevronDown, Edit, Trash2, RotateCcw
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'
import TasksBoardView from '@/app/tasks/components/TasksBoardView'
import { TasksSplitPane } from '@/components/tasks-split-pane'
import AddEditTaskModal from '@/app/tasks/components/AddEditTaskModal'
import ClientTabHeader, { ClientSubTab, clientPrimaryButtonStyle } from './ClientTabHeader'

// Types
type TabType = 'my-tasks' | 'due-today' | 'overdue' | 'all-open' | 'completed' | 'trash'
type ViewType = 'list' | 'board'
type SortField = 'dueDate' | 'priority' | 'updatedAt' | 'projectName'
type SortDirection = 'asc' | 'desc'

interface Task {
  id: string
  name: string
  type: string
  status: string
  priority: string
  isBlocked: boolean
  details?: string | null
  dueDate?: string | null
  reminderAt?: string | null
  completedAt?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  createdAt: string
  updatedAt: string
  projectId?: string | null
  clientId?: string | null
  clientName?: string | null
  serviceOrderId?: string | null
  serviceOrderName?: string | null
  isInternal?: boolean
  internalTaskType?: string | null
  project?: {
    id: string
    name: string
    slug: string
    clientName?: string | null
  } | null
}

interface TaskStats {
  openTasks: number
  dueToday: number
  overdue: number
  completedThisWeek: number
}

interface FilterState {
  projects: string[]
  status: string[]
  priority: string[]
  assignees: string[]
  dateRange: {
    start?: string
    end?: string
  }
}

interface TasksViewProps {
  clientId: string
}

export default function TasksView({ clientId }: TasksViewProps) {
  const router = useRouter()
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState<TaskStats>({ 
    openTasks: 0, 
    dueToday: 0, 
    overdue: 0, 
    completedThisWeek: 0 
  })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('all-open')
  const [viewType, setViewType] = useState<ViewType>('list')
  const [search, setSearch] = useState('')
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [showAddTaskModal, setShowAddTaskModal] = useState(false)
  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    projects: [],
    status: [],
    priority: [],
    assignees: [],
    dateRange: {},
  })
  
  // Sort state
  const [sortBy, setSortBy] = useState<{ field: SortField; direction: SortDirection }>({
    field: 'dueDate',
    direction: 'asc',
  })
  
  const userId = user?.id || '1'
  
  useEffect(() => {
    fetchTasks()
    fetchStats()
  }, [activeTab, userId, clientId])
  
  // Close sort dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.sort-dropdown-container')) {
        setShowSortDropdown(false)
      }
    }
    if (showSortDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showSortDropdown])
  
  const fetchTasks = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        tab: activeTab,
        userId,
        clientId, // Filter by clientId
      })
      if (search) params.set('query', search)
      
      const url = `/api/tasks?${params.toString()}`
      console.log('[TasksView] Fetching tasks from:', url)
      console.log('[TasksView] clientId:', clientId)
      
      const response = await fetch(url)
      if (response.ok) {
        const data = await response.json()
        // FastAPI returns PaginatedResponse {items: [...]} or flat array
        const rawItems = Array.isArray(data) ? data : (data.items || [])
        // Map FastAPI field names to UI field names
        const mapped = rawItems.map((t: any) => ({
          ...t,
          name: t.name || t.title || '',           // FastAPI: 'title', UI: 'name'
          assigneeName: t.assigneeName || t.assigned_to_name || null,
          dueDate: t.dueDate || t.due_date || null,
          createdAt: t.createdAt || t.created_at || '',
          updatedAt: t.updatedAt || t.updated_at || '',
        }))
        console.log('[TasksView] Received tasks:', mapped.length)
        setTasks(mapped)
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('[TasksView] Error response:', response.status, errorData)
      }
    } catch (error) {
      console.error('[TasksView] Error fetching tasks:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const fetchStats = async () => {
    try {
      const params = new URLSearchParams({ 
        userId,
        clientId, // Filter stats by clientId
      })
      const response = await fetch(`/api/tasks/stats?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }
  
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== undefined) {
        fetchTasks()
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search, activeTab, clientId])
  
  // Apply filters and sorting
  const filteredAndSortedTasks = (() => {
    let filtered = [...tasks]

    // Apply tab filter (the backend ignores `?tab=` so do it here).
    // 'trash' tab is a separate backend concern (deleted_at IS NOT NULL) —
    // not yet wired through; treats it as 'all-open' for now.
    const TERMINAL = new Set(['completed', 'cancelled', 'done'])
    const todayStr = new Date().toISOString().slice(0, 10)
    if (activeTab === 'my-tasks') {
      filtered = filtered.filter(t => t.assigneeId === userId)
    } else if (activeTab === 'due-today') {
      filtered = filtered.filter(t => t.dueDate?.slice(0, 10) === todayStr)
    } else if (activeTab === 'overdue') {
      filtered = filtered.filter(t => {
        if (!t.dueDate) return false
        if (TERMINAL.has((t.status || '').toLowerCase())) return false
        return t.dueDate.slice(0, 10) < todayStr
      })
    } else if (activeTab === 'all-open') {
      filtered = filtered.filter(t => !TERMINAL.has((t.status || '').toLowerCase()))
    } else if (activeTab === 'completed') {
      filtered = filtered.filter(t => TERMINAL.has((t.status || '').toLowerCase()))
    }

    // Apply search
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(t => 
        t.name.toLowerCase().includes(searchLower) ||
        (t.project && t.project.name.toLowerCase().includes(searchLower)) ||
        (t.clientName && t.clientName.toLowerCase().includes(searchLower)) ||
        (t.serviceOrderName && t.serviceOrderName.toLowerCase().includes(searchLower))
      )
    }
    
    // Apply filters
    if (filters.projects.length > 0) {
      filtered = filtered.filter(t => t.project && filters.projects.includes(t.project.id))
    }
    if (filters.status.length > 0) {
      filtered = filtered.filter(t => filters.status.includes(t.status))
    }
    if (filters.priority.length > 0) {
      filtered = filtered.filter(t => filters.priority.includes(t.priority))
    }
    if (filters.assignees.length > 0) {
      filtered = filtered.filter(t => t.assigneeId && filters.assignees.includes(t.assigneeId))
    }
    if (filters.dateRange.start) {
      const start = new Date(filters.dateRange.start)
      filtered = filtered.filter(t => {
        if (!t.dueDate) return false
        return new Date(t.dueDate) >= start
      })
    }
    if (filters.dateRange.end) {
      const end = new Date(filters.dateRange.end)
      end.setHours(23, 59, 59)
      filtered = filtered.filter(t => {
        if (!t.dueDate) return false
        return new Date(t.dueDate) <= end
      })
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any
      let bValue: any
      
      if (sortBy.field === 'dueDate') {
        aValue = a.dueDate ? new Date(a.dueDate).getTime() : Infinity
        bValue = b.dueDate ? new Date(b.dueDate).getTime() : Infinity
      } else if (sortBy.field === 'priority') {
        const priorityOrder: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
        aValue = priorityOrder[a.priority] || 0
        bValue = priorityOrder[b.priority] || 0
      } else if (sortBy.field === 'updatedAt') {
        aValue = new Date(a.updatedAt).getTime()
        bValue = new Date(b.updatedAt).getTime()
      } else if (sortBy.field === 'projectName') {
        aValue = a.project?.name?.toLowerCase() || ''
        bValue = b.project?.name?.toLowerCase() || ''
      }
      
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return 1
      if (bValue == null) return -1
      
      const comparison = typeof aValue === 'string' 
        ? aValue.localeCompare(bValue)
        : aValue - bValue
      
      return sortBy.direction === 'asc' ? comparison : -comparison
    })
    
    return filtered
  })()
  
  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          modifiedById: userId,
          modifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        await fetchTasks()
        await fetchStats()
      }
    } catch (error) {
      console.error('Error updating task status:', error)
    }
  }
  
  const handlePriorityChange = async (taskId: string, newPriority: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priority: newPriority,
          modifiedById: userId,
          modifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error updating task priority:', error)
    }
  }
  
  const handleDueDateChange = async (taskId: string, newDueDate: string | null) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dueDate: newDueDate,
          modifiedById: userId,
          modifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error updating task due date:', error)
    }
  }
  
  const handleDeleteTask = async (taskId: string, taskName: string) => {
    if (!confirm(`Are you sure you want to move "${taskName}" to trash? You can restore it later.`)) return
    
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        await fetchTasks()
        await fetchStats()
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to move task to trash' }))
        alert(errorData.error || 'Failed to move task to trash')
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      alert('Failed to move task to trash')
    }
  }

  const handleRestoreTask = async (taskId: string, taskName: string) => {
    if (!confirm(`Are you sure you want to restore "${taskName}"?`)) return
    
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          archived: false,
          modifiedById: userId,
          modifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        await fetchTasks()
        await fetchStats()
        alert(`"${taskName}" has been restored successfully`)
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to restore task' }))
        alert(errorData.error || 'Failed to restore task')
      }
    } catch (error) {
      console.error('Error restoring task:', error)
      alert('Failed to restore task. Please try again.')
    }
  }
  
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'No due date'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }
  
  const isOverdue = (dueDate: string | null | undefined): boolean => {
    if (!dueDate) return false
    const due = new Date(dueDate)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return due < today
  }
  
  const isDueWithinDays = (dueDate: string | null | undefined, days: number): boolean => {
    if (!dueDate) return false
    const due = new Date(dueDate)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const daysFromNow = new Date(today)
    daysFromNow.setDate(daysFromNow.getDate() + days)
    return due >= today && due <= daysFromNow
  }
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NOT_STARTED': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'WAITING': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400'
      case 'DONE': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'CANCELLED': return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'MEDIUM': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      case 'HIGH': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'CRITICAL': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getDueDateColor = (dueDate: string | null | undefined, status: string): string => {
    if (status === 'DONE' || status === 'CANCELLED') {
      return 'text-gray-500 dark:text-gray-400'
    }
    if (isOverdue(dueDate)) {
      return 'text-red-600 dark:text-red-400'
    }
    if (isDueWithinDays(dueDate, 3)) {
      return 'text-yellow-600 dark:text-yellow-400'
    }
    return 'text-gray-900 dark:text-white'
  }
  
  const sortOptions: Array<{ field: SortField; direction?: SortDirection; label: string }> = [
    { field: 'dueDate', direction: 'asc', label: 'Due date (soonest first)' },
    { field: 'dueDate', direction: 'desc', label: 'Due date (latest first)' },
    { field: 'priority', direction: 'desc', label: 'Priority (highest first)' },
    { field: 'updatedAt', direction: 'desc', label: 'Recently updated' },
    { field: 'projectName', direction: 'asc', label: 'Project name' },
  ]
  
  const statusOptions = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELLED']
  
  const TASK_SUB_TABS: ReadonlyArray<ClientSubTab<TabType>> = [
    { key: 'my-tasks', label: 'My Tasks', Icon: User as any },
    { key: 'due-today', label: 'Due Today', Icon: Clock as any },
    { key: 'overdue', label: 'Overdue', Icon: AlertCircle as any },
    { key: 'all-open', label: 'All Open', Icon: Inbox as any },
    { key: 'completed', label: 'Completed', Icon: CheckCircle2 as any },
    { key: 'trash', label: 'Trash', Icon: Trash as any },
  ]

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <ClientTabHeader<TabType>
        title="Tasks"
        subtitle="Track and manage tasks for this client"
        subTabs={TASK_SUB_TABS}
        activeSubTabKey={activeTab}
        onSubTabChange={setActiveTab}
        actions={
          !isClientViewer ? (
            <button
              onClick={() => setShowAddTaskModal(true)}
              style={clientPrimaryButtonStyle}
            >
              <Plus size={15} />
              Add Task
            </button>
          ) : undefined
        }
      />
      <div className="flex-1 overflow-y-auto">
        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 flex items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="relative sort-dropdown-container">
                <button
                  onClick={() => setShowSortDropdown(!showSortDropdown)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                >
                  <ArrowUpDown className="w-4 h-4" />
                  Sort
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showSortDropdown && (
                  <div className="absolute top-full mt-1 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[200px]">
                    {sortOptions.map((option, idx) => {
                      const isSelected = sortBy.field === option.field &&
                        (!option.direction || sortBy.direction === option.direction)
                      return (
                        <button
                          key={`${option.field}-${option.direction || 'default'}-${idx}`}
                          onClick={() => {
                            setSortBy({
                              field: option.field,
                              direction: option.direction || (option.field === 'dueDate' ? 'asc' : 'desc')
                            })
                            setShowSortDropdown(false)
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 ${
                            isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                          }`}
                        >
                          {option.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewType('list')}
                  className={`px-3 py-2 ${viewType === 'list' ? 'bg-blue-500 text-white' : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewType('board')}
                  className={`px-3 py-2 ${viewType === 'board' ? 'bg-blue-500 text-white' : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}
                >
                  <Columns className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>


        {/* Content */}
        <div className="px-8 pb-8">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading tasks...</p>
              </div>
            </div>
          ) : viewType === 'list' ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700" style={{ height: '70vh', minHeight: 480 }}>
              <TasksSplitPane
                tasks={filteredAndSortedTasks as any}
                loading={loading}
                scope="client"
                userId={userId}
                userName={user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Admin User' : 'Admin User'}
                isClientViewer={isClientViewer}
                onTaskChanged={async () => { await fetchTasks() }}
              />
            </div>
          ) : (
            <TasksBoardView
              tasks={filteredAndSortedTasks}
              onStatusChange={handleStatusChange}
              onTaskClick={(task) => {
                setViewType('list')
                const params = new URLSearchParams(window.location.search)
                params.set('tab', 'tasks')
                params.set('taskId', task.id)
                router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
              }}
            />
          )}
      </div>
      </div>

      <AddEditTaskModal
        isOpen={showAddTaskModal}
        onClose={() => setShowAddTaskModal(false)}
        onSuccess={() => { setShowAddTaskModal(false); fetchTasks() }}
        userId={userId}
        userName={user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''}
        initialClientId={clientId}
        initialClientName={client?.name || ''}
      />
    </div>
  )
}
