'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, FileText, Eye, EyeOff, Mail, ChevronDown, ChevronUp, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import TicketReplyBox from './TicketReplyBox'
import { formatRelativeTime } from '@/lib/utils'
import type { TicketMessage } from '@/lib/tickets/domain/ticket.types'

interface InlineComposerProps {
  ticketId: string
  clientId: string
  ticket?: {
    subject?: string
    contact?: { name: string; email: string } | null
    client?: { name: string; email?: string | null; primary_contact_email?: string | null }
  }
  onMessageAdded: () => void
  onReplyToItem?: (item: any) => void
  replyContext?: {
    originalMessage?: string
    originalAuthor?: string
    originalDate?: string
    quoteOriginal?: boolean
  }
  mode?: 'post' | 'email' | 'note'
  onModeChange?: (mode: 'post' | 'email' | 'note') => void
}

export default function InlineComposer({
  ticketId,
  clientId,
  ticket,
  onMessageAdded,
  onReplyToItem,
  replyContext,
  mode,
  onModeChange
}: InlineComposerProps) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'reply' | 'note'>('reply')
  const [recentClientEmail, setRecentClientEmail] = useState<TicketMessage | null>(null)
  const [showContextEmail, setShowContextEmail] = useState(true)
  const [loadingContext, setLoadingContext] = useState(false)
  const isEase = user?.isEaseTeam || false
  const composerRef = useRef<HTMLDivElement>(null)

  // Handle mode prop changes
  useEffect(() => {
    if (mode === 'post' || mode === 'note') {
      setActiveTab('note')
      // Scroll to composer
      setTimeout(() => {
        composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    } else if (mode === 'email') {
      setActiveTab('reply')
      // Scroll to composer
      setTimeout(() => {
        composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
    }
  }, [mode])

  // Fetch most recent client email for context
  useEffect(() => {
    if (activeTab === 'reply' && !replyContext) {
      fetchRecentClientEmail()
    }
  }, [ticketId, activeTab, replyContext])

  // Keyboard shortcut: 'r' to focus composer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return
      }
      
      if (e.key === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        e.preventDefault()
        const composer = document.querySelector('textarea[placeholder*="message"]') as HTMLTextAreaElement
        if (composer) {
          composer.focus()
          composer.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const fetchRecentClientEmail = async () => {
    setLoadingContext(true)
    try {
      const response = await fetch(`/api/tickets/${ticketId}/messages`)
      if (response.ok) {
        const messages = await response.json()
        // Find most recent INBOUND message
        const inboundMessages = messages.filter((m: any) => m.direction === 'INBOUND')
        if (inboundMessages.length > 0) {
          // Sort by created_at descending and take first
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

  // If not EASE team, only show reply tab
  if (!isEase) {
    return (
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <TicketReplyBox
          ticketId={ticketId}
          clientId={clientId}
          ticket={ticket}
          onMessageAdded={onMessageAdded}
          replyContext={replyContext}
        />
      </div>
    )
  }

  return (
    <div id="inline-composer" ref={composerRef} className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
      {/* Tabs */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => {
            setActiveTab('reply')
            onModeChange?.('email')
          }}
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
          onClick={() => {
            setActiveTab('note')
            onModeChange?.('post')
          }}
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
              <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                <span className="font-medium">From:</span>{' '}
                {recentClientEmail.author_contact?.email || recentClientEmail.author_user?.email || 'Unknown'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                {recentClientEmail.body_text}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Composer */}
      {activeTab === 'reply' ? (
        <TicketReplyBox
          ticketId={ticketId}
          clientId={clientId}
          ticket={ticket}
          onMessageAdded={onMessageAdded}
          replyContext={replyContext}
        />
      ) : (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3 text-sm text-yellow-700 dark:text-yellow-300">
            <EyeOff className="w-4 h-4" />
            <span>Internal Note - Not visible to client</span>
          </div>
          <TicketReplyBox
            ticketId={ticketId}
            clientId={clientId}
            ticket={ticket}
            onMessageAdded={onMessageAdded}
          />
        </div>
      )}
    </div>
  )
}

