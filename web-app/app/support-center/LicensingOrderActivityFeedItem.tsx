'use client'

import { useState } from 'react'
import {
  Mail,
  Send,
  FileText,
  ArrowRight,
  User,
  Paperclip,
  MessageSquare,
  AlertCircle,
  Flag,
  Folder,
  ArrowUp,
  CheckCircle,
  RotateCcw,
  Plus,
  Clock,
  Phone,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import type { ActivityFeedItem as ActivityFeedItemType } from '@/lib/tickets/domain/activity-feed.types'
import { formatRelativeTime } from '@/lib/utils'

interface LicensingOrderActivityFeedItemProps {
  item: ActivityFeedItemType
  onReply?: (item: ActivityFeedItemType) => void
  onExpand?: (item: ActivityFeedItemType) => void
}

export default function LicensingOrderActivityFeedItem({ 
  item, 
  onReply, 
  onExpand 
}: LicensingOrderActivityFeedItemProps) {
  const [expanded, setExpanded] = useState(false)

  const getIcon = () => {
    switch (item.type) {
      case 'email_in':
        return <Mail className="w-4 h-4 text-green-600 dark:text-green-400" />
      case 'email_out':
        return <Send className="w-4 h-4 text-blue-600 dark:text-blue-400" />
      case 'internal_note':
        return <FileText className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
      case 'status_change':
        return <ArrowRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
      case 'assignment_change':
        return <User className="w-4 h-4 text-purple-600 dark:text-purple-400" />
      case 'attachment':
        return <Paperclip className="w-4 h-4 text-gray-600 dark:text-gray-400" />
      case 'comment':
        return <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
      case 'sla_breach':
        return <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
      case 'priority_change':
        return <Flag className="w-4 h-4 text-orange-600 dark:text-orange-400" />
      case 'queue_change':
        return <Folder className="w-4 h-4 text-teal-600 dark:text-teal-400" />
      case 'escalated':
        return <ArrowUp className="w-4 h-4 text-red-600 dark:text-red-400" />
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
      case 'reopened':
        return <RotateCcw className="w-4 h-4 text-blue-600 dark:text-blue-400" />
      case 'created':
        return <Plus className="w-4 h-4 text-gray-600 dark:text-gray-400" />
      case 'call_log':
        return <Phone className="w-4 h-4 text-purple-600 dark:text-purple-400" />
      default:
        return <MessageSquare className="w-4 h-4 text-gray-600 dark:text-gray-400" />
    }
  }

  const getTypeLabel = () => {
    switch (item.type) {
      case 'email_in':
        return 'Email Received'
      case 'email_out':
        return 'Email Sent'
      case 'internal_note':
        return 'Internal Note'
      case 'status_change':
        return 'Status Changed'
      case 'assignment_change':
        return 'Assignment Changed'
      case 'attachment':
        return 'Attachment Added'
      case 'comment':
        return 'Comment'
      case 'sla_breach':
        return 'SLA Breached'
      case 'priority_change':
        return 'Priority Changed'
      case 'queue_change':
        return 'Category Changed'
      case 'escalated':
        return 'Escalated'
      case 'resolved':
        return 'Resolved'
      case 'reopened':
        return 'Reopened'
      case 'created':
        return 'Order Activity'
      case 'call_log':
        return 'Call Logged'
      default:
        return 'Activity'
    }
  }

  const getBackgroundColor = () => {
    switch (item.type) {
      case 'email_in':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      case 'email_out':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
      case 'internal_note':
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
      case 'sla_breach':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      default:
        return 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
    }
  }

  const renderContent = () => {
    if (item.type === 'email_in' || item.type === 'email_out') {
      return (
        <div className="mt-1">
          {item.metadata?.subject && (
            <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
              {item.metadata.subject}
            </div>
          )}
          {item.type === 'email_in' && item.metadata?.from_email && (
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              From: {item.metadata.from_email}
            </div>
          )}
          {item.type === 'email_out' && item.metadata?.to_emails && item.metadata.to_emails.length > 0 && (
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              To: {item.metadata.to_emails.join(', ')}
            </div>
          )}
          {expanded && item.content && (
            <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap bg-gray-50 dark:bg-gray-900 p-3 rounded border border-gray-200 dark:border-gray-700">
              {item.content}
            </div>
          )}
          {!expanded && item.content && (
            <div className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {item.content}
            </div>
          )}
        </div>
      )
    }

    if (item.type === 'status_change' || item.type === 'assignment_change' || 
        item.type === 'priority_change' || item.type === 'queue_change') {
      return (
        <div className="text-sm text-gray-700 dark:text-gray-300 mt-1">
          {item.type === 'status_change' && (
            <>
              <span className="font-medium">Status:</span>{' '}
              <span className="text-gray-500">{item.metadata?.old_value || 'N/A'}</span>
              {' → '}
              <span className="font-semibold">{item.metadata?.new_value || 'N/A'}</span>
            </>
          )}
          {item.type === 'assignment_change' && (
            <>
              <span className="font-medium">Assigned to:</span>{' '}
              <span className="font-semibold">{item.metadata?.new_value || 'Unassigned'}</span>
            </>
          )}
          {item.type === 'priority_change' && (
            <>
              <span className="font-medium">Priority:</span>{' '}
              <span className="text-gray-500">{item.metadata?.old_value || 'N/A'}</span>
              {' → '}
              <span className="font-semibold">{item.metadata?.new_value || 'N/A'}</span>
            </>
          )}
          {item.type === 'queue_change' && (
            <>
              <span className="font-medium">Category:</span>{' '}
              <span className="text-gray-500">{item.metadata?.old_value || 'N/A'}</span>
              {' → '}
              <span className="font-semibold">{item.metadata?.new_value || 'N/A'}</span>
            </>
          )}
        </div>
      )
    }

    if (item.type === 'created') {
      return (
        <div className="text-sm text-gray-700 dark:text-gray-300 mt-1">
          {item.content || 'Order activity'}
        </div>
      )
    }

    if (item.type === 'attachment') {
      return (
        <div className="flex items-center gap-2">
          <Paperclip className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {item.metadata?.filename || 'Attachment'}
          </span>
          {item.metadata?.size_bytes && (
            <span className="text-xs text-gray-500">
              ({(item.metadata.size_bytes / 1024).toFixed(1)} KB)
            </span>
          )}
          {item.metadata?.signed_url && (
            <a
              href={item.metadata.signed_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Download
            </a>
          )}
        </div>
      )
    }

    if (item.type === 'sla_breach') {
      return (
        <div className="text-sm text-red-700 dark:text-red-300">
          {item.metadata?.breach_type === 'first_response' ? 'First Response' : 'Resolution'} SLA breached.
          Target: {item.metadata?.target_minutes || 'N/A'} minutes, 
          Actual: {item.metadata?.actual_minutes || 'N/A'} minutes
        </div>
      )
    }

    // Default: show content
    if (item.content) {
      const needsExpansion = item.content.length > 150
      return (
        <div className={`text-sm text-gray-600 dark:text-gray-400 mt-1 ${expanded ? 'whitespace-pre-wrap' : 'line-clamp-2'}`}>
          {item.content}
        </div>
      )
    }

    return null
  }

  const handleToggleExpand = () => {
    setExpanded(!expanded)
    if (onExpand) {
      onExpand(item)
    }
  }

  const canExpand = item.content && item.content.length > 150

  return (
    <div className={`border-l-4 ${getBackgroundColor()} rounded-r p-3 mb-3 transition-colors`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {getIcon()}
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
              {getTypeLabel()}
            </span>
            {(item.metadata as any)?.source === 'order_activity' && (
              <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                Order
              </span>
            )}
          </div>
          {renderContent()}
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-500 dark:text-gray-400">
            {item.actor_name && (
              <span>{item.actor_name}</span>
            )}
            <span>{formatRelativeTime(item.created_at)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 ml-4">
          {canExpand && (
            <button
              onClick={handleToggleExpand}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3 h-3" />
                  Collapse
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" />
                  Expand
                </>
              )}
            </button>
          )}
          {(item.type === 'email_in' || item.type === 'email_out') && onReply && (
            <button
              onClick={() => onReply(item)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Reply
            </button>
          )}
        </div>
      </div>
    </div>
  )
}




