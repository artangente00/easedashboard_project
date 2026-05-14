'use client'

import { useState } from 'react'
import {
  Mail,
  Send,
  FileText,
  ArrowRight,
  User,
  Paperclip,
  Phone,
  MessageSquare,
  AlertCircle,
  Flag,
  Folder,
  ArrowUp,
  CheckCircle,
  RotateCcw,
  Plus,
  Clock
} from 'lucide-react'
import type { ActivityFeedItem as ActivityFeedItemType } from '@/lib/tickets/domain/activity-feed.types'
import { formatRelativeTime } from '@/lib/utils'

interface ActivityFeedItemProps {
  item: ActivityFeedItemType
  onReply?: (item: ActivityFeedItemType) => void
  onExpand?: (item: ActivityFeedItemType) => void
}

export default function ActivityFeedItem({ item, onReply, onExpand }: ActivityFeedItemProps) {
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
        return 'Ticket Created'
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
    if (item.type === 'email_in') {
      return (
        <div className="mt-1">
          {item.metadata?.subject && (
            <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
              {item.metadata.subject}
            </div>
          )}
          {item.metadata?.from_email && (
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
              From: {item.metadata.from_email}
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
    
    if (item.type === 'email_out') {
      return (
        <div className="mt-1">
          {item.metadata?.subject && (
            <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
              {item.metadata.subject}
            </div>
          )}
          {item.metadata?.to_emails && item.metadata.to_emails.length > 0 && (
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
          <span className="font-medium">Ticket</span>{' '}
          <span className="text-gray-900 dark:text-white font-semibold">"{item.content || 'Untitled'}"</span>{' '}
          <span>created</span>
        </div>
      )
    }

    if (item.type === 'call_log') {
      return (
        <div className="mt-1">
          {item.metadata?.subject && (
            <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
              {item.metadata.subject}
            </div>
          )}
          <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
            {item.metadata?.call_type && (
              <div>Type: {item.metadata.call_type}</div>
            )}
            {item.metadata?.duration_minutes && (
              <div>Duration: {item.metadata.duration_minutes} minutes</div>
            )}
            {item.metadata?.outcome && (
              <div>Outcome: {item.metadata.outcome}</div>
            )}
          </div>
          {expanded && item.metadata?.notes && (
            <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap bg-gray-50 dark:bg-gray-900 p-3 rounded border border-gray-200 dark:border-gray-700">
              {item.metadata.notes}
            </div>
          )}
          {!expanded && item.metadata?.notes && (
            <div className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mt-1">
              {item.metadata.notes}
            </div>
          )}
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
      return (
        <div className={`text-sm text-gray-600 dark:text-gray-400 mt-1 ${expanded ? 'whitespace-pre-wrap' : 'line-clamp-2'}`}>
          {item.content}
        </div>
      )
    }

    return null
  }

  const canExpand = (item.content || item.metadata?.notes) && (
    item.type === 'email_in' || 
    item.type === 'email_out' || 
    item.type === 'internal_note' ||
    item.type === 'comment' ||
    item.type === 'call_log'
  )

  return (
    <div className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors border-l-2 border-transparent hover:border-blue-200 dark:hover:border-blue-800">
      <div className="flex items-start gap-3">
        {/* Icon - smaller and more subtle */}
        <div className="flex-shrink-0 mt-1">
          <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
            {getIcon()}
          </div>
        </div>

        {/* Content - Salesforce style */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {/* Actor name - prominent */}
              {item.actor_name && (
                <div className="text-sm font-semibold text-gray-900 dark:text-white mb-0.5">
                  {item.actor_name}
                </div>
              )}
              
              {/* Action description */}
              <div className="text-sm text-gray-700 dark:text-gray-300">
                {getTypeLabel()}
                {item.type === 'email_out' && (item.metadata?.agent_name || item.actor_name) && (
                  <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                    Email sent by {item.metadata?.agent_name || item.actor_name}
                  </span>
                )}
                {item.type === 'internal_note' && (
                  <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300">
                    Internal Note
                  </span>
                )}
              </div>
              
              {/* Content preview */}
              {renderContent()}

              {/* Attachments indicator */}
              {item.metadata?.has_attachments && item.metadata.attachment_count && item.metadata.attachment_count > 0 && (
                <div className="mt-2 flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                  <Paperclip className="w-3 h-3" />
                  <span>{item.metadata.attachment_count} attachment{item.metadata.attachment_count > 1 ? 's' : ''}</span>
                </div>
              )}

              {/* Expand/Collapse and Reply buttons */}
              <div className="flex items-center gap-2 mt-2">
                {canExpand && (
                  <button
                    onClick={() => setExpanded(!expanded)}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {expanded ? 'Collapse' : 'Expand'}
                  </button>
                )}
                {item.type === 'email_in' && onReply && (
                  <button
                    onClick={() => onReply(item)}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Reply
                  </button>
                )}
              </div>
            </div>
            
            {/* Timestamp - right aligned, subtle */}
            <div className="flex-shrink-0 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap" title={new Date(item.created_at).toLocaleString()}>
              {formatRelativeTime(item.created_at)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

