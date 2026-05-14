'use client'

import { useState, useEffect } from 'react'
import { CheckCircle, AlertTriangle } from 'lucide-react'
import { api } from '@/lib/api-client'

interface ObligationSummary {
  client_id: string
  total: number
  compliant_count: number
  in_progress_count: number
  not_started_count: number
  under_review_count: number
  non_compliant_count: number
  waived_count: number
  deferred_count: number
  overdue_count: number
  completion_percentage: number
}

const SEGMENTS: { key: keyof ObligationSummary; label: string; color: string; textColor: string }[] = [
  { key: 'compliant_count',     label: 'Compliant',      color: 'bg-green-500',  textColor: 'text-green-700' },
  { key: 'in_progress_count',   label: 'In Progress',    color: 'bg-yellow-500', textColor: 'text-yellow-700' },
  { key: 'under_review_count',  label: 'Under Review',   color: 'bg-blue-500',   textColor: 'text-blue-700' },
  { key: 'not_started_count',   label: 'Not Started',    color: 'bg-gray-400',   textColor: 'text-gray-600' },
  { key: 'non_compliant_count', label: 'Non-Compliant',  color: 'bg-red-500',    textColor: 'text-red-700' },
  { key: 'waived_count',        label: 'Waived',         color: 'bg-purple-500', textColor: 'text-purple-700' },
  { key: 'deferred_count',      label: 'Deferred',       color: 'bg-orange-500', textColor: 'text-orange-700' },
]

export default function ObligationSummaryCard({ clientId }: { clientId: string }) {
  const [summary, setSummary] = useState<ObligationSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!clientId) return
    setLoading(true)
    api.get<ObligationSummary>(`/obligations/clients/${clientId}/obligations/summary`)
      .then(data => setSummary(data))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false))
  }, [clientId])

  if (loading) {
    return (
      <div className="bg-white rounded-md border border-gray-200 p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-1/3" />
          <div className="h-2 bg-gray-200 rounded w-full" />
          <div className="h-3 bg-gray-200 rounded w-2/3" />
        </div>
      </div>
    )
  }

  if (!summary || summary.total === 0) {
    return (
      <div className="bg-white rounded-md border border-gray-200 p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Obligations</p>
        <p className="text-xs text-gray-400">No obligations generated yet</p>
      </div>
    )
  }

  const activeSegments = SEGMENTS.filter(s => (summary[s.key] as number) > 0)

  return (
    <div className="bg-white rounded-md border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Obligations</p>
        <span className="text-xs font-semibold text-gray-700">{summary.total} total</span>
      </div>

      {/* Completion percentage */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <CheckCircle size={10} className="text-green-500" />
            {summary.completion_percentage}% complete
          </span>
          {summary.overdue_count > 0 && (
            <span className="text-xs text-red-600 font-bold flex items-center gap-1">
              <AlertTriangle size={10} />{summary.overdue_count} overdue
            </span>
          )}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-green-500 h-2 rounded-full transition-all"
            style={{ width: `${summary.completion_percentage}%` }}
          />
        </div>
      </div>

      {/* Stacked bar */}
      {activeSegments.length > 0 && (
        <div className="w-full h-3 rounded-full overflow-hidden flex mb-3">
          {activeSegments.map(seg => {
            const count = summary[seg.key] as number
            const pct = (count / summary.total) * 100
            return (
              <div
                key={seg.key}
                className={`${seg.color} transition-all`}
                style={{ width: `${pct}%` }}
                title={`${seg.label}: ${count}`}
              />
            )
          })}
        </div>
      )}

      {/* Status breakdown */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {SEGMENTS.map(seg => {
          const count = summary[seg.key] as number
          if (count === 0) return null
          return (
            <div key={seg.key} className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${seg.color}`} />
                <span className="text-xs text-gray-600">{seg.label}</span>
              </span>
              <span className={`text-xs font-medium ${seg.textColor}`}>{count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
