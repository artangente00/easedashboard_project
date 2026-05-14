import { LoanAuditStatus } from './permissions'

/**
 * Valid status transitions map
 */
export const STATUS_TRANSITIONS: Record<LoanAuditStatus, LoanAuditStatus[]> = {
  DRAFT: ['IN_PROGRESS', 'ON_HOLD'],
  IN_PROGRESS: ['READY_FOR_REVIEW', 'ON_HOLD'],
  READY_FOR_REVIEW: ['UNDER_REVIEW', 'ON_HOLD'],
  UNDER_REVIEW: ['APPROVED', 'NEEDS_REVISION', 'ON_HOLD'],
  APPROVED: [], // Final state
  NEEDS_REVISION: ['IN_PROGRESS'],
  COMPLETE: [], // Final state
  ON_HOLD: ['DRAFT', 'IN_PROGRESS', 'READY_FOR_REVIEW', 'UNDER_REVIEW'],
}

/**
 * Admin-only status transitions
 */
export const ADMIN_ONLY_TRANSITIONS: LoanAuditStatus[] = [
  'UNDER_REVIEW',
  'APPROVED',
  'NEEDS_REVISION',
]

/**
 * Final states that cannot be transitioned from
 */
export const FINAL_STATES: LoanAuditStatus[] = ['APPROVED', 'COMPLETE']

/**
 * Check if a status transition is valid
 */
export function isValidTransition(
  from: LoanAuditStatus,
  to: LoanAuditStatus
): boolean {
  if (from === to) return true // Same status is always valid (no-op)
  
  const allowedTransitions = STATUS_TRANSITIONS[from] || []
  return allowedTransitions.includes(to)
}

/**
 * Check if a transition requires admin role
 */
export function requiresAdminRole(
  from: LoanAuditStatus,
  to: LoanAuditStatus
): boolean {
  return ADMIN_ONLY_TRANSITIONS.includes(to)
}

/**
 * Check if a status is a final state
 */
export function isFinalState(status: LoanAuditStatus): boolean {
  return FINAL_STATES.includes(status)
}

/**
 * Get the next logical status for team member workflow
 */
export function getNextTeamMemberStatus(currentStatus: LoanAuditStatus): LoanAuditStatus | null {
  switch (currentStatus) {
    case 'DRAFT':
      return 'IN_PROGRESS'
    case 'IN_PROGRESS':
      return 'READY_FOR_REVIEW'
    case 'NEEDS_REVISION':
      return 'IN_PROGRESS'
    default:
      return null
  }
}

/**
 * Get the next logical status for admin workflow
 */
export function getNextAdminStatus(currentStatus: LoanAuditStatus): LoanAuditStatus | null {
  switch (currentStatus) {
    case 'READY_FOR_REVIEW':
      return 'UNDER_REVIEW'
    case 'UNDER_REVIEW':
      return 'APPROVED' // Default to approve, but can also request revision
    default:
      return null
  }
}



