'use client'

import { useState, useEffect, useCallback } from 'react'
import { Eye, RefreshCw, Clock, CheckCircle, AlertCircle } from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────────

interface NMLSImportHistoryProps {
  clientId: string | null
}

interface ImportRecord {
  id: string
  created_at: string
  report_type: string
  filename: string
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'duplicate'
  new_count: number | null
  changed_count: number | null
  removed_count: number | null
  duration_seconds: number | null
  error_message: string | null
}

// ─── Helpers ────────────────────────────────────────────────────────────────────

const REPORT_TYPE_LABELS: Record<string, string> = {
  company_branch_roster: 'Co/Branch Roster',
  company_branch_license_items: 'Co/Branch Items',
  individual_roster: 'Individual Roster',
  individual_active_license_items: 'Individual Items',
}

function formatReportType(rt: string): string {
  return REPORT_TYPE_LABELS[rt] || rt
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return '--'
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

// ─── Status Badge ───────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: ImportRecord['status'] }) {
  const config: Record<
    ImportRecord['status'],
    { bg: string; text: string; icon: React.ReactNode }
  > = {
    queued: {
      bg: 'bg-slate-100',
      text: 'text-slate-600',
      icon: <Clock size={12} />,
    },
    processing: {
      bg: 'bg-blue-50',
      text: 'text-[#2563EB]',
      icon: <RefreshCw size={12} className="animate-spin" />,
    },
    completed: {
      bg: 'bg-green-50',
      text: 'text-[#28A745]',
      icon: <CheckCircle size={12} />,
    },
    failed: {
      bg: 'bg-red-50',
      text: 'text-[#DC3545]',
      icon: <AlertCircle size={12} />,
    },
    duplicate: {
      bg: 'bg-orange-50',
      text: 'text-[#F5A623]',
      icon: <AlertCircle size={12} />,
    },
  }

  const c = config[status] || config.queued

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}
    >
      {c.icon}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

// ─── Skeleton Row ───────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 9 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-slate-100 rounded w-full" />
        </td>
      ))}
    </tr>
  )
}

// ─── Component ──────────────────────────────────────────────────────────────────

export default function NMLSImportHistory({ clientId }: NMLSImportHistoryProps) {
  const [imports, setImports] = useState<ImportRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchImports = useCallback(async () => {
    if (!clientId) return
    try {
      const res = await fetch(`/api/nmls/imports/${clientId}`)
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      setImports(Array.isArray(data) ? data : data.items || [])
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Failed to load import history')
    }
  }, [clientId])

  // Initial load
  useEffect(() => {
    if (!clientId) {
      setImports([])
      return
    }
    setLoading(true)
    fetchImports().finally(() => setLoading(false))
  }, [clientId, fetchImports])

  // Auto-refresh if any row is queued/processing
  useEffect(() => {
    const hasActive = imports.some(
      (r) => r.status === 'queued' || r.status === 'processing'
    )
    if (!hasActive || !clientId) return

    const interval = setInterval(fetchImports, 15000)
    return () => clearInterval(interval)
  }, [imports, clientId, fetchImports])

  const handleReprocess = useCallback(
    async (importId: string) => {
      try {
        await fetch('/api/nmls/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ import_log_id: importId }),
        })
        fetchImports()
      } catch {
        // Silently fail — next refresh will show status
      }
    },
    [fetchImports]
  )

  if (!clientId) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <h3 className="text-base font-semibold text-[#1B3A5C] mb-4">Import History</h3>
        <p className="text-sm text-slate-500">Select a client to view import history.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-base font-semibold text-[#1B3A5C]">Import History</h3>
        <button
          onClick={fetchImports}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
          title="Refresh"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {error && (
        <div className="mx-6 mt-4 flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-[#DC3545]">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Date
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Report Type
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                File
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Status
              </th>
              <th className="text-right px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                New
              </th>
              <th className="text-right px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Changed
              </th>
              <th className="text-right px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Removed
              </th>
              <th className="text-right px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Duration
              </th>
              <th className="text-center px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <>
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </>
            ) : imports.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center">
                  <Clock size={24} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">
                    No imports yet. Upload your first NMLS report above.
                  </p>
                </td>
              </tr>
            ) : (
              imports.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {formatDate(row.created_at)}
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium whitespace-nowrap">
                    {formatReportType(row.report_type)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-[160px] truncate" title={row.filename}>
                    {row.filename}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                    {row.new_count ?? '--'}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                    {row.changed_count ?? '--'}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                    {row.removed_count ?? '--'}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                    {formatDuration(row.duration_seconds)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-[#2563EB] transition-colors"
                        title="View details"
                      >
                        <Eye size={14} />
                      </button>
                      {row.status === 'failed' && (
                        <button
                          onClick={() => handleReprocess(row.id)}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-[#F5A623] transition-colors"
                          title="Reprocess"
                        >
                          <RefreshCw size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
