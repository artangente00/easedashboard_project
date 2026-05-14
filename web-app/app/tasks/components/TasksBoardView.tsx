'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Calendar } from 'lucide-react'
import { getInitials } from '@/lib/project-utils'

interface Task {
  id: string
  name: string
  status: string
  priority: string
  isBlocked: boolean
  dueDate?: string | null
  assigneeName?: string | null
  projectId?: string | null
  clientId?: string | null
  clientName?: string | null
  serviceOrderName?: string | null
  isInternal?: boolean
  internalTaskType?: string | null
  canEdit?: boolean
  project?: {
    id: string
    name: string
    clientName?: string | null
  } | null
}

interface TasksBoardViewProps {
  tasks: Task[]
  onStatusChange: (taskId: string, newStatus: string) => Promise<void>
  onTaskClick: (task: Task) => void
}

const STATUS_COLUMNS = [
  { id: 'NOT_STARTED', label: 'Not Started', bg: '#F3F4F6' },
  { id: 'IN_PROGRESS', label: 'In Progress', bg: '#DBEAFE' },
  { id: 'WAITING',     label: 'Waiting',     bg: '#FEF3C7' },
  { id: 'DONE',        label: 'Done',        bg: '#DCFCE7' },
  { id: 'CANCELLED',   label: 'Cancelled',   bg: '#F3F4F6' },
]

export default function TasksBoardView({ tasks, onStatusChange, onTaskClick }: TasksBoardViewProps) {
  const router = useRouter()
  const [draggedTask, setDraggedTask] = useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null)

  const getPriorityStyle = (priority: string): React.CSSProperties => {
    switch (priority) {
      case 'CRITICAL': return { background: '#FEE2E2', color: '#991B1B' }
      case 'HIGH':     return { background: '#FFEDD5', color: '#9A3412' }
      default:         return { background: '#F3F4F6', color: '#1F2937' }
    }
  }

  const isOverdue = (dueDate: string | null | undefined): boolean => {
    if (!dueDate) return false
    const due = new Date(dueDate)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return due < today
  }

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTask(taskId)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', taskId)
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
    const taskId = e.dataTransfer.getData('text/plain')
    if (draggedTask && draggedTask === taskId) {
      const task = tasks.find((t) => t.id === taskId)
      const canEditTask = task?.canEdit ?? true
      if (canEditTask) {
        await onStatusChange(draggedTask, targetStatus)
      }
    }
    setDraggedTask(null)
    setDragOverColumn(null)
  }

  const tasksByStatus = tasks.reduce((acc, task) => {
    const status = task.status || 'NOT_STARTED'
    if (!acc[status]) acc[status] = []
    acc[status].push(task)
    return acc
  }, {} as Record<string, Task[]>)

  return (
    <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 16 }}>
      {STATUS_COLUMNS.map((column) => {
        const columnTasks = tasksByStatus[column.id] || []
        const isDragOver = dragOverColumn === column.id

        return (
          <div
            key={column.id}
            style={{ flexShrink: 0, width: 300, opacity: isDragOver ? 0.8 : 1 }}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
          >
            {/* Column header */}
            <div style={{ background: column.bg, borderRadius: 6, padding: '10px 12px', marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1F2937' }}>{column.label}</h3>
              <span style={{ fontSize: 12, color: '#6B7280', fontWeight: 500 }}>{columnTasks.length}</span>
            </div>

            {/* Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 200 }}>
              {columnTasks.map((task) => {
                const overdue = isOverdue(task.dueDate)
                const canEditTask = task.canEdit ?? true

                return (
                  <div
                    key={task.id}
                    draggable={canEditTask}
                    onDragStart={(e) => { if (canEditTask) handleDragStart(e, task.id) }}
                    onClick={() => {
                      // Row click navigation disabled per user request
                    }}
                    style={{
                      background: '#FFFFFF', borderRadius: 6,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.08)', border: '1px solid #E5E7EB',
                      padding: 14, cursor: 'default',
                      opacity: draggedTask === task.id ? 0.5 : 1,
                    }}
                  >
                    <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 600, color: '#1F2937' }}>
                      {task.name}
                    </h4>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      {task.projectId && task.project ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/projects/${task.project!.id}`)
                          }}
                          style={{ fontSize: 11, color: '#035F9E', background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                        >
                          {task.project.name}
                        </button>
                      ) : task.clientId ? (
                        <div style={{ fontSize: 11, color: '#6B7280' }}>
                          {task.clientName || 'Unknown'}
                          {task.serviceOrderName && ` • ${task.serviceOrderName}`}
                        </div>
                      ) : task.isInternal ? (
                        <div style={{ fontSize: 11, color: '#6B7280' }}>
                          {task.internalTaskType ? task.internalTaskType.replace(/_/g, ' ') : 'Internal'}
                        </div>
                      ) : null}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ padding: '2px 8px', fontSize: 11, fontWeight: 500, borderRadius: 9999, ...getPriorityStyle(task.priority) }}>
                        {task.priority}
                      </span>

                      {task.dueDate && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: overdue ? '#DC2626' : '#6B7280' }}>
                          <Calendar size={12} color={overdue ? '#DC2626' : '#6B7280'} />
                          {formatDate(task.dueDate)}
                        </div>
                      )}
                    </div>

                    {task.isBlocked && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#DC2626', marginBottom: 8 }}>
                        <AlertCircle size={12} color="#DC2626" />
                        Blocked
                      </div>
                    )}

                    {task.assigneeName && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 24, height: 24, borderRadius: 9999,
                          background: '#DBEAFE', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', fontSize: 10, fontWeight: 600, color: '#1D4ED8',
                        }}>
                          {getInitials(task.assigneeName)}
                        </div>
                        <span style={{ fontSize: 11, color: '#6B7280' }}>{task.assigneeName}</span>
                      </div>
                    )}

                    {overdue && task.status !== 'DONE' && task.status !== 'CANCELLED' && (
                      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#DC2626' }}>
                        <AlertCircle size={12} color="#DC2626" />
                        Overdue
                      </div>
                    )}
                  </div>
                )
              })}

              {columnTasks.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px 0', fontSize: 13, color: '#9CA3AF' }}>
                  No tasks
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
