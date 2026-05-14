'use client'

import { useState, useEffect } from 'react'
import { Activity, TrendingUp, Shield } from 'lucide-react'

interface Dimension {
  score: number
  weight: number
  label: string
}

interface HealthScoreData {
  client_id: string
  score: number
  grade: string
  dimensions: Record<string, Dimension>
}

function getScoreColor(score: number): string {
  if (score >= 75) return '#16A34A'
  if (score >= 60) return '#D97706'
  return '#DC2626'
}

function getGradeClasses(grade: string): string {
  switch (grade) {
    case 'A':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    case 'B':
      return 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300'
    case 'C':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
    case 'D':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
    default:
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
  }
}

function DimensionBar({ label, score, weight }: { label: string; score: number; weight: number }) {
  const color = getScoreColor(score)
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-600 dark:text-gray-400 w-32 truncate" title={label}>
        {label}
      </span>
      <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, score))}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-medium text-gray-700 dark:text-gray-300 w-8 text-right">
        {score}
      </span>
    </div>
  )
}

/**
 * Full card variant — used on client detail / dashboard pages.
 * Shows score, grade, dimension bars, and last-calculated timestamp.
 */
export function ComplianceHealthScoreCard({ clientId }: { clientId: string }) {
  const [data, setData] = useState<HealthScoreData | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch(`/api/health-score/${clientId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setData(d)
          setFetchedAt(new Date())
        }
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [clientId])

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4" />
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-6" />
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-2 bg-gray-200 dark:bg-gray-700 rounded" />
          ))}
        </div>
      </div>
    )
  }

  if (!data || data.score === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wide">
            Compliance Health Score
          </h3>
        </div>
        <p style={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }}>Pending</p>
      </div>
    )
  }

  const scoreColor = getScoreColor(data.score)
  const dims = Object.values(data.dimensions)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-4 h-4 text-gray-500 dark:text-gray-400" />
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wide">
          Compliance Health Score
        </h3>
      </div>

      {/* Score + Grade */}
      <div className="flex items-center gap-4 mb-6">
        <span className="text-5xl font-bold" style={{ color: scoreColor }}>
          {data.score}
        </span>
        <span className="text-lg text-gray-400 dark:text-gray-500">/&nbsp;100</span>
        <span
          className={`ml-auto px-3 py-1 rounded-lg text-lg font-bold ${getGradeClasses(data.grade)}`}
        >
          {data.grade}
        </span>
      </div>

      {/* Dimension bars */}
      <div className="space-y-2.5">
        {dims.map((dim) => (
          <DimensionBar key={dim.label} label={dim.label} score={dim.score} weight={dim.weight} />
        ))}
      </div>

      {/* Footer */}
      {fetchedAt && (
        <p className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-400 dark:text-gray-500">
          Last calculated{' '}
          {fetchedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      )}
    </div>
  )
}

/**
 * Compact badge variant — used on the clients list.
 * Shows just the score number, color-coded.
 */
export function HealthScoreBadge({ clientId }: { clientId: string }) {
  const [score, setScore] = useState<number | null>(null)
  const [grade, setGrade] = useState<string>('')

  useEffect(() => {
    let cancelled = false
    fetch(`/api/health-score/${clientId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d && d.score !== undefined) {
          setScore(d.score)
          setGrade(d.grade || '')
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [clientId])

  if (score === null) return null

  const color = getScoreColor(score)

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold"
      style={{ color, backgroundColor: `${color}15` }}
      title={`Health Score: ${score} (${grade})`}
    >
      <Activity className="w-3 h-3" />
      {score}
    </span>
  )
}
