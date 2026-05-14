'use client'
import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Shield } from 'lucide-react'

interface Dimension {
  score: number
  weight: number
  label: string
  detail: string
  data_available: boolean
}

interface HealthScoreData {
  client_id: string
  score: number
  grade: string
  computed_at: string
  dimensions: Record<string, Dimension>
}

interface Props {
  clientId: string
  externalData?: HealthScoreData | null
  externalLoading?: boolean
  externalError?: boolean
  onRefresh?: () => void
}

function formatRelativeTime(iso: string): string {
  const then = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 2) return 'Updated just now'
  if (diffMins < 60) return `Updated ${diffMins} minutes ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `Updated ${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`
  const diffDays = Math.floor(diffHours / 24)
  return `Updated ${diffDays} day${diffDays !== 1 ? 's' : ''} ago`
}

function getScoreColor(score: number): string {
  if (score >= 75) return '#28A745'
  if (score >= 60) return '#F5A623'
  return '#DC3545'
}

// Skeleton shimmer rows
function SkeletonRow() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
      <div style={{ width: 160, flexShrink: 0 }}>
        <div style={{ height: 12, borderRadius: 4, background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', marginBottom: 4, width: '80%' }} />
        <div style={{ height: 10, borderRadius: 4, background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', width: '50%' }} />
      </div>
      <div style={{ flex: 1, height: 8, background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', borderRadius: 4 }} />
      <div style={{ width: 60, height: 14, background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', borderRadius: 4, flexShrink: 0 }} />
      <div style={{ width: 200, height: 12, background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', borderRadius: 4, flexShrink: 0 }} />
    </div>
  )
}

export default function HealthScoreBreakdown({ clientId, externalData, externalLoading, externalError, onRefresh }: Props) {
  const useExternal = externalData !== undefined
  const [internalData, setInternalData] = useState<HealthScoreData | null>(null)
  const [internalLoading, setInternalLoading] = useState(!useExternal)
  const [internalError, setInternalError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const data = useExternal ? externalData : internalData
  const loading = useExternal ? (externalLoading ?? false) : internalLoading
  const error = useExternal ? (externalError ?? false) : internalError

  const fetchData = useCallback((bust?: boolean) => {
    if (useExternal || !clientId) return
    const url = bust
      ? `/api/clients/${clientId}/health-score?bust=${Date.now()}`
      : `/api/clients/${clientId}/health-score`
    setInternalError(false)
    fetch(url)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => {
        setInternalData(d)
        setInternalLoading(false)
        setRefreshing(false)
      })
      .catch(() => {
        setInternalError(true)
        setInternalLoading(false)
        setRefreshing(false)
      })
  }, [clientId, useExternal])

  useEffect(() => {
    if (!useExternal) {
      setInternalLoading(true)
      fetchData()
    }
  }, [fetchData, useExternal])

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh()
    } else {
      setRefreshing(true)
      fetchData(true)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <style>{`@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }`}</style>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#e5e7eb' }} />
          <div style={{ height: 14, width: 180, borderRadius: 4, background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
        </div>
        {/* Ring skeleton */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
        </div>
        {[...Array(8)].map((_, i) => <SkeletonRow key={i} />)}
      </div>
    )
  }

  // Error state
  if (error || !data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Shield size={16} color="#9CA3AF" />
          <span style={{ fontSize: 13, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Compliance Health Score
          </span>
        </div>
        <p style={{ fontSize: 13, color: '#9CA3AF', fontStyle: 'italic' }}>Unable to load health score</p>
        <button
          onClick={handleRefresh}
          style={{ marginTop: 8, fontSize: 12, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}
        >
          <RefreshCw size={12} />
          Retry
        </button>
      </div>
    )
  }

  const { score, grade, computed_at, dimensions } = data
  const ringColor = getScoreColor(score)
  const radius = 48
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference
  const dims = Object.values(dimensions)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Shield size={16} color="#6B7280" />
          <span style={{ fontSize: 13, fontWeight: 500, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Compliance Health Score
          </span>
        </div>
      </div>

      {/* Score Ring */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
        <div style={{ position: 'relative', width: 120, height: 120 }}>
          <svg width={120} height={120} style={{ transform: 'rotate(-90deg)' }}>
            <circle cx={60} cy={60} r={radius} fill="none" stroke="#e5e7eb" strokeWidth={10} />
            <circle
              cx={60} cy={60} r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>
          <div style={{
            position: 'absolute', top: 0, left: 0, width: 120, height: 120,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
          }}>
            <span style={{ fontSize: 28, fontWeight: 800, color: ringColor, lineHeight: 1 }}>{score}</span>
            <span style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Grade {grade}</span>
          </div>
        </div>
      </div>

      {/* Dimension Rows */}
      <div>
        {dims.map((dim, i) => (
          <div
            key={i}
            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}
          >
            {/* Label + weight */}
            <div style={{ width: 160, flexShrink: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>{dim.label}</div>
              <div style={{ fontSize: 11, color: '#9CA3AF' }}>{Math.round(dim.weight * 100)}% weight</div>
            </div>

            {/* Bar */}
            <div style={{ flex: 1, height: 8, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
              {dim.data_available ? (
                <div style={{
                  width: `${Math.min(100, Math.max(0, dim.score))}%`,
                  height: '100%',
                  background: getScoreColor(dim.score),
                  borderRadius: 4,
                  transition: 'width 0.6s ease'
                }} />
              ) : (
                <div style={{
                  width: '75%', height: '100%', borderRadius: 4,
                  background: 'repeating-linear-gradient(90deg, #e5e7eb 0px, #e5e7eb 6px, transparent 6px, transparent 12px)'
                }} />
              )}
            </div>

            {/* Score or No data */}
            <div style={{ width: 60, textAlign: 'right', flexShrink: 0 }}>
              {dim.data_available ? (
                <span style={{ fontSize: 14, fontWeight: 600, color: getScoreColor(dim.score) }}>
                  {dim.score}
                </span>
              ) : (
                <span style={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }}>No data</span>
              )}
            </div>

            {/* Detail */}
            <div style={{ width: 200, fontSize: 12, color: '#6B7280', flexShrink: 0, textAlign: 'right' }}>
              {dim.detail}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, color: '#9CA3AF' }}>
          {computed_at ? formatRelativeTime(computed_at) : ''}
        </span>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          style={{
            fontSize: 12,
            color: refreshing ? '#D1D5DB' : '#6B7280',
            background: '#F9FAFB',
            border: '1px solid #E5E7EB',
            borderRadius: 6,
            cursor: refreshing ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '3px 8px',
            transition: 'background 0.15s'
          }}
        >
          <RefreshCw size={11} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
          {refreshing ? 'Refreshing…' : 'Refresh Score'}
        </button>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
