/**
 * Feed Deduplication Utility
 * Filters out no-op events and groups rapid-fire duplicates
 */

import type { ActivityFeedItem } from '../domain/activity-feed.types'

/**
 * Filter out no-op events (e.g., status changes where old === new)
 */
export function filterNoOpEvents(items: ActivityFeedItem[]): ActivityFeedItem[] {
  return items.filter(item => {
    // Filter status changes where old_value === new_value
    if (item.type === 'status_change' || item.type === 'assignment_change' || 
        item.type === 'priority_change' || item.type === 'queue_change') {
      const oldValue = item.metadata?.old_value
      const newValue = item.metadata?.new_value
      
      // Skip if old and new values are the same (or both N/A)
      if (oldValue === newValue || (oldValue === 'N/A' && newValue === 'N/A')) {
        return false
      }
    }
    
    return true
  })
}

/**
 * Group rapid-fire duplicate events (same type within 5 seconds)
 */
export function groupRapidFireEvents(items: ActivityFeedItem[]): ActivityFeedItem[] {
  const grouped: ActivityFeedItem[] = []
  const RAPID_FIRE_WINDOW_MS = 5000 // 5 seconds
  
  for (let i = 0; i < items.length; i++) {
    const current = items[i]!
    const currentTime = new Date(current.created_at).getTime()

    // Check if this is a duplicate of the previous item
    if (i > 0) {
      const previous = items[i - 1]!
      const previousTime = new Date(previous.created_at).getTime()
      const timeDiff = currentTime - previousTime

      // If same type and within 5 seconds, skip it
      if (current.type === previous.type &&
          timeDiff < RAPID_FIRE_WINDOW_MS &&
          current.actor_id === previous.actor_id) {
        continue
      }
    }

    grouped.push(current)
  }
  
  return grouped
}

/**
 * Apply all deduplication filters
 */
export function deduplicateFeed(items: ActivityFeedItem[]): ActivityFeedItem[] {
  let filtered = filterNoOpEvents(items)
  filtered = groupRapidFireEvents(filtered)
  return filtered
}




