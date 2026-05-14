// Utility functions for loan audit metrics calculations

import { formatPeriod, getPeriodBoundaries } from './date-utils'
import { PeriodGranularity } from '@/types/loan-audits'

export interface AuditData {
  id: string
  createdAt: Date
  updatedAt: Date
  dueDate: Date | null
  approvedAt: Date | null
  reviewedAt: Date | null
  revisionRequestedAt: Date | null
  status: string
  assignedUserId: string | null
  clientId: string
  findingsCount: number
  overallResult: string | null
  complianceScore: number | null
}

/**
 * Calculate average time per audit in hours
 */
export function calculateAverageTimePerAudit(
  audits: AuditData[]
): number {
  const completedAudits = audits.filter(
    a => a.approvedAt && a.createdAt
  )
  
  if (completedAudits.length === 0) return 0
  
  const totalHours = completedAudits.reduce((sum, audit) => {
    if (!audit.approvedAt || !audit.createdAt) return sum
    const hours = (audit.approvedAt.getTime() - audit.createdAt.getTime()) / (1000 * 60 * 60)
    return sum + hours
  }, 0)
  
  return totalHours / completedAudits.length
}

/**
 * Calculate on-time completion rate (percentage)
 */
export function calculateOnTimeCompletionRate(
  audits: AuditData[]
): number {
  const completedAudits = audits.filter(
    a => a.approvedAt && a.dueDate
  )
  
  if (completedAudits.length === 0) return 0
  
  const onTime = completedAudits.filter(audit => {
    if (!audit.approvedAt || !audit.dueDate) return false
    return audit.approvedAt <= audit.dueDate
  }).length
  
  return (onTime / completedAudits.length) * 100
}

/**
 * Calculate average findings per audit
 */
export function calculateAverageFindingsPerAudit(
  audits: AuditData[]
): number {
  if (audits.length === 0) return 0
  
  const totalFindings = audits.reduce((sum, audit) => sum + audit.findingsCount, 0)
  return totalFindings / audits.length
}

/**
 * Calculate completion rate (percentage)
 */
export function calculateCompletionRate(
  audits: AuditData[]
): number {
  if (audits.length === 0) return 0
  
  const completed = audits.filter(a => 
    a.status === 'APPROVED' || a.status === 'COMPLETE'
  ).length
  
  return (completed / audits.length) * 100
}

/**
 * Group audits by time period
 */
export function groupAuditsByPeriod(
  audits: AuditData[],
  granularity: PeriodGranularity,
  dateField: 'createdAt' | 'updatedAt' | 'approvedAt' = 'createdAt'
): Map<string, AuditData[]> {
  const groups = new Map<string, AuditData[]>()
  
  audits.forEach(audit => {
    const date = audit[dateField]
    if (!date) return
    
    const period = formatPeriod(date, granularity)
    if (!groups.has(period)) {
      groups.set(period, [])
    }
    groups.get(period)!.push(audit)
  })
  
  return groups
}

/**
 * Calculate velocity (audits per week)
 */
export function calculateVelocity(
  audits: AuditData[],
  periodDays: number = 7
): number {
  if (audits.length === 0) return 0
  
  const now = new Date()
  const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000)
  
  const recentAudits = audits.filter(a => {
    const date = a.approvedAt || a.updatedAt
    return date && date >= periodStart
  })
  
  const weeks = periodDays / 7
  return recentAudits.length / weeks
}

/**
 * Calculate aging breakdown
 */
export function calculateAgingBreakdown(
  audits: AuditData[]
): {
  '0-7 days': number
  '8-14 days': number
  '15-30 days': number
  '30+ days': number
} {
  const now = new Date()
  const breakdown = {
    '0-7 days': 0,
    '8-14 days': 0,
    '15-30 days': 0,
    '30+ days': 0,
  }
  
  audits.forEach(audit => {
    const date = audit.dueDate || audit.createdAt
    if (!date) return
    
    const daysAgo = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysAgo <= 7) {
      breakdown['0-7 days']++
    } else if (daysAgo <= 14) {
      breakdown['8-14 days']++
    } else if (daysAgo <= 30) {
      breakdown['15-30 days']++
    } else {
      breakdown['30+ days']++
    }
  })
  
  return breakdown
}

/**
 * Calculate average time in status (hours)
 */
export function calculateAverageTimeInStatus(
  audits: AuditData[],
  status: string
): number {
  // This is a simplified calculation
  // In a real system, you'd track status changes in audit_trail
  const statusAudits = audits.filter(a => a.status === status)
  
  if (statusAudits.length === 0) return 0
  
  // For now, use updated_at - created_at as proxy
  // This should be enhanced with audit_trail data
  const totalHours = statusAudits.reduce((sum, audit) => {
    const hours = (audit.updatedAt.getTime() - audit.createdAt.getTime()) / (1000 * 60 * 60)
    return sum + hours
  }, 0)
  
  return totalHours / statusAudits.length
}

/**
 * Calculate pass rate (percentage)
 */
export function calculatePassRate(
  audits: AuditData[]
): number {
  if (audits.length === 0) return 0
  
  const passed = audits.filter(a => 
    a.overallResult === 'PASS' || a.overallResult === 'PASS_WITH_FINDINGS'
  ).length
  
  return (passed / audits.length) * 100
}

/**
 * Calculate average compliance score
 */
export function calculateAverageComplianceScore(
  audits: AuditData[]
): number {
  const scoredAudits = audits.filter(a => a.complianceScore !== null)
  
  if (scoredAudits.length === 0) return 0
  
  const total = scoredAudits.reduce((sum, audit) => 
    sum + (audit.complianceScore || 0), 0
  )
  
  return total / scoredAudits.length
}

/**
 * Count revisions required
 */
export function countRevisionsRequired(
  audits: AuditData[]
): number {
  return audits.filter(a => a.revisionRequestedAt !== null).length
}

/**
 * Calculate average duration in days
 */
export function calculateAverageDuration(
  audits: AuditData[]
): number {
  const completedAudits = audits.filter(
    a => a.approvedAt && a.createdAt
  )
  
  if (completedAudits.length === 0) return 0
  
  const totalDays = completedAudits.reduce((sum, audit) => {
    if (!audit.approvedAt || !audit.createdAt) return sum
    const days = (audit.approvedAt.getTime() - audit.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    return sum + days
  }, 0)
  
  return totalDays / completedAudits.length
}

