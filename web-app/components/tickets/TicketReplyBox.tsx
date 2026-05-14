'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, Paperclip, Eye, EyeOff, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import RichTextEditor from './RichTextEditor'

interface TicketReplyBoxProps {
  ticketId: string
  clientId: string
  ticket?: {
    subject?: string
    contact?: { name: string; email: string } | null
    client?: { name: string; email?: string | null; primary_contact_email?: string | null }
  }
  onMessageAdded: () => void
  forceInternal?: boolean
  replyContext?: {
    originalMessage?: string
    originalAuthor?: string
    originalDate?: string
    quoteOriginal?: boolean
  }
}

export default function TicketReplyBox({
  ticketId,
  clientId,
  ticket,
  onMessageAdded,
  forceInternal = false,
  replyContext
}: TicketReplyBoxProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [message, setMessage] = useState('')
  const [isInternal, setIsInternal] = useState(forceInternal)
  const [submitting, setSubmitting] = useState(false)
  const [attachments, setAttachments] = useState<File[]>([])
  const [showCc, setShowCc] = useState(false)
  const [showBcc, setShowBcc] = useState(false)
  const [ccEmails, setCcEmails] = useState<string>('')
  const [bccEmails, setBccEmails] = useState<string>('')
  const [isDragging, setIsDragging] = useState(false)
  const [clientContacts, setClientContacts] = useState<Array<{ id: string; name: string; email: string }>>([])
  const [selectedContactEmail, setSelectedContactEmail] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropZoneRef = useRef<HTMLDivElement>(null)
  const isEase = user?.isEaseTeam || false

  // Pre-fill message with reply context if provided
  useEffect(() => {
    if (replyContext?.originalMessage && !message) {
      if (replyContext.quoteOriginal) {
        // Format as HTML for rich text editor
        const quotedMessage = `<p><br/></p><p><strong>--- Original Message ---</strong></p><p>From: ${replyContext.originalAuthor || 'Unknown'}<br/>Date: ${replyContext.originalDate || 'Unknown'}</p><p>${replyContext.originalMessage.replace(/\n/g, '<br/>')}</p>`
        setMessage(quotedMessage)
      }
    }
  }, [replyContext])

  // Draft auto-save
  useEffect(() => {
    const draftKey = `ticket-draft-${ticketId}`
    
    // Load draft on mount (only if no reply context)
    if (!replyContext) {
      const saved = localStorage.getItem(draftKey)
      if (saved && !message) {
        setMessage(saved)
      }
    }

    // Save draft with debounce
    const timeout = setTimeout(() => {
      if (message.trim()) {
        localStorage.setItem(draftKey, message)
      } else {
        localStorage.removeItem(draftKey)
      }
    }, 1000) // 1 second debounce

    return () => clearTimeout(timeout)
  }, [message, ticketId, replyContext])

  // Drag and drop handlers
  useEffect(() => {
    const dropZone = dropZoneRef.current
    if (!dropZone) return

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(true)
    }

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)
    }

    const handleDrop = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      const files = Array.from(e.dataTransfer?.files || [])
      if (files.length > 0) {
        setAttachments(prev => [...prev, ...files])
      }
    }

    dropZone.addEventListener('dragover', handleDragOver)
    dropZone.addEventListener('dragleave', handleDragLeave)
    dropZone.addEventListener('drop', handleDrop)

    return () => {
      dropZone.removeEventListener('dragover', handleDragOver)
      dropZone.removeEventListener('dragleave', handleDragLeave)
      dropZone.removeEventListener('drop', handleDrop)
    }
  }, [])

  // Fetch client contacts
  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const response = await fetch(`/api/clients/${clientId}/contacts`)
        if (response.ok) {
          const contacts = await response.json()
          setClientContacts(Array.isArray(contacts) ? contacts : [])
        }
      } catch (error) {
        console.error('Error fetching client contacts:', error)
      }
    }
    fetchContacts()
  }, [clientId])

  // Determine recipient email (use selected contact if set, otherwise fall back to ticket data)
  const recipientEmail = selectedContactEmail || 
                         ticket?.contact?.email || 
                         ticket?.client?.primary_contact_email || 
                         ticket?.client?.email || 
                         null
  const recipientName = selectedContactEmail 
                         ? clientContacts.find(c => c.email === selectedContactEmail)?.name || null
                         : (ticket?.contact?.name || ticket?.client?.name || null)

  // Get sender info
  const senderName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email : 'Support'
  const senderEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@easeca.com'
  const subject = ticket?.subject ? `Re: ${ticket.subject}` : ''

  // Auto-append signature to message
  const getMessageWithSignature = (msg: string, isHtml: boolean = false): string => {
    if (isInternal || !isEase) return msg
    if (isHtml) {
      const signature = `<p><br/></p><p>--<br/>${senderName}<br/>EASE Compliance Team</p>`
      // Only append if not already present
      if (!msg.includes('--') || !msg.includes(senderName)) {
        return msg + signature
      }
    } else {
      const signature = `\n\n--\n${senderName}\nEASE Compliance Team`
      // Only append if not already present
      if (!msg.includes('--\n') || !msg.includes(senderName)) {
        return msg + signature
      }
    }
    return msg
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // Strip HTML tags for length check
    const textContent = message.replace(/<[^>]*>/g, '').trim()
    if (!textContent && attachments.length === 0) return

    try {
      setSubmitting(true)

      // Convert HTML to plain text for body_text
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = message
      const plainText = tempDiv.textContent || tempDiv.innerText || ''
      
      // Prepare message with signature
      const messageText = isInternal ? plainText.trim() : getMessageWithSignature(plainText.trim(), false)
      const messageHtml = isInternal ? message : getMessageWithSignature(message, true)
      
      // Get agent name for metadata
      const agentName = isEase ? senderName : null

      // Optimistic update: Call onMessageAdded immediately with optimistic message
      const optimisticMessage = {
        id: `temp-${Date.now()}`,
        body_text: messageText,
        body_html: messageHtml,
        created_at: new Date().toISOString(),
        direction: isInternal ? 'INTERNAL' : (isEase ? 'OUTBOUND' : 'INBOUND'),
        author_user: user ? {
          first_name: user.firstName,
          last_name: user.lastName,
          email: user.email
        } : null
      }
      onMessageAdded()

      // Create message
      const messageResponse = await fetch(`/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body_text: messageText,
          body_html: messageHtml,
          direction: isInternal ? 'INTERNAL' : (isEase ? 'OUTBOUND' : 'INBOUND'),
          is_client_visible: !isInternal,
          email_parsed_to: recipientEmail ? [recipientEmail] : [],
          email_parsed_cc: ccEmails.split(',').map(e => e.trim()).filter(Boolean),
          email_parsed_bcc: bccEmails.split(',').map(e => e.trim()).filter(Boolean),
          metadata: {
            agent_name: agentName
          }
        })
      })

      if (!messageResponse.ok) {
        const errorData = await messageResponse.json().catch(() => ({ error: 'Failed to send message' }))
        throw new Error(errorData.error || 'Failed to send message')
      }

      const messageData = await messageResponse.json()

      // Send email via Mailgun (only for outbound non-internal messages)
      if (!isInternal && recipientEmail) {
        try {
          await fetch(`/api/tickets/${ticketId}/send-email`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messageId: messageData.id,
              recipientEmail: recipientEmail,
              recipientName: recipientName || undefined,
              body_text: messageText,
              body_html: messageHtml,
            })
          })
        } catch (emailError) {
          console.error('Email send failed (message was saved):', emailError)
          // Don't throw - message was saved, email send is best-effort
        }
      }

      // Upload attachments if any
      if (attachments.length > 0) {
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
      setIsInternal(false)
      setCcEmails('')
      setBccEmails('')
      setShowCc(false)
      setShowBcc(false)

      // Clear draft from localStorage
      const draftKey = `ticket-draft-${ticketId}`
      localStorage.removeItem(draftKey)

      // Show success toast
      toastSuccess(isInternal ? 'Internal note added successfully' : 'Message sent successfully')

      // Refresh messages
      onMessageAdded()
    } catch (error: any) {
      console.error('Error sending message:', error)
      toastError(error.message || 'Failed to send message. Please try again.', {
        action: {
          label: 'Retry',
          onClick: () => handleSubmit(e as any)
        }
      })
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

  // Internal Note Mode - Simpler Interface
  if (isInternal) {
    return (
      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
        {/* Internal Note Header */}
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-yellow-50 dark:bg-yellow-900/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-yellow-700 dark:text-yellow-300" />
              <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Internal Note Mode
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsInternal(false)}
              className="text-sm text-yellow-700 dark:text-yellow-300 hover:text-yellow-900 dark:hover:text-yellow-100"
            >
              Switch to Email
            </button>
          </div>
        </div>

        {/* Message Body */}
        <div className="p-4">
          <RichTextEditor
            content={message}
            onChange={setMessage}
            placeholder="Add an internal note..."
            editable={!submitting}
          />
        </div>

        {/* Actions */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex items-center justify-end gap-2">
          {!isClientViewer && (
            <label className="cursor-pointer p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <Paperclip className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              <input
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={isClientViewer}
              />
            </label>
          )}
          <button
            type="submit"
            disabled={submitting || (!message.trim() && attachments.length === 0)}
            className="px-6 py-2 bg-[#035F9E] text-white rounded-lg hover:bg-[#035f9e] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-medium"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Adding...' : 'Add Note'}
          </button>
        </div>

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="flex flex-wrap gap-2">
              {attachments.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm"
                >
                  <Paperclip className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700 dark:text-gray-300">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(index)}
                    className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 ml-1"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    )
  }

  // Outlook-Style Email Composition Interface
  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center gap-2">
          {!isClientViewer && (
            <label className="cursor-pointer p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors">
              <Paperclip className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              <input
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={isClientViewer}
              />
            </label>
          )}
          {isEase && (
            <button
              type="button"
              onClick={() => setIsInternal(true)}
              className="px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
            >
              Internal Note
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={submitting || (!message.trim() && attachments.length === 0) || !recipientEmail}
          className="px-6 py-2 bg-[#035F9E] text-white rounded-lg hover:bg-[#035f9e] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-medium"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Sending...' : 'Send'}
        </button>
      </div>

      {/* Email Headers - Outlook Style */}
      <div className="px-4 py-3 space-y-0 border-b border-gray-200 dark:border-gray-700">
        {/* From */}
        <div className="flex items-start gap-3 py-2 border-b border-gray-100 dark:border-gray-800">
          <div className="w-20 text-sm font-medium text-gray-600 dark:text-gray-400 pt-0.5">
            From:
          </div>
          <div className="flex-1 text-sm text-gray-900 dark:text-white">
            {senderEmail} ({senderName})
          </div>
        </div>

        {/* To */}
        <div className="flex items-start gap-3 py-2 border-b border-gray-100 dark:border-gray-800">
          <div className="w-20 text-sm font-medium text-gray-600 dark:text-gray-400 pt-0.5">
            To:
          </div>
          <div className="flex-1">
            {recipientEmail ? (
              <div className="text-sm text-gray-900 dark:text-white">
                {recipientName ? `${recipientName} <${recipientEmail}>` : recipientEmail}
              </div>
            ) : (
              <div className="flex items-start gap-2 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700 rounded-lg">
                <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-orange-800 dark:text-orange-200 mb-1">
                    Client contact email is missing
                  </p>
                  {clientContacts.length > 0 ? (
                    <>
                      <p className="text-xs text-orange-700 dark:text-orange-300 mb-2">
                        Select a contact email to send the message:
                      </p>
                      <select
                        value={selectedContactEmail}
                        onChange={(e) => setSelectedContactEmail(e.target.value)}
                        className="w-full text-sm border border-orange-300 dark:border-orange-600 rounded px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 mb-2"
                      >
                        <option value="">Select a contact...</option>
                        {clientContacts.map(contact => (
                          <option key={contact.id} value={contact.email}>
                            {contact.name} ({contact.email})
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-orange-700 dark:text-orange-300 mb-2">
                        Email will not be sent until a contact email is added.
                      </p>
                      <a
                        href={`/clients/${clientId}?tab=contacts`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-orange-700 dark:text-orange-300 hover:text-orange-900 dark:hover:text-orange-100 underline font-medium"
                      >
                        Add client contact email →
                      </a>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cc - Collapsible */}
        <div className="flex items-start gap-3 py-2 border-b border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setShowCc(!showCc)}
            className="w-20 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white flex items-center gap-1 pt-0.5"
          >
            Cc:
            {showCc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {showCc ? (
            <div className="flex-1">
              <input
                type="text"
                value={ccEmails}
                onChange={(e) => setCcEmails(e.target.value)}
                placeholder="Enter email addresses (comma-separated)"
                className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ) : (
            <div className="flex-1 text-sm text-gray-400 dark:text-gray-500 italic">
              Click to add Cc recipients
            </div>
          )}
        </div>

        {/* Bcc - Collapsible */}
        <div className="flex items-start gap-3 py-2 border-b border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setShowBcc(!showBcc)}
            className="w-20 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white flex items-center gap-1 pt-0.5"
          >
            Bcc:
            {showBcc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {showBcc ? (
            <div className="flex-1">
              <input
                type="text"
                value={bccEmails}
                onChange={(e) => setBccEmails(e.target.value)}
                placeholder="Enter email addresses (comma-separated)"
                className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ) : (
            <div className="flex-1 text-sm text-gray-400 dark:text-gray-500 italic">
              Click to add Bcc recipients
            </div>
          )}
        </div>

        {/* Subject */}
        <div className="flex items-start gap-3 py-2">
          <div className="w-20 text-sm font-medium text-gray-600 dark:text-gray-400 pt-0.5">
            Subject:
          </div>
          <div className="flex-1 text-sm text-gray-900 dark:text-white font-medium">
            {subject || 'No subject'}
          </div>
        </div>
      </div>

      {/* Attachments Bar */}
      {attachments.length > 0 && (
        <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-sm"
              >
                <Paperclip className="w-4 h-4 text-gray-500" />
                <span className="text-gray-700 dark:text-gray-300">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(index)}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 ml-1"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Message Body with Drag & Drop */}
      <div 
        ref={dropZoneRef}
        className={`p-4 ${isDragging ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-400 border-dashed' : ''}`}
      >
        {isDragging && (
          <div className="mb-4 p-4 bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-400 border-dashed rounded-lg text-center">
            <Paperclip className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
              Drop files here to attach
            </p>
          </div>
        )}
        <RichTextEditor
          content={message}
          onChange={setMessage}
          placeholder="Type your message..."
          editable={!submitting}
        />
        {!isInternal && isEase && (
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Your signature will be automatically added when sending.
          </p>
        )}
      </div>
    </form>
  )
}
