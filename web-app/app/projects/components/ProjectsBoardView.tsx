'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Calendar } from 'lucide-react'
import { formatDate, daysUntilDue, isOverdue, getInitials } from '@/lib/project-utils'

interface Project {
  id: string
  name: string
  clientName?: string | null
  isInternal: boolean
  healthStatus: string
  dueDate?: string | null
  projectOwnerName?: string | null
  serviceOrderName?: string | null
  projectType?: string
}

interface ProjectsBoardViewProps {
  projects: Project[]
  onStatusChange: (projectId: string, newStatus: string) => Promise<void>
  onProjectClick?: (projectId: string) => void
}

const STATUS_COLUMNS = [
  { id: 'NOT_STARTED', label: 'Not Started', color: 'bg-gray-100 dark:bg-gray-700' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'bg-blue-100 dark:bg-blue-900/20' },
  { id: 'BLOCKED', label: 'Blocked', color: 'bg-red-100 dark:bg-red-900/20' },
  { id: 'ON_HOLD', label: 'On Hold', color: 'bg-yellow-100 dark:bg-yellow-900/20' },
  { id: 'COMPLETED', label: 'Completed', color: 'bg-green-100 dark:bg-green-900/20' },
  { id: 'CANCELLED', label: 'Cancelled', color: 'bg-gray-100 dark:bg-gray-700' },
]

export default function ProjectsBoardView({ projects, onStatusChange, onProjectClick }: ProjectsBoardViewProps) {
  const router = useRouter()
  const [draggedProject, setDraggedProject] = useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null)
  
  const getHealthColor = (health: string) => {
    switch (health) {
      case 'ON_TRACK': return 'bg-green-500'
      case 'AT_RISK': return 'bg-yellow-500'
      case 'OFF_TRACK': return 'bg-red-500'
      default: return 'bg-gray-400'
    }
  }
  
  const handleDragStart = (e: React.DragEvent, projectId: string) => {
    setDraggedProject(projectId)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', projectId)
  }
  
  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverColumn(columnId)
  }
  
  const handleDragLeave = () => {
    setDragOverColumn(null)
  }
  
  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault()
    const projectId = e.dataTransfer.getData('text/plain')
    
    if (projectId && projectId !== draggedProject) {
      // Already handled by onStatusChange call
    }
    
    if (draggedProject) {
      await onStatusChange(draggedProject, targetStatus)
    }
    
    setDraggedProject(null)
    setDragOverColumn(null)
  }
  
  const projectsByStatus = projects.reduce((acc, project) => {
    const status = (project as any).status || 'NOT_STARTED'
    if (!acc[status]) acc[status] = []
    acc[status].push(project)
    return acc
  }, {} as Record<string, Project[]>)
  
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {STATUS_COLUMNS.map((column) => {
        const columnProjects = projectsByStatus[column.id] || []
        const isDragOver = dragOverColumn === column.id
        
        return (
          <div
            key={column.id}
            className={`flex-shrink-0 w-80 ${isDragOver ? 'opacity-75' : ''}`}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
          >
            <div className={`${column.color} rounded-lg p-3 mb-2`}>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {column.label}
              </h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {columnProjects.length}
              </span>
            </div>
            
            <div className="space-y-3 min-h-[200px]">
              {columnProjects.map((project) => {
                const overdue = isOverdue(project.dueDate)
                const daysUntil = daysUntilDue(project.dueDate)
                
                return (
                  <div
                    key={project.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, project.id)}
                    onClick={() => {
                      if (onProjectClick) {
                        onProjectClick(project.id)
                      } else {
                        router.push(`/projects/${project.id}`)
                      }
                    }}
                    className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 cursor-pointer hover:shadow-md transition-shadow ${
                      draggedProject === project.id ? 'opacity-50' : ''
                    }`}
                  >
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                      {project.name}
                    </h4>
                    
                    <div className="flex items-center gap-2 mb-2">
                      {project.isInternal ? (
                        <span className="px-2 py-0.5 text-xs bg-purple-100 dark:bg-purple-900/20 text-purple-800 dark:text-purple-400 rounded">
                          Internal
                        </span>
                      ) : (
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {project.clientName || 'No client'}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getHealthColor(project.healthStatus)}`}></div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {project.healthStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                      
                      {project.dueDate && (
                        <div className="flex items-center gap-1 text-xs">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          <span className={overdue ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'}>
                            {formatDate(project.dueDate)}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {project.projectOwnerName && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center text-xs font-medium text-blue-800 dark:text-blue-400">
                          {getInitials(project.projectOwnerName)}
                        </div>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {project.projectOwnerName}
                        </span>
                      </div>
                    )}
                    
                    {overdue && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                        <AlertCircle className="w-3 h-3" />
                        <span>Overdue</span>
                      </div>
                    )}
                  </div>
                )
              })}
              
              {columnProjects.length === 0 && (
                <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                  No projects
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

