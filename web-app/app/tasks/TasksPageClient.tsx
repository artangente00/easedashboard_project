'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  CheckCircle,
  ChevronDown,
  FileText,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Header from '@/components/Header'
import TasksBoardView from './components/TasksBoardView'
import AddEditTaskModal from './components/AddEditTaskModal'
import { TasksSplitPane } from '@/components/tasks-split-pane'

// Types
type TabType = 'my-tasks' | 'due-today' | 'overdue' | 'all-open' | 'completed'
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
  category?: string | null
  canEdit?: boolean
  attachments?: any[]
  comments?: any[]
  project?: {
    id: string
    name: string
    slug: string
    clientName?: string | null
  } | null
  // Recurrence fields
  isRecurring?: boolean | null
  recurrencePattern?: string | null
  recurrenceDaysOfWeek?: string[] | null
  recurrenceInterval?: number | null
  nextOccurrenceDate?: string | null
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
  categories: string[]
  dateRange: {
    start?: string
    end?: string
  }
}

export default function TasksPageClient() {
  const router = useRouter()
  const { user } = useAuth()

  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState<TaskStats>({
    openTasks: 0,
    dueToday: 0,
    overdue: 0,
    completedThisWeek: 0,
  })

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('all-open')
  const [viewType, setViewType] = useState<ViewType>('list')
  const [search, setSearch] = useState('')

  const [showFilterModal, setShowFilterModal] = useState(false)
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [showAddTaskModal, setShowAddTaskModal] = useState(false)

  // ── Bulk selection ──────────────────────────────────────────────────────────
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set())
  const [bulkAssignValue, setBulkAssignValue] = useState('')
  const [bulkDueDateValue, setBulkDueDateValue] = useState('')
  const [bulkPriorityValue, setBulkPriorityValue] = useState('MEDIUM')
  const [showBulkAssign, setShowBulkAssign] = useState(false)
  const [showBulkDueDate, setShowBulkDueDate] = useState(false)
  const [showBulkPriority, setShowBulkPriority] = useState(false)
  const [bulkLoading, setBulkLoading] = useState(false)

  // ── Saved views ─────────────────────────────────────────────────────────────
  const [savedViews, setSavedViews] = useState<Array<{ id: string; name: string; filters: FilterState }>>([])
  const [showSavedViews, setShowSavedViews] = useState(false)
  const [showSaveViewInput, setShowSaveViewInput] = useState(false)
  const [saveViewName, setSaveViewName] = useState('')

  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ top: number; right?: number; left?: number } | null>(null)
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({})
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({})
  const savedViewsRef = useRef<HTMLDivElement | null>(null)
  const sortDropdownRef = useRef<HTMLDivElement | null>(null)

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    projects: [],
    status: [],
    priority: [],
    assignees: [],
    categories: [],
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
    fetchSavedViews()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, userId])

  // Close sort dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(target)) {
        setShowSortDropdown(false)
      }
      if (savedViewsRef.current && !savedViewsRef.current.contains(target)) {
        setShowSavedViews(false)
        setShowSaveViewInput(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchTasks = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        tab: activeTab,
        userId,
      })
      if (search) params.set('search', search)

      const response = await fetch(`/api/tasks?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        // API returns PaginatedResponse { items: [...], total: N } — extract the array
        const taskList = Array.isArray(data) ? data : (data.items || [])
        setTasks(taskList)
        // Recompute stats from tasks as fallback
        if (taskList.length > 0) {
          setStats(prev => {
            const hasApiStats = prev.openTasks || prev.dueToday || prev.overdue || prev.completedThisWeek
            return hasApiStats ? prev : computeStatsFromTasks(taskList)
          })
        }
      }
    } catch (error) {
      console.error('Error fetching tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchSavedViews = async () => {
    try {
      const r = await fetch('/api/saved-views?view_type=tasks')
      if (r.ok) {
        const data = await r.json()
        setSavedViews(Array.isArray(data) ? data : [])
      }
    } catch {}
  }

  const handleSaveView = async () => {
    if (!saveViewName.trim()) return
    try {
      const r = await fetch('/api/saved-views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: saveViewName.trim(), view_type: 'tasks', filters }),
      })
      if (r.ok) {
        setSaveViewName('')
        setShowSaveViewInput(false)
        await fetchSavedViews()
      }
    } catch {}
  }

  const handleApplySavedView = (view: { id: string; name: string; filters: FilterState }) => {
    setFilters(view.filters)
    setShowSavedViews(false)
  }

  const handleBulkAction = async (action: 'assign' | 'status' | 'priority' | 'due_date', value: string) => {
    if (selectedTaskIds.size === 0) return
    setBulkLoading(true)
    try {
      const r = await fetch('/api/tasks/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_ids: Array.from(selectedTaskIds), action, value }),
      })
      if (r.ok) {
        await fetchTasks()
        await fetchStats()
        setSelectedTaskIds(new Set())
        setShowBulkAssign(false)
        setShowBulkDueDate(false)
        setShowBulkPriority(false)
        setBulkAssignValue('')
        setBulkDueDateValue('')
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess(`Bulk action applied to ${selectedTaskIds.size} tasks`)
      }
    } catch {
      alert('Bulk action failed')
    }
    setBulkLoading(false)
  }

  const computeStatsFromTasks = (taskList: Task[]): TaskStats => {
    const now = new Date()
    const todayStr = now.toISOString().slice(0, 10)
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const openStatuses = ['OPEN', 'IN_PROGRESS', 'TODO', 'BLOCKED', 'PENDING']
    return {
      openTasks: taskList.filter(t => openStatuses.includes(t.status?.toUpperCase())).length,
      dueToday: taskList.filter(t => t.dueDate?.slice(0, 10) === todayStr).length,
      overdue: taskList.filter(t =>
        t.dueDate && t.dueDate.slice(0, 10) < todayStr &&
        !['DONE', 'COMPLETED', 'CANCELLED'].includes(t.status?.toUpperCase())
      ).length,
      completedThisWeek: taskList.filter(t =>
        t.completedAt && new Date(t.completedAt) >= weekAgo
      ).length,
    }
  }

  const fetchStats = async () => {
    try {
      const params = new URLSearchParams({ allTasks: 'true' })
      const response = await fetch(`/api/tasks/stats?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        const hasData = data.openTasks || data.dueToday || data.overdue || data.completedThisWeek
        if (hasData) {
          setStats(data)
          return
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
    // Fallback: compute from loaded tasks
    if (tasks.length > 0) {
      setStats(computeStatsFromTasks(tasks))
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== undefined) fetchTasks()
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, activeTab])

  // Close action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!actionMenuOpen) return

      const target = event.target as Node
      const menuElement = menuRefs.current[actionMenuOpen]
      const buttonElement = buttonRefs.current[actionMenuOpen]

      if (menuElement && menuElement.contains(target)) return
      if (buttonElement && buttonElement.contains(target)) return

      setActionMenuOpen(null)
      setMenuPosition(null)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [actionMenuOpen])

  // Apply filters and sorting
  const filteredAndSortedTasks = (() => {
    let filtered = [...tasks]

    // Tab filter (the backend ignores `?tab=` — do it here so switching
    // My Tasks / Due Today / Overdue / All Open / Completed actually filters).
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

    // Search
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(searchLower) ||
          (t.project && t.project.name.toLowerCase().includes(searchLower)) ||
          (t.project && t.project.clientName && t.project.clientName.toLowerCase().includes(searchLower)) ||
          (t.clientName && t.clientName.toLowerCase().includes(searchLower)) ||
          (t.serviceOrderName && t.serviceOrderName.toLowerCase().includes(searchLower)) ||
          (t.isInternal && t.internalTaskType && t.internalTaskType.toLowerCase().includes(searchLower))
      )
    }

    // Filters
    if (filters.projects.length > 0) filtered = filtered.filter((t) => t.project && filters.projects.includes(t.project.id))
    if (filters.status.length > 0) filtered = filtered.filter((t) => filters.status.includes(t.status))
    if (filters.priority.length > 0) filtered = filtered.filter((t) => filters.priority.includes(t.priority))
    if (filters.assignees.length > 0) filtered = filtered.filter((t) => t.assigneeId && filters.assignees.includes(t.assigneeId))
    if (filters.categories.length > 0) filtered = filtered.filter((t) => t.category && filters.categories.includes(t.category))

    if (filters.dateRange.start) {
      const start = new Date(filters.dateRange.start)
      filtered = filtered.filter((t) => {
        if (!t.dueDate) return false
        return new Date(t.dueDate) >= start
      })
    }

    if (filters.dateRange.end) {
      const end = new Date(filters.dateRange.end)
      end.setHours(23, 59, 59)
      filtered = filtered.filter((t) => {
        if (!t.dueDate) return false
        return new Date(t.dueDate) <= end
      })
    }

    // Sort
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

      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue
      return sortBy.direction === 'asc' ? comparison : -comparison
    })

    return filtered
  })()

  const handleMarkDone = async (taskId: string, e?: React.MouseEvent, canEdit: boolean = true) => {
    if (!canEdit) return
    e?.stopPropagation()
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'DONE',
          modifiedById: userId,
          modifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        await fetchTasks()
        await fetchStats()
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess('Task marked as done')
      }
    } catch (error) {
      console.error('Error marking task as done:', error)
    }
  }

  const handleStatusChange = async (taskId: string, newStatus: string, canEdit: boolean = true) => {
    if (!canEdit) return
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
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess('Task status updated successfully')
      }
    } catch (error) {
      console.error('Error updating task status:', error)
    }
  }

  const handlePriorityChange = async (taskId: string, newPriority: string, canEdit: boolean = true) => {
    if (!canEdit) return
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
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess('Task priority updated successfully')
      }
    } catch (error) {
      console.error('Error updating task priority:', error)
    }
  }

  const handleDueDateChange = async (taskId: string, newDueDate: string | null, canEdit: boolean = true) => {
    if (!canEdit) return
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
      if (response.ok) await fetchTasks()
    } catch (error) {
      console.error('Error updating task due date:', error)
    }
  }

  const handleDeleteTask = async (taskId: string, canEdit: boolean = true) => {
    if (!canEdit) return
    if (!confirm('Are you sure you want to delete this task?')) return

    try {
      const response = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' })
      if (response.ok) {
        await fetchTasks()
        await fetchStats()
      } else {
        alert('Failed to delete task')
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      alert('Failed to delete task')
    }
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

  const getStatusStyle = (status: string): React.CSSProperties => {
    switch (status) {
      case 'NOT_STARTED': return { background: '#F3F4F6', color: '#1F2937' }
      case 'IN_PROGRESS': return { background: '#DBEAFE', color: '#1E40AF' }
      case 'WAITING': return { background: '#FEF3C7', color: '#92400E' }
      case 'DONE': return { background: '#DCFCE7', color: '#166534' }
      case 'CANCELLED': return { background: '#F3F4F6', color: '#4B5563' }
      case 'READY_FOR_BILLING': return { background: '#F3E8FF', color: '#6B21A8' }
      case 'INVOICE_CREATED': return { background: '#E0E7FF', color: '#3730A3' }
      case 'INVOICE_SENT': return { background: '#CFFAFE', color: '#155E75' }
      case 'PAYMENT_PENDING': return { background: '#FFEDD5', color: '#9A3412' }
      case 'PAID_CLOSED': return { background: '#DCFCE7', color: '#166534' }
      case 'DISPUTED_ADJUSTMENT_NEEDED': return { background: '#FEE2E2', color: '#991B1B' }
      case 'INTERNAL_REVIEW_HOLD': return { background: '#FEF9C3', color: '#713F12' }
      default: return { background: '#F3F4F6', color: '#1F2937' }
    }
  }

  const getStatusLabel = (status: string) => {
    const statusLabelMap: Record<string, string> = {
      'NOT_STARTED': 'Not Started',
      'IN_PROGRESS': 'In Progress',
      'WAITING': 'Waiting',
      'DONE': 'Done',
      'CANCELLED': 'Cancelled',
      'READY_FOR_BILLING': 'Ready for Billing',
      'INVOICE_CREATED': 'Invoice Created',
      'INVOICE_SENT': 'Invoice Sent',
      'PAYMENT_PENDING': 'Payment Pending',
      'PAID_CLOSED': 'Paid / Closed',
      'DISPUTED_ADJUSTMENT_NEEDED': 'Disputed / Adjustment Needed',
      'INTERNAL_REVIEW_HOLD': 'Internal Review / Hold',
    }
    return statusLabelMap[status] || status.replace(/_/g, ' ')
  }

  // Compliance Operations billing statuses
  const complianceBillingStatuses = [
    'READY_FOR_BILLING',
    'INVOICE_CREATED',
    'INVOICE_SENT',
    'PAYMENT_PENDING',
    'PAID_CLOSED',
    'DISPUTED_ADJUSTMENT_NEEDED',
    'INTERNAL_REVIEW_HOLD'
  ]

  // Base status options
  const baseStatusOptions = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELLED']

  // Get status options for a task - include billing statuses if it's a Compliance Operations task
  const getStatusOptions = (task: any) => {
    if (task?.isInternal && task?.internalTaskType === 'COMPLIANCE_OPERATIONS') {
      return [...baseStatusOptions, ...complianceBillingStatuses]
    }
    return baseStatusOptions
  }

  const getPriorityStyle = (priority: string): React.CSSProperties => {
    switch (priority) {
      case 'HIGH': return { background: '#FFEDD5', color: '#9A3412' }
      case 'CRITICAL': return { background: '#FEE2E2', color: '#991B1B' }
      default: return { background: '#F3F4F6', color: '#1F2937' }
    }
  }

  const getDueDateStyle = (dueDate: string | null | undefined, status: string): React.CSSProperties => {
    if (status === 'DONE' || status === 'CANCELLED') return { color: '#6B7280' }
    if (isOverdue(dueDate)) return { color: '#DC2626' }
    if (isDueWithinDays(dueDate, 3)) return { color: '#CA8A04' }
    return { color: '#111827' }
  }

  const sortOptions: Array<{ field: SortField; direction?: SortDirection; label: string }> = [
    { field: 'dueDate', direction: 'asc', label: 'Due date (soonest first)' },
    { field: 'dueDate', direction: 'desc', label: 'Due date (latest first)' },
    { field: 'priority', direction: 'desc', label: 'Priority (highest first)' },
    { field: 'updatedAt', direction: 'desc', label: 'Recently updated' },
    { field: 'projectName', direction: 'asc', label: 'Project name' },
  ]

  const statusOptions = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELLED']

  const hasActiveFilters = Object.values(filters).some((arr) =>
    Array.isArray(arr) ? arr.length > 0 : Object.keys(arr).length > 0
  )
  const activeFilterCount =
    filters.projects.length +
    filters.status.length +
    filters.priority.length +
    filters.assignees.length +
    filters.categories.length +
    (filters.dateRange.start ? 1 : 0) +
    (filters.dateRange.end ? 1 : 0)

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Standard app-wide header (Dashboard, Clients, Client Support all use it). */}
      <Header
        title="Tasks"
        subtitle="Manage and track work across clients"
        actions={
          <button
            onClick={() => setShowAddTaskModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#035F9E] hover:bg-[#024d80] text-white rounded-md text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Add Task
          </button>
        }
      />
      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        {/* Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              {/* Search */}
              <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
                <Search size={16} color="#9CA3AF" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    width: '100%', paddingLeft: 32, paddingRight: 10, paddingTop: 6, paddingBottom: 6,
                    border: '1px solid #E5E7EB', borderRadius: 6, background: '#FFFFFF',
                    color: '#1F2937', fontSize: 13, outline: 'none', boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Saved Views button */}
              <div style={{ position: 'relative' }} ref={savedViewsRef}>
                <button
                  onClick={() => setShowSavedViews(!showSavedViews)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '6px 12px', border: '1px solid #E5E7EB', borderRadius: 6,
                    background: '#FFFFFF', cursor: 'pointer', fontSize: 13, color: '#6B7280',
                  }}
                >
                  <FileText size={14} color="#6B7280" />
                  Saved
                  {savedViews.length > 0 && (
                    <span style={{ padding: '1px 6px', background: '#F3F4F6', borderRadius: 4, fontSize: 11, color: '#374151' }}>
                      {savedViews.length}
                    </span>
                  )}
                  <ChevronDown size={14} color="#6B7280" />
                </button>
                {showSavedViews && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, marginTop: 4, minWidth: 220,
                    backgroundColor: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                    border: '1px solid #E5E7EB', zIndex: 30,
                  }}>
                    <div style={{ padding: 8 }}>
                      {savedViews.length === 0 ? (
                        <div style={{ padding: '8px 12px', fontSize: 13, color: '#9CA3AF' }}>No saved views yet</div>
                      ) : (
                        savedViews.map((view) => (
                          <button
                            key={view.id}
                            onClick={() => handleApplySavedView(view)}
                            style={{
                              width: '100%', textAlign: 'left', padding: '8px 12px', borderRadius: 4,
                              border: 'none', cursor: 'pointer', fontSize: 13, background: 'none', color: '#374151',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = '#FAFBFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                          >
                            {view.name}
                          </button>
                        ))
                      )}
                      <div style={{ borderTop: '1px solid #E5E7EB', marginTop: 6, paddingTop: 6 }}>
                        {showSaveViewInput ? (
                          <div style={{ display: 'flex', gap: 6, padding: '4px 0' }}>
                            <input
                              type="text" value={saveViewName} autoFocus
                              onChange={(e) => setSaveViewName(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') handleSaveView() }}
                              placeholder="View name…"
                              style={{ flex: 1, padding: '5px 8px', borderRadius: 4, border: '1px solid #E5E7EB', fontSize: 12, outline: 'none' }}
                            />
                            <button onClick={handleSaveView} style={{ padding: '5px 10px', backgroundColor: '#1B3A5C', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Save</button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setShowSaveViewInput(true)}
                            style={{
                              width: '100%', textAlign: 'left', padding: '7px 12px', borderRadius: 4,
                              border: 'none', cursor: 'pointer', fontSize: 13, color: '#035F9E',
                              background: 'none', display: 'flex', alignItems: 'center', gap: 4,
                            }}
                          >
                            <Plus size={14} /> Save current view
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Filter button */}
              <button
                onClick={() => setShowFilterModal(true)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px',
                  border: hasActiveFilters ? '1px solid #035F9E' : '1px solid #E5E7EB',
                  borderRadius: 6,
                  background: hasActiveFilters ? '#EFF6FF' : '#FFFFFF',
                  color: hasActiveFilters ? '#1D4ED8' : '#6B7280',
                  cursor: 'pointer', fontSize: 13,
                }}
              >
                <Filter size={14} color={hasActiveFilters ? '#035F9E' : '#6B7280'} />
                Filter
                {hasActiveFilters && (
                  <span style={{ padding: '1px 6px', background: '#035F9E', color: 'white', borderRadius: 9999, fontSize: 11 }}>
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* Sort dropdown */}
              <div style={{ position: 'relative' }} ref={sortDropdownRef}>
                <button
                  onClick={() => setShowSortDropdown(!showSortDropdown)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '6px 12px', border: '1px solid #E5E7EB', borderRadius: 6,
                    background: '#FFFFFF', cursor: 'pointer', fontSize: 13, color: '#6B7280',
                  }}
                >
                  <ArrowUpDown size={14} color="#6B7280" />
                  Sort
                  <ChevronDown size={14} color="#6B7280" />
                </button>

                {showSortDropdown && (
                  <div style={{
                    position: 'absolute', top: '100%', marginTop: 4, right: 0,
                    background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6,
                    boxShadow: '0 4px 16px rgba(0,0,0,0.1)', zIndex: 10, minWidth: 200,
                  }}>
                    {sortOptions.map((option, idx) => {
                      const isSelected = sortBy.field === option.field && (!option.direction || sortBy.direction === option.direction)
                      return (
                        <button
                          key={`${option.field}-${option.direction || 'default'}-${idx}`}
                          onClick={() => {
                            setSortBy({
                              field: option.field,
                              direction: option.direction || (option.field === 'dueDate' ? 'asc' : 'desc'),
                            })
                            setShowSortDropdown(false)
                          }}
                          style={{
                            width: '100%', textAlign: 'left', padding: '9px 14px', border: 'none',
                            cursor: 'pointer', fontSize: 13,
                            background: isSelected ? '#EFF6FF' : 'none',
                            color: isSelected ? '#1D4ED8' : '#374151',
                          }}
                          onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#FAFBFC' }}
                          onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'none' }}
                        >
                          {option.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
        </div>

        {/* Tabs */}
        <div style={{ borderBottom: '1px solid #E5E7EB', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 24 }}>
            {[
              { id: 'my-tasks', label: 'My Tasks' },
              { id: 'due-today', label: 'Due Today' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'all-open', label: 'All Open' },
              { id: 'completed', label: 'Completed' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                style={{
                  padding: '8px 0',
                  borderTop: 'none', borderLeft: 'none', borderRight: 'none',
                  borderBottom: activeTab === tab.id ? '2px solid #035F9E' : '2px solid transparent',
                  color: activeTab === tab.id ? '#035F9E' : '#6B7280',
                  fontWeight: activeTab === tab.id ? 600 : 400,
                  background: 'none', cursor: 'pointer', fontSize: 13,
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
          {[
            { label: 'Open Tasks', value: stats.openTasks },
            { label: 'Due Today', value: stats.dueToday },
            { label: 'Overdue', value: stats.overdue },
            { label: 'Completed This Week', value: stats.completedThisWeek },
          ].map(card => (
            <div key={card.label} style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, padding: '12px 16px' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 4 }}>{card.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{card.value}</div>
            </div>
          ))}
        </div>

        {/* Content */}
        <div>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 0' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: 40, height: 40, border: '3px solid #E5E7EB', borderTopColor: '#035F9E',
                  borderRadius: 9999, margin: '0 auto 16px', animation: 'spin 0.8s linear infinite',
                }} />
                <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>Loading tasks...</p>
              </div>
            </div>
          ) : viewType === 'list' ? (
            <div style={{ background: '#FFFFFF', borderRadius: 6, border: '1px solid #E5E7EB', height: '70vh', minHeight: 480 }}>
              <TasksSplitPane
                tasks={filteredAndSortedTasks as any}
                loading={loading}
                scope="global"
                userId={userId}
                userName={user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Admin User' : 'Admin User'}
                isClientViewer={user?.role === 'client_viewer'}
                onTaskChanged={async () => { await fetchTasks(); await fetchStats() }}
              />
            </div>
          ) : (
            <TasksBoardView
              tasks={filteredAndSortedTasks}
              onStatusChange={handleStatusChange}
              onTaskClick={(task) => {
                setViewType('list')
                const params = new URLSearchParams(window.location.search)
                params.set('taskId', task.id)
                router.replace(`/tasks?${params.toString()}`, { scroll: false })
              }}
            />
          )}
        </div>
      </div>

      {/* ── Bulk Actions Toolbar ── */}
      {selectedTaskIds.size > 0 && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          backgroundColor: '#1B3A5C', color: 'white',
          padding: '12px 32px', zIndex: 40,
          display: 'flex', alignItems: 'center', gap: 16,
          boxShadow: '0 -4px 20px rgba(0,0,0,0.2)',
        }}>
          <span style={{ fontWeight: 700, fontSize: 14, minWidth: 120, flexShrink: 0 }}>
            {selectedTaskIds.size} task{selectedTaskIds.size !== 1 ? 's' : ''} selected
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, flexWrap: 'wrap' }}>
            {/* Assign To */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => { setShowBulkAssign(!showBulkAssign); setShowBulkDueDate(false); setShowBulkPriority(false) }}
                style={{ padding: '7px 14px', backgroundColor: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
              >
                Assign To
              </button>
              {showBulkAssign && (
                <div style={{ position: 'absolute', bottom: '100%', left: 0, marginBottom: 8, backgroundColor: 'white', borderRadius: 6, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', border: '1px solid #E5E7EB', padding: 8, width: 200, zIndex: 50 }}>
                  <input
                    type="text" autoFocus
                    value={bulkAssignValue} placeholder="Assignee name…"
                    onChange={(e) => setBulkAssignValue(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleBulkAction('assign', bulkAssignValue) }}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: 4, border: '1px solid #E5E7EB', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                  />
                  <button onClick={() => handleBulkAction('assign', bulkAssignValue)} disabled={bulkLoading || !bulkAssignValue.trim()} style={{ marginTop: 6, width: '100%', padding: 7, backgroundColor: '#1B3A5C', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Apply</button>
                </div>
              )}
            </div>

            {/* Set Due Date */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => { setShowBulkDueDate(!showBulkDueDate); setShowBulkAssign(false); setShowBulkPriority(false) }}
                style={{ padding: '7px 14px', backgroundColor: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
              >
                Set Due Date
              </button>
              {showBulkDueDate && (
                <div style={{ position: 'absolute', bottom: '100%', left: 0, marginBottom: 8, backgroundColor: 'white', borderRadius: 6, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', border: '1px solid #E5E7EB', padding: 8, zIndex: 50 }}>
                  <input
                    type="date" autoFocus
                    value={bulkDueDateValue}
                    onChange={(e) => setBulkDueDateValue(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: 4, border: '1px solid #E5E7EB', fontSize: 13, outline: 'none' }}
                  />
                  <button onClick={() => handleBulkAction('due_date', bulkDueDateValue)} disabled={bulkLoading || !bulkDueDateValue} style={{ marginTop: 6, width: '100%', padding: 7, backgroundColor: '#1B3A5C', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Apply</button>
                </div>
              )}
            </div>

            {/* Set Priority */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => { setShowBulkPriority(!showBulkPriority); setShowBulkAssign(false); setShowBulkDueDate(false) }}
                style={{ padding: '7px 14px', backgroundColor: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
              >
                Set Priority
              </button>
              {showBulkPriority && (
                <div style={{ position: 'absolute', bottom: '100%', left: 0, marginBottom: 8, backgroundColor: 'white', borderRadius: 6, boxShadow: '0 4px 20px rgba(0,0,0,0.2)', border: '1px solid #E5E7EB', padding: 8, width: 160, zIndex: 50 }}>
                  {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((p) => (
                    <button
                      key={p} onClick={() => handleBulkAction('priority', p)} disabled={bulkLoading}
                      style={{ width: '100%', textAlign: 'left', padding: '8px 12px', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13, background: bulkPriorityValue === p ? '#EFF6FF' : 'none', fontWeight: bulkPriorityValue === p ? 700 : 400, color: '#374151' }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mark Complete */}
            <button
              onClick={() => handleBulkAction('status', 'DONE')}
              disabled={bulkLoading}
              style={{ padding: '7px 14px', backgroundColor: '#16A34A', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600, opacity: bulkLoading ? 0.6 : 1, display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <CheckCircle size={14} /> Mark Complete
            </button>
          </div>

          {/* Cancel */}
          <button
            onClick={() => { setSelectedTaskIds(new Set()); setShowBulkAssign(false); setShowBulkDueDate(false); setShowBulkPriority(false) }}
            style={{ padding: '7px 14px', backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600, flexShrink: 0 }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Filter Modal */}
      {showFilterModal && (
        <FilterModal
          isOpen={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          filters={filters}
          tasks={tasks}
          onApply={(newFilters) => setFilters(newFilters)}
          onReset={() =>
            setFilters({
              projects: [],
              status: [],
              priority: [],
              assignees: [],
              categories: [],
              dateRange: {},
            })
          }
        />
      )}

      <AddEditTaskModal
        isOpen={showAddTaskModal}
        onClose={() => setShowAddTaskModal(false)}
        onSuccess={() => { setShowAddTaskModal(false); fetchTasks(); fetchStats() }}
        userId={userId}
        userName={user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''}
      />
    </div>
  )
}

// Filter Modal Component
function FilterModal({
  isOpen,
  onClose,
  filters,
  tasks,
  onApply,
  onReset,
}: {
  isOpen: boolean
  onClose: () => void
  filters: FilterState
  tasks: Task[]
  onApply: (filters: FilterState) => void
  onReset: () => void
}) {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters)
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([])

  useEffect(() => {
    setLocalFilters(filters)
    fetchUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters])

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        const uniqueAssignees = Array.from(new Set(tasks.filter((t) => t.assigneeId).map((t) => t.assigneeId))).map((id) => {
          const task = tasks.find((t) => t.assigneeId === id)
          const user = data.find((u: any) => u.id === id)
          return {
            id: id!,
            name:
              task?.assigneeName ||
              (user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : user?.username || user?.email || 'Unknown'),
          }
        })
        setUsers(uniqueAssignees)
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }

  if (!isOpen) return null

  const uniqueProjects = Array.from(new Set(tasks.filter((t) => t.project).map((t) => t.project!.id))).map((id) => {
    const task = tasks.find((t) => t.project && t.project.id === id)
    return { id, name: task?.project?.name || '' }
  })

  const statusOptions = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELLED']
  const priorityOptions = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
  const categoryOptions = ['LICENSING', 'AUDIT', 'POLICIES', 'EXAM', 'INTERNAL_OPS', 'COMPLIANCE', 'TRAINING', 'MARKETING', 'HR', 'OTHER']

  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }
  const checkLabelStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0', fontSize: 13, color: '#374151', cursor: 'pointer' }
  const scrollBoxStyle: React.CSSProperties = { maxHeight: 160, overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: 4, padding: 8 }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 6, maxWidth: 480, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1B3A5C' }}>Filters</h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
              <X size={20} color="#6B7280" />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Project */}
            <div>
              <label style={labelStyle}>Project</label>
              <div style={scrollBoxStyle}>
                {uniqueProjects.map((project) => (
                  <label key={project.id} style={checkLabelStyle}>
                    <input
                      type="checkbox"
                      checked={localFilters.projects.includes(project.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setLocalFilters({ ...localFilters, projects: [...localFilters.projects, project.id] })
                        } else {
                          setLocalFilters({ ...localFilters, projects: localFilters.projects.filter((id) => id !== project.id) })
                        }
                      }}
                    />
                    {project.name}
                  </label>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label style={labelStyle}>Status</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {statusOptions.map((status) => (
                  <label key={status} style={checkLabelStyle}>
                    <input
                      type="checkbox"
                      checked={localFilters.status.includes(status)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setLocalFilters({ ...localFilters, status: [...localFilters.status, status] })
                        } else {
                          setLocalFilters({ ...localFilters, status: localFilters.status.filter((s) => s !== status) })
                        }
                      }}
                    />
                    {status.replace(/_/g, ' ')}
                  </label>
                ))}
              </div>
            </div>

            {/* Priority */}
            <div>
              <label style={labelStyle}>Priority</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {priorityOptions.map((priority) => (
                  <label key={priority} style={checkLabelStyle}>
                    <input
                      type="checkbox"
                      checked={localFilters.priority.includes(priority)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setLocalFilters({ ...localFilters, priority: [...localFilters.priority, priority] })
                        } else {
                          setLocalFilters({ ...localFilters, priority: localFilters.priority.filter((p) => p !== priority) })
                        }
                      }}
                    />
                    {priority}
                  </label>
                ))}
              </div>
            </div>

            {/* Assignee */}
            <div>
              <label style={labelStyle}>Assignee</label>
              <div style={scrollBoxStyle}>
                {users.length === 0 ? (
                  <div style={{ fontSize: 13, color: '#9CA3AF', textAlign: 'center', padding: '8px 0' }}>No assignees found</div>
                ) : (
                  users.map((assignee) => (
                    <label key={assignee.id} style={checkLabelStyle}>
                      <input
                        type="checkbox"
                        checked={localFilters.assignees.includes(assignee.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setLocalFilters({ ...localFilters, assignees: [...localFilters.assignees, assignee.id] })
                          } else {
                            setLocalFilters({ ...localFilters, assignees: localFilters.assignees.filter((id) => id !== assignee.id) })
                          }
                        }}
                      />
                      {assignee.name}
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Category */}
            <div>
              <label style={labelStyle}>Category</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {categoryOptions.map((category) => (
                  <label key={category} style={checkLabelStyle}>
                    <input
                      type="checkbox"
                      checked={localFilters.categories.includes(category)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setLocalFilters({ ...localFilters, categories: [...localFilters.categories, category] })
                        } else {
                          setLocalFilters({ ...localFilters, categories: localFilters.categories.filter((c) => c !== category) })
                        }
                      }}
                    />
                    {category.replace(/_/g, ' ')}
                  </label>
                ))}
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label style={labelStyle}>Date Range</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: '#6B7280', marginBottom: 4 }}>Start</label>
                  <input
                    type="date"
                    value={localFilters.dateRange.start || ''}
                    onChange={(e) => setLocalFilters({ ...localFilters, dateRange: { ...localFilters.dateRange, start: e.target.value } })}
                    style={{ width: '100%', padding: '7px 10px', border: '1px solid #E5E7EB', borderRadius: 4, background: '#FFFFFF', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: '#6B7280', marginBottom: 4 }}>End</label>
                  <input
                    type="date"
                    value={localFilters.dateRange.end || ''}
                    onChange={(e) => setLocalFilters({ ...localFilters, dateRange: { ...localFilters.dateRange, end: e.target.value } })}
                    style={{ width: '100%', padding: '7px 10px', border: '1px solid #E5E7EB', borderRadius: 4, background: '#FFFFFF', fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button
              onClick={onReset}
              style={{ padding: '8px 16px', border: '1px solid #E5E7EB', borderRadius: 4, background: '#FFFFFF', color: '#374151', cursor: 'pointer', fontSize: 14 }}
            >
              Reset
            </button>
            <button
              onClick={() => { onApply(localFilters); onClose() }}
              style={{ padding: '8px 16px', background: '#035F9E', color: '#FFFFFF', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
