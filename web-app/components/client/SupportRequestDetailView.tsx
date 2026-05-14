'use client'

import { useState, useEffect, useCallback } from 'react'
import { ArrowLeft, ChevronDown, ChevronUp, Mail as MailIcon, Download, Paperclip, Plus, Clock, MessageSquare } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import SupportProgressBar from './SupportProgressBar'
import SupportRequestComposer from './SupportRequestComposer'
import FileTypeIcon from '@/components/shared/FileTypeIcon'
import type { Ticket, TicketMessage, TicketAttachment } from '@/lib/tickets/domain/ticket.types'
import type { ActivityFeedItem } from '@/lib/tickets/domain/activity-feed.types'
import { getClientFriendlyStatus, getClientStatusColor } from '@/lib/tickets/client-status-mapping'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'
import { formatRelativeTime, formatDateTime, formatFileSize } from '@/lib/utils'
import { toastError, toastSuccess } from '@/components/ui/Toast'
import { useTicketRealtime } from '@/hooks/useTicketRealtime'

interface SupportRequestDetailViewProps {
  ticketId: string
  clientId: string
  onClose: () => void
  onUpdate?: () => void
}

export default function SupportRequestDetailView({
  ticketId,
  clientId,
  onClose,
  onUpdate
}: SupportRequestDetailViewProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [messages, setMessages] = useState<TicketMessage[]>([])
  const [attachments, setAttachments] = useState<TicketAttachment[]>([])
  const [activityLog, setActivityLog] = useState<ActivityFeedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedEmails, setExpandedEmails] = useState<Set<string>>(new Set())

  // Real-time subscription
  useTicketRealtime({
    ticketId,
    onTicketUpdate: (updatedTicket) => {
      if (ticket && updatedTicket.id === ticket.id) {
        setTicket({ ...ticket, ...updatedTicket })
        fetchMessages()
        fetchAttachments()
        fetchActivityLog()
      }
    }
  })

  const fetchTicket = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tickets/${ticketId}`)
      if (response.ok) {
        const data = await response.json()
        setTicket(data)
      } else {
        const error = await response.json().catch(() => ({ error: 'Failed to fetch request' }))
        toastError(error.error || 'Failed to load support request')
      }
    } catch (error) {
      console.error('Error fetching ticket:', error)
      toastError('Failed to load support request. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [ticketId])

  const fetchMessages = useCallback(async () => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}/messages`)
      if (response.ok) {
        const data = await response.json()
        // Filter to only client-visible messages (should already be filtered by API, but double-check)
        setMessages(data.filter((msg: TicketMessage) => msg.is_client_visible))
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
    }
  }, [ticketId])

  const fetchAttachments = useCallback(async () => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}/attachments`)
      if (response.ok) {
        const data = await response.json()
        setAttachments(data)
      }
    } catch (error) {
      console.error('Error fetching attachments:', error)
    }
  }, [ticketId])

  const fetchActivityLog = useCallback(async () => {
    try {
      // Fetch all activities
      const response = await fetch(`/api/tickets/${ticketId}/activity`)
      if (response.ok) {
        const allActivities = await response.json()
        
        // Filter to only client-visible activities
        const clientVisibleActivities = allActivities.filter((activity: ActivityFeedItem) => {
          // Show status changes (will map to client-friendly labels)
          if (activity.type === 'status_change') return true
          // Show ticket lifecycle events
          if (activity.type === 'created' || activity.type === 'resolved' || activity.type === 'reopened') return true
          // Show attachments
          if (activity.type === 'attachment') return true
          // Show client-visible comments (PORTAL messages that are client-visible)
          if (activity.type === 'comment') return true
          // Note: email_in/email_out are shown in Email Activity section, not here
          // Hide all internal operations
          if (activity.type === 'internal_note') return false
          if (activity.type === 'assignment_change') return false
          if (activity.type === 'priority_change') return false
          if (activity.type === 'queue_change') return false
          if (activity.type === 'sla_breach') return false
          if (activity.type === 'escalated') return false
          if (activity.type === 'email_in' || activity.type === 'email_out') return false
          return false
        })
        
        // Sort by date descending (newest first)
        clientVisibleActivities.sort((a: ActivityFeedItem, b: ActivityFeedItem) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
        
        setActivityLog(clientVisibleActivities)
      }
    } catch (error) {
      console.error('Error fetching activity log:', error)
    }
  }, [ticketId])

  useEffect(() => {
    fetchTicket()
    fetchMessages()
    fetchAttachments()
    fetchActivityLog()
  }, [fetchTicket, fetchMessages, fetchAttachments, fetchActivityLog])

  const handleMessageAdded = () => {
    fetchMessages()
    fetchTicket()
    fetchAttachments()
    fetchActivityLog()
    onUpdate?.()
  }

  const handleAttachmentUpload = async (files: File[]) => {
    try {
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
          toastError(`File "${file.name}" is too large. Maximum size is 10MB.`)
          continue
        }

        const formData = new FormData()
        formData.append('file', file)
        // Upload as ticket-level attachment (no messageId)

        const uploadResponse = await fetch(`/api/tickets/${ticketId}/attachments`, {
          method: 'POST',
          body: formData
        })

        if (!uploadResponse.ok) {
          const error = await uploadResponse.json().catch(() => ({ error: 'Failed to upload file' }))
          toastError(error.error || `Failed to upload ${file.name}`)
        }
      }

      toastSuccess('Attachment(s) uploaded successfully')
      fetchAttachments()
      fetchActivityLog()
    } catch (error: any) {
      console.error('Error uploading attachments:', error)
      toastError('Failed to upload attachment(s). Please try again.')
    }
  }

  const toggleEmailExpanded = (messageId: string) => {
    setExpandedEmails(prev => {
      const next = new Set(prev)
      if (next.has(messageId)) {
        next.delete(messageId)
      } else {
        next.add(messageId)
      }
      return next
    })
  }

  const getOriginLabel = (source: string | null | undefined): string => {
    if (!source) return 'Portal'
    switch (source) {
      case 'PORTAL':
        return 'Self Service Portal'
      case 'EMAIL':
        return 'Email'
      default:
        return 'Portal'
    }
  }

  // Separate comments (portal) from email activity
  const comments = messages.filter(msg => msg.source === 'PORTAL')
  const emailActivity = messages.filter(msg => msg.source === 'EMAIL').sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading support request...</p>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">Support request not found</p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  const clientStatus = getClientFriendlyStatus(ticket.status)
  const statusColor = getClientStatusColor(clientStatus)
  const isClosed = ticket.status === 'CLOSED' || ticket.status === 'RESOLVED'

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 dark:text-gray-400">Manage Cases</span>
                <span className="text-gray-400">›</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  Case {ticket.id.substring(0, 8)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Closed Banner */}
        {isClosed && (
          <div className="mt-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3 flex items-center justify-between">
            <p className="text-sm text-orange-800 dark:text-orange-200">
              This case has been closed and cannot be updated. Still need help? Create a new related case for assistance.
            </p>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mt-4">
          <SupportProgressBar status={ticket.status} firstResponseAt={ticket.first_response_at ?? null} />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Details */}
            <div className="lg:col-span-3">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 p-6">
                {/* Enhanced Header with Accent Bar */}
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Details</h3>
                </div>

                <div className="space-y-4">
                  {/* Case Information Section */}
                  <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Case Information</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Case Number
                        </label>
                        <p className="text-base font-semibold text-gray-900 dark:text-white font-mono">
                          {ticket.id.substring(0, 8)}
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Status
                        </label>
                        <div className="mt-1">
                          <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${statusColor}`}>
                            {clientStatus}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Category
                        </label>
                        <p className="text-base font-semibold text-gray-900 dark:text-white">
                          {ticket.category ? getServiceName(ticket.category) : 'Other'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Request Details Section */}
                  <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Request Details</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Origin
                        </label>
                        <p className="text-base font-semibold text-gray-900 dark:text-white">
                          {(() => {
                            // Determine origin from first message source, or default to PORTAL
                            const firstMessage = messages.length > 0 ? messages[0] : null
                            const originSource = firstMessage?.source || 'PORTAL'
                            return getOriginLabel(originSource)
                          })()}
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Subject
                        </label>
                        <p className="text-base font-semibold text-gray-900 dark:text-white break-words">
                          {ticket.subject}
                        </p>
                      </div>
                      {ticket.description && (
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                            Description
                          </label>
                          <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap break-words leading-relaxed">
                            {ticket.description}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Timeline Section */}
                  <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Timeline</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Created Date
                        </label>
                        <p className="text-base font-semibold text-gray-900 dark:text-white">
                          {formatDateTime(ticket.created_at)}
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                          Last Updated Date
                        </label>
                        <p className="text-base font-semibold text-gray-900 dark:text-white">
                          {formatDateTime(ticket.updated_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Column: Comments */}
            <div className="lg:col-span-5 flex flex-col h-full">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md flex flex-col h-full">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Comments
                  </h3>
                </div>

                {/* Comments List - Scrollable with fixed height */}
                <div className="flex-1 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700 min-h-0">
                  {comments.length === 0 ? (
                    <div className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                      <p>No comments yet. Start the conversation below.</p>
                    </div>
                  ) : (
                    comments.map((message) => {
                      const authorName = message.author_contact?.name || 
                                        (message.author_user 
                                          ? `${message.author_user.first_name || ''} ${message.author_user.last_name || ''}`.trim() || message.author_user.email
                                          : 'Unknown')
                      
                      return (
                        <div key={message.id} className="px-6 py-4">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {authorName}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {formatDateTime(message.created_at)}
                              </p>
                            </div>
                          </div>
                          <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                            {message.body_text}
                          </div>
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {message.attachments.map((attachment) => (
                                <a
                                  key={attachment.id}
                                  href={attachment.signed_url || '#'}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                  <Paperclip className="w-4 h-4" />
                                  <span>{attachment.filename}</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Composer - Only show if not closed - Fixed at bottom */}
                {!isClosed && (
                  <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700">
                    <SupportRequestComposer ticketId={ticketId} onMessageAdded={handleMessageAdded} />
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Attachments and Activity Log */}
            <div className="lg:col-span-4 flex flex-col gap-6 h-full">
              {/* Attachments Section */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md flex-shrink-0 flex flex-col" style={{ maxHeight: '400px' }}>
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Attachments
                  </h3>
                  {!isClosed && !isClientViewer && (
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || [])
                          if (files.length > 0) {
                            handleAttachmentUpload(files)
                          }
                          e.target.value = '' // Reset input
                        }}
                        className="hidden"
                        disabled={isClientViewer}
                      />
                      <div className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                        <Plus className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      </div>
                    </label>
                  )}
                </div>
                <div className="overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700 flex-1 min-h-0">
                  {attachments.length === 0 ? (
                    <div className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                      <p className="text-sm">No attachments</p>
                    </div>
                  ) : (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">File Name</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Created Date</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {attachments.map((attachment) => (
                          <tr key={attachment.id}>
                            <td className="px-6 py-2">
                              <div className="flex flex-col items-center gap-1">
                                <div className="flex-shrink-0">
                                  <FileTypeIcon fileName={attachment.filename} className="w-7 h-7" />
                                </div>
                                <span className="text-sm text-gray-900 dark:text-white break-words text-center leading-tight">{attachment.filename}</span>
                              </div>
                            </td>
                            <td className="px-6 py-2 text-gray-500 dark:text-gray-400 text-xs leading-tight">
                              {new Date(attachment.created_at).toLocaleString()}
                            </td>
                            <td className="px-6 py-2">
                              <a
                                href={attachment.signed_url || '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                              >
                                <Download className="w-4 h-4" />
                                Download
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Activity Log Section - Fills remaining space with scrolling */}
              <div className="flex-1 flex flex-col min-h-0">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md flex flex-col h-full">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Activity Log
                    </h3>
                  </div>
                  <div className="flex-1 overflow-y-auto min-h-0">
                    {activityLog.length === 0 ? (
                      <div className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                        <p className="text-sm">No activity to display</p>
                      </div>
                    ) : (
                      <div className="p-6 space-y-3">
                        {activityLog.map((activity) => {
                          let activityText = ''
                          let activityIcon = null

                          if (activity.type === 'status_change') {
                            const oldStatus = activity.metadata?.old_value as string || ''
                            const newStatus = activity.metadata?.new_value as string || ''
                            const oldClientStatus = oldStatus ? getClientFriendlyStatus(oldStatus as any) : null
                            const newClientStatus = newStatus ? getClientFriendlyStatus(newStatus as any) : null
                            
                            if (oldClientStatus && newClientStatus && oldClientStatus !== newClientStatus) {
                              activityText = `Status changed from "${oldClientStatus}" to "${newClientStatus}"`
                            } else if (newClientStatus) {
                              activityText = `Status changed to "${newClientStatus}"`
                            } else {
                              activityText = 'Status changed'
                            }
                            activityIcon = <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>
                          } else if (activity.type === 'created') {
                            activityText = 'Support request created'
                            activityIcon = <div className="w-2 h-2 rounded-full bg-green-500 mt-2"></div>
                          } else if (activity.type === 'resolved') {
                            activityText = 'Support request resolved'
                            activityIcon = <div className="w-2 h-2 rounded-full bg-green-500 mt-2"></div>
                          } else if (activity.type === 'reopened') {
                            activityText = 'Support request reopened'
                            activityIcon = <div className="w-2 h-2 rounded-full bg-yellow-500 mt-2"></div>
                          } else if (activity.type === 'attachment') {
                            const filename = activity.metadata?.filename as string || 'file'
                            activityText = `Attachment "${filename}" added`
                            activityIcon = <Paperclip className="w-4 h-4 text-gray-400 mt-1" />
                          } else if (activity.type === 'comment') {
                            const authorName = activity.actor_name || 'Someone'
                            activityText = `Comment added by ${authorName}`
                            activityIcon = <MessageSquare className="w-4 h-4 text-gray-400 mt-1" />
                          }

                          if (!activityText) return null

                          return (
                            <div key={activity.id} className="flex items-start gap-3 pb-3 border-b border-gray-200 dark:border-gray-700 last:border-0 last:pb-0">
                              <div className="flex-shrink-0">
                                {activityIcon}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-gray-900 dark:text-white">
                                  {activityText}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  {formatDateTime(activity.created_at)}
                                </p>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Email Activity Section - Full Width at Bottom */}
          <div className="w-full">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Email Activity
                </h3>
              </div>
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {emailActivity.length === 0 ? (
                  <div className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    <p className="text-sm">No email activity</p>
                  </div>
                ) : (
                  emailActivity.map((message, index) => {
                    const isExpanded = expandedEmails.has(message.id)
                    const fromEmail = message.email_parsed_from || 
                                     message.author_contact?.email || 
                                     message.author_user?.email || 
                                     'Unknown'
                    const toEmails = message.email_parsed_to || []
                    const direction = message.direction
                    const isInbound = direction === 'INBOUND'
                    
                    // Use ticket subject for email thread
                    const emailSubject = ticket.subject

                    return (
                      <div key={message.id} className="relative">
                        {/* Thread Line */}
                        {index < emailActivity.length - 1 && (
                          <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gray-300 dark:bg-gray-600"></div>
                        )}
                        
                        <div className="px-6 py-4">
                          {/* Email Header */}
                          <div className="flex items-start gap-3">
                            <div className={`mt-1 p-2 rounded-full ${isInbound ? 'bg-green-100 dark:bg-green-900/20' : 'bg-blue-100 dark:bg-blue-900/20'}`}>
                              <MailIcon className={`w-4 h-4 ${isInbound ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {emailSubject}
                                  </p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    {isInbound ? 'emailed' : 'sent to'} {isInbound ? fromEmail : (toEmails.join(', ') || 'client')}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 ml-4">
                                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                    {formatDateTime(message.created_at)}
                                  </span>
                                  <button
                                    onClick={() => toggleEmailExpanded(message.id)}
                                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="w-4 h-4 text-gray-500" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-gray-500" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              {/* Expanded Email Details */}
                              {isExpanded && (
                                <div className="mt-4 space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                                  <div>
                                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400">From Address</label>
                                    <p className="text-sm text-gray-900 dark:text-white">{fromEmail}</p>
                                  </div>
                                  {toEmails.length > 0 && (
                                    <div>
                                      <label className="text-xs font-medium text-gray-500 dark:text-gray-400">To Address</label>
                                      <p className="text-sm text-gray-900 dark:text-white">{toEmails.join(', ')}</p>
                                    </div>
                                  )}
                                  <div>
                                    <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Text Body</label>
                                    <div className="mt-1 p-3 bg-gray-50 dark:bg-gray-900 rounded text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap max-h-64 overflow-y-auto">
                                      {message.body_text}
                                    </div>
                                  </div>
                                  <div>
                                    <button className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                                      View Details
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}



