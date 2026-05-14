'use client'

import { User, Mail, MessageSquare } from 'lucide-react'
import DOMPurify from 'isomorphic-dompurify'
import type { TicketMessage } from '@/lib/tickets/domain/ticket.types'

interface TicketMessageThreadProps {
  ticketId: string
  messages: TicketMessage[]
}

function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return 'Never'
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

export default function TicketMessageThread({
  ticketId,
  messages
}: TicketMessageThreadProps) {
  if (messages.length === 0) {
    return (
      <div className="text-center text-gray-500 dark:text-gray-400 py-12">
        <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No messages yet</p>
        <p className="text-sm mt-2">Start the conversation by sending a message</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {messages.map((message) => {
        const isOutbound = message.direction === 'OUTBOUND'
        const isInternal = message.direction === 'INTERNAL'
        const authorName = message.author_user
          ? `${message.author_user.first_name || ''} ${message.author_user.last_name || ''}`.trim() || message.author_user.email
          : message.author_contact
          ? message.author_contact.name
          : 'System'
        
        const authorEmail = message.author_user?.email || message.author_contact?.email || null

        return (
          <div
            key={message.id}
            className={`flex gap-4 ${
              isOutbound ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            {/* Avatar */}
            <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
              isOutbound
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300'
                : isInternal
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                : 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-300'
            }`}>
              {isInternal ? (
                <MessageSquare className="w-5 h-5" />
              ) : (
                <Mail className="w-5 h-5" />
              )}
            </div>

            {/* Message Content */}
            <div className={`flex-1 ${isOutbound ? 'text-right' : 'text-left'}`}>
              <div className={`inline-block max-w-[80%] rounded-lg p-4 ${
                isOutbound
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-gray-900 dark:text-white border border-blue-200 dark:border-blue-800'
                  : isInternal
                  ? 'bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
                  : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
              }`}>
                {/* Email-like Header */}
                <div className="border-b border-gray-200 dark:border-gray-700 pb-2 mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-gray-900 dark:text-white">{authorName}</span>
                      {authorEmail && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          &lt;{authorEmail}&gt;
                        </span>
                      )}
                      {isInternal && (
                        <span className="text-xs px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded">
                          Internal Note
                        </span>
                      )}
                      {isOutbound && (
                        <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded">
                          ✓ Sent via Email
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatRelativeTime(message.created_at)}
                    </span>
                  </div>
                  {isOutbound && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      <span className="font-medium">To:</span> {message.author_contact?.email || 'Client'}
                    </div>
                  )}
                </div>

                {message.body_html ? (
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(message.body_html || '') }}
                  />
                ) : (
                  <p className="text-sm whitespace-pre-wrap">{message.body_text}</p>
                )}

                {/* Attachments */}
                {message.attachments && message.attachments.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex flex-wrap gap-2">
                      {message.attachments.map((attachment) => (
                        <a
                          key={attachment.id}
                          href={attachment.signed_url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <span>{attachment.filename}</span>
                          {attachment.size_bytes && (
                            <span className="text-gray-500">
                              ({(attachment.size_bytes / 1024).toFixed(1)} KB)
                            </span>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

