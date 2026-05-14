'use client'

import React, { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Download } from 'lucide-react'
const MetricsChart = dynamic(() => import('./MetricsChart'), { ssr: false })
import { ClientPerformanceMetric } from '@/types/loan-audits'
import { formatQuarter, parseQuarter } from '@/lib/loan-audits/date-utils'

interface ClientPerformanceTabProps {
  filters?: {
    startDate?: string
    endDate?: string
    clientId?: string
    assignedTo?: string
    status?: string
  }
}

export default function ClientPerformanceTab({ filters = {} }: ClientPerformanceTabProps) {
  const [metrics, setMetrics] = useState<ClientPerformanceMetric[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedQuarter, setSelectedQuarter] = useState<string>('')

  useEffect(() => {
    loadMetrics()
  }, [filters])

  useEffect(() => {
    // Set default to current quarter
    if (!selectedQuarter && metrics.length > 0) {
      const now = new Date()
      setSelectedQuarter(formatQuarter(now))
    }
  }, [metrics, selectedQuarter])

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
        setMetrics(data.clientPerformance || [])
      }
    } catch (error) {
      console.error('Error loading client performance metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    const headers = [
      'Client',
      'Audits This Quarter',
      'Audits Last Quarter',
      'Avg Findings',
      'Pass Rate (%)',
      'Compliance Score',
      'On-Time Completion Rate (%)',
      'Total Audits',
      'Total Findings',
      'Pass',
      'Pass with Findings',
      'Fail',
    ]

    const rows = metrics.map(m => [
      m.clientName,
      m.auditsThisQuarter,
      m.auditsLastQuarter,
      m.averageFindings.toFixed(2),
      m.passRate.toFixed(1),
      m.complianceScore.toFixed(1),
      m.onTimeCompletionRate.toFixed(1),
      m.totalAudits,
      m.totalFindings,
      m.passCount,
      m.passWithFindingsCount,
      m.failCount,
    ])

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `client-performance-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Prepare quarterly trend data
  const quarterlyTrendData = metrics.map(client => {
    const quarters = []
    const now = new Date()
    
    // Get last 4 quarters
    for (let i = 0; i < 4; i++) {
      const quarterDate = new Date(now)
      quarterDate.setMonth(quarterDate.getMonth() - i * 3)
      quarters.push(formatQuarter(quarterDate))
    }
    
    return {
      client: client.clientName,
      ...quarters.reduce((acc, q) => {
        // This is simplified - in real implementation, you'd need to fetch per-quarter data
        acc[q] = q === selectedQuarter ? client.auditsThisQuarter : 0
        return acc
      }, {} as Record<string, number>),
    }
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading client performance metrics...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Client Performance Metrics</h3>
        <div className="flex items-center gap-4">
          <select
            value={selectedQuarter}
            onChange={(e) => setSelectedQuarter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Quarters</option>
            {Array.from(new Set(metrics.flatMap(m => [formatQuarter(new Date())]))).map(q => (
              <option key={q} value={q}>{q}</option>
            ))}
          </select>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Quarterly Trend Chart */}
      {metrics.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">Audits by Client Over Time</h4>
          <MetricsChart
            type="line"
            data={metrics.map(m => ({
              name: m.clientName,
              'This Quarter': m.auditsThisQuarter,
              'Last Quarter': m.auditsLastQuarter,
            }))}
            xKey="name"
            yKeys={['This Quarter', 'Last Quarter']}
            height={300}
          />
        </div>
      )}

      {/* Client Metrics Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  This Quarter
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Last Quarter
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Avg Findings
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Pass Rate
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Compliance Score
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  On-Time Rate
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Total Audits
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {metrics.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No client performance data available
                  </td>
                </tr>
              ) : (
                metrics.map((metric) => (
                  <tr key={metric.clientId} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium">
                      {metric.clientName}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.auditsThisQuarter}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.auditsLastQuarter}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.averageFindings.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.passRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.complianceScore.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.onTimeCompletionRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {metric.totalAudits}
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



