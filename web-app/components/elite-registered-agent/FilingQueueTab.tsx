'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Search, Calendar, AlertCircle, ChevronLeft, ChevronRight, User,
  FileText, ChevronDown,
} from 'lucide-react'

// ── Constants ──────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  pending_approval: 'Pending Approval',
  pending_invoice: 'Pending Invoice',
  invoice_sent: 'Invoice Sent',
  paid: 'Paid',
  ready_to_file: 'Ready to File',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  submitted_to_state: 'Submitted',
  completed: 'Completed',
  on_hold: 'On Hold',
  overdue: 'Overdue',
}

const STATUS_COLORS: Record<string, string> = {
  pending_approval: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
  pending_invoice: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  invoice_sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400',
  ready_to_file: 'bg-teal-100 text-teal-800 dark:bg-teal-900/20 dark:text-teal-400',
  assigned: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400',
  in_progress: 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400',
  submitted_to_state: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-400',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  on_hold: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  overdue: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
}

const PRIORITY_COLORS: Record<string, string> = {
  normal: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400',
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400',
}

import { SERVICE_ORDER_FILING_TYPE_LABELS } from '@/lib/constants/filing-types'

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

// ── Types ──────────────────────────────────────────────────────────

interface ServiceOrder {
  id: string
  client_id: string
  client_name?: string
  entity_name: string
  entity_type: string
  filing_type: string
  jurisdiction_code: string
  jurisdiction_name: string
  domestic_foreign: string
  status: string
  assigned_to?: string | null
  assigned_to_name?: string | null
  priority: string
  due_date?: string | null
  days_until_due?: number | null
  is_overdue?: boolean
  total_amount: number
  state_fee: number
  elite_fee: number
  speed_tier: string
  created_at: string
  updated_at: string
}

interface PaginatedResponse {
  items: ServiceOrder[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

// ── Component ──────────────────────────────────────────────────────

export default function FilingQueueTab() {
  const [data, setData] = useState<PaginatedResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>('all')
  const [filingTypeFilter, setFilingTypeFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('created_at')
  const [sortDir, setSortDir] = useState<string>('desc')
  const [page, setPage] = useState(1)
  const perPage = 25

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(searchTerm), 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      params.append('page', String(page))
      params.append('per_page', String(perPage))
      params.append('sort_by', sortBy)
      params.append('sort_dir', sortDir)

      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (jurisdictionFilter !== 'all') params.append('jurisdiction_code', jurisdictionFilter)
      if (filingTypeFilter !== 'all') params.append('filing_type', filingTypeFilter)
      if (searchDebounced) params.append('search', searchDebounced)

      const response = await fetch(`/api/service-orders?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch filing queue')
      const result: PaginatedResponse = await response.json()
      setData(result)
    } catch (err) {
      console.error('Error fetching filing queue:', err)
      setError(err instanceof Error ? err.message : 'Failed to load filing queue')
    } finally {
      setLoading(false)
    }
  }, [page, sortBy, sortDir, statusFilter, jurisdictionFilter, filingTypeFilter, searchDebounced])

  useEffect(() => { fetchOrders() }, [fetchOrders])
  useEffect(() => { setPage(1) }, [statusFilter, jurisdictionFilter, filingTypeFilter, searchDebounced])

  const filteredItems = data?.items || []

  const uniqueJurisdictions = Array.from(new Set((data?.items || []).map(i => i.jurisdiction_code))).sort()
  const uniqueFilingTypes = Array.from(new Set((data?.items || []).map(i => i.filing_type))).sort()

  const handleSort = (col: string) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortBy(col); setSortDir('asc') }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading filing queue...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-500">Error: {error}</div>
      </div>
    )
  }

  return (
    <div>
      {/* Info Banner */}
      <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>Filing Queue:</strong> Full pipeline view of all service orders across every status.
          Use the status filter to narrow down to specific stages.
        </p>
      </div>

      {/* Status Pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All' },
          { key: 'pending_approval', label: 'Pending Approval' },
          { key: 'pending_invoice', label: 'Pending Invoice' },
          { key: 'invoice_sent', label: 'Invoice Sent' },
          { key: 'paid', label: 'Paid' },
          { key: 'ready_to_file', label: 'Ready to File' },
          { key: 'assigned', label: 'Assigned' },
          { key: 'in_progress', label: 'In Progress' },
          { key: 'submitted_to_state', label: 'Submitted' },
          { key: 'completed', label: 'Completed' },
          { key: 'on_hold', label: 'On Hold' },
          { key: 'overdue', label: 'Overdue' },
        ].map(pill => (
          <button
            key={pill.key}
            onClick={() => setStatusFilter(pill.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              statusFilter === pill.key
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="mb-4 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by entity, client, jurisdiction, or filing type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>
        <select
          value={jurisdictionFilter}
          onChange={(e) => setJurisdictionFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="all">All Jurisdictions</option>
          {uniqueJurisdictions.map(j => <option key={j} value={j}>{j}</option>)}
        </select>
        <select
          value={filingTypeFilter}
          onChange={(e) => setFilingTypeFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="all">All Filing Types</option>
          {uniqueFilingTypes.map(ft => (
            <option key={ft} value={ft}>{FILING_TYPE_LABELS[ft] || ft}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <SortTh label="Entity / Client" sortKey="entity_name" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Filing Type</th>
              <SortTh label="Jurisdiction" sortKey="jurisdiction_code" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entity Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Dom/For</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Speed</th>
              <SortTh label="Status" sortKey="status" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assigned To</th>
              <SortTh label="Priority" sortKey="priority" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <SortTh label="Due Date" sortKey="due_date" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <SortTh label="Total" sortKey="total_amount" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <SortTh label="Created" sortKey="created_at" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-6 py-12 text-center text-gray-500">
                  No orders found
                </td>
              </tr>
            ) : (
              filteredItems.map((order) => (
                <tr
                  key={order.id}
                  className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${
                    order.is_overdue ? 'bg-red-50 dark:bg-red-900/10' : ''
                  }`}
                >
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    <div className="font-medium text-gray-900 dark:text-white">{order.entity_name}</div>
                    {order.client_name && (
                      <div className="text-xs text-gray-500 dark:text-gray-400">{order.client_name}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400">
                      <FileText className="w-3 h-3" />
                      {FILING_TYPE_LABELS[order.filing_type] || order.filing_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    {order.jurisdiction_name || order.jurisdiction_code}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                    {order.entity_type}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                      order.domestic_foreign === 'domestic'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
                    }`}>
                      {order.domestic_foreign === 'domestic' ? 'Domestic' : 'Foreign'}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400 capitalize">
                    {(order.speed_tier || 'standard').replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-800'}`}>
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {order.assigned_to_name ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                          <User className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        </div>
                        {order.assigned_to_name}
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium capitalize ${PRIORITY_COLORS[order.priority] || PRIORITY_COLORS.normal}`}>
                      {order.priority || 'normal'}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {order.due_date ? (
                      <div className="flex items-center gap-1.5">
                        <Calendar className={`w-3.5 h-3.5 ${
                          order.is_overdue ? 'text-red-500' : (order.days_until_due != null && order.days_until_due <= 7) ? 'text-yellow-500' : 'text-gray-400'
                        }`} />
                        <span className={
                          order.is_overdue
                            ? 'text-red-600 dark:text-red-400 font-medium'
                            : (order.days_until_due != null && order.days_until_due <= 7)
                              ? 'text-yellow-600 dark:text-yellow-400 font-medium'
                              : 'text-gray-600 dark:text-gray-400'
                        }>
                          {new Date(order.due_date).toLocaleDateString()}
                        </span>
                        {order.is_overdue && <AlertCircle className="w-3.5 h-3.5 text-red-500" />}
                        {order.days_until_due != null && !order.is_overdue && (
                          <span className="text-xs text-gray-400">({order.days_until_due}d)</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-medium text-gray-900 dark:text-white">
                    ${Number(order.total_amount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {new Date(order.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.total_pages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Showing {(data.page - 1) * data.per_page + 1}–{Math.min(data.page * data.per_page, data.total)} of {data.total} orders
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-2 rounded-md border border-gray-300 dark:border-gray-600 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Page {data.page} of {data.total_pages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(data.total_pages, p + 1))}
              disabled={page >= data.total_pages}
              className="p-2 rounded-md border border-gray-300 dark:border-gray-600 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Orders" value={data?.total ?? 0} />
        <StatCard label="Overdue" value={(data?.items || []).filter(o => o.is_overdue).length} color="text-red-600 dark:text-red-400" />
        <StatCard label="In Progress" value={(data?.items || []).filter(o => o.status === 'in_progress').length} color="text-amber-600 dark:text-amber-400" />
        <StatCard label="Completed" value={(data?.items || []).filter(o => o.status === 'completed').length} color="text-green-600 dark:text-green-400" />
      </div>
    </div>
  )
}

// ── Sub-components ──────────────────────────────────────────────────

function SortTh({
  label, sortKey, sortBy, sortDir, onSort,
}: {
  label: string; sortKey: string; sortBy: string; sortDir: string; onSort: (key: string) => void
}) {
  const isSorted = sortBy === sortKey
  return (
    <th
      className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
      onClick={() => onSort(sortKey)}
    >
      <span className="flex items-center gap-1">
        {label}
        {isSorted && (
          <ChevronDown className={`w-3 h-3 transition-transform ${sortDir === 'desc' ? 'rotate-180' : ''}`} />
        )}
      </span>
    </th>
  )
}

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
      <div className="text-sm text-gray-500 dark:text-gray-400">{label}</div>
      <div className={`text-2xl font-bold ${color || 'text-gray-900 dark:text-white'}`}>{value}</div>
    </div>
  )
}
