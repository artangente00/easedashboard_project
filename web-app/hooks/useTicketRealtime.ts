'use client'

import { useEffect, useRef } from 'react'
import { apiClient } from '@/lib/api-client'

interface UseTicketRealtimeOptions {
  ticketId: string
  onMessageInsert?: (message: any) => void
  onMessageUpdate?: (message: any) => void
  onTicketUpdate?: (ticket: any) => void
  enabled?: boolean
}

/**
 * Poll-based ticket realtime hook (replaces Supabase Realtime).
 * Polls the FastAPI backend for ticket and message updates.
 */
export function useTicketRealtime({
  ticketId,
  onMessageInsert,
  onMessageUpdate,
  onTicketUpdate,
  enabled = true
}: UseTicketRealtimeOptions) {
  const callbacksRef = useRef({ onMessageInsert, onMessageUpdate, onTicketUpdate })
  const lastMessageIdRef = useRef<string | null>(null)
  const lastTicketUpdatedRef = useRef<string | null>(null)

  // Update callbacks ref to avoid recreating interval
  useEffect(() => {
    callbacksRef.current = { onMessageInsert, onMessageUpdate, onTicketUpdate }
  }, [onMessageInsert, onMessageUpdate, onTicketUpdate])

  useEffect(() => {
    if (!enabled || !ticketId) return

    let mounted = true

    const poll = async () => {
      if (!mounted) return

      try {
        // Poll for ticket updates
        const ticket = await apiClient<any>(`/tickets/${ticketId}`)
        if (mounted && ticket) {
          const ticketUpdated = ticket.updated_at || ticket.updatedAt
          if (lastTicketUpdatedRef.current && ticketUpdated !== lastTicketUpdatedRef.current) {
            callbacksRef.current.onTicketUpdate?.(ticket)
          }
          lastTicketUpdatedRef.current = ticketUpdated
        }

        // Poll for new messages
        const messages = await apiClient<any[]>(`/tickets/${ticketId}/messages`)
        if (mounted && messages && messages.length > 0) {
          const latestMessage = messages[messages.length - 1]
          const latestId = latestMessage.id

          if (lastMessageIdRef.current && latestId !== lastMessageIdRef.current) {
            // New message detected
            callbacksRef.current.onMessageInsert?.(latestMessage)
          }
          lastMessageIdRef.current = latestId
        }
      } catch (error) {
        // Silently ignore poll errors — will retry next interval
      }
    }

    // Initial poll to set baselines
    poll()

    // Poll every 5 seconds
    const intervalId = setInterval(poll, 5000)

    return () => {
      mounted = false
      clearInterval(intervalId)
    }
  }, [ticketId, enabled])
}
