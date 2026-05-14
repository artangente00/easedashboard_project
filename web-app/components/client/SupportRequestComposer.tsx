'use client'

import { useState, useRef } from 'react'
import { Send, Paperclip, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import { formatFileSize } from '@/lib/utils'

interface SupportRequestComposerProps {
  ticketId: string
  onMessageAdded: () => void
}

export default function SupportRequestComposer({ ticketId, onMessageAdded }: SupportRequestComposerProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [message, setMessage] = useState('')
  const [attachments, setAttachments] = useState<File[]>([])
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const validFiles = files.filter(file => {
      if (file.size > 10 * 1024 * 1024) {
        toastError(`File "${file.name}" is too large. Maximum size is 10MB.`)
        return false
      }
      return true
    })
    setAttachments(prev => [...prev, ...validFiles])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() && attachments.length === 0) {
      return
    }

    try {
      setSubmitting(true)

      // Create message (clients can only post public messages)
      const messageResponse = await fetch(`/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body_text: message.trim() || '(No message text)',
          direction: 'INBOUND',
          source: 'PORTAL',
          is_client_visible: true
        })
      })

      if (!messageResponse.ok) {
        const errorData = await messageResponse.json().catch(() => ({ error: 'Failed to send message' }))
        throw new Error(errorData.error || 'Failed to send message')
      }

      const messageData = await messageResponse.json()

      // Upload attachments if any
      if (attachments.length > 0) {
        for (const file of attachments) {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('messageId', messageData.id)

          const uploadResponse = await fetch(`/api/tickets/${ticketId}/attachments`, {
            method: 'POST',
            body: formData
          })

          if (!uploadResponse.ok) {
            console.error(`Failed to upload ${file.name}`)
            // Continue with other files even if one fails
          }
        }
      }

      // Clear form
      setMessage('')
      setAttachments([])
      toastSuccess('Message sent successfully')
      onMessageAdded()
    } catch (error: any) {
      console.error('Error sending message:', error)
      toastError(error.message || 'Failed to send message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 p-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Attachment Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg"
              >
                <Paperclip className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700 dark:text-gray-300">{file.name}</span>
                <span className="text-xs text-gray-500">({formatFileSize(file.size)})</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(index)}
                  className="ml-1 hover:text-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Message Input */}
        <div className="flex items-start gap-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add a comment..."
            rows={3}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          {!isClientViewer && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Paperclip className="w-4 h-4" />
              <span className="text-sm">Attach File</span>
            </button>
          )}
          {!isClientViewer && (
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              disabled={isClientViewer}
            />
          )}

          <button
            type="submit"
            disabled={submitting || (!message.trim() && attachments.length === 0)}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Sending...' : 'Send'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}



