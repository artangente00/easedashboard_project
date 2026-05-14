'use client'

import { useState, useEffect, useCallback } from 'react'
import { Mail, Clock, ChevronRight, Inbox } from 'lucide-react'
import { api } from '@/lib/api-client'
import { StatusBadge } from '@/components/ui/StatusBadge'

interface RelatedEmailsProps {
  relatedType: string
  relatedId: string
  compact?: boolean
}

interface TicketSummary {
  id: string
  title: string
  status: string
  priority: string
  category: string
  inbox_address: string | null
  created_at: string
  updated_at: string
  message_count: number
}

export default function RelatedEmails({ relatedType, relatedId, compact = false }: RelatedEmailsProps) {
  const [tickets, setTickets] = useState<TicketSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.get<any>('/tickets/related', { type: relatedType, id: relatedId })
      setTickets(Array.isArray(data) ? data : (data.items || []))
    } catch (err: any) {
      setError(err.message || 'Failed to load related emails')
    } finally {
      setLoading(false)
    }
  }, [relatedType, relatedId])

  useEffect(() => {
    if (relatedType && relatedId) {
      fetchTickets()
    }
  }, [fetchTickets, relatedType, relatedId])

  if (loading) {
    return (
      <div className={compact ? 'p-4' : 'p-6'}>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={compact ? 'p-4' : 'p-6'}>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    )
  }

  if (tickets.length === 0) {
    return (
      <div className={compact ? 'p-4' : 'p-6'}>
        <div className="text-center py-8">
          <Mail className="mx-auto h-8 w-8 text-gray-300 mb-2" />
          <p className="text-sm text-gray-500">No email threads linked to this record</p>
        </div>
      </div>
    )
  }

  return (
    <div className={compact ? 'p-2' : 'p-4'}>
      <div className="space-y-2">
        {tickets.map(ticket => (
          <a
            key={ticket.id}
            href={`/support-center?ticket=${ticket.id}`}
            className="block border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#1B3A5C] truncate">
                  {ticket.title || 'No Subject'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge status={ticket.status} className="text-[11px]" />
                  {ticket.category && (
                    <span className="text-[11px] text-gray-500 flex items-center gap-1">
                      <Inbox size={10} />
                      {ticket.category}
                    </span>
                  )}
                  {ticket.message_count > 0 && (
                    <span className="text-[11px] text-gray-400">
                      {ticket.message_count} message{ticket.message_count !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[11px] text-gray-400 flex items-center gap-1">
                  <Clock size={10} />
                  {new Date(ticket.updated_at).toLocaleDateString()}
                </span>
                <ChevronRight size={14} className="text-gray-300" />
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}
