/**
 * Ticket Status Transition State Machine
 * Defines valid status transitions for tickets
 */

import type { TicketStatus } from '../domain/ticket.types'

export const TICKET_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  NEW: ['OPEN', 'PENDING_CLIENT'],
  OPEN: ['PENDING_CLIENT', 'PENDING_INTERNAL', 'ESCALATED', 'RESOLVED'],
  PENDING_CLIENT: ['OPEN', 'RESOLVED', 'CLOSED'],
  PENDING_INTERNAL: ['OPEN', 'ESCALATED', 'RESOLVED'],
  PENDING_ASSIGNMENT: ['OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL'],
  ESCALATED: ['OPEN', 'RESOLVED'],
  RESOLVED: ['REOPENED', 'CLOSED'],
  CLOSED: ['REOPENED'],
  REOPENED: ['OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL', 'RESOLVED']
}

/**
 * Check if a status transition is valid
 */
export function canTransition(from: TicketStatus, to: TicketStatus): boolean {
  if (from === to) {
    return true // Same status is always valid (no-op)
  }
  
  const allowedTransitions = TICKET_STATUS_TRANSITIONS[from]
  return allowedTransitions?.includes(to) ?? false
}

/**
 * Validate a status transition and return result with error message if invalid
 */
export function validateStatusTransition(
  from: TicketStatus,
  to: TicketStatus
): { valid: boolean; error?: string } {
  if (from === to) {
    return { valid: true }
  }
  
  if (!canTransition(from, to)) {
    return {
      valid: false,
      error: `Cannot transition from ${from} to ${to}. Valid transitions from ${from} are: ${TICKET_STATUS_TRANSITIONS[from]?.join(', ') || 'none'}`
    }
  }
  
  return { valid: true }
}

/**
 * Get all valid next statuses for a given status
 */
export function getValidNextStatuses(currentStatus: TicketStatus): TicketStatus[] {
  return TICKET_STATUS_TRANSITIONS[currentStatus] || []
}

/**
 * Check if a status is a terminal status (typically CLOSED)
 */
export function isTerminalStatus(status: TicketStatus): boolean {
  return status === 'CLOSED'
}

/**
 * Check if a status indicates the ticket is active (not closed or resolved)
 */
export function isActiveStatus(status: TicketStatus): boolean {
  return !['CLOSED', 'RESOLVED'].includes(status)
}

/**
 * Check if a status indicates the ticket is waiting for client response
 */
export function isWaitingForClient(status: TicketStatus): boolean {
  return status === 'PENDING_CLIENT'
}

/**
 * Check if a status indicates the ticket is waiting for internal response
 */
export function isWaitingForInternal(status: TicketStatus): boolean {
  return status === 'PENDING_INTERNAL'
}




