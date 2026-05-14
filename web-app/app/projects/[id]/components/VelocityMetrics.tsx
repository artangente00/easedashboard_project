'use client'

import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, Clock, CheckCircle2 } from 'lucide-react'

interface VelocityData {
  tasksCompletedThisWeek: number
  tasksCompletedLastWeek: number
  averageCompletionTime: number
  throughput: number
  burndownData: Array<{ date: string; remaining: number }>
}

interface VelocityMetricsProps {
  projectId: string
}

export default function VelocityMetrics({ projectId }: VelocityMetricsProps) {
  const [data, setData] = useState<VelocityData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchVelocityData()
  }, [projectId])

  const fetchVelocityData = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}/velocity`)
      if (response.ok) {
        const velocityData = await response.json()
        setData(velocityData)
      } else if (response.status === 404) {
        // Route might not be available yet, set empty data
        console.warn('Velocity endpoint not found, using empty data')
        setData({
          tasksCompletedThisWeek: 0,
          tasksCompletedLastWeek: 0,
          averageCompletionTime: 0,
          throughput: 0,
          burndownData: [],
        })
      } else {
        console.error('Error fetching velocity data:', response.status, response.statusText)
      }
    } catch (error) {
      console.error('Error fetching velocity data:', error)
      // Set empty data on error
      setData({
        tasksCompletedThisWeek: 0,
        tasksCompletedLastWeek: 0,
        averageCompletionTime: 0,
        throughput: 0,
        burndownData: [],
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
          <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <p className="text-sm text-gray-500 dark:text-gray-400">No velocity data available yet.</p>
      </div>
    )
  }

  const weekOverWeekChange = data.tasksCompletedLastWeek > 0
    ? ((data.tasksCompletedThisWeek - data.tasksCompletedLastWeek) / data.tasksCompletedLastWeek) * 100
    : 0

  const isImproving = weekOverWeekChange > 0

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Velocity Metrics</h2>
      
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Tasks Completed This Week */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600 dark:text-gray-400">This Week</span>
            {isImproving ? (
              <TrendingUp className="w-4 h-4 text-green-500" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-500" />
            )}
          </div>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {data.tasksCompletedThisWeek}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {weekOverWeekChange !== 0 && (
              <span className={isImproving ? 'text-green-600' : 'text-red-600'}>
                {isImproving ? '+' : ''}{weekOverWeekChange.toFixed(1)}% vs last week
              </span>
            )}
            {weekOverWeekChange === 0 && 'Same as last week'}
          </p>
        </div>

        {/* Average Completion Time */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-green-600 dark:text-green-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Avg. Completion</span>
          </div>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {data.averageCompletionTime.toFixed(1)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">days per task</p>
        </div>

        {/* Throughput */}
        <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Throughput</span>
          </div>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {data.throughput.toFixed(1)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">tasks per week</p>
        </div>

        {/* Last Week Comparison */}
        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
          <span className="text-sm text-gray-600 dark:text-gray-400 mb-2 block">Last Week</span>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {data.tasksCompletedLastWeek}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">tasks completed</p>
        </div>
      </div>

      {/* Simple Burndown Chart */}
      {data.burndownData && data.burndownData.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Burndown Trend</h3>
          <div className="h-32 flex items-end gap-2">
            {data.burndownData.map((point, idx) => {
              const maxRemaining = Math.max(...data.burndownData.map(p => p.remaining), 1)
              const height = (point.remaining / maxRemaining) * 100
              return (
                <div key={idx} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-blue-500 rounded-t transition-all"
                    style={{ height: `${height}%` }}
                    title={`${point.date}: ${point.remaining} tasks`}
                  ></div>
                  <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 transform -rotate-45 origin-top-left">
                    {new Date(point.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

