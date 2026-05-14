'use client'

import React, { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { BarChart3, Clock, CheckCircle, AlertTriangle, TrendingUp, FileText, Target } from 'lucide-react'
// recharts-based chart — lazy-load so the chart code only ships on this tab.
const MetricsChart = dynamic(() => import('./MetricsChart'), { ssr: false })
import { EnhancedMetrics } from '@/types/loan-audits'

interface OverviewTabProps {
  filters?: {
    startDate?: string
    endDate?: string
    clientId?: string
    assignedTo?: string
    status?: string
  }
}

export default function OverviewTab({ filters = {} }: OverviewTabProps) {
  const [metrics, setMetrics] = useState<EnhancedMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [quickFilter, setQuickFilter] = useState<'thisQuarter' | 'lastQuarter' | 'ytd'>('thisQuarter')

  useEffect(() => {
    loadMetrics()
  }, [filters, quickFilter])

  const loadMetrics = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      // Apply quick filter
      const now = new Date()
      if (quickFilter === 'thisQuarter') {
        const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        const quarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0)
        params.append('startDate', quarterStart.toISOString())
        params.append('endDate', quarterEnd.toISOString())
      } else if (quickFilter === 'lastQuarter') {
        const lastQuarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1)
        const lastQuarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 0)
        params.append('startDate', lastQuarterStart.toISOString())
        params.append('endDate', lastQuarterEnd.toISOString())
      } else if (quickFilter === 'ytd') {
        const ytdStart = new Date(now.getFullYear(), 0, 1)
        params.append('startDate', ytdStart.toISOString())
        params.append('endDate', now.toISOString())
      }

      if (filters.clientId) params.append('clientId', filters.clientId)
      if (filters.assignedTo) params.append('assignedTo', filters.assignedTo)
      if (filters.status) params.append('status', filters.status)

      const response = await fetch(`/api/loan-audits/metrics?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setMetrics(data)
      }
    } catch (error) {
      console.error('Error loading metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading metrics...</div>
      </div>
    )
  }

  if (!metrics) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <BarChart3 className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
          No loan audit metrics yet
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
          Upload a loan audit report on a client&apos;s Loan Audits tab to start
          tracking findings, status, and team performance across your portfolio.
        </p>
      </div>
    )
  }

  const { summary, workflowMetrics } = metrics

  // Prepare status distribution data for pie chart
  const statusDistributionData = Object.entries(workflowMetrics.statusDistribution).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value,
  }))

  return (
    <div className="space-y-6">
      {/* Quick Filters */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600 dark:text-gray-400">Quick Filters:</span>
        <button
          onClick={() => setQuickFilter('thisQuarter')}
          className={`px-3 py-1 text-sm rounded-lg transition-colors ${
            quickFilter === 'thisQuarter'
              ? 'bg-[#3b82f6] text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          This Quarter
        </button>
        <button
          onClick={() => setQuickFilter('lastQuarter')}
          className={`px-3 py-1 text-sm rounded-lg transition-colors ${
            quickFilter === 'lastQuarter'
              ? 'bg-[#3b82f6] text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Last Quarter
        </button>
        <button
          onClick={() => setQuickFilter('ytd')}
          className={`px-3 py-1 text-sm rounded-lg transition-colors ${
            quickFilter === 'ytd'
              ? 'bg-[#3b82f6] text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          YTD
        </button>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Audits</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{summary.totalAudits}</p>
            </div>
            <BarChart3 className="w-8 h-8 text-[#3b82f6]" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{summary.inProgress}</p>
            </div>
            <Clock className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Ready for Review</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{summary.readyForReview}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Approved</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{summary.approved}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Overdue</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{summary.overdue}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Avg Completion Time</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {summary.averageCompletionTime.toFixed(1)} days
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Findings</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{summary.totalFindings}</p>
            </div>
            <FileText className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pass Rate</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {summary.passRate.toFixed(1)}%
              </p>
            </div>
            <Target className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Status Distribution Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Status Distribution</h3>
        <MetricsChart
          type="pie"
          data={statusDistributionData}
          dataKey="value"
          xKey="name"
          height={300}
        />
      </div>
    </div>
  )
}



