// Utility functions for Policy Management

import { Policy, PolicyStatus, RiskLevel } from './PolicyManagementView'

// Convert status from display format to API format
export function statusToApi(status: string): PolicyStatus {
  const statusMap: Record<string, PolicyStatus> = {
    'Drafting': 'drafting',
    'In Review': 'in_review',
    'Approved': 'approved',
    'Archived': 'archived'
  }
  return statusMap[status] || 'drafting'
}

// Convert status from API format to display format
export function statusToDisplay(status: PolicyStatus): string {
  const displayMap: Record<PolicyStatus, string> = {
    'drafting': 'Drafting',
    'in_review': 'In Review',
    'approved': 'Approved',
    'archived': 'Archived'
  }
  return displayMap[status] || status
}

// Convert risk level from display format to API format
export function riskToApi(risk: string): RiskLevel {
  const riskMap: Record<string, RiskLevel> = {
    'High': 'high',
    'Medium': 'medium',
    'Low': 'low'
  }
  return riskMap[risk] || 'medium'
}

// Convert risk level from API format to display format
export function riskToDisplay(risk: RiskLevel): string {
  const displayMap: Record<RiskLevel, string> = {
    'high': 'High',
    'medium': 'Medium',
    'low': 'Low'
  }
  return displayMap[risk] || risk
}

// Get review status for a policy
export function getReviewStatus(nextReviewDueAt: string | null) {
  if (!nextReviewDueAt) {
    return { label: 'Not Set', color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-100 dark:bg-gray-900/20', icon: null }
  }
  
  const now = new Date()
  const due = new Date(nextReviewDueAt)
  const daysUntil = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  
  if (daysUntil < 0) {
    return { label: 'Overdue', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/20', icon: 'AlertCircle' }
  }
  if (daysUntil <= 30) {
    return { label: 'Due Soon', color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900/20', icon: 'Clock' }
  }
  return { label: 'On Track', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/20', icon: 'CheckCircle' }
}

// Get status color for badge
export function getStatusColor(status: PolicyStatus) {
  switch (status) {
    case 'approved': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    case 'in_review': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
    case 'drafting': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    case 'archived': return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }
}

// Get risk color
export function getRiskColor(risk: RiskLevel) {
  switch (risk) {
    case 'high': return 'text-red-600 dark:text-red-400'
    case 'medium': return 'text-yellow-600 dark:text-yellow-400'
    case 'low': return 'text-green-600 dark:text-green-400'
    default: return 'text-gray-600 dark:text-gray-400'
  }
}

// Calculate next review due date
export function calculateNextReviewDue(effectiveDate: string, reviewFrequency: 'annual' | 'semiannual' | 'custom'): string {
  if (!effectiveDate) return new Date().toISOString()
  
  const effective = new Date(effectiveDate)
  const next = new Date(effective)
  
  if (reviewFrequency === 'annual') {
    next.setFullYear(next.getFullYear() + 1)
  } else if (reviewFrequency === 'semiannual') {
    next.setMonth(next.getMonth() + 6)
  }
  
  return next.toISOString()
}





