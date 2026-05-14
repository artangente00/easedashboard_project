'use client'

import { useState, useEffect, useCallback } from 'react'
import { AlertCircle, CheckCircle, RefreshCw, Eye } from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────────

interface NMLSLicenseItemsProps {
  clientId: string | null
}

interface LicenseItem {
  id: string
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  item_type: string
  title: string
  entity_name: string
  entity_type: 'company' | 'individual'
  license_number: string | null
  state: string | null
  detected_at: string
  status: 'open' | 'resolved'
  needs_triage: boolean
}

type EntityFilter = 'all' | 'company' | 'individual'
type PriorityFilter = 'all' | 'P1' | 'P2' | 'P3'
type StatusFilter = 'open' | 'resolved'

// ─── Priority Badge ─────────────────────────────────────────────────────────────

function PriorityBadge({ priority }: { priority: LicenseItem['priority'] }) {
  const config: Record<string, { bg: string; text: string }> = {
    P1: { bg: 'bg-red-50', text: 'text-[#DC3545]' },
    P2: { bg: 'bg-orange-50', text: 'text-[#F5A623]' },
    P3: { bg: 'bg-yellow-50', text: 'text-yellow-700' },
    P4: { bg: 'bg-slate-100', text: 'text-slate-500' },
  }
  const c = config[priority] ?? { bg: 'bg-slate-100', text: 'text-slate-500' }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${c.bg} ${c.text}`}
    >
      {priority}
    </span>
  )
}

// ─── Skeleton Row ───────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 8 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-slate-100 rounded w-full" />
        </td>
      ))}
    </tr>
  )
}

// ─── Component ──────────────────────────────────────────────────────────────────

export default function NMLSLicenseItems({ clientId }: NMLSLicenseItemsProps) {
  const [items, setItems] = useState<LicenseItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [entityFilter, setEntityFilter] = useState<EntityFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open')

  const fetchItems = useCallback(async () => {
    if (!clientId) return
    try {
      const params = new URLSearchParams()
      if (entityFilter !== 'all') params.set('entity_type', entityFilter)
      if (priorityFilter !== 'all') params.set('priority', priorityFilter)
      params.set('status', statusFilter)

      const qs = params.toString()
      const res = await fetch(`/api/nmls/license-items/${clientId}${qs ? `?${qs}` : ''}`)
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      setItems(Array.isArray(data) ? data : data.items || [])
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Failed to load license items')
    }
  }, [clientId, entityFilter, priorityFilter, statusFilter])

  useEffect(() => {
    if (!clientId) {
      setItems([])
      return
    }
    setLoading(true)
    fetchItems().finally(() => setLoading(false))
  }, [clientId, fetchItems])

  const handleResolve = useCallback(
    async (itemId: string) => {
      try {
        const res = await fetch(`/api/nmls/license-items/${clientId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_id: itemId, action: 'resolve' }),
        })
        if (!res.ok) throw new Error('Failed to resolve')
        fetchItems()
      } catch {
        // Refresh to show current state
        fetchItems()
      }
    },
    [clientId, fetchItems]
  )

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (!clientId) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <h3 className="text-base font-semibold text-[#1B3A5C] mb-4">
          Open License Items
        </h3>
        <p className="text-sm text-slate-500">
          Select a client to view license items.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-base font-semibold text-[#1B3A5C]">Open License Items</h3>
        <button
          onClick={fetchItems}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
          title="Refresh"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="px-6 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3">
        {/* Entity Type Filter */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 font-medium">Entity:</span>
          <div className="flex rounded-lg border border-slate-200 overflow-hidden">
            {(['all', 'company', 'individual'] as EntityFilter[]).map((val) => (
              <button
                key={val}
                onClick={() => setEntityFilter(val)}
                className={`px-3 py-1 text-xs font-medium transition-colors ${
                  entityFilter === val
                    ? 'bg-[#1B3A5C] text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {val === 'all' ? 'All' : val.charAt(0).toUpperCase() + val.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Priority Filter */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 font-medium">Priority:</span>
          <div className="flex rounded-lg border border-slate-200 overflow-hidden">
            {(['all', 'P1', 'P2', 'P3'] as PriorityFilter[]).map((val) => (
              <button
                key={val}
                onClick={() => setPriorityFilter(val)}
                className={`px-3 py-1 text-xs font-medium transition-colors ${
                  priorityFilter === val
                    ? 'bg-[#1B3A5C] text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {val === 'all' ? 'All' : val}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 font-medium">Status:</span>
          <div className="flex rounded-lg border border-slate-200 overflow-hidden">
            {(['open', 'resolved'] as StatusFilter[]).map((val) => (
              <button
                key={val}
                onClick={() => setStatusFilter(val)}
                className={`px-3 py-1 text-xs font-medium transition-colors ${
                  statusFilter === val
                    ? 'bg-[#1B3A5C] text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {val.charAt(0).toUpperCase() + val.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mt-4 flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-[#DC3545]">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Priority
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Type
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Title
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Entity
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                License
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                State
              </th>
              <th className="text-left px-4 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wider">
                Detected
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
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center">
                  <CheckCircle size={24} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">No open license items found.</p>
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <PriorityBadge priority={item.priority} />
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {item.item_type}
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium max-w-[200px]">
                    <div className="flex items-center gap-2">
                      <span className="truncate">{item.title}</span>
                      {item.needs_triage && (
                        <span className="flex-shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          Triage
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {item.entity_name}
                  </td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs whitespace-nowrap">
                    {item.license_number || '--'}
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {item.state || '--'}
                  </td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                    {formatDate(item.detected_at)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-[#2563EB] transition-colors"
                        title="View details"
                      >
                        <Eye size={14} />
                      </button>
                      {item.status === 'open' && (
                        <button
                          onClick={() => handleResolve(item.id)}
                          className="px-2.5 py-1 rounded text-xs font-medium bg-[#28A745] text-white hover:bg-green-700 transition-colors"
                        >
                          Resolve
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
