'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import ActivityFeedItem from './ActivityFeedItem'
import FeedActionsBar from './FeedActionsBar'
import type { ActivityFeedItem as ActivityFeedItemType, ActivityFeedItemType as FeedItemType } from '@/lib/tickets/domain/activity-feed.types'
import { deduplicateFeed } from '@/lib/tickets/utils/feed-deduplication'
import { ActivityFeedSkeleton } from '@/components/ui/Skeleton'
import { useTicketRealtime } from '@/hooks/useTicketRealtime'

interface UnifiedActivityFeedProps {
  ticketId: string
  onReply?: (item: ActivityFeedItemType) => void
  onPost?: () => void
  onLogCall?: () => void
  onEmail?: () => void
}

type FilterType = 'all' | 'emails' | 'internal_notes' | 'comments' | 'call_log'
type SortOrder = 'most_recent' | 'oldest_first' | 'by_type'

export default function UnifiedActivityFeed({ 
  ticketId, 
  onReply,
  onPost,
  onLogCall,
  onEmail
}: UnifiedActivityFeedProps) {
  const [feedItems, setFeedItems] = useState<ActivityFeedItemType[]>([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<FilterType>('all')
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('most_recent')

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

      const response = await fetch(`/api/tickets/${ticketId}/activity?${params.toString()}`)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }))
        throw new Error(errorData.error || `Failed to fetch activity feed (${response.status})`)
      }

      const data = await response.json()
      // Apply deduplication
      const deduplicated = deduplicateFeed(data || [])
      setFeedItems(deduplicated)
    } catch (err: any) {
      console.error('Error fetching activity feed:', err)
      const errorMessage = err.message || 'Failed to load activity feed'
      // Show helpful message for 404s
      if (errorMessage.includes('404') || errorMessage.includes('Not Found')) {
        setError('Route not found. Please restart the dev server to recompile routes.')
      } else {
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }, [ticketId, activeFilter])

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  // Real-time subscription for new messages
  const handleNewMessage = useCallback(async () => {
    // Refetch feed to get the new message with all relations
    // In a production app, you might want to transform the message here
    // For now, we'll refetch to ensure consistency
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

      const response = await fetch(`/api/tickets/${ticketId}/activity?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        const deduplicated = deduplicateFeed(data || [])
        setFeedItems(deduplicated)
      }
    } catch (err) {
      console.error('Error refreshing feed after real-time update:', err)
    }
  }, [ticketId, activeFilter])

  useTicketRealtime({
    ticketId,
    onMessageInsert: handleNewMessage,
    enabled: !!ticketId
  })

  const filterTabs = [
    { id: 'all' as FilterType, label: 'All Updates' },
    { id: 'emails' as FilterType, label: 'Emails' },
    { id: 'internal_notes' as FilterType, label: 'Internal Notes' },
    { id: 'call_log' as FilterType, label: 'Call Logs' },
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
      const searchLower = searchQuery.toLowerCase()
      filtered = filtered.filter(item => {
        return (
          item.content?.toLowerCase().includes(searchLower) ||
          item.actor_name?.toLowerCase().includes(searchLower) ||
          item.metadata?.subject?.toLowerCase().includes(searchLower) ||
          item.metadata?.from_email?.toLowerCase().includes(searchLower) ||
          item.metadata?.to_emails?.some(email => email.toLowerCase().includes(searchLower))
        )
      })
    }

    // Apply sorting
    const sorted = [...filtered]
    if (sortOrder === 'most_recent') {
      sorted.sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime()
        const dateB = new Date(b.created_at || 0).getTime()
        return dateB - dateA
      })
    } else if (sortOrder === 'oldest_first') {
      sorted.sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime()
        const dateB = new Date(b.created_at || 0).getTime()
        return dateA - dateB
      })
    } else if (sortOrder === 'by_type') {
      sorted.sort((a, b) => {
        const typeA = a.type || ''
        const typeB = b.type || ''
        return typeA.localeCompare(typeB)
      })
    }

    return sorted
  }, [feedItems, searchQuery, sortOrder])

  if (loading && feedItems.length === 0) {
    return <ActivityFeedSkeleton />
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-sm text-red-600 dark:text-red-400 mb-2">{error}</p>
          <button
            onClick={fetchFeed}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      {/* Feed Actions Bar */}
      <div className="px-4 pt-4">
        <FeedActionsBar
          onPost={onPost}
          onLogCall={onLogCall}
          onEmail={onEmail}
          onSearchChange={setSearchQuery}
          searchQuery={searchQuery}
          onSortChange={handleSortChange}
          onFilterByAction={handleFilterByAction}
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 px-4 pt-4 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <div className="flex items-center gap-1 flex-nowrap min-w-0">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActiveFilter(tab.id)
                }
              }}
              aria-label={`Filter by ${tab.label}`}
              aria-pressed={activeFilter === tab.id}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 whitespace-nowrap flex-shrink-0 ${
                activeFilter === tab.id
                  ? 'border-blue-600 dark:border-blue-400 text-gray-900 dark:text-white'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Items */}
      {filteredFeedItems.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <p className="text-sm">No activity found</p>
          <p className="text-xs mt-1">Activity will appear here as the ticket is updated</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredFeedItems.map((item) => (
            <ActivityFeedItem
              key={`${item.source_type}-${item.source_id}`}
              item={item}
              onReply={onReply}
            />
          ))}
        </div>
      )}
    </div>
  )
}

