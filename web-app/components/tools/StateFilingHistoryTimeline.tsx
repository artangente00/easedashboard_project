'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import StateFilingPeriodCard, { StateFilingPeriodSummary } from './StateFilingPeriodCard'

interface StateFilingHistoryTimelineProps {
  clientId: string
  onPeriodSelect: (year: number) => void
}

export default function StateFilingHistoryTimeline({ clientId, onPeriodSelect }: StateFilingHistoryTimelineProps) {
  const [periods, setPeriods] = useState<StateFilingPeriodSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadPeriods()
  }, [clientId])

  const loadPeriods = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/state-filings/${clientId}/periods`)
      
      if (response.ok) {
        const data = await response.json()
        setPeriods(data.periods || [])
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to load periods' }))
        setError(errorData.error || 'Failed to load periods')
      }
    } catch (err: any) {
      console.error('Error loading periods:', err)
      setError(err.message || 'Failed to load periods')
    } finally {
      setLoading(false)
    }
  }

  const handlePeriodClick = (period: StateFilingPeriodSummary) => {
    onPeriodSelect(period.year)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
        <span className="ml-3 text-gray-600 dark:text-gray-400">Loading history...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-400">{error}</p>
        <button
          onClick={loadPeriods}
          className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
        >
          Try again
        </button>
      </div>
    )
  }

  if (periods.length === 0) {
    return (
      <div className="bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-lg p-8 text-center">
        <p className="text-gray-600 dark:text-gray-400 mb-2">No state filing periods found</p>
        <p className="text-sm text-gray-500 dark:text-gray-500">
          State filing periods will appear here once filings are created for any year.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          State Filing History
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Click on any year to view detailed filings
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {periods.map((period) => (
          <StateFilingPeriodCard
            key={period.year}
            period={period}
            onClick={() => handlePeriodClick(period)}
          />
        ))}
      </div>
    </div>
  )
}



