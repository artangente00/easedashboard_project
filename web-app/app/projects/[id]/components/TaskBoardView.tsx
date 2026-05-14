'use client'

import { useState } from 'react'
import { 
  CheckCircle, Clock, AlertCircle, Calendar, User, 
  ChevronDown, ChevronRight, Flag
} from 'lucide-react'
import { formatDate, isOverdue, getInitials, daysUntilDue } from '@/lib/project-utils'

interface ProjectTask {
  id: string
  name: string
  type: string
  status: string
  priority?: string
  isBlocked: boolean
  details?: string | null
  dueDate?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  parentTaskId?: string | null
  subtasks?: ProjectTask[]
  subtaskCount?: number
  completedSubtaskCount?: number
}

interface TaskBoardViewProps {
  tasks: ProjectTask[]
  projectId: string
  onTaskUpdate: () => void
  canEdit?: boolean
}

const STATUS_COLUMNS = [
  { id: 'NOT_STARTED', label: 'Not Started', color: 'bg-gray-100 dark:bg-gray-800' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'bg-blue-100 dark:bg-blue-900/20' },
  { id: 'WAITING', label: 'Waiting', color: 'bg-yellow-100 dark:bg-yellow-900/20' },
  { id: 'DONE', label: 'Done', color: 'bg-green-100 dark:bg-green-900/20' },
]

export default function TaskBoardView({ tasks, projectId, onTaskUpdate, canEdit = true }: TaskBoardViewProps) {
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set())
  const [draggedTask, setDraggedTask] = useState<string | null>(null)

  const toggleParent = (taskId: string) => {
    const newExpanded = new Set(expandedParents)
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId)
    } else {
      newExpanded.add(taskId)
    }
    setExpandedParents(newExpanded)
  }

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      // Map status to proper enum value
      const statusMap: Record<string, string> = {
        'NOT_STARTED': 'NOT_STARTED',
        'IN_PROGRESS': 'IN_PROGRESS',
        'WAITING': 'WAITING',
        'DONE': 'DONE',
        'Not Started': 'NOT_STARTED',
        'In Progress': 'IN_PROGRESS',
        'Waiting': 'WAITING',
        'Done': 'DONE',
      }
      const mappedStatus = statusMap[newStatus] || newStatus
      
      await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: mappedStatus }),
      })
      onTaskUpdate()
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }

  const getTasksByStatus = (status: string) => {
    // Normalize status values
    const normalizedStatus = status.toUpperCase().replace(/\s+/g, '_')
    return tasks.filter(t => {
      const taskStatus = (t.status || '').toUpperCase().replace(/\s+/g, '_')
      return taskStatus === normalizedStatus && !t.parentTaskId
    })
  }

  const getSubtasks = (parentId: string) => {
    return tasks.filter(t => t.parentTaskId === parentId)
  }

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'CRITICAL': return 'border-red-500 bg-red-50 dark:bg-red-900/20'
      case 'HIGH': return 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
      case 'MEDIUM': return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20'
      default: return 'border-gray-300 bg-white dark:bg-gray-800'
    }
  }

  const TaskCard = ({ task, isSubtask = false }: { task: ProjectTask; isSubtask?: boolean }) => {
    const hasSubtasks = task.subtaskCount && task.subtaskCount > 0
    const isExpanded = expandedParents.has(task.id)
    const subtasks = hasSubtasks ? getSubtasks(task.id) : []

    return (
      <div className={`mb-3 ${isSubtask ? 'ml-6 border-l-2 border-gray-300 dark:border-gray-600 pl-3' : ''}`}>
        <div
          className={`p-3 rounded-lg border-2 ${getPriorityColor(task.priority)} ${canEdit ? 'cursor-pointer hover:shadow-md' : 'cursor-default'} transition-shadow ${
            isOverdue(task.dueDate) ? 'ring-2 ring-red-500' : ''
          }`}
          draggable={canEdit}
          onDragStart={() => {
            if (canEdit) {
              setDraggedTask(task.id)
            }
          }}
          onDragEnd={() => setDraggedTask(null)}
        >
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                {hasSubtasks && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleParent(task.id)
                    }}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                )}
                <h4 className="font-medium text-sm text-gray-900 dark:text-white truncate">
                  {task.name}
                </h4>
                {task.priority && task.priority !== 'MEDIUM' && (
                  <Flag className={`w-3 h-3 ${
                    task.priority === 'CRITICAL' ? 'text-red-500' :
                    task.priority === 'HIGH' ? 'text-orange-500' :
                    'text-yellow-500'
                  }`} />
                )}
              </div>
              {task.details && (
                <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                  {task.details}
                </p>
              )}
              {hasSubtasks && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  {task.completedSubtaskCount || 0}/{task.subtaskCount} subtasks
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              {task.assigneeName ? (
                <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                  {getInitials(task.assigneeName)}
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
                  <User className="w-3 h-3 text-gray-500" />
                </div>
              )}
              {task.dueDate && (
                <div className="flex items-center gap-1">
                  <Calendar className={`w-3 h-3 ${
                    isOverdue(task.dueDate) ? 'text-red-500' :
                    daysUntilDue(task.dueDate) !== null && daysUntilDue(task.dueDate)! <= 3 ? 'text-yellow-500' :
                    'text-gray-400'
                  }`} />
                  <span className={`text-xs ${
                    isOverdue(task.dueDate) ? 'text-red-600 dark:text-red-400 font-medium' :
                    'text-gray-600 dark:text-gray-400'
                  }`}>
                    {formatDate(task.dueDate)}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
            {task.isBlocked && (
              <div title="Blocked">
                <AlertCircle className="w-4 h-4 text-red-500" />
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Render subtasks if expanded */}
        {isExpanded && hasSubtasks && subtasks.map(subtask => (
          <TaskCard key={subtask.id} task={subtask} isSubtask={true} />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-4 gap-4">
      {STATUS_COLUMNS.map(column => {
        const columnTasks = getTasksByStatus(column.id)
        return (
          <div key={column.id} className="flex flex-col">
            <div className={`${column.color} p-3 rounded-t-lg border-b-2 border-gray-300 dark:border-gray-700`}>
              <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                {column.label}
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {columnTasks.length} {columnTasks.length === 1 ? 'task' : 'tasks'}
              </p>
            </div>
            <div
              className={`flex-1 ${column.color} p-3 rounded-b-lg min-h-[400px] ${
                draggedTask && canEdit ? 'border-2 border-dashed border-blue-500' : ''
              }`}
              onDragOver={(e) => {
                if (canEdit) {
                  e.preventDefault()
                }
              }}
              onDrop={async (e) => {
                e.preventDefault()
                if (canEdit && draggedTask) {
                  await handleStatusChange(draggedTask, column.id)
                  setDraggedTask(null)
                }
              }}
            >
              {columnTasks.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 text-center mt-4">
                  No tasks
                </p>
              ) : (
                columnTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

