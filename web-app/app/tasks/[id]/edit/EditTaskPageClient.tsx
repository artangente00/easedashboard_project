'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import AddEditTaskPage from '../../components/AddEditTaskPage'

export default function EditTaskPageClient() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const taskId = params.id as string
  const returnToParam = searchParams.get('returnTo')
  const returnTo = returnToParam ? decodeURIComponent(returnToParam) : '/tasks'
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [task, setTask] = useState<any | null>(null)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (!taskId) return

    const fetchTask = async () => {
      try {
        setLoading(true)
        setError('')

        const res = await fetch(`/api/tasks/${taskId}`, { cache: 'no-store' })
        if (!res.ok) {
          const txt = await res.text()
          throw new Error(txt || `Failed to load task (${res.status})`)
        }

        const data = await res.json()
        setTask(data)
      } catch (e: any) {
        console.error('Error loading task:', e)
        setError(e?.message || 'Failed to load task')
        setTask(null)
      } finally {
        setLoading(false)
      }
    }

    fetchTask()
  }, [taskId])


  if (loading) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3" />
              <p className="text-gray-600 dark:text-gray-400">Loading task...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <p className="text-red-600 dark:text-red-400 font-medium mb-2">Couldn't load task</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{error}</p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => location.reload()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
              >
                Retry
              </button>
              <button
                onClick={() => router.push('/tasks')}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Go to Tasks
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <p className="text-gray-700 dark:text-gray-300">Task not found.</p>
          </div>
        </div>
      </div>
    )
  }

  // Transform task data to match AddEditTaskPage format
  const initialData = {
    id: task.id,
    name: task.name,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
    assigneeId: task.assigneeId,
    assigneeName: task.assigneeName,
    clientId: task.clientId,
    clientName: task.clientName,
    projectId: task.projectId,
    projectName: task.projectName,
    category: task.category,
    tags: task.tags || [],
    notes: task.notes,
    blocked: task.blocked || false,
    blockedReason: task.blockedReason,
  }

  return (
    <AddEditTaskPage
      initialData={initialData}
      redirectPath={returnTo}
    />
  )
}
