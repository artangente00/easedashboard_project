'use client'

import React from 'react'
import { AlertCircle } from 'lucide-react'

interface RemediationKanbanProps {
  findings: any[]
  onFindingClick: (finding: any) => void
  isInternalUser?: boolean
}

const statusColumns = [
  { id: 'open', label: 'Open', color: 'bg-red-50 dark:bg-red-900/10' },
  { id: 'in_progress', label: 'In Progress', color: 'bg-yellow-50 dark:bg-yellow-900/10' },
  { id: 'awaiting_validation', label: 'Awaiting Validation', color: 'bg-purple-50 dark:bg-purple-900/10' },
  { id: 'remediated', label: 'Remediated', color: 'bg-green-50 dark:bg-green-900/10' },
  { id: 'waived', label: 'Waived', color: 'bg-gray-50 dark:bg-gray-900/10' },
]

export default function RemediationKanban({ findings, onFindingClick, isInternalUser }: RemediationKanbanProps) {
  const groupedFindings = statusColumns.reduce((acc, column) => {
    acc[column.id] = findings.filter(f => f.status === column.id)
    return acc
  }, {} as Record<string, any[]>)

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500'
      case 'high':
        return 'bg-orange-500'
      case 'medium':
        return 'bg-yellow-500'
      case 'low':
        return 'bg-green-500'
      default:
        return 'bg-gray-500'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="grid grid-cols-5 gap-4">
      {statusColumns.map((column) => (
        <div key={column.id} className={`${column.color} rounded-lg p-4`}>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
            {column.label} ({groupedFindings[column.id]?.length || 0})
          </h3>
          <div className="space-y-2">
            {groupedFindings[column.id]?.map((finding) => (
              <div
                key={finding.id}
                onClick={() => onFindingClick(finding)}
                className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-2 mb-2">
                  <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${getSeverityColor(finding.severity)}`}></div>
                  <p className="text-sm text-gray-900 dark:text-white line-clamp-2 flex-1">
                    {finding.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-1.5 py-0.5 text-xs font-medium rounded capitalize ${
                    finding.severity === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                    finding.severity === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' :
                    finding.severity === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                    'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                  }`}>
                    {finding.severity}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {finding.category}
                  </span>
                </div>
                {finding.remediation_due_date && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Due: {formatDate(finding.remediation_due_date)}
                  </p>
                )}
                {finding.cycle && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {finding.cycle.label || 'Cycle'}
                  </p>
                )}
              </div>
            ))}
            {(!groupedFindings[column.id] || (groupedFindings[column.id]?.length ?? 0) === 0) && (
              <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                No findings
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}





