'use client'

import { useState, useEffect, Fragment } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/Header'
import MentionInput, { MentionUser } from '@/components/mentions/MentionInput'
import {
  ArrowLeft, MoreVertical, Edit, Archive, Trash2, Copy, 
  CheckCircle, Clock, AlertCircle, TrendingUp, Calendar,
  Users, FileText, Plus, X, MessageSquare, Filter,
  Upload, Download, User, Calendar as CalendarIcon
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { 
  formatDate, 
  formatDateTime, 
  formatRelativeTime, 
  daysUntilDue, 
  isOverdue, 
  getInitials,
  getWaitingOnSummary,
  getTaskAssignments,
  buildTaskHierarchy,
  organizeTasksByWorkflow,
  type ProjectTask as ProjectTaskType,
  type TaskTree,
} from '@/lib/project-utils'
import Link from 'next/link'
import AddProjectModal from '../components/AddProjectModal'
import UserPicker from '../components/UserPicker'
import TaskBoardView from './components/TaskBoardView'
import TaskTreeView from './components/TaskTreeView'
import VelocityMetrics from './components/VelocityMetrics'
import MilestonesPanel from './components/MilestonesPanel'
import GanttView, { type GanttTask, type GanttMilestone } from './components/GanttView'
import CalendarView, { type CalendarTask, type CalendarMilestone } from './components/CalendarView'

interface Project {
  id: string
  name: string
  slug: string
  projectDetails?: string | null
  projectNotes?: string | null
  clientId?: string | null
  clientName?: string | null
  projectType: string
  isInternal: boolean
  projectOwnerId?: string | null
  projectOwnerName?: string | null
  memberIds: string[]
  memberNames: string[]
  status: string
  priority: string
  healthStatus: string
  startDate?: string | null
  dueDate?: string | null
  completedAt?: string | null
  progressPercent: number
  lastProgressUpdateAt?: string | null
  riskLevel?: string | null
  riskSummary?: string | null
  createdById?: string | null
  createdByName?: string | null
  lastModifiedById?: string | null
  lastModifiedByName?: string | null
  linkedServiceOrderIds: string[]
  serviceOrderId?: string | null
  serviceOrderType?: string | null
  serviceOrderName?: string | null
  tags: string[]
  archived: boolean
  updatedAt?: string
  createdAt?: string
  tasks: ProjectTask[]
  activities: ProjectActivity[]
  documents: ProjectDocument[]
  canEdit?: boolean
}

interface ProjectTask {
  id: string
  name: string
  type: string
  status: string
  isBlocked: boolean
  details?: string | null
  dueDate?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  parentTaskId?: string | null
  order?: number
  phase?: string | null
  waitingOn?: string
  waitingSince?: string | null
  requiresReview?: boolean
  reviewerId?: string | null
  reviewerName?: string | null
  priority?: string
}

interface ProjectActivity {
  id: string
  type: string
  summary: string
  details?: string | null
  actorName?: string | null
  createdAt: string
}

interface ProjectDocument {
  id: string
  fileName: string
  fileUrl: string
  fileType?: string | null
  fileSizeBytes?: number | null
  uploadedBy?: string | null
  createdAt: string
  signedUrl?: string
}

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

const HEALTH_STATUSES = [
  'ON_TRACK',
  'AT_RISK',
  'OFF_TRACK',
  'UNKNOWN',
]

const PRIORITIES = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
]

const RISK_LEVELS = [
  'LOW',
  'MEDIUM',
  'HIGH',
]

// MetricCard Component
function MetricCard({ 
  label, 
  value, 
  subValue, 
  color = 'gray' 
}: { 
  label: string
  value: string
  subValue?: string
  color?: 'blue' | 'red' | 'yellow' | 'green' | 'gray'
}) {
  const colorClasses = {
    blue: 'text-blue-600 dark:text-blue-400',
    red: 'text-red-600 dark:text-red-400',
    yellow: 'text-yellow-600 dark:text-yellow-400',
    green: 'text-green-600 dark:text-green-400',
    gray: 'text-gray-600 dark:text-gray-400',
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colorClasses[color]}`}>{value}</p>
      {subValue && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{subValue}</p>
      )}
    </div>
  )
}

export default function ProjectDetailClient() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string
  const { user } = useAuth()
  
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAddTaskModal, setShowAddTaskModal] = useState(false)
  const [showAddDecisionModal, setShowAddDecisionModal] = useState(false)
  const [showAddCommentModal, setShowAddCommentModal] = useState(false)
  const [activityFilter, setActivityFilter] = useState<string>('all')
  const [editingField, setEditingField] = useState<string | null>(null)
  const userId = user?.id || '1'
  const userName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User'
  const userRole = user?.role || ''
  
  const [taskView, setTaskView] = useState<'table' | 'board' | 'tree' | 'timeline' | 'calendar'>('table')
  
  // Check if current user can edit/delete this project
  // Uses canEdit field from API response (calculated based on creator role vs current user role)
  const canEditProject = (): boolean => {
    if (!project) return false
    // Use canEdit field from API if available, otherwise default to false for safety
    return project.canEdit ?? false
  }
  
  // Define fetchProject before useEffect
  const fetchProject = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/projects/${projectId}`)
      if (response.ok) {
        const data = await response.json()
        // CRITICAL: Remove 'new' field from fetched project data
        if (data && typeof data === 'object') {
          if ('new' in data) {
            delete data.new
            console.warn('[ProjectDetailClient] Removed "new" field from fetched project data')
          }
        }
        setProject(data)
      }
    } catch (error) {
      console.error('Error fetching project:', error)
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    if (projectId) {
      fetchProject()
      // Load saved view preference
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(`project-${projectId}-task-view`)
        if (saved === 'board' || saved === 'table' || saved === 'tree' || saved === 'timeline' || saved === 'calendar') {
          setTaskView(saved as 'table' | 'board' | 'tree' | 'timeline' | 'calendar')
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])
  
  useEffect(() => {
    if (typeof window !== 'undefined' && projectId) {
      localStorage.setItem(`project-${projectId}-task-view`, taskView)
    }
  }, [taskView, projectId])
  
  const handleAddSubtask = (parentTaskId: string) => {
    // Set the parent task in the modal and open it
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('add-task-parent-id', parentTaskId)
    }
    setShowAddTaskModal(true)
  }
  
  const handleUpdate = async (updates: any) => {
    if (!project) return
    setSaving(true)
    try {
      // CRITICAL: Filter out 'new' field and any invalid fields before updating
      const cleanUpdates: Record<string, any> = {}
      const validFields = [
        'name', 'slug', 'projectDetails', 'projectNotes', 'clientId', 'clientName',
        'projectType', 'isInternal', 'projectOwnerId', 'projectOwnerName',
        'memberIds', 'memberNames', 'status', 'priority', 'healthStatus',
        'startDate', 'dueDate', 'completedAt', 'lastProgressUpdateAt',
        'riskLevel', 'riskSummary', 'linkedServiceOrderIds', 'tags', 'archived',
        'serviceOrderId', 'serviceOrderType', 'serviceOrderName',
        'lastModifiedById', 'lastModifiedByName', 'createdById', 'createdByName',
      ]
      
      // Only include valid fields from updates
      for (const key of validFields) {
        if (key in updates && updates[key] !== undefined) {
          cleanUpdates[key] = updates[key]
        }
      }
      
      // GUARANTEE no 'new' field
      if ('new' in cleanUpdates) {
        delete cleanUpdates.new
        console.error('[ProjectDetailClient] CRITICAL: "new" field found in cleanUpdates!')
      }
      
      console.log('[ProjectDetailClient] handleUpdate - cleanUpdates keys:', Object.keys(cleanUpdates))
      
      // Optimistically update local state for immediate UI feedback (but filter out 'new' here too)
      const cleanLocalUpdates: Record<string, any> = {}
      for (const key of validFields) {
        if (key in updates && updates[key] !== undefined) {
          cleanLocalUpdates[key] = updates[key]
        }
      }
      if ('new' in cleanLocalUpdates) delete cleanLocalUpdates.new
      
      // CRITICAL: When spreading prev, also filter out 'new' from the previous state
      setProject((prev) => {
        if (!prev) return null
        const cleanPrev: Record<string, any> = {}
        const prevAsRecord = prev as Record<string, any>
        for (const key of validFields) {
          if (key in prevAsRecord && prevAsRecord[key] !== undefined) {
            cleanPrev[key] = prevAsRecord[key]
          }
        }
        // Remove 'new' from prev if it exists
        if ('new' in cleanPrev) delete cleanPrev.new
        return { ...cleanPrev, ...cleanLocalUpdates } as any
      })
      
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cleanUpdates,
          lastModifiedById: userId,
          lastModifiedByName: userName,
        }),
      })
      if (response.ok) {
        const updated = await response.json()
        // CRITICAL: Remove 'new' field from updated project data
        if (updated && typeof updated === 'object') {
          if ('new' in updated) {
            delete updated.new
            console.warn('[ProjectDetailClient] Removed "new" field from updated project data')
          }
        }
        setProject(updated)
        // Also refetch to ensure we have the latest data
        await fetchProject()
        // Show success notification
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess('Project saved successfully')
      } else {
        // Revert optimistic update on error
        await fetchProject()
        const errorData = await response.json()
        console.error('Error updating project:', errorData)
        const errorMessage = errorData.error || 'Unknown error'
        // Show error toast instead of alert for better UX
        const { toastError } = await import('@/components/ui/Toast')
        toastError(`Failed to update: ${errorMessage}`)
      }
    } catch (error: any) {
      // Revert optimistic update on error
      await fetchProject()
      console.error('Error updating project:', error)
      const errorMessage = error?.message || 'Failed to update project. Please try again.'
      // Show error toast instead of alert for better UX
      const { toastError } = await import('@/components/ui/Toast')
      toastError(errorMessage)
    } finally {
      setSaving(false)
    }
  }
  
  const handleArchive = async () => {
    if (!confirm('Are you sure you want to archive this project?')) return
    await handleUpdate({ archived: true })
    router.push('/projects')
  }
  
  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this project? This action cannot be undone.')) return
    try {
      const response = await fetch(`/api/projects/${projectId}?hardDelete=true`, {
        method: 'DELETE',
      })
      if (response.ok) {
        router.push('/projects')
      }
    } catch (error) {
      console.error('Error deleting project:', error)
    }
  }
  
  const handleMarkCompleted = async () => {
    await handleUpdate({
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      progressPercent: 100,
      healthStatus: 'ON_TRACK',
    })
  }
  
  const getHealthColor = (health: string) => {
    switch (health) {
      case 'ON_TRACK': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'AT_RISK': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'OFF_TRACK': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'COMPLETED': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'BLOCKED': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'ON_HOLD': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'CANCELLED': return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'HIGH': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }
  
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading project...</p>
        </div>
      </div>
    )
  }
  
  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-red-600">Project not found</p>
      </div>
    )
  }
  
  const daysUntil = daysUntilDue(project.dueDate)
  const overdue = isOverdue(project.dueDate, project.completedAt)
  
  // Calculate task counts (including nested tasks)
  const allTasks = project.tasks || []
  const openTasks = allTasks.filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED')
  const overdueTasks = openTasks.filter(t => {
    if (!t.dueDate) return false
    return isOverdue(t.dueDate)
  })
  const blockedTasks = allTasks.filter(t => t.isBlocked || (t.waitingOn && t.waitingOn !== 'NONE'))
  
  // Get accountability summaries
  const waitingOnSummary = getWaitingOnSummary(allTasks as ProjectTaskType[])
  const taskAssignments = getTaskAssignments(allTasks as ProjectTaskType[])
  
  // Filter activities
  const filteredActivities = activityFilter === 'all'
    ? project.activities
    : project.activities.filter(a => a.type === activityFilter)
  
  // Get decisions
  const decisions = project.activities?.filter(a => a.type === 'DECISION') || []
  
  // Build task hierarchy
  const taskHierarchy = buildTaskHierarchy(allTasks as ProjectTaskType[])
  const milestoneTasks = allTasks.filter(t => t.type === 'MILESTONE') as ProjectTaskType[]
  const workflowGroups = organizeTasksByWorkflow(allTasks as ProjectTaskType[], milestoneTasks)
  
  // Milestones and tasks (for backward compatibility)
  const milestones = allTasks.filter(t => t.type === 'MILESTONE')
  const tasks = allTasks.filter(t => t.type === 'TASK')
  
  // Helper to count subtasks
  function getSubtaskCounts(taskId: string) {
    const subtasks = allTasks.filter(t => t.parentTaskId === taskId)
    const completed = subtasks.filter(t => t.status === 'DONE').length
    return { total: subtasks.length, completed }
  }
  
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 h-20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link 
            href="/projects"
            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
              {canEditProject() ? (
                <>
                  <button
                    onClick={() => { setShowEditModal(true); setShowMenu(false) }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit Project
                  </button>
                  <button
                    onClick={() => { setShowMenu(false) }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Duplicate Project
                  </button>
                  <button
                    onClick={() => { handleArchive(); setShowMenu(false) }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Archive className="w-4 h-4" />
                    Archive
                  </button>
                  <button
                    onClick={() => { handleDelete(); setShowMenu(false) }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </>
              ) : (
                <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 italic">
                  View only
                </div>
              )}
            </div>
          )}
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        {/* Enhanced Summary Strip */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 border-b-2 border-blue-200 dark:border-gray-700 px-8 py-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-3">
                {/* Owner with avatar */}
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-medium">
                    {getInitials(project.projectOwnerName || 'Unassigned')}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Owner</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {project.projectOwnerName || 'Unassigned'}
                    </p>
                  </div>
                </div>
                
                {/* Health status with trend */}
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-gray-400" />
                  <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getHealthColor(project.healthStatus)}`}>
                    {project.healthStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                
                {/* Status and Priority */}
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(project.status)}`}>
                  {project.status.replace(/_/g, ' ')}
                </span>
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${getPriorityColor(project.priority)}`}>
                  {project.priority}
                </span>
              </div>
            </div>
            
            {/* Quick actions */}
            {canEditProject() && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (canEditProject()) {
                      setShowEditModal(true)
                    }
                  }}
                  disabled={!canEditProject()}
                  className={`px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Update Status
                </button>
              </div>
            )}
          </div>
          
          {/* Key metrics bar */}
          <div className="grid grid-cols-4 gap-4 mt-4">
            <MetricCard 
              label="Progress" 
              value={`${project.progressPercent}%`}
              color="blue"
            />
            <MetricCard 
              label="Open Tasks" 
              value={openTasks.length.toString()}
              subValue={overdueTasks.length > 0 ? `${overdueTasks.length} overdue` : undefined}
              color={overdueTasks.length > 0 ? "red" : "gray"}
            />
            <MetricCard 
              label="Days Remaining" 
              value={daysUntil !== null ? `${daysUntil}` : "—"}
              color={overdue ? "red" : daysUntil !== null && daysUntil <= 7 ? "yellow" : "green"}
            />
            <MetricCard 
              label="Blockers" 
              value={blockedTasks.length.toString()}
              color={blockedTasks.length > 0 ? "red" : "green"}
            />
          </div>
        </div>
        
        {/* Main Content */}
        <div className="px-8 py-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - 2/3 width */}
            <div className="lg:col-span-2 space-y-6">
              {/* Linked Orders Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Linked Orders</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Broker Shop
                    </label>
                    <input
                      type="text"
                      value={project.clientName || ''}
                      onChange={(e) => {
                        // Update local state immediately for responsive UI
                        if (canEditProject()) {
                          setProject((prev) => prev ? { ...prev, clientName: e.target.value } : null)
                        }
                      }}
                      onBlur={(e) => {
                        // Save to server when user leaves the field
                        if (canEditProject()) {
                          handleUpdate({ clientName: e.target.value })
                        }
                      }}
                      disabled={!canEditProject()}
                      readOnly={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      placeholder="Client name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {project.isInternal ? 'Project Type' : 'Service Order'}
                    </label>
                    {project.isInternal ? (
                      <select
                        value={project.projectType}
                        onChange={(e) => handleUpdate({ projectType: e.target.value })}
                        disabled={!canEditProject()}
                        className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {PROJECT_TYPES.map(type => (
                          <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                    ) : (
                      <div>
                        {project.serviceOrderName ? (
                          <div className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white">
                            <span className="font-medium">{project.serviceOrderName}</span>
                            {project.serviceOrderType && (
                              <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                                ({project.serviceOrderType === 'COMPANY_LICENSE' ? 'Company License' : 'MLO License'})
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 dark:text-gray-400 italic">No service order linked</p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={project.isInternal}
                      onChange={(e) => handleUpdate({ isInternal: e.target.checked })}
                      disabled={!canEditProject()}
                      className={`w-4 h-4 text-blue-600 border-gray-300 rounded ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                    <label className="text-sm text-gray-700 dark:text-gray-300">Internal Project</label>
                  </div>
                  {project.serviceOrderId && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Service Order ID
                      </label>
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-mono">{project.serviceOrderId}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Project Overview Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Project Overview</h2>
                <textarea
                  value={project.projectDetails || ''}
                  onChange={(e) => {
                    // Update local state immediately for responsive UI
                    if (canEditProject()) {
                      setProject((prev) => prev ? { ...prev, projectDetails: e.target.value } : null)
                    }
                  }}
                  onBlur={(e) => {
                    // Save to server when user leaves the field
                    if (canEditProject()) {
                      handleUpdate({ projectDetails: e.target.value })
                    }
                  }}
                  disabled={!canEditProject()}
                  readOnly={!canEditProject()}
                  rows={12}
                  className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                  placeholder="Enter project details, playbook steps, etc. Supports markdown-style formatting in future versions."
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Supports markdown-style formatting in future versions.
                </p>
              </div>
              
              {/* Risk & Decisions Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Risk & Decisions</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Risk Level
                    </label>
                    <select
                      value={project.riskLevel || 'MEDIUM'}
                      onChange={(e) => handleUpdate({ riskLevel: e.target.value })}
                      disabled={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {RISK_LEVELS.map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Risk Summary
                    </label>
                    <textarea
                      value={project.riskSummary || ''}
                      onChange={(e) => {
                        // Update local state immediately for responsive UI
                        setProject((prev) => prev ? { ...prev, riskSummary: e.target.value } : null)
                      }}
                      onBlur={(e) => {
                        // Save to server when user leaves the field
                        if (canEditProject()) {
                          handleUpdate({ riskSummary: e.target.value })
                        }
                      }}
                      disabled={!canEditProject()}
                      rows={3}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      placeholder="Brief risk summary..."
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">Important Decisions</h3>
                      <button
                        onClick={() => {
                          if (canEditProject()) {
                            setShowAddDecisionModal(true)
                          }
                        }}
                        disabled={!canEditProject()}
                        className={`text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        Add decision
                      </button>
                    </div>
                    {decisions.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No decisions recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {decisions.map((decision) => (
                          <div key={decision.id} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{decision.summary}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  {decision.actorName} · {formatRelativeTime(decision.createdAt)}
                                </p>
                                {decision.details && (
                                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{decision.details}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Task List Card - Made more prominent */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-2 border-blue-200 dark:border-blue-800 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Tasks & Workflow</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {openTasks.length} open · {overdueTasks.length} overdue · {allTasks.length} total
                      {workflowGroups.length > 0 && (
                        <span className="ml-2">· {workflowGroups.length} workflow {workflowGroups.length === 1 ? 'phase' : 'phases'}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* View Toggle */}
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                      <button
                        onClick={() => {
                          if (canEditProject()) {
                            setTaskView('table')
                          }
                        }}
                        disabled={!canEditProject()}
                        className={`px-3 py-1.5 text-sm rounded ${
                          taskView === 'table'
                            ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        } ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        Table
                      </button>
                      <button
                        onClick={() => {
                          if (canEditProject()) {
                            setTaskView('board')
                          }
                        }}
                        disabled={!canEditProject()}
                        className={`px-3 py-1.5 text-sm rounded ${
                          taskView === 'board'
                            ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        } ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        Board
                      </button>
                      <button
                        onClick={() => {
                          if (canEditProject()) {
                            setTaskView('tree')
                          }
                        }}
                        disabled={!canEditProject()}
                        className={`px-3 py-1.5 text-sm rounded ${
                          taskView === 'tree'
                            ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        } ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        Tree
                      </button>
                      <button
                        onClick={() => setTaskView('timeline')}
                        className={`px-3 py-1.5 text-sm rounded ${
                          taskView === 'timeline'
                            ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        Timeline
                      </button>
                      <button
                        onClick={() => setTaskView('calendar')}
                        className={`px-3 py-1.5 text-sm rounded ${
                          taskView === 'calendar'
                            ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        Calendar
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        if (canEditProject()) {
                          setShowAddTaskModal(true)
                        }
                      }}
                      disabled={!canEditProject()}
                      className={`px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm flex items-center gap-2 ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <Plus className="w-4 h-4" />
                      Add task
                    </button>
                  </div>
                </div>
                
                {/* Tasks organized by workflow */}
                {taskView === 'board' ? (
                  <TaskBoardView 
                    tasks={allTasks as ProjectTaskType[]}
                    projectId={projectId}
                    onTaskUpdate={fetchProject}
                    canEdit={canEditProject()}
                  />
                ) : taskView === 'tree' ? (
                  <TaskTreeView
                    tasks={allTasks as ProjectTaskType[]}
                    projectId={projectId}
                    onTaskUpdate={fetchProject}
                    onAddSubtask={handleAddSubtask}
                    canEdit={canEditProject()}
                  />
                ) : taskView === 'timeline' ? (
                  <GanttView
                    tasks={allTasks.map((t): GanttTask => ({
                      id: t.id,
                      name: t.name,
                      status: t.status,
                      priority: t.priority ?? 'medium',
                      dueDate: t.dueDate ?? undefined,
                      startDate: undefined,
                      assigneeName: t.assigneeName ?? undefined,
                      parentTaskId: t.parentTaskId ?? undefined,
                      waitingOn: t.waitingOn ?? undefined,
                    }))}
                    milestones={milestones.map((m): GanttMilestone => ({
                      id: m.id,
                      title: m.name,
                      targetDate: m.dueDate ?? new Date().toISOString(),
                      achievedAt: m.status === 'DONE' ? (m.dueDate ?? null) : null,
                    }))}
                    onTaskClick={(taskId) => router.push(`/projects/${projectId}/tasks/${taskId}`)}
                  />
                ) : taskView === 'calendar' ? (
                  <CalendarView
                    tasks={allTasks.map((t): CalendarTask => ({
                      id: t.id,
                      name: t.name,
                      priority: t.priority ?? 'medium',
                      status: t.status,
                      dueDate: t.dueDate ?? undefined,
                    }))}
                    milestones={milestones.map((m): CalendarMilestone => ({
                      id: m.id,
                      title: m.name,
                      targetDate: m.dueDate ?? new Date().toISOString(),
                      achievedAt: m.status === 'DONE' ? (m.dueDate ?? null) : null,
                    }))}
                    onTaskClick={(taskId) => router.push(`/projects/${projectId}/tasks/${taskId}`)}
                  />
                ) : workflowGroups.length > 0 ? (
                  <div className="space-y-6">
                    {workflowGroups.map((group, groupIdx) => {
                      const phaseName = group.phase || group.name
                      return (
                      <div key={groupIdx} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                              {group.name}
                            </h3>
                            <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded">
                              {group.completedCount}/{group.taskCount} completed
                            </span>
                            {group.taskCount > 0 && (
                              <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-blue-500 h-2 rounded-full transition-all"
                                  style={{ width: `${Math.round((group.completedCount / group.taskCount) * 100)}%` }}
                                ></div>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              if (canEditProject()) {
                                if (typeof window !== 'undefined') {
                                  sessionStorage.setItem('add-task-phase', phaseName)
                                }
                                setShowAddTaskModal(true)
                              }
                            }}
                            disabled={!canEditProject()}
                            className={`px-2 py-1 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded flex items-center gap-1 ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                            title={`Add task to ${group.name}`}
                          >
                            <Plus className="w-3 h-3" />
                            Add to {group.name}
                          </button>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                              <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Name</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Status</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Assignee</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Due Date</th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                              {group.tasks.map((task) => {
                                const subtaskCounts = getSubtaskCounts(task.id)
                                return (
                                  <Fragment key={task.id}>
                                    <TaskRow 
                                      task={task} 
                                      projectId={projectId} 
                                      onUpdate={fetchProject}
                                      indentLevel={0}
                                      hasSubtasks={subtaskCounts.total > 0}
                                      subtaskCount={subtaskCounts.total}
                                      completedSubtaskCount={subtaskCounts.completed}
                                      canEdit={canEditProject()}
                                    />
                                    {task.subtasks && task.subtasks.map((subtask) => {
                                      const subSubtaskCounts = getSubtaskCounts(subtask.id)
                                      return (
                                        <TaskRow
                                          key={subtask.id}
                                          task={subtask}
                                          projectId={projectId}
                                          onUpdate={fetchProject}
                                          indentLevel={1}
                                          hasSubtasks={subSubtaskCounts.total > 0}
                                          subtaskCount={subSubtaskCounts.total}
                                          completedSubtaskCount={subSubtaskCounts.completed}
                                          canEdit={canEditProject()}
                                        />
                                      )
                                    })}
                                  </Fragment>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">No tasks yet.</p>
                    <button
                      onClick={() => {
                        if (canEditProject()) {
                          setShowAddTaskModal(true)
                        }
                      }}
                      disabled={!canEditProject()}
                      className={`px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Create First Task
                    </button>
                  </div>
                )}
              </div>
              
              {/* Documents Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Project Documents</h2>
                  <label className={`px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm flex items-center gap-2 ${canEditProject() ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}>
                    <Upload className="w-4 h-4" />
                    Upload
                    <input
                      type="file"
                      className="hidden"
                      disabled={!canEditProject()}
                      onChange={async (e) => {
                        if (!canEditProject()) return
                        const file = e.target.files?.[0]
                        if (!file) return
                        
                        const formData = new FormData()
                        formData.append('file', file)
                        formData.append('uploadedById', userId)
                        formData.append('uploadedBy', userName)
                        
                        try {
                          const response = await fetch(`/api/projects/${projectId}/documents`, {
                            method: 'POST',
                            body: formData,
                          })
                          
                          if (response.ok) {
                            await fetchProject()
                          } else {
                            alert('Failed to upload document')
                          }
                        } catch (error) {
                          console.error('Error uploading document:', error)
                          alert('Failed to upload document')
                        }
                      }}
                    />
                  </label>
                </div>
                {project.documents.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No documents uploaded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {project.documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{doc.fileName}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {doc.uploadedBy} · {formatRelativeTime(doc.createdAt)}
                            </p>
                          </div>
                        </div>
                        {doc.signedUrl && (
                          <a
                            href={doc.signedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            {/* Right Sidebar - 1/3 width */}
            <div className="space-y-6">
              {/* Ownership & Accountability Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Ownership & Accountability
                </h2>
                
                {/* Project Owner */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Project Owner
                  </label>
                  <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium flex-shrink-0">
                      {getInitials(project.projectOwnerName || '')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white truncate">
                        {project.projectOwnerName || 'Unassigned'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {project.projectOwnerId ? 'Click to change' : 'Assign owner'}
                      </p>
                    </div>
                    <UserPicker
                      value={project.projectOwnerId || undefined}
                      onChange={(userId, userName) => {
                        if (canEditProject()) {
                          handleUpdate({
                            projectOwnerId: userId || null,
                            projectOwnerName: userName || null,
                          })
                        }
                      }}
                      placeholder="Change owner..."
                      disabled={!canEditProject()}
                    />
                  </div>
                </div>
                
                {/* Task Assignments Breakdown */}
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Task Assignments
                  </h3>
                  {taskAssignments.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No task assignments yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {taskAssignments.map((assignment) => (
                        <div 
                          key={assignment.assigneeName} 
                          className="flex items-center justify-between p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded"
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-xs font-medium text-gray-700 dark:text-gray-300">
                              {getInitials(assignment.assigneeName)}
                            </div>
                            <span className="text-sm text-gray-900 dark:text-white">{assignment.assigneeName}</span>
                          </div>
                          <div className="flex gap-2">
                            <span className="text-xs text-gray-500">{assignment.totalTasks} tasks</span>
                            {assignment.overdueTasks > 0 && (
                              <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                                {assignment.overdueTasks} overdue
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Members */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Team Members
                  </label>
                  <UserPicker
                    allowMultiple={true}
                    multipleValues={project.memberIds}
                    multipleNames={project.memberNames}
                    onMultipleChange={(userIds, userNames) => {
                      if (canEditProject()) {
                        handleUpdate({
                          memberIds: userIds,
                          memberNames: userNames,
                        })
                      }
                    }}
                    placeholder="Add team members..."
                    disabled={!canEditProject()}
                  />
                </div>
                
                {/* Waiting On External Parties */}
                {waitingOnSummary.length > 0 && (
                  <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-2">
                      Waiting On
                    </h3>
                    <div className="space-y-1">
                      {waitingOnSummary.map((item, idx) => (
                        <div key={idx} className="text-sm text-yellow-700 dark:text-yellow-400">
                          <span className="font-medium">{item.type}:</span> {item.count} tasks
                          {item.oldestWaiting > 0 && (
                            <span className="ml-2">
                              · {item.oldestWaiting} {item.oldestWaiting === 1 ? 'day' : 'days'} waiting
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {/* Status, Health & Priority Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Status, Health & Priority</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Status
                    </label>
                    <select
                      value={project.status}
                      onChange={(e) => handleUpdate({ status: e.target.value })}
                      disabled={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {PROJECT_STATUSES.map(status => {
                        const label = status.replace(/_/g, ' ').toLowerCase()
                          .split(' ')
                          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                          .join(' ')
                        return <option key={status} value={status}>{label}</option>
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Health Status
                    </label>
                    <select
                      value={project.healthStatus}
                      onChange={(e) => handleUpdate({ healthStatus: e.target.value })}
                      disabled={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {HEALTH_STATUSES.map(health => {
                        const label = health.replace(/_/g, ' ').toLowerCase()
                          .split(' ')
                          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                          .join(' ')
                        return <option key={health} value={health}>{label}</option>
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Priority
                    </label>
                    <select
                      value={project.priority}
                      onChange={(e) => handleUpdate({ priority: e.target.value })}
                      disabled={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {PRIORITIES.map(priority => {
                        const label = priority.replace(/_/g, ' ').toLowerCase()
                          .split(' ')
                          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                          .join(' ')
                        return <option key={priority} value={priority}>{label}</option>
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Progress: {project.progressPercent}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={project.progressPercent}
                      disabled={true}
                      readOnly={true}
                      className="w-full opacity-50 cursor-not-allowed"
                      title="Progress is automatically calculated from task completion"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Automatically calculated from tasks
                      {project.lastProgressUpdateAt && (
                        <span> · Last updated: {formatRelativeTime(project.lastProgressUpdateAt)}</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Dates Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Dates</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={project.startDate 
                        ? (typeof project.startDate === 'string' 
                          ? project.startDate.split('T')[0] 
                          : new Date(project.startDate).toISOString().split('T')[0])
                        : ''}
                      onChange={(e) => {
                        // Allow the input to update visually only if editable
                        if (canEditProject()) {
                          const dateValue = e.target.value || null
                          // Don't update immediately - wait for blur
                        }
                      }}
                      onBlur={async (e) => {
                        if (canEditProject()) {
                          const dateValue = e.target.value || null
                          if (dateValue) {
                            // Convert to ISO string for API (ensure it's a valid date string)
                            try {
                              const date = new Date(dateValue + 'T00:00:00')
                              if (!isNaN(date.getTime())) {
                                const isoDate = date.toISOString()
                                await handleUpdate({ startDate: isoDate })
                              }
                            } catch (err) {
                              console.error('Invalid date:', err)
                            }
                          } else {
                            await handleUpdate({ startDate: null })
                          }
                        }
                      }}
                      disabled={!canEditProject()}
                      readOnly={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                    {project.startDate && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {formatDate(project.startDate)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={project.dueDate 
                        ? (typeof project.dueDate === 'string' 
                          ? project.dueDate.split('T')[0] 
                          : new Date(project.dueDate).toISOString().split('T')[0])
                        : ''}
                      onChange={(e) => {
                        // Allow the input to update visually only if editable
                        if (canEditProject()) {
                          const dateValue = e.target.value || null
                          // Don't update immediately - wait for blur
                        }
                      }}
                      onBlur={async (e) => {
                        if (canEditProject()) {
                          const dateValue = e.target.value || null
                          if (dateValue) {
                            // Convert to ISO string for API (ensure it's a valid date string)
                            try {
                              const date = new Date(dateValue + 'T00:00:00')
                              if (!isNaN(date.getTime())) {
                                const isoDate = date.toISOString()
                                await handleUpdate({ dueDate: isoDate })
                              }
                            } catch (err) {
                              console.error('Invalid date:', err)
                            }
                          } else {
                            await handleUpdate({ dueDate: null })
                          }
                        }
                      }}
                      disabled={!canEditProject()}
                      readOnly={!canEditProject()}
                      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                    {project.dueDate && (
                      <div className="mt-1">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDate(project.dueDate)}
                        </p>
                        {isOverdue(project.dueDate, project.completedAt) && (
                          <p className="text-xs text-red-600 dark:text-red-400 font-medium mt-1">
                            Overdue
                          </p>
                        )}
                        {daysUntil !== null && daysUntil > 0 && daysUntil <= 7 && (
                          <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium mt-1">
                            {daysUntil} {daysUntil === 1 ? 'day' : 'days'} remaining
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  {project.completedAt && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Completed At
                      </label>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{formatDateTime(project.completedAt)}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Audit Info Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Audit Info</h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">Created by</p>
                    <p className="text-gray-900 dark:text-white">{project.createdByName || '—'}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatRelativeTime(project.createdAt || project.updatedAt)}</p>
                  </div>
                  {project.lastModifiedByName && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Last modified by</p>
                      <p className="text-gray-900 dark:text-white">{project.lastModifiedByName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{formatRelativeTime(project.updatedAt)}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Milestones Panel */}
              <MilestonesPanel projectId={projectId} />

              {/* Velocity Metrics Card */}
              <VelocityMetrics projectId={projectId} />
              
              {/* Activity Card */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Activity</h2>
                  <select
                    value={activityFilter}
                    onChange={(e) => setActivityFilter(e.target.value)}
                    className="text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="all">All</option>
                    <option value="COMMENT">Comments</option>
                    <option value="STATUS_CHANGE">Status Changes</option>
                    <option value="TASK_CREATED">Tasks</option>
                    <option value="DECISION">Decisions</option>
                  </select>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {filteredActivities.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No activity yet.</p>
                  ) : (
                    filteredActivities.map((activity) => (
                      <div key={activity.id} className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="flex-1">
                            <p className="text-gray-900 dark:text-white">{activity.summary}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {activity.actorName || 'System'} · {formatRelativeTime(activity.createdAt)}
                            </p>
                            {activity.details && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{activity.details}</p>
                            )}
                          </div>
                          <span className="px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                            {activity.type.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <button
                  onClick={() => {
                    if (canEditProject()) {
                      setShowAddCommentModal(true)
                    }
                  }}
                  disabled={!canEditProject()}
                  className={`mt-4 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-sm flex items-center justify-center gap-2 ${!canEditProject() ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <MessageSquare className="w-4 h-4" />
                  Add a comment...
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Modals - TODO: Implement full modal components */}
      {showAddTaskModal && (
        <AddTaskModal
          projectId={projectId}
          tasks={allTasks}
          onClose={() => setShowAddTaskModal(false)}
          onSuccess={fetchProject}
        />
      )}
      
      {showAddDecisionModal && (
        <AddDecisionModal
          projectId={projectId}
          userId={userId}
          userName={userName}
          onClose={() => setShowAddDecisionModal(false)}
          onSuccess={fetchProject}
        />
      )}
      
      {showAddCommentModal && (
        <AddCommentModal
          projectId={projectId}
          userId={userId}
          userName={userName}
          onClose={() => setShowAddCommentModal(false)}
          onSuccess={fetchProject}
        />
      )}
      
      {showEditModal && (
        <AddProjectModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSuccess={fetchProject}
          initialData={project}
          canEdit={canEditProject()}
        />
      )}
    </div>
  )
}

// Task Row Component
function TaskRow({ 
  task, 
  projectId, 
  onUpdate,
  indentLevel = 0,
  hasSubtasks = false,
  subtaskCount = 0,
  completedSubtaskCount = 0,
  canEdit = true,
}: { 
  task: ProjectTask
  projectId: string
  onUpdate: () => void
  indentLevel?: number
  hasSubtasks?: boolean
  subtaskCount?: number
  completedSubtaskCount?: number
  canEdit?: boolean
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  
  const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!canEdit) return
    e.stopPropagation()
    const newStatus = e.target.value
    try {
      await fetch(`/api/projects/${projectId}/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      onUpdate()
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }
  
  const handleRowClick = () => {
    // Allow navigation even in view-only mode (task detail page will handle permissions)
    router.push(`/tasks/${task.id}`)
  }

  const daysWaiting = task.waitingSince 
    ? Math.floor((new Date().getTime() - new Date(task.waitingSince).getTime()) / (1000 * 60 * 60 * 24))
    : null

  const priorityColors = {
    CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
    HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    LOW: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  }
  
  return (
    <tr 
      onClick={handleRowClick}
      className={`cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${isOverdue(task.dueDate) ? 'border-l-4 border-red-500' : ''}`}
    >
      <td className="px-4 py-2" style={{ paddingLeft: `${16 + indentLevel * 24}px` }}>
        <div className="flex items-center gap-2">
          {indentLevel > 0 && (
            <div className="w-4 h-px bg-gray-300 dark:bg-gray-600"></div>
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="font-medium text-gray-900 dark:text-white">{task.name}</div>
              {task.priority && task.priority !== 'MEDIUM' && (
                <span className={`px-1.5 py-0.5 text-xs rounded ${priorityColors[task.priority as keyof typeof priorityColors] || priorityColors.LOW}`}>
                  {task.priority}
                </span>
              )}
            </div>
            {task.details && (
              <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mt-1">{task.details}</div>
            )}
            {hasSubtasks && (
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {completedSubtaskCount}/{subtaskCount} subtasks completed
              </div>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-2" onClick={(e) => e.stopPropagation()}>
        <select
          value={task.status}
          onChange={handleStatusChange}
          onClick={(e) => e.stopPropagation()}
          disabled={!canEdit}
          className={`text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${canEdit ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
        >
          <option value="NOT_STARTED">Not Started</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="WAITING">Waiting</option>
          <option value="DONE">Done</option>
        </select>
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-2">
          {task.assigneeName ? (
            <>
              <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                {getInitials(task.assigneeName)}
              </div>
              <span className="text-sm text-gray-900 dark:text-white">{task.assigneeName}</span>
            </>
          ) : (
            <span className="text-sm text-gray-400">—</span>
          )}
        </div>
      </td>
      <td className="px-4 py-2">
        {task.dueDate ? (
          <span className={`text-xs font-medium ${isOverdue(task.dueDate) ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
            {formatDate(task.dueDate)}
          </span>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        )}
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-2">
          {task.isBlocked && (
            <div title="Blocked">
              <AlertCircle className="w-4 h-4 text-red-500" />
            </div>
          )}
          {task.waitingOn && task.waitingOn !== 'NONE' && (
            <div className="flex items-center gap-1" title={`Waiting on ${task.waitingOn}`}>
              <Clock className="w-4 h-4 text-yellow-500" />
              {daysWaiting !== null && daysWaiting > 0 && (
                <span className="text-xs text-yellow-600 dark:text-yellow-400">{daysWaiting}d</span>
              )}
            </div>
          )}
          {task.requiresReview && (
            <div title="Requires review">
              <CheckCircle className="w-4 h-4 text-blue-500" />
            </div>
          )}
        </div>
      </td>
    </tr>
  )
}

// Add Task Modal
function AddTaskModal({ 
  projectId, 
  tasks = [],
  parentTaskId,
  onClose, 
  onSuccess 
}: { 
  projectId: string
  tasks?: ProjectTask[]
  parentTaskId?: string | null
  onClose: () => void
  onSuccess: () => void
}) {
  // Check for parent task from session storage (when adding subtask)
  const [initialParentId] = useState(() => {
    if (parentTaskId) return parentTaskId
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('add-task-parent-id')
      if (stored) {
        sessionStorage.removeItem('add-task-parent-id')
        return stored
      }
    }
    return null
  })

  // Check for phase from session storage (when adding to phase)
  const [initialPhase] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('add-task-phase')
      if (stored) {
        sessionStorage.removeItem('add-task-phase')
        return stored
      }
    }
    return ''
  })

  const [formData, setFormData] = useState({
    name: '',
    type: 'TASK',
    status: 'NOT_STARTED',
    assigneeId: '',
    assigneeName: '',
    dueDate: '',
    details: '',
    isBlocked: false,
    parentTaskId: initialParentId || '',
    order: 0,
    phase: initialPhase,
  })
  const [saving, setSaving] = useState(false)
  const [teamMembers, setTeamMembers] = useState<Array<{ id: string; first_name: string | null; last_name: string | null; email: string }>>([])
  const [loadingTeamMembers, setLoadingTeamMembers] = useState(false)
  
  // Fetch EASE team members for assignee dropdown
  useEffect(() => {
    const fetchTeamMembers = async () => {
      setLoadingTeamMembers(true)
      try {
        const response = await fetch('/api/users')
        if (response.ok) {
          const users = await response.json()
          // Filter to only EASE team members (is_ease_team = true)
          const easeTeam = users
            .filter((user: any) => user.is_ease_team === true)
            .map((user: any) => ({
              id: user.id,
              first_name: user.first_name,
              last_name: user.last_name,
              email: user.email,
            }))
          setTeamMembers(easeTeam)
        }
      } catch (error) {
        console.error('Error fetching team members:', error)
      } finally {
        setLoadingTeamMembers(false)
      }
    }
    fetchTeamMembers()
  }, [])
  
  // Get top-level tasks for parent selection
  const parentTasks = tasks.filter(t => !t.parentTaskId && t.type === 'TASK')
  
  // Get unique phases for phase selection
  const availablePhases = Array.from(new Set(
    tasks.map(t => t.phase).filter((phase): phase is string => phase !== null && phase !== undefined)
  ))
  
  // Helper to get team member display name
  const getTeamMemberName = (member: { first_name: string | null; last_name: string | null; email: string }) => {
    if (member.first_name && member.last_name) {
      return `${member.first_name} ${member.last_name}`
    }
    return member.email || 'Unknown'
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload: any = {
        name: formData.name,
        type: formData.type,
        status: formData.status,
        assigneeId: formData.assigneeId || null,
        assigneeName: formData.assigneeName || null,
        dueDate: formData.dueDate || null,
        details: formData.details || null,
        isBlocked: formData.isBlocked,
      }
      
      // Add nesting fields if provided
      if (formData.parentTaskId) {
        payload.parentTaskId = formData.parentTaskId
      }
      if (formData.order !== undefined) {
        payload.order = formData.order
      }
      if (formData.phase) {
        payload.phase = formData.phase
      }
      
      const response = await fetch(`/api/projects/${projectId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (response.ok) {
        onSuccess()
        onClose()
      }
    } catch (error) {
      console.error('Error creating task:', error)
    } finally {
      setSaving(false)
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Task</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Task Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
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
            </select>
          </div>
          {parentTasks.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Parent Task (optional)
              </label>
              <select
                value={formData.parentTaskId}
                onChange={(e) => setFormData({ ...formData, parentTaskId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">None (Top-level task)</option>
                {parentTasks.map(task => (
                  <option key={task.id} value={task.id}>{task.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Workflow Phase (optional)
            </label>
            <div className="flex gap-2">
              <select
                value={formData.phase}
                onChange={(e) => setFormData({ ...formData, phase: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Select or enter phase...</option>
                {availablePhases.map(phase => (
                  <option key={phase} value={phase || ''}>{phase || ''}</option>
                ))}
              </select>
              <input
                type="text"
                value={formData.phase && !availablePhases.includes(formData.phase) ? formData.phase : ''}
                onChange={(e) => setFormData({ ...formData, phase: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Or enter new phase..."
                onFocus={(e) => {
                  if (availablePhases.includes(formData.phase)) {
                    setFormData({ ...formData, phase: '' })
                  }
                }}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Assignee
            </label>
            <select
              value={formData.assigneeId}
              onChange={(e) => {
                const selectedId = e.target.value
                const selectedMember = teamMembers.find(m => m.id === selectedId)
                setFormData({ 
                  ...formData, 
                  assigneeId: selectedId,
                  assigneeName: selectedMember ? getTeamMemberName(selectedMember) : ''
                })
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              disabled={loadingTeamMembers}
            >
              <option value="">Unassigned</option>
              {teamMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {getTeamMemberName(member)}
                </option>
              ))}
            </select>
            {loadingTeamMembers && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Loading team members...</p>
            )}
          </div>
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
              Details
            </label>
            <textarea
              value={formData.details}
              onChange={(e) => setFormData({ ...formData, details: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.isBlocked}
              onChange={(e) => setFormData({ ...formData, isBlocked: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded"
            />
            <label className="text-sm text-gray-700 dark:text-gray-300">Blocked</label>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Add Decision Modal
function AddDecisionModal({ projectId, userId, userName, onClose, onSuccess }: { 
  projectId: string
  userId: string
  userName: string
  onClose: () => void
  onSuccess: () => void
}) {
  const [summary, setSummary] = useState('')
  const [details, setDetails] = useState('')
  const [saving, setSaving] = useState(false)
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!summary.trim()) return
    setSaving(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'DECISION',
          summary: summary.trim(),
          details: details.trim() || null,
          actorId: userId,
          actorName: userName,
        }),
      })
      if (response.ok) {
        onSuccess()
        onClose()
      }
    } catch (error) {
      console.error('Error creating decision:', error)
    } finally {
      setSaving(false)
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Decision</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Decision Summary *
            </label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Brief summary of the decision"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Details
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Additional details about the decision"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !summary.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Add Decision'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Add Comment Modal
function AddCommentModal({ projectId, userId, userName, onClose, onSuccess }: {
  projectId: string
  userId: string
  userName: string
  onClose: () => void
  onSuccess: () => void
}) {
  const [comment, setComment] = useState('')
  const [mentions, setMentions] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [users, setUsers] = useState<MentionUser[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        const r = await fetch('/api/users')
        if (!r.ok) return
        const data = await r.json()
        const list: any[] = Array.isArray(data) ? data : data?.items || []
        const mapped = list
          .map(u => {
            const first = u.first_name || u.firstName || ''
            const last = u.last_name || u.lastName || ''
            const name = `${first} ${last}`.trim() || u.username || u.email || ''
            return { id: String(u.id), name }
          })
          .filter(u => u.id && u.name)
        setUsers(mapped)
      } catch (e) {
        console.error('fetchUsers failed:', e)
      }
    })()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return
    setSaving(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'COMMENT',
          summary: comment.trim(),
          details: comment.trim(),
          actorId: userId,
          actorName: userName,
          mentions,
        }),
      })
      if (response.ok) {
        onSuccess()
        onClose()
      }
    } catch (error) {
      console.error('Error adding comment:', error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Comment</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <MentionInput
              value={comment}
              onChange={(text, ids) => { setComment(text); setMentions(ids) }}
              users={users}
              rows={4}
              placeholder="Add a comment… type @ to mention someone"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !comment.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              {saving ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

