'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '@/context/AuthContext'
import CaseConsoleHeader from './CaseConsoleHeader'
import UnifiedActivityFeed from './UnifiedActivityFeed'
import InlineComposer from './InlineComposer'
import ContextSidebar from './ContextSidebar'
import CallLogModal from './CallLogModal'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'
import type { ActivityFeedItem as ActivityFeedItemType } from '@/lib/tickets/domain/activity-feed.types'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import { useTicketRealtime } from '@/hooks/useTicketRealtime'
import { ActivityFeedSkeleton } from '@/components/ui/Skeleton'

interface TicketDetailPanelProps {
  ticketId: string
  clientId: string
  onUpdate?: (ticket: Ticket) => void
}

export default function TicketDetailPanel({
  ticketId,
  clientId,
  onUpdate
}: TicketDetailPanelProps) {
  const { user } = useAuth()
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [replyContext, setReplyContext] = useState<{
    originalMessage?: string
    originalAuthor?: string
    originalDate?: string
    quoteOriginal?: boolean
  } | null>(null)
  const [composerMode, setComposerMode] = useState<'post' | 'email' | 'note' | undefined>()
  const [showCallLogModal, setShowCallLogModal] = useState(false)
  
  // Use refs to track state without causing re-renders
  const onUpdateRef = useRef(onUpdate)
  const lastTicketIdRef = useRef<string | null>(null)
  const isInitialLoadRef = useRef(true)
  
  // Update ref when onUpdate changes (but don't trigger re-fetch)
  useEffect(() => {
    onUpdateRef.current = onUpdate
  }, [onUpdate])

  const fetchTicket = useCallback(async (showLoading: boolean = true) => {
    if (!ticketId) {
      console.error('No ticketId provided')
      setLoading(false)
      setError('No ticket ID provided.')
      return
    }

    let timeoutId: NodeJS.Timeout | undefined
    try {
      if (showLoading || isInitialLoadRef.current) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null) // Clear previous errors
      
      console.log(`[TicketDetailPanel] Fetching ticket ${ticketId}`)
      
      // Add timeout to prevent hanging (increased to 30 seconds for complex tickets)
      const controller = new AbortController()
      timeoutId = setTimeout(() => {
        controller.abort()
        console.warn(`[TicketDetailPanel] Request timeout after 30s for ticket ${ticketId}`)
      }, 30000) // 30 second timeout
      
      // Use retry logic for better reliability
      const { fetchWithRetry } = await import('@/lib/utils/retry')
      const response = await fetchWithRetry(`/api/tickets/${ticketId}`, {
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        }
      }, {
        maxRetries: 1, // Reduced retries to avoid long waits
        initialDelay: 2000,
        onRetry: (attempt) => {
          console.log(`[TicketDetailPanel] Retrying fetch (attempt ${attempt})...`)
        }
      })
      
      clearTimeout(timeoutId)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Error fetching ticket:', response.status, errorData)
        throw new Error(`HTTP ${response.status}: ${errorData.error || errorData.message || 'Failed to fetch ticket'}`)
      }
      
      const data = await response.json()
      console.log(`[TicketDetailPanel] Ticket ${ticketId} loaded successfully`)
      setTicket(data)
      lastTicketIdRef.current = ticketId
      isInitialLoadRef.current = false
      
      // Call onUpdate using ref to avoid dependency issues
      if (onUpdateRef.current) {
        onUpdateRef.current(data)
      }
    } catch (error: any) {
      // Clear timeout in case of error
      if (typeof timeoutId !== 'undefined') {
        clearTimeout(timeoutId)
      }
      
      if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        console.error('Request timeout: Ticket fetch took too long')
        setError('Ticket data could not be loaded: Request timed out. The server may be slow or the ticket may be very large. Please try again.')
      } else {
        console.error('Error fetching ticket:', error)
        setError(error.message || 'Failed to load ticket. Please check your connection and try again.')
      }
      setTicket(null)
      isInitialLoadRef.current = false
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [ticketId]) // Only depend on ticketId

  // Only fetch when ticketId changes, not when onUpdate changes
  useEffect(() => {
    if (lastTicketIdRef.current !== ticketId) {
      isInitialLoadRef.current = true
      lastTicketIdRef.current = null // Reset to trigger fetch
      fetchTicket(true)
    }
  }, [ticketId, fetchTicket])

  // Real-time subscription for ticket updates
  const handleTicketUpdate = useCallback((updatedTicket: any) => {
    // Update ticket state when real-time update arrives
    setTicket(prevTicket => {
      if (prevTicket && updatedTicket.id === prevTicket.id) {
        return { ...prevTicket, ...updatedTicket }
      }
      return prevTicket
    })
  }, [])

  useTicketRealtime({
    ticketId,
    onTicketUpdate: handleTicketUpdate,
    enabled: !!ticketId && !!ticket
  })

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs/textarea
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        // Cmd/Ctrl + Enter to send message
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          const form = target.closest('form')
          if (form) {
            e.preventDefault()
            const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement
            if (submitButton && !submitButton.disabled) {
              submitButton.click()
            }
          }
        }
        return
      }

      // 'r' key to focus reply composer
      if (e.key === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        e.preventDefault()
        const composer = document.querySelector('textarea[placeholder*="message"]') as HTMLTextAreaElement
        if (composer) {
          composer.focus()
          composer.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }

      // 'Esc' to close modals/dropdowns
      if (e.key === 'Escape') {
        // Close any open dropdowns
        document.querySelectorAll('[role="menu"]').forEach(menu => {
          const htmlMenu = menu as HTMLElement
          if (menu.classList.contains('block') || htmlMenu.style.display !== 'none') {
            menu.classList.add('hidden')
            htmlMenu.style.display = 'none'
          }
        })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleStatusChange = async (newStatus: string) => {
    // Optimistic update
    const previousStatus = ticket?.status
    if (ticket) {
      setTicket({ ...ticket, status: newStatus as any })
    }

    try {
      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      if (response.ok) {
        toastSuccess(`Status changed to ${newStatus.replace('_', ' ')}`)
        await fetchTicket(false) // Don't show loading spinner on refresh
      } else {
        // Rollback on error
        if (ticket && previousStatus) {
          setTicket({ ...ticket, status: previousStatus as any })
        }
        const errorData = await response.json().catch(() => ({ error: 'Failed to update status' }))
        toastError(errorData.error || 'Failed to update status')
      }
    } catch (error: any) {
      // Rollback on error
      if (ticket && previousStatus) {
        setTicket({ ...ticket, status: previousStatus as any })
      }
      console.error('Error updating status:', error)
      toastError(error.message || 'Failed to update status')
    }
  }

  const handleAssign = async (userId: string | null) => {
    // Optimistic update
    const previousOwnerId = ticket?.owner_user_id
    if (ticket) {
      setTicket({ ...ticket, owner_user_id: userId || undefined })
    }

    try {
      const response = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
      })
      if (response.ok) {
        toastSuccess(userId ? 'Ticket assigned successfully' : 'Ticket unassigned')
        await fetchTicket(false) // Don't show loading spinner on refresh
      } else {
        // Rollback on error
        if (ticket && previousOwnerId !== undefined) {
          setTicket({ ...ticket, owner_user_id: previousOwnerId || undefined })
        }
        const errorData = await response.json().catch(() => ({ error: 'Failed to assign ticket' }))
        toastError(errorData.error || 'Failed to assign ticket')
      }
    } catch (error: any) {
      // Rollback on error
      if (ticket && previousOwnerId !== undefined) {
        setTicket({ ...ticket, owner_user_id: previousOwnerId || undefined })
      }
      console.error('Error assigning ticket:', error)
      toastError(error.message || 'Failed to assign ticket')
    }
  }

  const handleEscalate = async () => {
    const reason = window.prompt(
      'Reason for escalation? (optional — added to the timeline so admins have context)',
      '',
    )
    // User hit Cancel → abort. Empty string (hit OK with no text) is allowed.
    if (reason === null) return
    try {
      const response = await fetch(`/api/tickets/${ticketId}/escalate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() || null }),
      })
      if (response.ok) {
        toastSuccess('Ticket escalated — admins notified')
        await fetchTicket(false)
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to escalate ticket' }))
        toastError(errorData.error || 'Failed to escalate ticket')
      }
    } catch (error: any) {
      console.error('Error escalating ticket:', error)
      toastError(error.message || 'Failed to escalate ticket')
    }
  }

  const handleClose = async () => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      })
      if (response.ok) {
        toastSuccess('Ticket closed successfully')
        await fetchTicket(false) // Don't show loading spinner on refresh
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to close ticket' }))
        toastError(errorData.error || 'Failed to close ticket')
      }
    } catch (error: any) {
      console.error('Error closing ticket:', error)
      toastError(error.message || 'Failed to close ticket')
    }
  }

  const handleRefresh = () => {
    fetchTicket(false) // Don't show loading spinner on manual refresh
  }

  const handleMessageAdded = () => {
    fetchTicket(false) // Don't show loading spinner on message add
  }

  const handleReplyToItem = (item: ActivityFeedItemType) => {
    // Pre-fill composer with reply context
    if (item.type === 'email_in' || item.type === 'email_out' || item.type === 'internal_note' || item.type === 'comment') {
      setReplyContext({
        originalMessage: item.content || undefined,
        originalAuthor: item.actor_name || undefined,
        originalDate: item.created_at || undefined,
        quoteOriginal: true
      })
      // Switch to reply tab if it's an email
      if (item.type === 'email_in' || item.type === 'email_out') {
        // The InlineComposer will handle showing the reply tab
      }
    }
  }

  const handleLinkRecord = async (type: string, id: string) => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}/related`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ related_type: type, related_id: id })
      })
      if (response.ok) {
        // Refresh ticket to get updated related records
        await fetchTicket(false) // Don't show loading spinner
      }
    } catch (error) {
      console.error('Error linking record:', error)
    }
  }

  const handleUnlinkRecord = async (recordId: string) => {
    try {
      const response = await fetch(`/api/tickets/${ticketId}/related/${recordId}`, {
        method: 'DELETE'
      })
      if (response.ok) {
        // Refresh ticket to get updated related records
        await fetchTicket(false) // Don't show loading spinner
      }
    } catch (error) {
      console.error('Error unlinking record:', error)
    }
  }

  if (loading) {
    return (
      <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
        {/* Header Skeleton */}
        <div className="sticky top-0 z-50 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="px-6 py-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 space-y-2">
                <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded-full w-20 animate-pulse"></div>
              <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded-full w-16 animate-pulse"></div>
              <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded-full w-24 animate-pulse"></div>
            </div>
          </div>
        </div>
        {/* Content Skeleton */}
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6">
            <ActivityFeedSkeleton />
          </div>
          <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="p-4 space-y-4">
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
              <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
              <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-700">
          <p className="text-lg font-medium text-red-800 dark:text-red-200 mb-2">Error Loading Ticket</p>
          <p className="text-sm text-red-700 dark:text-red-300 mb-4">{error}</p>
          {error.includes('404') && (
            <p className="text-xs text-red-600 dark:text-red-300 mb-2">
              If this error persists, try restarting your development server.
            </p>
          )}
          <button
            onClick={() => fetchTicket()}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-gray-600 dark:text-gray-400">Ticket not found</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Sticky Case Header */}
      <CaseConsoleHeader
        ticket={ticket}
        onStatusChange={handleStatusChange}
        onAssign={handleAssign}
        onEscalate={handleEscalate}
        onClose={handleClose}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      {/* Two Column Layout — the Case Details sidebar that used to live on
          the left duplicated everything already in the header strip and
          made the panel feel crowded. Center pane now has more room and
          the right-rail Related panel stays as-is. */}
      <div className="flex-1 flex overflow-hidden">
        {/* Center: Activity Feed and Composer */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-900 min-w-0">
          <div className="p-6">
            <UnifiedActivityFeed
              ticketId={ticketId}
              onReply={handleReplyToItem}
              onPost={() => {
                setComposerMode('post')
              }}
              onLogCall={() => {
                setShowCallLogModal(true)
              }}
              onEmail={() => {
                setComposerMode('email')
              }}
            />
            
            <InlineComposer
              ticketId={ticketId}
              clientId={clientId}
              ticket={ticket}
              onMessageAdded={() => {
                handleMessageAdded()
                setReplyContext(null) // Clear reply context after sending
                setComposerMode(undefined) // Reset mode
              }}
              onReplyToItem={handleReplyToItem}
              replyContext={replyContext || undefined}
              mode={composerMode}
              onModeChange={setComposerMode}
            />
          </div>
        </div>

        {/* Right: Context Sidebar (hidden on mobile) */}
        <div className="hidden md:block">
          <ContextSidebar
            ticket={ticket}
            onLinkRecord={handleLinkRecord}
            onUnlinkRecord={handleUnlinkRecord}
          />
        </div>
      </div>

      {/* Call Log Modal */}
      {showCallLogModal && (
        <CallLogModal
          isOpen={showCallLogModal}
          onClose={() => setShowCallLogModal(false)}
          ticketId={ticketId}
          onCallLogged={() => {
            handleMessageAdded()
            setShowCallLogModal(false)
          }}
        />
      )}
    </div>
  )
}
