'use client'

import { useState } from 'react'
import { 
  ChevronDown, ChevronRight, CheckCircle, Clock, 
  AlertCircle, Calendar, User, Flag, Plus, Filter
} from 'lucide-react'
import { formatDate, isOverdue, getInitials, daysUntilDue } from '@/lib/project-utils'
import { buildTaskHierarchy, type TaskTree } from '@/lib/project-utils'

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
  phase?: string | null
  category?: string | null
}

interface TaskTreeViewProps {
  tasks: ProjectTask[]
  projectId: string
  onTaskUpdate: () => void
  onAddSubtask?: (parentTaskId: string) => void
  canEdit?: boolean
}

export default function TaskTreeView({ 
  tasks, 
  projectId, 
  onTaskUpdate,
  onAddSubtask,
  canEdit = true
}: TaskTreeViewProps) {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set())
  const [filterPhase, setFilterPhase] = useState<string>('all')
  const [filterAssignee, setFilterAssignee] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const toggleExpanded = (taskId: string) => {
    const newExpanded = new Set(expandedTasks)
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId)
    } else {
      newExpanded.add(taskId)
    }
    setExpandedTasks(newExpanded)
  }

  const expandAll = () => {
    const allTaskIds = new Set(tasks.map(t => t.id))
    setExpandedTasks(allTaskIds)
  }

  const collapseAll = () => {
    setExpandedTasks(new Set())
  }

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    if (!canEdit) return
    try {
      await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      onTaskUpdate()
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }

  // Build hierarchy and apply filters
  let filteredTasks = tasks
  if (filterPhase !== 'all') {
    filteredTasks = filteredTasks.filter(t => 
      (t.phase || t.category || 'Uncategorized') === filterPhase
    )
  }
  if (filterAssignee !== 'all') {
    filteredTasks = filteredTasks.filter(t => 
      (t.assigneeId || 'unassigned') === filterAssignee
    )
  }
  if (filterStatus !== 'all') {
    filteredTasks = filteredTasks.filter(t => t.status === filterStatus)
  }

  const taskHierarchy = buildTaskHierarchy(filteredTasks as any)

  // Get unique phases and assignees for filters
  const phases = Array.from(new Set(tasks.map(t => t.phase || t.category || 'Uncategorized')))
  const assignees = Array.from(new Set(
    tasks
      .filter(t => t.assigneeId)
      .map(t => ({ id: t.assigneeId!, name: t.assigneeName || 'Unknown' }))
      .reduce((acc, curr) => {
        if (!acc.find(a => a.id === curr.id)) acc.push(curr)
        return acc
      }, [] as Array<{ id: string; name: string }>)
  ))

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'CRITICAL': return 'text-red-600 dark:text-red-400'
      case 'HIGH': return 'text-orange-600 dark:text-orange-400'
      case 'MEDIUM': return 'text-yellow-600 dark:text-yellow-400'
      default: return 'text-gray-600 dark:text-gray-400'
    }
  }

  const renderTask = (task: TaskTree, level: number = 0) => {
    const isExpanded = expandedTasks.has(task.id)
    const hasSubtasks = task.subtasks && task.subtasks.length > 0
    const indent = level * 24

    return (
      <div key={task.id} className="border-b border-gray-200 dark:border-gray-700 last:border-b-0">
        <div 
          className={`flex items-center gap-2 p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
            isOverdue(task.dueDate) ? 'bg-red-50 dark:bg-red-900/10' : ''
          }`}
          style={{ paddingLeft: `${12 + indent}px` }}
        >
          {/* Expand/Collapse */}
          <div className="w-6 flex items-center justify-center">
            {hasSubtasks ? (
              <button
                onClick={() => toggleExpanded(task.id)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            ) : (
              <div className="w-4 h-4"></div>
            )}
          </div>

          {/* Status Icon */}
          <div className="w-5 flex items-center justify-center">
            {task.status === 'DONE' ? (
              <CheckCircle className="w-4 h-4 text-green-500" />
            ) : task.status === 'IN_PROGRESS' ? (
              <Clock className="w-4 h-4 text-blue-500" />
            ) : task.isBlocked ? (
              <AlertCircle className="w-4 h-4 text-red-500" />
            ) : (
              <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-600"></div>
            )}
          </div>

          {/* Task Name and Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-sm text-gray-900 dark:text-white truncate">
                {task.name}
              </h4>
              {task.priority && task.priority !== 'MEDIUM' && (
                <Flag className={`w-3 h-3 ${getPriorityColor(task.priority)}`} />
              )}
              {task.type === 'MILESTONE' && (
                <span className="px-1.5 py-0.5 text-xs bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400 rounded">
                  Milestone
                </span>
              )}
            </div>
            {hasSubtasks && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {task.completedSubtaskCount || 0}/{task.subtaskCount} subtasks completed
              </p>
            )}
          </div>

          {/* Assignee */}
          <div className="flex items-center gap-2 min-w-[120px]">
            {task.assigneeName ? (
              <>
                <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                  {getInitials(task.assigneeName)}
                </div>
                <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[80px]">
                  {task.assigneeName}
                </span>
              </>
            ) : (
              <span className="text-xs text-gray-400">Unassigned</span>
            )}
          </div>

          {/* Due Date */}
          <div className="min-w-[100px]">
            {task.dueDate ? (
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
            ) : (
              <span className="text-xs text-gray-400">No due date</span>
            )}
          </div>

          {/* Status Dropdown */}
          <div className="min-w-[120px]">
            <select
              value={task.status}
              onChange={(e) => handleStatusChange(task.id, e.target.value)}
              disabled={!canEdit}
              className={`text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${canEdit ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
            >
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="WAITING">Waiting</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 min-w-[60px]">
            {onAddSubtask && (
              <button
                onClick={() => onAddSubtask(task.id)}
                className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                title="Add subtask"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
            {task.isBlocked && (
              <div title="Blocked">
                <AlertCircle className="w-4 h-4 text-red-500" />
              </div>
            )}
          </div>
        </div>

        {/* Render subtasks if expanded */}
        {isExpanded && hasSubtasks && (
          <div>
            {task.subtasks.map(subtask => renderTask(subtask, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters and Controls */}
      <div className="flex items-center justify-between gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 flex-1">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={filterPhase}
            onChange={(e) => setFilterPhase(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">All Phases</option>
            {phases.map(phase => (
              <option key={phase} value={phase}>{phase}</option>
            ))}
          </select>
          <select
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {assignees.map(assignee => (
              <option key={assignee.id} value={assignee.id}>{assignee.name}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="NOT_STARTED">Not Started</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WAITING">Waiting</option>
            <option value="DONE">Done</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={expandAll}
            className="text-xs px-2 py-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            Expand All
          </button>
          <button
            onClick={collapseAll}
            className="text-xs px-2 py-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Task Tree */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        {taskHierarchy.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">No tasks match the current filters.</p>
          </div>
        ) : (
          <div>
            {taskHierarchy.map(task => renderTask(task, 0))}
          </div>
        )}
      </div>
    </div>
  )
}

