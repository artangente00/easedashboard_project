/**
 * Permission helpers for Regulatory Intelligence Archive
 */

import { User } from '@/lib/permissions'

/**
 * Check if user is an EASE team member
 */
export function isEaseUser(user: User | null): boolean {
  if (!user) return false
  return (
    user.is_ease_team === true ||
    ['super_admin', 'admin', 'team_member'].includes(user.role)
  )
}

/**
 * Check if user can create/edit regulatory intelligence
 */
export function canManageRegulatoryIntelligence(user: User | null): boolean {
  return isEaseUser(user)
}

/**
 * Check if user can view all records (including non-client-safe)
 */
export function canViewAllRecords(user: User | null): boolean {
  return isEaseUser(user)
}



