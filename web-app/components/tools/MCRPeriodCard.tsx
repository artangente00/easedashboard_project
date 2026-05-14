'use client'

import { CheckCircle, Clock, FileText, AlertCircle, ArrowRight, Mail } from 'lucide-react'

export interface MCRPeriodSummary {
  id: string
  year: number
  quarter: string
  periodStart: string
  periodEnd: string
  dueDate: string
  filingCounts: {
    total: number
    accepted: number
    filedPendingAcceptance: number
    awaitingClientConfirmation: number
    inProgress: number
    notStarted: number
    notRequired: number
    overdue: number
  }
  documentCount: number
  status: 'complete' | 'in_progress' | 'not_started'
  emailSentAt?: string | null
}

interface MCRPeriodCardProps {
  period: MCRPeriodSummary
  onClick: () => void
}

export default function MCRPeriodCard({ period, onClick }: MCRPeriodCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatDateRange = () => {
    const start = formatDate(period.periodStart)
    const end = formatDate(period.periodEnd)
    return `${start} - ${end}`
  }

  const getStatusBadge = () => {
    switch (period.status) {
      case 'complete':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
            Complete
          </span>
        )
      case 'in_progress':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
            In Progress
          </span>
        )
      case 'not_started':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
            Not Started
          </span>
        )
    }
  }

  const getStatusIcon = () => {
    switch (period.status) {
      case 'complete':
        return <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
      case 'in_progress':
        return <Clock className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
      case 'not_started':
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  return (
    <div
      onClick={onClick}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 p-6 cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-600"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {getStatusIcon()}
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {period.year} {period.quarter}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {formatDateRange()}
            </p>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      <div className="space-y-3">
        {/* Filing Stats */}
        <div className="flex flex-wrap gap-3 text-sm">
          {period.filingCounts.accepted > 0 && (
            <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
              <CheckCircle className="w-4 h-4" />
              <span className="font-medium">{period.filingCounts.accepted}</span>
              <span className="text-gray-600 dark:text-gray-400">Accepted</span>
            </div>
          )}
          {period.filingCounts.filedPendingAcceptance > 0 && (
            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Clock className="w-4 h-4" />
              <span className="font-medium">{period.filingCounts.filedPendingAcceptance}</span>
              <span className="text-gray-600 dark:text-gray-400">Filed</span>
            </div>
          )}
          {period.filingCounts.awaitingClientConfirmation > 0 && (
            <div className="flex items-center gap-1.5 text-yellow-600 dark:text-yellow-400">
              <Clock className="w-4 h-4" />
              <span className="font-medium">{period.filingCounts.awaitingClientConfirmation}</span>
              <span className="text-gray-600 dark:text-gray-400">Awaiting</span>
            </div>
          )}
          {period.filingCounts.inProgress > 0 && (
            <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400">
              <Clock className="w-4 h-4" />
              <span className="font-medium">{period.filingCounts.inProgress}</span>
              <span className="text-gray-600 dark:text-gray-400">In Progress</span>
            </div>
          )}
          {period.filingCounts.notStarted > 0 && (
            <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
              <Clock className="w-4 h-4" />
              <span className="font-medium">{period.filingCounts.notStarted}</span>
              <span className="text-gray-600 dark:text-gray-400">Not Started</span>
            </div>
          )}
          {period.filingCounts.overdue > 0 && (
            <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4" />
              <span className="font-medium">{period.filingCounts.overdue}</span>
              <span className="text-gray-600 dark:text-gray-400">Overdue</span>
            </div>
          )}
        </div>

        {/* Document Count */}
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <FileText className="w-4 h-4" />
          <span>
            <span className="font-medium">{period.documentCount}</span> document{period.documentCount !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Email Sent Record */}
        {period.emailSentAt && (
          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
            <Mail className="w-4 h-4" />
            <span>
              Email sent: <span className="font-medium">{formatDate(period.emailSentAt)}</span>
            </span>
          </div>
        )}

        {/* Total Filings */}
        {period.filingCounts.total > 0 && (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {period.filingCounts.total} total filing{period.filingCounts.total !== 1 ? 's' : ''}
          </div>
        )}

        {/* View Details Button */}
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-sm font-medium pt-2 border-t border-gray-200 dark:border-gray-700">
          <span>View Details</span>
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </div>
  )
}

