import { User } from '@/lib/permissions'

export type LoanAuditStatus = 
  | 'DRAFT' 
  | 'IN_PROGRESS' 
  | 'READY_FOR_REVIEW' 
  | 'UNDER_REVIEW' 
  | 'APPROVED' 
  | 'NEEDS_REVISION' 
  | 'COMPLETE' 
  | 'ON_HOLD'

/**
 * Check if a user can transition to a specific status
 */
export function canTransitionStatus(
  user: User | null,
  currentStatus: LoanAuditStatus,
  newStatus: LoanAuditStatus
): boolean {
  if (!user) return false

  // Admins can transition to any status (except from certain states)
  const isAdmin = user.role === 'super_admin' || user.role === 'admin'
  
  // Team members can only transition to specific statuses
  const isTeamMember = user.role === 'team_member' || (!isAdmin && user.is_ease_team)

  // Status transition rules
  const transitions: Record<LoanAuditStatus, LoanAuditStatus[]> = {
    DRAFT: ['IN_PROGRESS', 'ON_HOLD'],
    IN_PROGRESS: ['READY_FOR_REVIEW', 'ON_HOLD'],
    READY_FOR_REVIEW: ['UNDER_REVIEW', 'ON_HOLD'], // Admin only
    UNDER_REVIEW: ['APPROVED', 'NEEDS_REVISION', 'ON_HOLD'], // Admin only
    APPROVED: [], // Final state
    NEEDS_REVISION: ['IN_PROGRESS'], // Auto-reassigns to original assignee
    COMPLETE: [], // Final state
    ON_HOLD: ['DRAFT', 'IN_PROGRESS', 'READY_FOR_REVIEW', 'UNDER_REVIEW'],
  }

  const allowedTransitions = transitions[currentStatus] || []
  
  if (!allowedTransitions.includes(newStatus)) {
    return false
  }

  // Admin-only transitions
  const adminOnlyTransitions: LoanAuditStatus[] = ['UNDER_REVIEW', 'APPROVED', 'NEEDS_REVISION']
  if (adminOnlyTransitions.includes(newStatus) && !isAdmin) {
    return false
  }

  // Team members can only move to READY_FOR_REVIEW from IN_PROGRESS
  if (isTeamMember && currentStatus === 'IN_PROGRESS' && newStatus !== 'READY_FOR_REVIEW' && newStatus !== 'ON_HOLD') {
    return false
  }

  return true
}

/**
 * Check if a user can review/approve audits
 */
export function canReviewAudit(user: User | null): boolean {
  if (!user) return false
  return user.role === 'super_admin' || user.role === 'admin'
}

/**
 * Check if a user can assign audits
 */
export function canAssignAudit(user: User | null): boolean {
  if (!user) return false
  // EASE team members (admins and team members) can assign
  return user.is_ease_team || user.role === 'super_admin' || user.role === 'admin' || user.role === 'team_member'
}

/**
 * Get available status transitions for a user from current status
 */
export function getAvailableStatusTransitions(
  user: User | null,
  currentStatus: LoanAuditStatus
): LoanAuditStatus[] {
  if (!user) return []

  const allTransitions: Record<LoanAuditStatus, LoanAuditStatus[]> = {
    DRAFT: ['IN_PROGRESS', 'ON_HOLD'],
    IN_PROGRESS: ['READY_FOR_REVIEW', 'ON_HOLD'],
    READY_FOR_REVIEW: ['UNDER_REVIEW', 'ON_HOLD'],
    UNDER_REVIEW: ['APPROVED', 'NEEDS_REVISION', 'ON_HOLD'],
    APPROVED: [],
    NEEDS_REVISION: ['IN_PROGRESS'],
    COMPLETE: [],
    ON_HOLD: ['DRAFT', 'IN_PROGRESS', 'READY_FOR_REVIEW', 'UNDER_REVIEW'],
  }

  const possibleTransitions = allTransitions[currentStatus] || []
  const isAdmin = user.role === 'super_admin' || user.role === 'admin'
  const isTeamMember = user.role === 'team_member' || (!isAdmin && user.is_ease_team)

  // Filter based on permissions
  return possibleTransitions.filter(status => {
    // Admin-only transitions
    const adminOnly: LoanAuditStatus[] = ['UNDER_REVIEW', 'APPROVED', 'NEEDS_REVISION']
    if (adminOnly.includes(status) && !isAdmin) {
      return false
    }

    // Team members can only move to READY_FOR_REVIEW from IN_PROGRESS
    if (isTeamMember && currentStatus === 'IN_PROGRESS' && status !== 'READY_FOR_REVIEW' && status !== 'ON_HOLD') {
      return false
    }

    return true
  })
}



