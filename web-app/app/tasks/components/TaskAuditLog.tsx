'use client'

import { useState, useEffect } from 'react'
import { ChevronDown, ChevronUp, History } from 'lucide-react'

interface AuditLogEntry {
  id: string
  action: string
  fieldName?: string | null
  oldValue?: string | null
  newValue?: string | null
  actorId?: string | null
  actorName: string
  createdAt: string
}

interface TaskAuditLogProps {
  taskId: string
}

export default function TaskAuditLog({ taskId }: TaskAuditLogProps) {
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    if (isExpanded) {
      fetchAuditLogs()
    }
  }, [taskId, isExpanded])

  const fetchAuditLogs = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tasks/${taskId}`)
      if (response.ok) {
        const task = await response.json()
        setAuditLogs(task.auditLogs || [])
      }
    } catch (error) {
      console.error('Error fetching audit logs:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const formatAction = (entry: AuditLogEntry): string => {
    switch (entry.action) {
      case 'CREATED':
        return 'Task created'
      case 'FIELD_UPDATED':
        if (entry.fieldName) {
          const fieldLabel = entry.fieldName
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim()
          return `${fieldLabel} changed`
        }
        return 'Field updated'
      case 'COMMENT_ADDED':
        return 'Comment added'
      case 'COMMENT_DELETED':
        return 'Comment deleted'
      case 'FILE_UPLOADED':
        return 'File uploaded'
      case 'FILE_DELETED':
        return 'File deleted'
      case 'COMPLETED':
        return 'Task completed'
      case 'CANCELLED':
        return 'Task cancelled'
      default:
        return entry.action.replace(/_/g, ' ').toLowerCase()
    }
  }

  const formatValue = (value: string | null | undefined): string => {
    if (!value || value === 'None') return '—'
    if (value.length > 50) return value.substring(0, 50) + '...'
    return value
  }

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between text-left mb-4"
      >
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <History className="w-5 h-5" />
          Audit Log ({auditLogs.length})
        </h3>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-4 text-gray-500 dark:text-gray-400">Loading audit log...</div>
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
              No audit log entries yet.
            </div>
          ) : (
            auditLogs.map((entry) => (
              <div
                key={entry.id}
                className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 text-sm"
              >
                <div className="flex items-start justify-between gap-4 mb-1">
                  <div className="flex-1">
                    <div className="font-medium text-gray-900 dark:text-white">
                      {formatDate(entry.createdAt)} – {entry.actorName} {formatAction(entry)}
                    </div>
                    {entry.action === 'FIELD_UPDATED' && entry.fieldName && (
                      <div className="mt-2 text-gray-600 dark:text-gray-400 space-y-1">
                        <div>
                          <span className="font-medium">Old:</span> {formatValue(entry.oldValue)}
                        </div>
                        <div>
                          <span className="font-medium">New:</span> {formatValue(entry.newValue)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}





