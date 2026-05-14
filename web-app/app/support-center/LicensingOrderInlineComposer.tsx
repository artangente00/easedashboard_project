'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, FileText, Mail, ChevronUp, ChevronDown, X, Loader2, MessageSquare, Paperclip } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import TicketReplyBox from '@/components/tickets/TicketReplyBox'
import { formatRelativeTime } from '@/lib/utils'
import { toastError, toastSuccess } from '@/components/ui/Toast'

interface LicensingOrderInlineComposerProps {
  orderId: string
  clientId: string
  order?: {
    state?: string
    licenseName?: string
    licenseType?: string | null
    clientName?: string
  }
  onMessageAdded: () => void
  onReplyToItem?: (item: any) => void
  replyContext?: {
    originalMessage?: string
    originalAuthor?: string
    originalDate?: string
    quoteOriginal?: boolean
  }
  mode?: 'post' | 'email' | 'note' | 'comment'
  onModeChange?: (mode: 'post' | 'email' | 'note' | 'comment') => void
  activeFilter?: 'all' | 'emails' | 'internal_notes' | 'comments'
}

export default function LicensingOrderInlineComposer({
  orderId,
  clientId,
  order,
  onMessageAdded,
  onReplyToItem,
  replyContext,
  mode,
  onModeChange,
  activeFilter = 'all'
}: LicensingOrderInlineComposerProps) {
  const { user } = useAuth()
  const [linkedTicketId, setLinkedTicketId] = useState<string | null>(null)
  const [loadingTicket, setLoadingTicket] = useState(false)
  const [creatingTicket, setCreatingTicket] = useState(false)
  const [activeTab, setActiveTab] = useState<'reply' | 'note' | 'comment'>('reply')
  const [recentClientEmail, setRecentClientEmail] = useState<any | null>(null)
  const [showContextEmail, setShowContextEmail] = useState(true)
  const [loadingContext, setLoadingContext] = useState(false)
  const isEase = user?.isEaseTeam || false
  const composerRef = useRef<HTMLDivElement>(null)

  // Find or create linked ticket
  useEffect(() => {
    ensureLinkedTicket()
  }, [orderId, clientId])

  // Handle mode prop changes
  useEffect(() => {
    if (mode === 'post' || mode === 'note') {
      setActiveTab('note')
      setTimeout(() => {
        composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    } else if (mode === 'email') {
      setActiveTab('reply')
      setTimeout(() => {
        composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    } else if (mode === 'comment') {
      setActiveTab('comment')
      setTimeout(() => {
        composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    }
  }, [mode])

  // Fetch most recent client email for context
  useEffect(() => {
    if (activeTab === 'reply' && !replyContext && linkedTicketId) {
      fetchRecentClientEmail()
    }
  }, [linkedTicketId, activeTab, replyContext])

  const ensureLinkedTicket = async () => {
    try {
      setLoadingTicket(true)
      
      // Try to find existing AUTO_COMPANY_LICENSE_ORDER ticket
      const response = await fetch(`/api/tickets?relatedType=AUTO_COMPANY_LICENSE_ORDER&relatedId=${orderId}`)
      if (response.ok) {
        const tickets = await response.json()
        if (tickets && tickets.length > 0) {
          setLinkedTicketId(tickets[0].id)
          return tickets[0].id
        }
      }
      
      // No ticket found - will create one when needed
      setLinkedTicketId(null)
      return null
    } catch (error) {
      console.error('Error finding linked ticket:', error)
      return null
    } finally {
      setLoadingTicket(false)
    }
  }

  const createLinkedTicket = async (): Promise<string | null> => {
    try {
      setCreatingTicket(true)
      
      // Build ticket subject
      const subjectParts = ['License Order']
      if (order?.state && order?.licenseName) {
        subjectParts.push(`${order.state} ${order.licenseName}`)
        if (order.licenseType) {
          subjectParts.push(`(${order.licenseType})`)
        }
      }
      const ticketSubject = subjectParts.join(' ')
      
      // Build description
      const ticketDescription = `Company Licensing Order for ${order?.state || ''} ${order?.licenseName || ''}${order?.licenseType ? ` (${order.licenseType})` : ''}`
      
      // Create ticket (API will handle user ID conversion)
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          contact_id: null,
          subject: ticketSubject,
          description: ticketDescription,
          priority: 'NORMAL',
          category: 'company-licensing',
          status: 'NEW',
          related_type: 'AUTO_COMPANY_LICENSE_ORDER',
          related_id: orderId,
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to create ticket' }))
        throw new Error(errorData.error || 'Failed to create ticket')
      }

      const ticket = await response.json()
      setLinkedTicketId(ticket.id)
      toastSuccess('Ticket created for email sending')
      return ticket.id
    } catch (error: any) {
      console.error('Error creating linked ticket:', error)
      toastError(error.message || 'Failed to create ticket')
      return null
    } finally {
      setCreatingTicket(false)
    }
  }

  const fetchRecentClientEmail = async () => {
    if (!linkedTicketId) return
    setLoadingContext(true)
    try {
      const response = await fetch(`/api/tickets/${linkedTicketId}/messages`)
      if (response.ok) {
        const messages = await response.json()
        const inboundMessages = messages.filter((m: any) => m.direction === 'INBOUND')
        if (inboundMessages.length > 0) {
          const sorted = inboundMessages.sort((a: any, b: any) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
          setRecentClientEmail(sorted[0])
        }
      }
    } catch (error) {
      console.error('Error fetching recent client email:', error)
    } finally {
      setLoadingContext(false)
    }
  }

  const handleEmailClick = async () => {
    if (!linkedTicketId) {
      // Create ticket first
      const ticketId = await createLinkedTicket()
      if (!ticketId) {
        return // Error creating ticket
      }
    }
    setActiveTab('reply')
    onModeChange?.('email')
    setTimeout(() => {
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }

  const handleNoteClick = async () => {
    if (!linkedTicketId) {
      // Create ticket first
      const ticketId = await createLinkedTicket()
      if (!ticketId) {
        return // Error creating ticket
      }
    }
    setActiveTab('note')
    onModeChange?.('note')
    setTimeout(() => {
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }

  const handleCommentClick = async () => {
    if (!linkedTicketId) {
      // Create ticket first
      const ticketId = await createLinkedTicket()
      if (!ticketId) {
        return // Error creating ticket
      }
    }
    setActiveTab('comment')
    onModeChange?.('comment')
    setTimeout(() => {
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }

  const handleMessageAdded = async () => {
    // Refresh linked ticket in case it was just created
    await ensureLinkedTicket()
    onMessageAdded()
  }

  if (loadingTicket) {
    return (
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400 mr-2" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Loading...</span>
        </div>
      </div>
    )
  }

  if (!linkedTicketId && !creatingTicket) {
    // Show prompt to create ticket for email/note functionality
    return (
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm text-blue-800 dark:text-blue-200 mb-3">
            Create a ticket to send emails and internal notes for this order.
          </p>
          <button
            onClick={createLinkedTicket}
            disabled={creatingTicket}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium flex items-center gap-2"
          >
            {creatingTicket ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Create Ticket
              </>
            )}
          </button>
        </div>
      </div>
    )
  }

  if (creatingTicket || !linkedTicketId) {
    return (
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400 mr-2" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Creating ticket...</span>
        </div>
      </div>
    )
  }

  // If not EASE team, only show reply tab
  if (!isEase) {
    return (
      <div id="inline-composer" ref={composerRef} className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <TicketReplyBox
          ticketId={linkedTicketId}
          clientId={clientId}
          ticket={{
            subject: `License Order: ${order?.state || ''} ${order?.licenseName || ''}`,
            client: { name: order?.clientName || '', email: null, primary_contact_email: null }
          }}
          onMessageAdded={handleMessageAdded}
          replyContext={replyContext}
        />
      </div>
    )
  }

  // When Comments filter is active, only show comment composer (no tabs)
  if (activeFilter === 'comments') {
    return (
      <div id="inline-composer" ref={composerRef} className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <CommentBox
          ticketId={linkedTicketId}
          onMessageAdded={handleMessageAdded}
          replyContext={replyContext}
        />
      </div>
    )
  }

  // When Internal Notes filter is active, only show internal note composer (no tabs)
  if (activeFilter === 'internal_notes') {
    return (
      <div id="inline-composer" ref={composerRef} className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <TicketReplyBox
          ticketId={linkedTicketId}
          clientId={clientId}
          ticket={{
            subject: `License Order: ${order?.state || ''} ${order?.licenseName || ''}`,
            client: { name: order?.clientName || '', email: null, primary_contact_email: null }
          }}
          onMessageAdded={handleMessageAdded}
          forceInternal={true}
        />
      </div>
    )
  }

  // When Emails filter is active, only show email composer (no tabs)
  if (activeFilter === 'emails') {
    return (
      <div id="inline-composer" ref={composerRef} className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        {/* Context Email Display */}
        {recentClientEmail && showContextEmail && !replyContext && (
          <div className="mb-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
            <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  Most Recent Client Email
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatRelativeTime(recentClientEmail.created_at)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowContextEmail(!showContextEmail)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  aria-label={showContextEmail ? 'Collapse' : 'Expand'}
                >
                  {showContextEmail ? (
                    <ChevronUp className="w-4 h-4 text-gray-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  )}
                </button>
                <button
                  onClick={() => setShowContextEmail(false)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  aria-label="Hide context"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              </div>
            </div>
            {showContextEmail && (
              <div className="p-3">
                <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                  From: {recentClientEmail.author_contact?.email || recentClientEmail.author_user?.email || 'Unknown'}
                </div>
                <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap line-clamp-3">
                  {recentClientEmail.body_text}
                </div>
              </div>
            )}
          </div>
        )}
        <TicketReplyBox
          ticketId={linkedTicketId}
          clientId={clientId}
          ticket={{
            subject: `License Order: ${order?.state || ''} ${order?.licenseName || ''}`,
            client: { name: order?.clientName || '', email: null, primary_contact_email: null }
          }}
          onMessageAdded={handleMessageAdded}
          replyContext={replyContext}
        />
      </div>
    )
  }

  // Default: Show all tabs when "All Updates" is selected
  return (
    <div id="inline-composer" ref={composerRef} className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
      {/* Tabs */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={handleEmailClick}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'reply'
              ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          <Send className="w-4 h-4" />
          Reply to Client
        </button>
        <button
          onClick={handleCommentClick}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'comment'
              ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Comment
        </button>
        <button
          onClick={handleNoteClick}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'note'
              ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          <FileText className="w-4 h-4" />
          Internal Note
        </button>
      </div>

      {/* Context Email Display */}
      {activeTab === 'reply' && recentClientEmail && showContextEmail && !replyContext && (
        <div className="mb-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Most Recent Client Email
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatRelativeTime(recentClientEmail.created_at)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowContextEmail(!showContextEmail)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                aria-label={showContextEmail ? 'Collapse' : 'Expand'}
              >
                {showContextEmail ? (
                  <ChevronUp className="w-4 h-4 text-gray-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                )}
              </button>
              <button
                onClick={() => setShowContextEmail(false)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                aria-label="Hide context"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          </div>
          {showContextEmail && (
            <div className="p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                From: {recentClientEmail.author_contact?.email || recentClientEmail.author_user?.email || 'Unknown'}
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap line-clamp-3">
                {recentClientEmail.body_text}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reply Box */}
      {activeTab === 'reply' && (
        <TicketReplyBox
          ticketId={linkedTicketId}
          clientId={clientId}
          ticket={{
            subject: `License Order: ${order?.state || ''} ${order?.licenseName || ''}`,
            client: { name: order?.clientName || '', email: null, primary_contact_email: null }
          }}
          onMessageAdded={handleMessageAdded}
          replyContext={replyContext}
        />
      )}

      {/* Comment Box */}
      {activeTab === 'comment' && (
        <CommentBox
          ticketId={linkedTicketId}
          onMessageAdded={handleMessageAdded}
          replyContext={replyContext}
        />
      )}

      {/* Internal Note Box */}
      {activeTab === 'note' && (
        <TicketReplyBox
          ticketId={linkedTicketId}
          clientId={clientId}
          ticket={{
            subject: `License Order: ${order?.state || ''} ${order?.licenseName || ''}`,
            client: { name: order?.clientName || '', email: null, primary_contact_email: null }
          }}
          onMessageAdded={handleMessageAdded}
          forceInternal={true}
        />
      )}
    </div>
  )
}

// Comment Box Component - Creates client-visible comments
function CommentBox({ 
  ticketId, 
  onMessageAdded,
  replyContext 
}: { 
  ticketId: string | null
  onMessageAdded: () => void
  replyContext?: {
    originalMessage?: string
    originalAuthor?: string
    originalDate?: string
    quoteOriginal?: boolean
  }
}) {
  const { user } = useAuth()
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [attachments, setAttachments] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Pre-fill message with reply context if provided
  useEffect(() => {
    if (replyContext?.originalMessage && !message) {
      if (replyContext.quoteOriginal) {
        // Plain text quoting for comments
        const quotedMessage = `\n\n--- Original Message ---\nFrom: ${replyContext.originalAuthor || 'Unknown'}\nDate: ${replyContext.originalDate || 'Unknown'}\n\n${replyContext.originalMessage}`
        setMessage(quotedMessage)
      }
    }
  }, [replyContext, message])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticketId || !message.trim()) return

    try {
      setSubmitting(true)

      // Create comment (INTERNAL direction with is_client_visible: true)
      // Use plain text for both body_text and body_html since we're using a textarea
      const messageText = message.trim()

      const response = await fetch(`/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body_text: messageText,
          body_html: null, // Plain text comment
          direction: 'INTERNAL',
          is_client_visible: true // Client-visible comment
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to create comment' }))
        throw new Error(errorData.error || 'Failed to create comment')
      }

      // Upload attachments if any
      if (attachments.length > 0) {
        const messageData = await response.json()
        for (const file of attachments) {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('messageId', messageData.id)

          await fetch(`/api/tickets/${ticketId}/attachments`, {
            method: 'POST',
            body: formData
          })
        }
      }

      // Clear form
      setMessage('')
      setAttachments([])
      toastSuccess('Comment added successfully')
      onMessageAdded()
    } catch (error: any) {
      console.error('Error creating comment:', error)
      toastError(error.message || 'Failed to create comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setAttachments(prev => [...prev, ...files])
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
      {/* Comment Header */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-green-50 dark:bg-green-900/20">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-green-700 dark:text-green-300" />
          <span className="text-sm font-medium text-green-800 dark:text-green-200">
            Add Comment (Visible to Client)
          </span>
        </div>
      </div>

      {/* Message Body */}
      <div className="p-4">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a comment..."
          rows={6}
          disabled={submitting}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
        />
      </div>

      {/* Attachments */}
      {attachments.length > 0 && (
        <div className="px-4 pb-2">
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, index) => (
              <div key={index} className="flex items-center gap-2 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm">
                <FileText className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                <span className="text-gray-700 dark:text-gray-300">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(index)}
                  className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex items-center justify-between">
        <label className="cursor-pointer p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors">
          <Paperclip className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <input
            type="file"
            multiple
            onChange={handleFileSelect}
            ref={fileInputRef}
            className="hidden"
          />
        </label>
        <button
          type="submit"
          disabled={submitting || !message.trim()}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-medium"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Posting...' : 'Post Comment'}
        </button>
      </div>
    </form>
  )
}

