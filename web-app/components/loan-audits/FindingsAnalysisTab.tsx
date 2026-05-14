'use client'

import React, { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Download, AlertTriangle, FileText, TrendingUp } from 'lucide-react'
const MetricsChart = dynamic(() => import('./MetricsChart'), { ssr: false })
import { FindingsAnalytic } from '@/types/loan-audits'

interface FindingsAnalysisTabProps {
  filters?: {
    startDate?: string
    endDate?: string
    clientId?: string
    assignedTo?: string
    status?: string
  }
}

export default function FindingsAnalysisTab({ filters = {} }: FindingsAnalysisTabProps) {
  const [findingsAnalytics, setFindingsAnalytics] = useState<FindingsAnalytic | null>(null)
  const [loading, setLoading] = useState(true)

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
        setFindingsAnalytics(data.findingsAnalytics || null)
      }
    } catch (error) {
      console.error('Error loading findings analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    if (!findingsAnalytics) return

    const headers = ['Checkpoint', 'Failure Count', 'Affected Audits']
    const rows = findingsAnalytics.topPatterns.map(p => [
      p.checkpointName,
      p.failureCount,
      p.affectedAudits,
    ])

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `findings-patterns-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading findings analytics...</div>
      </div>
    )
  }

  if (!findingsAnalytics) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">No findings data available</div>
      </div>
    )
  }

  // Prepare data for charts
  const severityData = [
    { name: 'Low', value: findingsAnalytics.bySeverity.LOW },
    { name: 'Moderate', value: findingsAnalytics.bySeverity.MODERATE },
    { name: 'High', value: findingsAnalytics.bySeverity.HIGH },
    { name: 'Critical', value: findingsAnalytics.bySeverity.CRITICAL },
  ].filter(item => item.value > 0)

  const categoryData = Object.entries(findingsAnalytics.byCategory)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10) // Top 10

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Findings</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {findingsAnalytics.totalFindings}
              </p>
            </div>
            <FileText className="w-8 h-8 text-[#3b82f6]" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Avg per Audit</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {findingsAnalytics.averagePerAudit.toFixed(2)}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Critical</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {findingsAnalytics.bySeverity.CRITICAL}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">High</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {findingsAnalytics.bySeverity.HIGH}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            Findings by Severity
          </h4>
          <MetricsChart
            type="pie"
            data={severityData}
            dataKey="value"
            xKey="name"
            height={300}
          />
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            Top Findings by Category
          </h4>
          <MetricsChart
            type="bar"
            data={categoryData}
            xKey="name"
            yKeys={['value']}
            height={300}
          />
        </div>
      </div>

      {/* Top Patterns Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white">
            Top Finding Patterns
          </h4>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Checkpoint
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Failure Count
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Affected Audits
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {findingsAnalytics.topPatterns.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No finding patterns available
                  </td>
                </tr>
              ) : (
                findingsAnalytics.topPatterns.map((pattern, index) => (
                  <tr key={pattern.checkpointId} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium">
                      {index + 1}. {pattern.checkpointName}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {pattern.failureCount}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {pattern.affectedAudits}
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



