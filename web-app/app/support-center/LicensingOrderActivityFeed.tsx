'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import LicensingOrderActivityFeedItem from './LicensingOrderActivityFeedItem'
import LicensingOrderFeedActionsBar from './LicensingOrderFeedActionsBar'
import type { ActivityFeedItem as ActivityFeedItemType, ActivityFeedItemType as FeedItemType } from '@/lib/tickets/domain/activity-feed.types'
import { ActivityFeedSkeleton } from '@/components/ui/Skeleton'
import { useTicketRealtime } from '@/hooks/useTicketRealtime'

interface LicensingOrderActivityFeedProps {
  orderId: string
  onReply?: (item: ActivityFeedItemType) => void
  onPost?: () => void
  onEmail?: () => void
  onComment?: () => void
  onFilterChange?: (filter: 'all' | 'emails' | 'internal_notes' | 'comments') => void
}

type FilterType = 'all' | 'emails' | 'internal_notes' | 'comments' | 'call_log'
type SortOrder = 'most_recent' | 'oldest_first' | 'by_type'

export default function LicensingOrderActivityFeed({ 
  orderId, 
  onReply,
  onPost,
  onEmail,
  onComment,
  onFilterChange
}: LicensingOrderActivityFeedProps) {
  const [feedItems, setFeedItems] = useState<ActivityFeedItemType[]>([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<FilterType>('all')
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('most_recent')
  const [linkedTicketId, setLinkedTicketId] = useState<string | null>(null)

  const fetchFeed = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // Build filter query
      const params = new URLSearchParams()
      if (activeFilter === 'emails') {
        params.set('type', 'email_in,email_out')
      } else if (activeFilter === 'internal_notes') {
        params.set('type', 'internal_note')
      } else if (activeFilter === 'comments') {
        params.set('type', 'comment')
      } else if (activeFilter === 'call_log') {
        params.set('type', 'call_log')
      }

      const response = await fetch(`/api/company-licensing/order/${orderId}/activity?${params.toString()}`)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }))
        throw new Error(errorData.error || `Failed to fetch activity feed (${response.status})`)
      }

      const data = await response.json()
      setFeedItems(data || [])

      // Fetch linked ticket ID separately for real-time subscription
      try {
        const ticketResponse = await fetch(`/api/tickets?relatedType=AUTO_COMPANY_LICENSE_ORDER&relatedId=${orderId}`)
        if (ticketResponse.ok) {
          const tickets = await ticketResponse.json()
          if (tickets && tickets.length > 0) {
            setLinkedTicketId(tickets[0].id)
          }
        }
      } catch (err) {
        // Ignore errors - real-time is optional
        console.error('Error fetching linked ticket for real-time:', err)
      }
    } catch (err: any) {
      console.error('Error fetching activity feed:', err)
      const errorMessage = err.message || 'Failed to load activity feed'
      if (errorMessage.includes('404') || errorMessage.includes('Not Found')) {
        setError('Route not found. Please restart the dev server to recompile routes.')
      } else {
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }, [orderId, activeFilter])

  // Real-time subscription for linked ticket updates
  const handleNewMessage = useCallback(async () => {
    // Refetch feed to get new activities
    try {
      const params = new URLSearchParams()
      if (activeFilter === 'emails') {
        params.set('type', 'email_in,email_out')
      } else if (activeFilter === 'internal_notes') {
        params.set('type', 'internal_note')
      } else if (activeFilter === 'comments') {
        params.set('type', 'comment')
      } else if (activeFilter === 'call_log') {
        params.set('type', 'call_log')
      }

      const response = await fetch(`/api/company-licensing/order/${orderId}/activity?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setFeedItems(data || [])
      }
    } catch (err) {
      console.error('Error refreshing feed after real-time update:', err)
    }
  }, [orderId, activeFilter])

  useTicketRealtime({
    ticketId: linkedTicketId || '',
    onMessageInsert: handleNewMessage,
    enabled: !!linkedTicketId
  })

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  const filterTabs = [
    { id: 'all' as FilterType, label: 'All Updates' },
    { id: 'emails' as FilterType, label: 'Emails' },
    { id: 'internal_notes' as FilterType, label: 'Internal Notes' },
    { id: 'comments' as FilterType, label: 'Comments' }
  ]

  // Handler for sort change
  const handleSortChange = useCallback((sort: string) => {
    if (sort === 'Most Recent Activity') {
      setSortOrder('most_recent')
    } else if (sort === 'Oldest First') {
      setSortOrder('oldest_first')
    } else if (sort === 'By Type') {
      setSortOrder('by_type')
    }
  }, [])

  // Handler for filter by action buttons
  const handleFilterByAction = useCallback((filterType: FilterType) => {
    setActiveFilter(filterType)
  }, [])

  // Filter and sort feed items
  const filteredFeedItems = useMemo(() => {
    let filtered = feedItems

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(item => {
        const content = item.content?.toLowerCase() || ''
        const subject = item.metadata?.subject?.toLowerCase() || ''
        const actorName = item.actor_name?.toLowerCase() || ''
        return content.includes(query) || subject.includes(query) || actorName.includes(query)
      })
    }

    // Apply sort
    if (sortOrder === 'most_recent') {
      filtered = [...filtered].sort((a, b) => {
        const dateA = new Date(a.created_at).getTime()
        const dateB = new Date(b.created_at).getTime()
        return dateB - dateA
      })
    } else if (sortOrder === 'oldest_first') {
      filtered = [...filtered].sort((a, b) => {
        const dateA = new Date(a.created_at).getTime()
        const dateB = new Date(b.created_at).getTime()
        return dateA - dateB
      })
    } else if (sortOrder === 'by_type') {
      filtered = [...filtered].sort((a, b) => {
        const typeOrder: Record<string, number> = {
          'email_in': 1,
          'email_out': 2,
          'internal_note': 3,
          'comment': 4,
          'status_change': 5,
          'attachment': 6,
          'sla_breach': 7,
        }
        return (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99)
      })
    }

    return filtered
  }, [feedItems, searchQuery, sortOrder])

  if (loading) {
    return (
      <div>
        <LicensingOrderFeedActionsBar />
        <ActivityFeedSkeleton />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
        <button
          onClick={() => fetchFeed()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      {/* Filter Tabs */}
      <div className="mb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-1">
          {filterTabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveFilter(tab.id)
                if (onFilterChange && (tab.id === 'all' || tab.id === 'emails' || tab.id === 'internal_notes' || tab.id === 'comments')) {
                  onFilterChange(tab.id)
                }
              }}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeFilter === tab.id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Actions Bar */}
      <LicensingOrderFeedActionsBar
        onPost={onPost}
        onEmail={onEmail}
        onComment={onComment}
        onSearchChange={setSearchQuery}
        searchQuery={searchQuery}
        onSortChange={handleSortChange}
        onFilterByAction={handleFilterByAction}
      />

      {/* Feed Items */}
      <div className="space-y-0">
        {filteredFeedItems.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <p>No activity found</p>
            {searchQuery && (
              <p className="text-sm mt-2">Try adjusting your search query</p>
            )}
          </div>
        ) : (
          filteredFeedItems.map((item) => (
            <LicensingOrderActivityFeedItem
              key={item.id}
              item={item}
              onReply={onReply}
            />
          ))
        )}
      </div>
    </div>
  )
}
