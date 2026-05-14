'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Search, Filter, Download, FileText, ExternalLink, Send,
  Loader2, AlertCircle, ChevronDown, ChevronUp, CheckSquare,
  DollarSign, Clock, CreditCard, AlertTriangle,
} from 'lucide-react'
import { SERVICE_ORDER_FILING_TYPE_LABELS } from '@/lib/constants/filing-types'

// ── Types ────────────────────────────────────────────────────────────

interface BillingSummary {
  pending_invoice: { count: number; total: number }
  invoice_sent: { count: number; total: number }
  paid: { count: number; total: number }
  overdue: { count: number; total: number }
}

interface ServiceOrder {
  id: string
  client_id: string
  client_name?: string
  entity_name?: string
  filing_type: string
  jurisdiction_code: string
  jurisdiction_name?: string
  speed_tier: string
  state_fee: number
  elite_fee: number
  discount_amount: number
  total_amount: number
  status: string
  due_date?: string
  created_at: string
  stripe_invoice_id?: string
  stripe_invoice_url?: string
  notes?: string
}

interface PaginatedResponse {
  items: ServiceOrder[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

// ── Constants ────────────────────────────────────────────────────────

const STATUS_PILLS = [
  { key: 'all', label: 'All' },
  { key: 'pending_invoice', label: 'Pending Invoice' },
  { key: 'invoice_sent', label: 'Invoice Sent' },
  { key: 'paid', label: 'Paid' },
  { key: 'overdue', label: 'Overdue' },
] as const

const STATUS_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  pending_invoice: { label: 'Pending Invoice', bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400' },
  invoice_sent:    { label: 'Invoice Sent',    bg: 'bg-blue-100 dark:bg-blue-900/20',   text: 'text-blue-700 dark:text-blue-400' },
  paid:            { label: 'Paid',            bg: 'bg-green-100 dark:bg-green-900/20',  text: 'text-green-700 dark:text-green-400' },
  overdue:         { label: 'Overdue',         bg: 'bg-red-100 dark:bg-red-900/20',     text: 'text-red-700 dark:text-red-400' },
}

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

const SPEED_LABELS: Record<string, string> = {
  standard: 'Standard',
  expedited: 'Expedited',
  same_day: 'Same Day',
}

// ── Helpers ──────────────────────────────────────────────────────────

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

// ── Component ────────────────────────────────────────────────────────

export default function EliteRABillingTab() {
  // Data
  const [summary, setSummary] = useState<BillingSummary | null>(null)
  const [orders, setOrders] = useState<ServiceOrder[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  // Loading / error
  const [loading, setLoading] = useState(true)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [filingType, setFilingType] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  // Selection
  const [selected, setSelected] = useState<Set<string>>(new Set())

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  // Build query params
  const queryParams = useMemo(() => {
    const p: Record<string, string> = {
      page: String(page),
      per_page: '20',
      sort_by: sortBy,
      sort_dir: sortDir,
    }
    if (statusFilter !== 'all') p.status = statusFilter
    if (searchDebounced) p.search = searchDebounced
    if (filingType) p.filing_type = filingType
    if (dateFrom) p.date_from = dateFrom
    if (dateTo) p.date_to = dateTo
    return p
  }, [page, sortBy, sortDir, statusFilter, searchDebounced, filingType, dateFrom, dateTo])

  const filterParams = useMemo(() => {
    const p: Record<string, string> = {}
    if (searchDebounced) p.search = searchDebounced
    if (filingType) p.filing_type = filingType
    if (dateFrom) p.date_from = dateFrom
    if (dateTo) p.date_to = dateTo
    return p
  }, [searchDebounced, filingType, dateFrom, dateTo])

  // Fetch summary
  const fetchSummary = useCallback(async () => {
    try {
      setSummaryLoading(true)
      const params = new URLSearchParams(filterParams).toString()
      const res = await fetch(`/api/service-orders/billing/summary${params ? `?${params}` : ''}`)
      if (!res.ok) throw new Error('Failed to fetch summary')
      setSummary(await res.json())
    } catch (err: any) {
      console.warn('[EliteRABilling] Summary fetch failed:', err)
    } finally {
      setSummaryLoading(false)
    }
  }, [filterParams])

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = new URLSearchParams(queryParams).toString()
      const res = await fetch(`/api/service-orders/billing?${params}`)
      if (!res.ok) throw new Error('Failed to fetch orders')
      const data: PaginatedResponse = await res.json()
      setOrders(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [queryParams])

  useEffect(() => { fetchSummary() }, [fetchSummary])
  useEffect(() => { fetchOrders() }, [fetchOrders])

  // Reset page when filters change
  useEffect(() => { setPage(1) }, [statusFilter, searchDebounced, filingType, dateFrom, dateTo])

  // Clear selection when data changes
  useEffect(() => { setSelected(new Set()) }, [orders])

  // ── Actions ──────────────────────────────────────────────────────

  const createInvoice = async (orderId: string) => {
    setActionLoading(prev => ({ ...prev, [orderId]: true }))
    try {
      const res = await fetch(`/api/service-orders/${orderId}/create-invoice`, { method: 'POST' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || 'Failed to create invoice')
      }
      fetchOrders()
      fetchSummary()
    } catch (err: any) {
      alert(err.message)
    } finally {
      setActionLoading(prev => ({ ...prev, [orderId]: false }))
    }
  }

  const resendInvoice = async (orderId: string) => {
    if (!confirm('This will create a new invoice. The previous invoice will be voided. Continue?')) return
    createInvoice(orderId)
  }

  const bulkCreateInvoices = async () => {
    const pendingIds = [...selected].filter(id =>
      orders.find(o => o.id === id && o.status === 'pending_invoice')
    )
    if (pendingIds.length === 0) return alert('No pending invoice orders selected')
    if (!confirm(`Create invoices for ${pendingIds.length} order(s)?`)) return

    setActionLoading(prev => {
      const next = { ...prev }
      pendingIds.forEach(id => { next[id] = true })
      return next
    })

    let successCount = 0
    for (const id of pendingIds) {
      try {
        const res = await fetch(`/api/service-orders/${id}/create-invoice`, { method: 'POST' })
        if (res.ok) successCount++
      } catch { /* continue */ }
    }

    setActionLoading({})
    fetchOrders()
    fetchSummary()
    alert(`Created ${successCount} of ${pendingIds.length} invoices`)
  }

  const exportCSV = () => {
    const rows = orders.filter(o => selected.size === 0 || selected.has(o.id))
    if (rows.length === 0) return

    const headers = [
      'Invoice #', 'Client', 'Entity', 'Filing Type', 'Jurisdiction',
      'Speed', 'State Fee', 'Elite Fee', 'Discount', 'Total', 'Status', 'Due Date', 'Created',
    ]
    const csvRows = rows.map(o => [
      o.stripe_invoice_id || '',
      o.client_name || '',
      o.entity_name || '',
      FILING_TYPE_LABELS[o.filing_type] || o.filing_type,
      o.jurisdiction_name || o.jurisdiction_code,
      SPEED_LABELS[o.speed_tier] || o.speed_tier,
      o.state_fee?.toFixed(2) || '0.00',
      o.elite_fee?.toFixed(2) || '0.00',
      o.discount_amount?.toFixed(2) || '0.00',
      o.total_amount?.toFixed(2) || '0.00',
      STATUS_BADGES[o.status]?.label || o.status,
      o.due_date ? formatDate(o.due_date) : '',
      formatDate(o.created_at),
    ])

    const csv = [headers, ...csvRows].map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `elite-ra-billing-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── Sort handler ─────────────────────────────────────────────────

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(col)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ col }: { col: string }) => {
    if (sortBy !== col) return null
    return sortDir === 'asc'
      ? <ChevronUp className="w-3 h-3 inline ml-1" />
      : <ChevronDown className="w-3 h-3 inline ml-1" />
  }

  // ── Select helpers ───────────────────────────────────────────────

  const allSelected = orders.length > 0 && orders.every(o => selected.has(o.id))
  const someSelected = selected.size > 0

  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set())
    } else {
      setSelected(new Set(orders.map(o => o.id)))
    }
  }

  const toggleOne = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // ── Filing type options for filter ───────────────────────────────

  const filingTypeOptions = Object.entries(FILING_TYPE_LABELS)

  // ── Render ───────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          label="Pending Invoice"
          icon={<Clock className="w-5 h-5 text-yellow-600" />}
          amount={summary?.pending_invoice.total ?? 0}
          count={summary?.pending_invoice.count ?? 0}
          loading={summaryLoading}
          borderColor="border-l-yellow-400"
          bgColor="bg-yellow-50 dark:bg-yellow-900/10"
        />
        <SummaryCard
          label="Invoice Sent"
          icon={<Send className="w-5 h-5 text-blue-600" />}
          amount={summary?.invoice_sent.total ?? 0}
          count={summary?.invoice_sent.count ?? 0}
          loading={summaryLoading}
          borderColor="border-l-blue-400"
          bgColor="bg-blue-50 dark:bg-blue-900/10"
        />
        <SummaryCard
          label="Paid (This Period)"
          icon={<DollarSign className="w-5 h-5 text-green-600" />}
          amount={summary?.paid.total ?? 0}
          count={summary?.paid.count ?? 0}
          loading={summaryLoading}
          borderColor="border-l-green-400"
          bgColor="bg-green-50 dark:bg-green-900/10"
        />
        <SummaryCard
          label="Overdue"
          icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
          amount={summary?.overdue.total ?? 0}
          count={summary?.overdue.count ?? 0}
          loading={summaryLoading}
          borderColor="border-l-red-400"
          bgColor="bg-red-50 dark:bg-red-900/10"
        />
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 space-y-4">
        {/* Status Pills */}
        <div className="flex flex-wrap gap-2">
          {STATUS_PILLS.map(pill => (
            <button
              key={pill.key}
              onClick={() => setStatusFilter(pill.key)}
              className={`px-3 py-1.5 text-sm font-medium rounded-full transition-colors ${
                statusFilter === pill.key
                  ? 'text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
              style={statusFilter === pill.key ? { backgroundColor: '#035F9E' } : undefined}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Search + Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search clients, entities, jurisdictions..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={filingType}
            onChange={e => setFilingType(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">All Filing Types</option>
            {filingTypeOptions.map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="From"
          />
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            placeholder="To"
          />
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {someSelected && (
        <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3">
          <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
            {selected.size} selected
          </span>
          <button
            onClick={bulkCreateInvoices}
            className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-white hover:opacity-90 transition-colors"
            style={{ backgroundColor: '#035F9E' }}
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Create Invoices
          </button>
          <button
            onClick={exportCSV}
            className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export CSV
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/10 border-b border-red-200 dark:border-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span className="text-sm text-red-700 dark:text-red-300">{error}</span>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('created_at')}>
                  Client / Entity <SortIcon col="created_at" />
                </th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('filing_type')}>
                  Filing Type <SortIcon col="filing_type" />
                </th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('jurisdiction_code')}>
                  Jurisdiction <SortIcon col="jurisdiction_code" />
                </th>
                <th className="px-4 py-3">Speed</th>
                <th className="px-4 py-3 text-right">State Fee</th>
                <th className="px-4 py-3 text-right">Elite Fee</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right cursor-pointer select-none" onClick={() => handleSort('total_amount')}>
                  Total <SortIcon col="total_amount" />
                </th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('status')}>
                  Status <SortIcon col="status" />
                </th>
                <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('due_date')}>
                  Due Date <SortIcon col="due_date" />
                </th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={13} className="px-4 py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
                    <span className="block mt-2 text-sm text-gray-500">Loading billing orders...</span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-12 text-center">
                    <FileText className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No billing orders found</p>
                  </td>
                </tr>
              ) : (
                orders.map(order => {
                  const badge = STATUS_BADGES[order.status] || { label: order.status, bg: 'bg-gray-100', text: 'text-gray-600' }
                  const isActionLoading = actionLoading[order.id]

                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-gray-50 dark:hover:bg-gray-750 ${
                        order.status === 'overdue' ? 'border-l-4 border-l-red-500 bg-red-50/30 dark:bg-red-900/5' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selected.has(order.id)}
                          onChange={() => toggleOne(order.id)}
                          className="rounded border-gray-300"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {order.stripe_invoice_id
                          ? order.stripe_invoice_id.replace('in_', '').slice(0, 12)
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[180px]">
                          {order.client_name || '—'}
                        </div>
                        {order.entity_name && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[180px]">
                            {order.entity_name}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {FILING_TYPE_LABELS[order.filing_type] || order.filing_type}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {order.jurisdiction_name || order.jurisdiction_code}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {SPEED_LABELS[order.speed_tier] || order.speed_tier}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {formatCurrency(order.state_fee || 0)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {formatCurrency(order.elite_fee || 0)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {order.discount_amount > 0 ? `-${formatCurrency(order.discount_amount)}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(order.total_amount || 0)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md ${badge.bg} ${badge.text}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {order.due_date ? formatDate(order.due_date) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {order.status === 'pending_invoice' && (
                            <button
                              onClick={() => createInvoice(order.id)}
                              disabled={isActionLoading}
                              className="inline-flex items-center px-2 py-1 text-xs font-medium rounded text-white hover:opacity-90 disabled:opacity-50"
                              style={{ backgroundColor: '#035F9E' }}
                            >
                              {isActionLoading
                                ? <Loader2 className="w-3 h-3 animate-spin" />
                                : <><FileText className="w-3 h-3 mr-1" />Create Invoice</>
                              }
                            </button>
                          )}
                          {order.stripe_invoice_url && (
                            <a
                              href={order.stripe_invoice_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20"
                            >
                              <ExternalLink className="w-3 h-3 mr-1" />View
                            </a>
                          )}
                          {order.status === 'invoice_sent' && order.stripe_invoice_id && (
                            <button
                              onClick={() => resendInvoice(order.id)}
                              disabled={isActionLoading}
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800"
                              title="Resend invoice (voids previous and creates new)"
                            >
                              <Send className="w-3 h-3 mr-1" />Resend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Export All (when no selection) */}
      {!someSelected && orders.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={exportCSV}
            className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export All to CSV
          </button>
        </div>
      )}
    </div>
  )
}

// ── Summary Card Sub-component ─────────────────────────────────────

function SummaryCard({
  label, icon, amount, count, loading, borderColor, bgColor,
}: {
  label: string
  icon: React.ReactNode
  amount: number
  count: number
  loading: boolean
  borderColor: string
  bgColor: string
}) {
  return (
    <div className={`${bgColor} rounded-lg border border-gray-200 dark:border-gray-700 border-l-4 ${borderColor} p-4`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</span>
        {icon}
      </div>
      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
      ) : (
        <>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(amount)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {count} order{count !== 1 ? 's' : ''}
          </p>
        </>
      )}
    </div>
  )
}
