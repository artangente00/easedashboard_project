'use client'

import React, { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { TrendingUp, Clock, BarChart3, Activity } from 'lucide-react'
const MetricsChart = dynamic(() => import('./MetricsChart'), { ssr: false })
import { TimeAnalytic, PeriodGranularity } from '@/types/loan-audits'
import { getDateRangePresets } from '@/lib/loan-audits/date-utils'

interface TimeAnalyticsTabProps {
  filters?: {
    startDate?: string
    endDate?: string
    clientId?: string
    assignedTo?: string
    status?: string
  }
}

export default function TimeAnalyticsTab({ filters = {} }: TimeAnalyticsTabProps) {
  const [timeAnalytics, setTimeAnalytics] = useState<TimeAnalytic[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<PeriodGranularity>('quarterly')
  const [dateRange, setDateRange] = useState<{ start: string; end: string } | null>(null)
  const [preset, setPreset] = useState<string>('')

  useEffect(() => {
    // Set default date range to this quarter
    const now = new Date()
    const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
    const quarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0)
    setDateRange({
      start: quarterStart.toISOString().split('T')[0] ?? '',
      end: quarterEnd.toISOString().split('T')[0] ?? '',
    })
  }, [])

  useEffect(() => {
    if (dateRange) {
      loadMetrics()
    }
  }, [filters, period, dateRange])

  const loadMetrics = async () => {
    if (!dateRange) return

    try {
      setLoading(true)
      const params = new URLSearchParams()
      params.append('startDate', dateRange.start)
      params.append('endDate', dateRange.end)
      params.append('period', period)
      
      if (filters.clientId) params.append('clientId', filters.clientId)
      if (filters.assignedTo) params.append('assignedTo', filters.assignedTo)
      if (filters.status) params.append('status', filters.status)

      const response = await fetch(`/api/loan-audits/metrics?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setTimeAnalytics(data.timeAnalytics || [])
      }
    } catch (error) {
      console.error('Error loading time analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePresetChange = (presetLabel: string) => {
    setPreset(presetLabel)
    const presets = getDateRangePresets()
    const selected = presets.find(p => p.label === presetLabel)
    if (selected) {
      setDateRange({
        start: selected.startDate.toISOString().split('T')[0] ?? '',
        end: selected.endDate.toISOString().split('T')[0] ?? '',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500 dark:text-gray-400">Loading time analytics...</div>
      </div>
    )
  }

  // Calculate summary metrics
  const totalAudits = timeAnalytics.reduce((sum, t) => sum + t.auditsCreated, 0)
  const totalCompleted = timeAnalytics.reduce((sum, t) => sum + t.auditsCompleted, 0)
  const avgDuration = timeAnalytics.length > 0
    ? timeAnalytics.reduce((sum, t) => sum + t.averageDuration, 0) / timeAnalytics.length
    : 0
  const currentVelocity = timeAnalytics.length > 0
    ? timeAnalytics[timeAnalytics.length - 1]?.velocity || 0
    : 0

  // Prepare chart data
  const createdVsCompletedData = timeAnalytics.map(t => ({
    period: t.period,
    Created: t.auditsCreated,
    Completed: t.auditsCompleted,
  }))

  const durationData = timeAnalytics.map(t => ({
    period: t.period,
    'Avg Duration (days)': t.averageDuration,
  }))

  const velocityData = timeAnalytics.map(t => ({
    period: t.period,
    'Velocity (audits/week)': t.velocity,
  }))

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Period Granularity
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodGranularity)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Date Range Presets
            </label>
            <select
              value={preset}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Custom</option>
              {getDateRangePresets().map(p => (
                <option key={p.label} value={p.label}>{p.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={dateRange?.start || ''}
                onChange={(e) => setDateRange(prev => prev ? { ...prev, start: e.target.value } : null)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={dateRange?.end || ''}
                onChange={(e) => setDateRange(prev => prev ? { ...prev, end: e.target.value } : null)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Audits</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalAudits}</p>
            </div>
            <BarChart3 className="w-8 h-8 text-[#3b82f6]" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalCompleted}</p>
            </div>
            <Activity className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Avg Duration</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {avgDuration.toFixed(1)} days
              </p>
            </div>
            <Clock className="w-8 h-8 text-purple-600" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Current Velocity</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {currentVelocity.toFixed(1)}/week
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            Audits Created vs Completed
          </h4>
          <MetricsChart
            type="line"
            data={createdVsCompletedData}
            xKey="period"
            yKeys={['Created', 'Completed']}
            height={300}
          />
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            Average Duration per Period
          </h4>
          <MetricsChart
            type="bar"
            data={durationData}
            xKey="period"
            yKeys={['Avg Duration (days)']}
            height={300}
          />
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 lg:col-span-2">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            Velocity Over Time (Audits per Week)
          </h4>
          <MetricsChart
            type="line"
            data={velocityData}
            xKey="period"
            yKeys={['Velocity (audits/week)']}
            height={300}
          />
        </div>
      </div>
    </div>
  )
}

