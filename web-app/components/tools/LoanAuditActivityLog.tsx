'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Clock, User, FileText, AlertCircle, CheckCircle, XCircle, Upload, Edit, Trash2, Filter, TrendingUp, Settings, Eye } from 'lucide-react'

interface LoanAuditActivityLogProps {
  clientId: string
  auditId: string
}

interface Activity {
  id: string
  type: string
  action: string
  user: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  timestamp: string
  details: {
    fieldName?: string
    fieldsChanged?: string[]
    oldValue?: any
    newValue?: any
    oldStatus?: string
    newStatus?: string
    assignmentChanges?: any
    notes?: string
    findingId?: string
    issueSummary?: string
    severity?: string
    attachmentId?: string
    fileName?: string
    category?: string
    checkpointId?: string
    checkpointName?: string
    overallResult?: string
    riskScore?: number
    complianceScore?: number
  }
}

const actionIcons: Record<string, React.ReactNode> = {
  CREATED: <CheckCircle className="w-4 h-4 text-green-600" />,
  STATUS_CHANGED: <AlertCircle className="w-4 h-4 text-blue-600" />,
  ASSIGNMENT_CHANGED: <User className="w-4 h-4 text-indigo-600" />,
  FINDING_ADDED: <FileText className="w-4 h-4 text-orange-600" />,
  FINDING_MODIFIED: <Edit className="w-4 h-4 text-yellow-600" />,
  FINDING_DELETED: <Trash2 className="w-4 h-4 text-red-600" />,
  ATTACHMENT_UPLOADED: <Upload className="w-4 h-4 text-purple-600" />,
  ATTACHMENT_DELETED: <Trash2 className="w-4 h-4 text-red-600" />,
  CHECKPOINT_UPDATED: <CheckCircle className="w-4 h-4 text-green-600" />,
  CHECKPOINT_CREATED: <CheckCircle className="w-4 h-4 text-blue-600" />,
  SCORE_UPDATED: <TrendingUp className="w-4 h-4 text-purple-600" />,
  FIELD_UPDATED: <Settings className="w-4 h-4 text-gray-600" />,
  REVIEWED: <Eye className="w-4 h-4 text-indigo-600" />,
}

export default function LoanAuditActivityLog({ clientId, auditId }: LoanAuditActivityLogProps) {
  const [activities, setActivities] = useState<Activity[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterType, setFilterType] = useState<string>('all')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const loadActivities = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (filterType !== 'all') {
        params.append('actionType', filterType)
      }

      const url = `/api/clients/${clientId}/loan-audits/${auditId}/activity-log?${params.toString()}`
      console.log(`[Activity Log Component] Fetching from: ${url}`)
      
      const response = await fetch(url)
      const responseData = await response.json().catch(() => ({ error: 'Failed to parse response' }))
      
      if (response.ok) {
        const activitiesList = responseData.activities || []
        console.log(`[Activity Log Component] Loaded ${activitiesList.length} activities`)
        setActivities(activitiesList)
      } else {
        console.error(`[Activity Log Component] Failed to load activities (${response.status}):`, responseData)
        setActivities([])
      }
    } catch (error) {
      console.error('Error loading activity log:', error)
    } finally {
      setIsLoading(false)
    }
  }, [clientId, auditId, filterType])

  // Load activities on mount and when dependencies change
  useEffect(() => {
    loadActivities()
  }, [loadActivities])

  // Auto-refresh activity log every 3 seconds to catch new activities (faster updates)
  useEffect(() => {
    const interval = setInterval(() => {
      loadActivities()
    }, 3000) // Refresh every 3 seconds for faster updates

    return () => clearInterval(interval)
  }, [loadActivities])

  // Expose refresh function to parent via custom event
  useEffect(() => {
    const handleRefresh = () => {
      loadActivities()
    }

    // Listen for custom refresh event
    window.addEventListener('loan-audit-activity-refresh', handleRefresh)
    
    return () => {
      window.removeEventListener('loan-audit-activity-refresh', handleRefresh)
    }
  }, [loadActivities])

  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedIds)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedIds(newExpanded)
  }

  const formatUserName = (user: Activity['user']) => {
    if (!user) return 'System'
    if (user.first_name || user.last_name) {
      const firstName = user.first_name || ''
      const lastName = user.last_name || ''
      // Format as "First L." (first name + last initial)
      if (firstName && lastName) {
        return `${firstName} ${lastName.charAt(0)}.`
      }
      return `${firstName}${lastName}`.trim()
    }
    // Extract name from email if no first/last name
    const emailName = user.email.split('@')[0] ?? ''
    return emailName.split('.').map(n => n.charAt(0).toUpperCase() + n.slice(1)).join(' ')
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${month}/${day}/${year} ${hours}:${minutes}`
  }

  const formatActivityDescription = (activity: Activity) => {
    switch (activity.action) {
      case 'CREATED':
        return 'Audit created'
      
      case 'STATUS_CHANGED':
        if (activity.details.oldStatus && activity.details.newStatus) {
          return `Status changed from ${activity.details.oldStatus.replace(/_/g, ' ')} to ${activity.details.newStatus.replace(/_/g, ' ')}`
        }
        return 'Status changed'
      
      case 'ASSIGNMENT_CHANGED':
        if (activity.details.assignmentChanges) {
          const oldName = activity.details.assignmentChanges.oldAssignee?.name || 'Unassigned'
          const newName = activity.details.assignmentChanges.newAssignee?.name || 'Unassigned'
          return `Assigned to ${newName}${oldName !== 'Unassigned' ? ` (was ${oldName})` : ''}`
        }
        return 'Assignment changed'
      
      case 'FINDING_ADDED':
        return `Finding added: ${activity.details.issueSummary || 'N/A'}`
      
      case 'FINDING_MODIFIED':
        return `Finding modified: ${activity.details.issueSummary || 'N/A'}`
      
      case 'FINDING_DELETED':
        return 'Finding deleted'
      
      case 'ATTACHMENT_UPLOADED':
        return `Attachment uploaded: ${activity.details.fileName || 'N/A'}`
      
      case 'ATTACHMENT_DELETED':
        return 'Attachment deleted'
      
      case 'CHECKPOINT_UPDATED':
        const checkpointValue = activity.details.checkpointName || activity.details.checkpointId
        const checkpointName = checkpointValue
          ? String(checkpointValue).replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
          : 'Checkpoint'
        
        const fieldsChanged = activity.details.fieldsChanged || []
        if (fieldsChanged.length > 0) {
          const changes = []
          if (fieldsChanged.includes('status') && activity.details.oldStatus && activity.details.newStatus) {
            changes.push(`status: ${activity.details.oldStatus} → ${activity.details.newStatus}`)
          }
          if (fieldsChanged.includes('documentVerification')) {
            changes.push('document verification updated')
          }
          if (fieldsChanged.includes('timingCompliance')) {
            changes.push('timing compliance updated')
          }
          if (fieldsChanged.includes('notes')) {
            changes.push('notes updated')
          }
          return `${checkpointName} updated${changes.length > 0 ? ` (${changes.join(', ')})` : ''}`
        }
        
        const statusChange = activity.details.oldStatus && activity.details.newStatus
          ? `: ${activity.details.oldStatus} → ${activity.details.newStatus}`
          : activity.details.newStatus
          ? `: ${activity.details.newStatus}`
          : ''
        return `${checkpointName} updated${statusChange}`
      
      case 'CHECKPOINT_CREATED':
        const createdCheckpointValue = activity.details.checkpointName || activity.details.checkpointId
        const createdCheckpointName = createdCheckpointValue
          ? String(createdCheckpointValue).replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
          : 'Checkpoint'
        return `${createdCheckpointName} created`
      
      case 'SCORE_UPDATED':
        const scoreChanges = []
        if (activity.details.oldValue?.overall_result !== activity.details.newValue?.overall_result) {
          const old = activity.details.oldValue?.overall_result || 'N/A'
          const newVal = activity.details.newValue?.overall_result || 'N/A'
          scoreChanges.push(`Result: ${old} → ${newVal}`)
        }
        if (activity.details.oldValue?.risk_score !== activity.details.newValue?.risk_score) {
          const old = activity.details.oldValue?.risk_score ?? 'N/A'
          const newVal = activity.details.newValue?.risk_score ?? 'N/A'
          scoreChanges.push(`Risk Score: ${old} → ${newVal}`)
        }
        if (activity.details.oldValue?.compliance_score !== activity.details.newValue?.compliance_score) {
          const old = activity.details.oldValue?.compliance_score ?? 'N/A'
          const newVal = activity.details.newValue?.compliance_score ?? 'N/A'
          scoreChanges.push(`Compliance Score: ${old} → ${newVal}`)
        }
        return scoreChanges.length > 0 
          ? `Scores updated: ${scoreChanges.join(', ')}`
          : 'Scores updated'
      
      case 'FIELD_UPDATED':
        const fieldName = activity.details.fieldName
          ? activity.details.fieldName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
          : 'Field'
        const oldVal = activity.details.oldValue?.[activity.details.fieldName || '']
        const newVal = activity.details.newValue?.[activity.details.fieldName || '']
        if (oldVal !== undefined && newVal !== undefined) {
          return `${fieldName} updated: ${oldVal} → ${newVal}`
        }
        return `${fieldName} updated`
      
      case 'REVIEWED':
        if (activity.details.newStatus) {
          const reviewAction = activity.details.newStatus === 'APPROVED' 
            ? 'approved'
            : activity.details.newStatus === 'NEEDS_REVISION'
            ? 'revision requested'
            : 'reviewed'
          return `Audit ${reviewAction}`
        }
        return 'Audit reviewed'
      
      default:
        return activity.action.replace(/_/g, ' ')
    }
  }

  const getActionIcon = (action: string) => {
    return actionIcons[action] || <Clock className="w-4 h-4 text-gray-600" />
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
          ))}
        </div>
      </div>
    )
  }

  const uniqueActionTypes = Array.from(new Set(activities.map(a => a.action)))

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Activity Log</h3>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">All Activities</option>
            {uniqueActionTypes.map(type => (
              <option key={type} value={type}>
                {type.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activities.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No activities found
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Reverse chronological list of events:
          </p>
          {activities.map((activity) => {
            return (
              <div
                key={activity.id}
                className="flex items-start gap-3 py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700/30 rounded px-2 -mx-2 transition-colors"
              >
                <div className="flex-shrink-0 mt-0.5">
                  {getActionIcon(activity.action)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 dark:text-white">
                        {formatActivityDescription(activity)}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {formatTimestamp(activity.timestamp)} – {formatUserName(activity.user)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

