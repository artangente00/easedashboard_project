'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/Header'
import {
  ArrowLeft, Edit, Trash2, ExternalLink, AlertCircle, Send
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import AddEditTaskModal from '../components/AddEditTaskModal'
import RelatedTicketsCard from '@/components/tickets/RelatedTicketsCard'
import SendEmailModal from '@/components/tickets/SendEmailModal'
import TaskComments from '../components/TaskComments'
import TaskAttachments from '../components/TaskAttachments'

interface Task {
  id: string
  name: string
  type: string
  status: string
  priority: string
  isBlocked: boolean
  blockedReason?: string | null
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
  canEdit?: boolean
  project?: {
    id: string
    name: string
    slug: string
    clientName?: string | null
  } | null
}

export default function TaskDetailClient() {
  const router = useRouter()
  const params = useParams()
  const taskId = params.id as string
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showEmailModal, setShowEmailModal] = useState(false)
  
  const userId = user?.id || '1'
  const userName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Admin User' : 'Admin User'
  
  useEffect(() => {
    if (taskId) {
      fetchTask()
    }
  }, [taskId])
  
  const fetchTask = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tasks/${taskId}`)
      if (response.ok) {
        const data = await response.json()
        setTask(data)
      } else if (response.status === 404) {
        router.push('/tasks')
      }
    } catch (error) {
      console.error('Error fetching task:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const handleDelete = async () => {
    if (!task || !confirm('Are you sure you want to delete this task?')) return
    
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        router.push('/tasks')
      } else {
        alert('Failed to delete task')
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      alert('Failed to delete task')
    } finally {
      setIsDeleting(false)
    }
  }
  
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'Not set'
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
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
  
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500 dark:text-gray-400">Loading task...</div>
      </div>
    )
  }
  
  if (!task) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500 dark:text-gray-400">Task not found</div>
      </div>
    )
  }
  
  return (
    <div className="h-full">
      <div className="max-w-[1400px] mx-auto px-8 py-8">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
            
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                  {task.name}
                </h1>
                {task.projectId && task.project ? (
                  <button
                    onClick={() => router.push(`/projects/${task.project!.id}`)}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    Project: {task.project.name}
                    <ExternalLink className="w-4 h-4" />
                  </button>
                ) : task.clientId ? (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <div>Client: {task.clientName || 'Unknown'}</div>
                    {task.serviceOrderName && (
                      <div className="text-xs mt-1">Service Order: {task.serviceOrderName}</div>
                    )}
                  </div>
                ) : task.isInternal ? (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Internal: {task.internalTaskType ? task.internalTaskType.replace(/_/g, ' ') : 'Other'}
                  </div>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {!authLoading && !isClientViewer && task.clientId && task.canEdit && (
                  <button
                    onClick={() => setShowEmailModal(true)}
                    className="px-4 py-2 text-blue-600 dark:text-blue-400 bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Send Email
                  </button>
                )}
                {!authLoading && !isClientViewer && task.canEdit && (
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                )}
                {!authLoading && !isClientViewer && task.canEdit && (
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="px-4 py-2 text-red-600 dark:text-red-400 bg-white dark:bg-gray-800 border border-red-300 dark:border-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                )}
                {!authLoading && !isClientViewer && !task.canEdit && (
                  <span className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 italic">
                    View only
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">

          {/* Status and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                Status
              </label>
              <span className={`inline-block px-4 py-2 text-sm font-medium rounded-full ${getStatusColor(task.status)}`}>
                {task.status.replace(/_/g, ' ')}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                Priority
              </label>
              <span className={`inline-block px-4 py-2 text-sm font-medium rounded-full ${getPriorityColor(task.priority)}`}>
                {task.priority}
              </span>
            </div>
          </div>
          
          {/* Task Info Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Type
              </label>
              <p className="text-sm text-gray-900 dark:text-white">
                {task.type}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Assignee
              </label>
              <p className="text-sm text-gray-900 dark:text-white">
                {task.assigneeName || 'Unassigned'}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Due Date
              </label>
              <p className="text-sm text-gray-900 dark:text-white">
                {formatDate(task.dueDate)}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Reminder
              </label>
              <p className="text-sm text-gray-900 dark:text-white">
                {formatDate(task.reminderAt)}
              </p>
            </div>
          </div>
          
          {/* Blocked Status */}
          {task.isBlocked && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                <span className="font-medium text-red-800 dark:text-red-400">Task is Blocked</span>
              </div>
              {task.blockedReason && (
                <p className="text-sm text-red-700 dark:text-red-300 mt-2">
                  {task.blockedReason}
                </p>
              )}
            </div>
          )}
          
          {/* Details */}
          <div>
            <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              Details
            </label>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                {task.details || 'No details provided'}
              </p>
            </div>
          </div>
          
          {/* Metadata */}
          <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3">
              Metadata
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Created:</span>
                <span className="text-gray-900 dark:text-white">{formatDate(task.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Last Updated:</span>
                <span className="text-gray-900 dark:text-white">{formatDate(task.updatedAt)}</span>
              </div>
              {task.completedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Completed:</span>
                  <span className="text-gray-900 dark:text-white">{formatDate(task.completedAt)}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Related Tickets */}
          {task.clientId && (
            <RelatedTicketsCard
              relatedType="task"
              relatedId={taskId}
              clientId={task.clientId}
              isReadOnly={authLoading || isClientViewer}
            />
          )}

          {/* Actions */}
          {task.projectId && task.project && (
            <div className="flex gap-2">
              <button
                onClick={() => router.push(`/projects/${task.project!.id}`)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open Project
              </button>
            </div>
          )}

            </div>

            {/* Right sidebar: Comments + Attachments */}
            <aside className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <TaskComments
                  taskId={task.id}
                  userId={userId}
                  userName={userName}
                  onUpdate={async () => { await fetchTask() }}
                />
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <TaskAttachments taskId={task.id} userId={userId} userName={userName} />
              </div>
            </aside>
          </div>
        </div>

      {/* Edit Modal */}
      {showEditModal && task && (
        <AddEditTaskModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false)
            fetchTask()
          }}
          onSuccess={() => {
            setShowEditModal(false)
            fetchTask()
          }}
          task={task}
          userId={userId}
          userName={userName}
        />
      )}

      {/* Send Email Modal */}
      {showEmailModal && task && task.clientId && (
        <SendEmailModal
          isOpen={showEmailModal}
          onClose={() => setShowEmailModal(false)}
          onSuccess={() => {
            fetchTask()
          }}
          clientId={task.clientId}
          relatedType="task"
          relatedId={task.id}
          relatedName={task.name}
          defaultSubject={`Task: ${task.name}`}
          defaultBody={task.details ? `Regarding task: ${task.name}\n\n${task.details}` : `Regarding task: ${task.name}`}
        />
      )}
    </div>
  )
}





