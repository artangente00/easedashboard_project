/**
 * Client-Friendly Status Mapping
 * Transforms internal ticket statuses to client-friendly labels
 */

import type { TicketStatus } from './domain/ticket.types'

// Client-friendly status labels
export type ClientFriendlyStatus = 
  | 'Submitted' 
  | 'In Review' 
  | 'In Progress' 
  | 'Waiting on You' 
  | 'Resolved' 
  | 'Closed'

// Progress bar steps in order
export type ProgressStep = 'Submitted' | 'In Review' | 'In Progress' | 'Waiting on You' | 'Resolved' | 'Closed'

/**
 * Map internal ticket status to client-friendly status
 */
export function getClientFriendlyStatus(internalStatus: TicketStatus): ClientFriendlyStatus {
  const statusMap: Record<TicketStatus, ClientFriendlyStatus> = {
    NEW: 'Submitted',
    OPEN: 'In Progress',
    PENDING_INTERNAL: 'In Progress', // Hide internal complexity
    PENDING_CLIENT: 'Waiting on You',
    PENDING_ASSIGNMENT: 'In Review',
    ESCALATED: 'In Progress', // Hide internal complexity
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    REOPENED: 'In Progress'
  }
  
  return statusMap[internalStatus] || 'In Progress'
}

/**
 * Get CSS classes for client-friendly status badge
 */
export function getClientStatusColor(status: ClientFriendlyStatus): string {
  const colorMap: Record<ClientFriendlyStatus, string> = {
    'Submitted': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'In Review': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    'In Progress': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    'Waiting on You': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    'Resolved': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'Closed': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }
  
  return colorMap[status] || 'bg-gray-100 text-gray-800'
}

/**
 * Map ticket status to progress bar step
 */
export function getStatusProgressStep(
  status: TicketStatus, 
  firstResponseAt: string | null
): ProgressStep {
  if (status === 'NEW') {
    return firstResponseAt ? 'In Review' : 'Submitted'
  }
  
  if (status === 'PENDING_CLIENT') {
    return 'Waiting on You'
  }
  
  if (status === 'RESOLVED') {
    return 'Resolved'
  }
  
  if (status === 'CLOSED') {
    return 'Closed'
  }
  
  // OPEN, PENDING_INTERNAL, ESCALATED, REOPENED all map to "In Progress"
  return 'In Progress'
}

/**
 * Get all progress steps in order
 */
export function getProgressSteps(): ProgressStep[] {
  return ['Submitted', 'In Review', 'In Progress', 'Waiting on You', 'Resolved', 'Closed']
}

/**
 * Check if a status is considered "open" for filtering
 */
export function isOpenStatus(status: TicketStatus): boolean {
  return !['RESOLVED', 'CLOSED'].includes(status)
}

/**
 * Format category name for client display (capitalize and format)
 */
export function formatQueueForClient(queue: string): string {
  return queue
    .split('_')
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Get client-friendly status for filtering (used in API)
 */
export function getClientFilterStatus(internalStatus: TicketStatus): 'open' | 'closed' {
  return isOpenStatus(internalStatus) ? 'open' : 'closed'
}



