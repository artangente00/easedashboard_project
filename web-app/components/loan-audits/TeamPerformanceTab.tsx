'use client'

import React, { useState, useEffect } from 'react'
import { Download, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { TeamPerformanceMetric } from '@/types/loan-audits'

interface TeamPerformanceTabProps {
  filters?: {
    startDate?: string
    endDate?: string
    clientId?: string
    assignedTo?: string
    status?: string
  }
}

type SortField = 'memberName' | 'currentLoad' | 'completedThisMonth' | 'averageTimePerAudit' | 'onTimeCompletionRate' | 'averageFindingsPerAudit' | 'revisionsRequired' | 'completionRate'
type SortDirection = 'asc' | 'desc'

export default function TeamPerformanceTab({ filters = {} }: TeamPerformanceTabProps) {
  const [metrics, setMetrics] = useState<TeamPerformanceMetric[]>([])
  const [loading, setLoading] = useState(true)
  const [sortField, setSortField] = useState<SortField>('currentLoad')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  useEffect(() => {
    loadMetrics()
  }, [filters])

  const loadMetrics = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      if (filters.startDate) params.append('startDate', filters.startDate)
      if (filters.endDate) params.append('endDate', filters.endDate)
      if (filters.clientId) params.append('clientId', filters.clientId)
      if (filters.assignedTo) params.append('assignedTo', filters.assignedTo)
      if (filters.status) params.append('status', filters.status)

      const response = await fetch(`/api/loan-audits/metrics?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setMetrics(data.teamPerformance || [])
      }
    } catch (error) {
      console.error('Error loading team performance metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const sortedMetrics = [...metrics].sort((a, b) => {
    let aValue: any = a[sortField]
    let bValue: any = b[sortField]

    if (sortField === 'memberName') {
      aValue = a.memberName.toLowerCase()
      bValue = b.memberName.toLowerCase()
    }

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc'
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue)
    }

    return sortDirection === 'asc' ? aValue - bValue : bValue - aValue
  })

  const handleExport = () => {
    const headers = [
      'Team Member',
      'Email',
      'Current Load',
      'Completed This Month',
      'Avg Time Per Audit (hours)',
      'On-Time Completion Rate (%)',
      'Avg Findings Per Audit',
      'Revisions Required',
      'Completion Rate (%)',
      'Total Completed',
      'Total Assigned',
    ]

    const rows = sortedMetrics.map(m => [
      m.memberName,
      m.memberEmail,
      m.currentLoad,
      m.completedThisMonth,
      m.averageTimePerAudit.toFixed(2),
      m.onTimeCompletionRate.toFixed(1),
      m.averageFindingsPerAudit.toFixed(2),
      m.revisionsRequired,
      m.completionRate.toFixed(1),
      m.totalCompleted,
      m.totalAssigned,
    ])

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `team-performance-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4 text-gray-400" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-4 h-4 text-[#3b82f6]" />
    ) : (
      <ArrowDown className="w-4 h-4 text-[#3b82f6]" />
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading team performance metrics...</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Team Performance Metrics</h3>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('memberName')}
                >
                  <div className="flex items-center gap-2">
                    Team Member
                    <SortIcon field="memberName" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('currentLoad')}
                >
                  <div className="flex items-center gap-2">
                    Current Load
                    <SortIcon field="currentLoad" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('completedThisMonth')}
                >
                  <div className="flex items-center gap-2">
                    Completed This Month
                    <SortIcon field="completedThisMonth" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('averageTimePerAudit')}
                >
                  <div className="flex items-center gap-2">
                    Avg Time (hours)
                    <SortIcon field="averageTimePerAudit" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('onTimeCompletionRate')}
                >
                  <div className="flex items-center gap-2">
                    On-Time Rate (%)
                    <SortIcon field="onTimeCompletionRate" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('averageFindingsPerAudit')}
                >
                  <div className="flex items-center gap-2">
                    Avg Findings
                    <SortIcon field="averageFindingsPerAudit" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('revisionsRequired')}
                >
                  <div className="flex items-center gap-2">
                    Revisions
                    <SortIcon field="revisionsRequired" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => handleSort('completionRate')}
                >
                  <div className="flex items-center gap-2">
                    Completion Rate (%)
                    <SortIcon field="completionRate" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {sortedMetrics.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No team performance data available
                  </td>
                </tr>
              ) : (
                sortedMetrics.map((metric) => (
                  <tr
                    key={metric.memberId}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                      metric.currentLoad > 10 ? 'bg-orange-50 dark:bg-orange-900/10' : ''
                    }`}
                  >
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium">
                      {metric.memberName}
                      {metric.currentLoad > 10 && (
                        <span className="ml-2 px-2 py-0.5 text-xs bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400 rounded-full">
                          Overloaded
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.currentLoad}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.completedThisMonth}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.averageTimePerAudit.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.onTimeCompletionRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.averageFindingsPerAudit.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.revisionsRequired}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.completionRate.toFixed(1)}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}



