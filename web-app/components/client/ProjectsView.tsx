'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus, Search, Filter, ArrowUpDown, List, Columns,
  CheckCircle, Clock, Edit, Trash2, RotateCcw,
  AlertCircle, TrendingUp, Calendar, FolderOpen
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'
import { formatDate, formatRelativeTime, daysUntilDue, isOverdue, isDueWithinDays, getInitials } from '@/lib/project-utils'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import ProjectsBoardView from '@/app/projects/components/ProjectsBoardView'
import FilterModal from '@/app/projects/components/FilterModal'
import SortModal from '@/app/projects/components/SortModal'

// Types
type TabType = 'my-projects' | 'my-projects-week' | 'all' | 'completed' | 'trash'
type ViewType = 'list' | 'board'

interface Project {
  id: string
  name: string
  slug: string
  clientName?: string | null
  isInternal: boolean
  projectType: string
  status: string
  priority: string
  healthStatus: string
  dueDate?: string | null
  progressPercent: number
  projectOwnerName?: string | null
  serviceOrderName?: string | null
  taskCounts?: {
    open: number
    overdue: number
  }
}

interface ProjectStats {
  inProgress: number
  offTrack: number
  dueThisWeek: number
  avgCompletion: number
}

interface ProjectsViewProps {
  clientId: string
}

export default function ProjectsView({ clientId }: ProjectsViewProps) {
  const router = useRouter()
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [projects, setProjects] = useState<Project[]>([])
  const [stats, setStats] = useState<ProjectStats>({ inProgress: 0, offTrack: 0, dueThisWeek: 0, avgCompletion: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('all')
  const [viewType, setViewType] = useState<ViewType>('list')
  const [search, setSearch] = useState('')
  const [showFilterModal, setShowFilterModal] = useState(false)
  const [showSortModal, setShowSortModal] = useState(false)
  
  // Filter state
  const [filters, setFilters] = useState({
    status: [] as string[],
    priority: [] as string[],
    healthStatus: [] as string[],
    projectType: [] as string[],
    clientId: [] as string[],
  })
  
  // Sort state
  const [sortBy, setSortBy] = useState<{ field: string; direction: 'asc' | 'desc' }>({
    field: 'updatedAt',
    direction: 'desc',
  })
  
  const userId = user?.id || '1' // Fallback to default user ID
  
  useEffect(() => {
    fetchProjects()
    fetchStats()
  }, [activeTab, userId, clientId])
  
  const [allProjects, setAllProjects] = useState<Project[]>([])
  
  const fetchProjects = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = new URLSearchParams({
        tab: activeTab,
        userId,
        clientId,
      })
      if (search) params.set('search', search)

      const response = await fetch(`/api/projects?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setAllProjects(data)
      } else {
        setError('Unable to load projects')
      }
    } catch (error) {
      console.error('Error fetching projects:', error)
      setError('Unable to load projects')
    } finally {
      setLoading(false)
    }
  }
  
  // Apply filters and sorting
  const filteredAndSortedProjects = (() => {
    let filtered = [...allProjects]
    
    // Apply filters
    if (filters.status.length > 0) {
      filtered = filtered.filter(p => filters.status.includes(p.status))
    }
    if (filters.priority.length > 0) {
      filtered = filtered.filter(p => filters.priority.includes(p.priority))
    }
    if (filters.healthStatus.length > 0) {
      filtered = filtered.filter(p => filters.healthStatus.includes(p.healthStatus))
    }
    if (filters.projectType.length > 0) {
      filtered = filtered.filter(p => filters.projectType.includes(p.projectType))
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      const aValue = (a as any)[sortBy.field]
      const bValue = (b as any)[sortBy.field]
      
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return 1
      if (bValue == null) return -1
      
      let comparison = 0
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue)
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue
      } else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime()
      } else if (typeof aValue === 'string' && bValue) {
        const aDate = new Date(aValue)
        const bDate = new Date(bValue as string)
        if (!isNaN(aDate.getTime()) && !isNaN(bDate.getTime())) {
          comparison = aDate.getTime() - bDate.getTime()
        }
      }
      
      return sortBy.direction === 'asc' ? comparison : -comparison
    })
    
    return filtered
  })()
  
  // Use filtered/sorted projects
  const displayProjects = filteredAndSortedProjects
  
  const fetchStats = async () => {
    try {
      const params = new URLSearchParams({ 
        userId,
        clientId, // Filter stats by clientId
      })
      const response = await fetch(`/api/projects/stats?${params.toString()}`)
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
        fetchProjects()
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search, activeTab, clientId])

  const handleEdit = (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    router.push(`/clients/${clientId}/projects/${projectId}`)
  }

  const handleDelete = async (projectId: string, projectName: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm(`Are you sure you want to move "${projectName}" to trash? You can restore it later.`)) return
    
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        toastSuccess(`"${projectName}" has been moved to trash`)
        await fetchProjects()
        await fetchStats()
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to move project to trash')
      }
    } catch (error) {
      console.error('Error moving project to trash:', error)
      toastError('Failed to move project to trash')
    }
  }

  const handleRestore = async (projectId: string, projectName: string, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (!confirm(`Are you sure you want to restore "${projectName}"?`)) return
    
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          archived: false,
          lastModifiedById: userId,
          lastModifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
        }),
      })
      if (response.ok) {
        toastSuccess(`"${projectName}" has been restored successfully`)
        alert(`"${projectName}" has been restored successfully!`)
        await fetchProjects()
        await fetchStats()
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to restore project' }))
        console.error('Restore error:', errorData)
        toastError(errorData.error || 'Failed to restore project')
      }
    } catch (error) {
      console.error('Error restoring project:', error)
      toastError('Failed to restore project. Please try again.')
    }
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
  
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 flex items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              {!isClientViewer && (
                <button
                  onClick={() => setShowFilterModal(true)}
                  className={`px-4 py-2 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 ${
                    Object.values(filters).some(arr => arr.length > 0)
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  Filter
                  {Object.values(filters).some(arr => arr.length > 0) && (
                    <span className="px-1.5 py-0.5 bg-blue-600 text-white rounded text-xs">
                      {Object.values(filters).reduce((sum, arr) => sum + arr.length, 0)}
                    </span>
                  )}
                </button>
              )}
              {!isClientViewer && (
                <button
                  onClick={() => setShowSortModal(true)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                >
                  <ArrowUpDown className="w-4 h-4" />
                  Sort
                </button>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {!isClientViewer && (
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
              )}
              {!isClientViewer && (
                <button
                  onClick={() => router.push(`/clients/${clientId}/projects/new`)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
                >
                  <Plus className="w-5 h-5" />
                  Add New Project
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8">
          <div className="flex gap-6 items-center h-12">
            {[
              { id: 'my-projects', label: 'My Projects' },
              { id: 'my-projects-week', label: 'My Projects – This Week' },
              { id: 'all', label: 'All Projects' },
              { id: 'completed', label: 'Completed Projects' },
              { id: 'trash', label: 'Trash' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`h-full flex items-center border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-semibold'
                    : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        
        {/* KPI Cards */}
        <div className="px-8 py-6 grid grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">In Progress</span>
              <TrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.inProgress}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Off Track</span>
              <AlertCircle className="w-5 h-5 text-red-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.offTrack}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Due This Week</span>
              <Clock className="w-5 h-5 text-yellow-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.dueThisWeek}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Avg Completion</span>
              <Calendar className="w-5 h-5 text-green-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.avgCompletion}%</p>
          </div>
        </div>
        
        {/* Content */}
        <div className="px-8 pb-8">
          {error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
              <button
                onClick={() => { fetchProjects(); fetchStats(); }}
                className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading projects...</p>
              </div>
            </div>
          ) : viewType === 'list' ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
              <table className="min-w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Project Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Project Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Health</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Due Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Priority</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {displayProjects.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center">
                        <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-gray-400">No projects found</p>
                      </td>
                    </tr>
                  ) : (
                    displayProjects.map((project) => {
                      const daysUntil = daysUntilDue(project.dueDate)
                      const overdue = isOverdue(project.dueDate)
                      const dueSoon = isDueWithinDays(project.dueDate, 7)
                      
                      return (
                        <tr
                          key={project.id}
                          onClick={() => !isClientViewer && router.push(`/clients/${clientId}/projects/${project.id}`)}
                          className={`${!isClientViewer ? 'hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer' : ''}`}
                        >
                          <td className="px-6 py-4">
                            <div className="font-medium text-gray-900 dark:text-white">{project.name}</div>
                            {project.taskCounts && (
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {project.taskCounts.open} open · {project.taskCounts.overdue} overdue
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {project.isInternal ? (
                              <span className="text-sm text-gray-900 dark:text-white">{project.projectType.replace(/_/g, ' ')}</span>
                            ) : project.serviceOrderName ? (
                              <span className="text-sm text-gray-900 dark:text-white" title={project.serviceOrderName}>
                                {project.serviceOrderName}
                              </span>
                            ) : (
                              <span className="text-sm text-gray-400 italic">No service order</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getHealthColor(project.healthStatus)}`}>
                              {project.healthStatus.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {project.dueDate ? (
                              <span className={`text-sm ${overdue ? 'text-red-600 dark:text-red-400' : dueSoon ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-900 dark:text-white'}`}>
                                {formatDate(project.dueDate)}
                                {overdue && ' (Overdue)'}
                              </span>
                            ) : (
                              <span className="text-sm text-gray-400">No due date</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(project.status)}`}>
                              {project.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(project.priority)}`}>
                              {project.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                            {!isClientViewer && (
                              <div className="flex items-center justify-end gap-2">
                                {activeTab === 'trash' ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleRestore(project.id, project.name, e)
                                    }}
                                    className="p-1.5 text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors"
                                    title="Restore project"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => handleEdit(project.id, e)}
                                      className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                      title="Edit project"
                                    >
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDelete(project.id, project.name, e)}
                                      className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                      title="Move to trash"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <ProjectsBoardView
              projects={displayProjects}
              onStatusChange={async (projectId, newStatus) => {
                try {
                  const response = await fetch(`/api/projects/${projectId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      status: newStatus,
                      lastModifiedById: userId,
                      lastModifiedByName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Admin User',
                    }),
                  })
                  if (response.ok) {
                    await fetchProjects()
                    await fetchStats()
                  }
                } catch (error) {
                  console.error('Error updating project status:', error)
                }
              }}
              onProjectClick={(projectId) => router.push(`/clients/${clientId}/projects/${projectId}`)}
            />
          )}
        </div>
      </div>
      
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        filters={filters}
        onApply={(newFilters) => {
          setFilters(newFilters)
        }}
        onReset={() => {
          setFilters({
            status: [],
            priority: [],
            healthStatus: [],
            projectType: [],
            clientId: [],
          })
        }}
      />
      
      <SortModal
        isOpen={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortBy={sortBy}
        onApply={(newSort) => {
          setSortBy(newSort)
        }}
      />
    </div>
  )
}
