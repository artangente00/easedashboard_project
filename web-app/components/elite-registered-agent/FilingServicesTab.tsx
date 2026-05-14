'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Search, Calendar, AlertCircle, ChevronLeft, ChevronRight, User,
  MoreVertical, FileText, Globe, Monitor, X, Clock, Upload,
  StickyNote, CheckCircle, ChevronDown,
} from 'lucide-react'

// ── Constants ──────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  ready_to_file: 'Ready to File',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  submitted_to_state: 'Submitted',
  on_hold: 'On Hold',
}

const STATUS_COLORS: Record<string, string> = {
  ready_to_file: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  assigned: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  submitted_to_state: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  on_hold: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
}

const PRIORITY_COLORS: Record<string, string> = {
  normal: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400',
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400',
}

import { SERVICE_ORDER_FILING_TYPE_LABELS } from '@/lib/constants/filing-types'

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

const FILING_METHOD_ICONS: Record<string, React.ReactNode> = {
  online: <Monitor className="w-4 h-4 text-blue-500" />,
  paper: <FileText className="w-4 h-4 text-amber-600" />,
  both: <Globe className="w-4 h-4 text-purple-500" />,
}

const VALID_NEXT_STATUSES: Record<string, string[]> = {
  ready_to_file: ['assigned'],
  assigned: ['in_progress', 'on_hold'],
  in_progress: ['submitted_to_state', 'on_hold'],
  submitted_to_state: ['completed', 'on_hold'],
  on_hold: ['in_progress', 'assigned', 'ready_to_file'],
}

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
  notes?: string | null
  internal_notes?: string | null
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

interface TeamMember {
  id: string
  first_name: string
  last_name: string
  email: string
}

interface ActivityLogEntry {
  id: string
  event_type: string
  description: string
  performed_by?: string
  created_at: string
}

interface Note {
  id: string
  content: string
  is_internal: boolean
  created_by?: string
  created_at: string
}

// ── Component ──────────────────────────────────────────────────────

export default function FilingServicesTab() {
  const [data, setData] = useState<PaginatedResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>('all')
  const [filingTypeFilter, setFilingTypeFilter] = useState<string>('all')
  const [assignedToFilter, setAssignedToFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('due_date')
  const [sortDir, setSortDir] = useState<string>('asc')
  const [page, setPage] = useState(1)
  const perPage = 25

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Team members for assignment
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])

  // Detail panel
  const [detailOrder, setDetailOrder] = useState<ServiceOrder | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [newNote, setNewNote] = useState('')
  const [newNoteInternal, setNewNoteInternal] = useState(true)

  // Kebab menu
  const [menuOrderId, setMenuOrderId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Bulk actions
  const [bulkAssignTo, setBulkAssignTo] = useState('')
  const [bulkPriority, setBulkPriority] = useState('')

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setSearchDebounced(searchTerm), 300)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // ── Fetch data ─────────────────────────────────────────────────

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
      if (assignedToFilter !== 'all') params.append('assigned_to', assignedToFilter)
      if (priorityFilter !== 'all') params.append('priority', priorityFilter)
      if (searchDebounced) params.append('search', searchDebounced)

      const response = await fetch(`/api/service-orders/queue?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch filing services queue')
      const result: PaginatedResponse = await response.json()
      setData(result)
    } catch (err) {
      console.error('Error fetching filing services queue:', err)
      setError(err instanceof Error ? err.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [page, sortBy, sortDir, statusFilter, jurisdictionFilter, filingTypeFilter, assignedToFilter, priorityFilter, searchDebounced])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  useEffect(() => { setPage(1) }, [statusFilter, jurisdictionFilter, filingTypeFilter, assignedToFilter, priorityFilter, searchDebounced])

  useEffect(() => {
    fetch('/api/admin/team-members')
      .then(r => r.ok ? r.json() : [])
      .then(d => setTeamMembers(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [])

  // Close kebab menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOrderId(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filteredItems = data?.items || []

  // ── Selection helpers ──────────────────────────────────────────

  const allSelected = filteredItems.length > 0 && filteredItems.every(i => selectedIds.has(i.id))

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredItems.map(i => i.id)))
    }
  }

  const toggleOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // ── Actions ────────────────────────────────────────────────────

  const handleAssign = async (orderId: string, userId: string) => {
    try {
      await fetch(`/api/service-orders/${orderId}/assign`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: userId }),
      })
      fetchOrders()
    } catch (err) {
      console.error('Failed to assign:', err)
    }
  }

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      await fetch(`/api/service-orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      fetchOrders()
      if (detailOrder?.id === orderId) openDetail(orderId)
    } catch (err) {
      console.error('Failed to change status:', err)
    }
  }

  const handleBulkAssign = async () => {
    if (!bulkAssignTo || selectedIds.size === 0) return
    try {
      await fetch('/api/service-orders/bulk-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_ids: Array.from(selectedIds),
          updates: { assigned_to: bulkAssignTo, status: 'assigned' },
        }),
      })
      setSelectedIds(new Set())
      setBulkAssignTo('')
      fetchOrders()
    } catch (err) {
      console.error('Failed to bulk assign:', err)
    }
  }

  const handleBulkPriority = async () => {
    if (!bulkPriority || selectedIds.size === 0) return
    try {
      await fetch('/api/service-orders/bulk-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_ids: Array.from(selectedIds),
          updates: { priority: bulkPriority },
        }),
      })
      setSelectedIds(new Set())
      setBulkPriority('')
      fetchOrders()
    } catch (err) {
      console.error('Failed to bulk update priority:', err)
    }
  }

  // ── Detail panel ───────────────────────────────────────────────

  const openDetail = async (orderId: string) => {
    setDetailLoading(true)
    setDetailOrder(null)
    try {
      const [orderRes, logRes, notesRes] = await Promise.all([
        fetch(`/api/service-orders/${orderId}`),
        fetch(`/api/service-orders/${orderId}/activity-log`),
        fetch(`/api/service-orders/${orderId}/notes`),
      ])
      if (orderRes.ok) setDetailOrder(await orderRes.json())
      if (logRes.ok) {
        const logData = await logRes.json()
        setActivityLog(Array.isArray(logData) ? logData : logData.items || [])
      }
      if (notesRes.ok) {
        const notesData = await notesRes.json()
        setNotes(Array.isArray(notesData) ? notesData : notesData.items || [])
      }
    } catch (err) {
      console.error('Failed to load detail:', err)
    } finally {
      setDetailLoading(false)
    }
  }

  const addNote = async () => {
    if (!newNote.trim() || !detailOrder) return
    try {
      await fetch(`/api/service-orders/${detailOrder.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newNote, is_internal: newNoteInternal }),
      })
      setNewNote('')
      const notesRes = await fetch(`/api/service-orders/${detailOrder.id}/notes`)
      if (notesRes.ok) {
        const notesData = await notesRes.json()
        setNotes(Array.isArray(notesData) ? notesData : notesData.items || [])
      }
    } catch (err) {
      console.error('Failed to add note:', err)
    }
  }

  const closeDetail = () => {
    setDetailOrder(null)
    setActivityLog([])
    setNotes([])
  }

  // ── Unique values for filters ──────────────────────────────────

  const uniqueJurisdictions = Array.from(new Set((data?.items || []).map(i => i.jurisdiction_code))).sort()
  const uniqueFilingTypes = Array.from(new Set((data?.items || []).map(i => i.filing_type))).sort()

  // ── Sort handler ───────────────────────────────────────────────

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(col)
      setSortDir('asc')
    }
  }

  // ── Render ─────────────────────────────────────────────────────

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading filing services queue...</div>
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
      {/* Status Pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All' },
          { key: 'ready_to_file', label: 'Ready to File' },
          { key: 'assigned', label: 'Assigned' },
          { key: 'in_progress', label: 'In Progress' },
          { key: 'submitted_to_state', label: 'Submitted' },
          { key: 'on_hold', label: 'On Hold' },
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
            placeholder="Search client, entity, jurisdiction..."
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
        <select
          value={assignedToFilter}
          onChange={(e) => setAssignedToFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="all">All Assignees</option>
          {teamMembers.map(tm => (
            <option key={tm.id} value={tm.id}>{tm.first_name} {tm.last_name}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="all">All Priorities</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="mb-4 flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
            {selectedIds.size} selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkAssignTo}
              onChange={(e) => setBulkAssignTo(e.target.value)}
              className="px-2 py-1 text-xs border border-gray-300 rounded bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-white"
            >
              <option value="">Assign To...</option>
              {teamMembers.map(tm => (
                <option key={tm.id} value={tm.id}>{tm.first_name} {tm.last_name}</option>
              ))}
            </select>
            <button
              onClick={handleBulkAssign}
              disabled={!bulkAssignTo}
              className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              Apply
            </button>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={bulkPriority}
              onChange={(e) => setBulkPriority(e.target.value)}
              className="px-2 py-1 text-xs border border-gray-300 rounded bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-white"
            >
              <option value="">Change Priority...</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              onClick={handleBulkPriority}
              disabled={!bulkPriority}
              className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              Apply
            </button>
          </div>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="ml-auto text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400"
          >
            Clear
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-3 py-3 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="rounded border-gray-300"
                />
              </th>
              <ThHeader label="Entity Name" sortKey="entity_name" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <ThHeader label="Filing Type" />
              <ThHeader label="Jurisdiction" sortKey="jurisdiction_code" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entity Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Dom/For</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Speed</th>
              <ThHeader label="Status" sortKey="status" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assigned To</th>
              <ThHeader label="Priority" sortKey="priority" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <ThHeader label="Due Date" sortKey="due_date" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <ThHeader label="Total Cost" sortKey="total_amount" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Method</th>
              <th className="px-3 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={14} className="px-6 py-12 text-center text-gray-500">
                  No orders in the filing services queue
                </td>
              </tr>
            ) : (
              filteredItems.map(order => (
                <tr
                  key={order.id}
                  className={`hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer ${
                    order.is_overdue ? 'bg-red-50 dark:bg-red-900/10' : ''
                  } ${selectedIds.has(order.id) ? 'bg-blue-50 dark:bg-blue-900/10' : ''}`}
                  onClick={() => openDetail(order.id)}
                >
                  <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(order.id)}
                      onChange={() => toggleOne(order.id)}
                      className="rounded border-gray-300"
                    />
                  </td>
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
                  <td className="px-4 py-3 whitespace-nowrap text-sm" onClick={e => e.stopPropagation()}>
                    {order.assigned_to_name ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                          <User className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        </div>
                        <span className="text-gray-700 dark:text-gray-300">{order.assigned_to_name}</span>
                      </div>
                    ) : (
                      <select
                        value=""
                        onChange={(e) => handleAssign(order.id, e.target.value)}
                        className="text-xs px-2 py-1 border border-dashed border-gray-300 rounded bg-transparent text-gray-400 hover:border-blue-400 hover:text-blue-500 cursor-pointer dark:border-gray-600"
                      >
                        <option value="" disabled>Unassigned</option>
                        {teamMembers.map(tm => (
                          <option key={tm.id} value={tm.id}>{tm.first_name} {tm.last_name}</option>
                        ))}
                      </select>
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
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    ${Number(order.total_amount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {FILING_METHOD_ICONS.online}
                  </td>
                  <td className="px-3 py-3 relative" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => setMenuOrderId(menuOrderId === order.id ? null : order.id)}
                      className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <MoreVertical className="w-4 h-4 text-gray-500" />
                    </button>
                    {menuOrderId === order.id && (
                      <div
                        ref={menuRef}
                        className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20"
                      >
                        <button
                          onClick={() => { openDetail(order.id); setMenuOrderId(null) }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                        >
                          <FileText className="w-3.5 h-3.5" /> View Details
                        </button>
                        <button
                          onClick={() => { setMenuOrderId(null) }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                        >
                          <User className="w-3.5 h-3.5" /> Assign
                        </button>
                        {VALID_NEXT_STATUSES[order.status]?.map(s => (
                          <button
                            key={s}
                            onClick={() => { handleStatusChange(order.id, s); setMenuOrderId(null) }}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> {STATUS_LABELS[s] || s}
                          </button>
                        ))}
                        <button
                          onClick={() => { openDetail(order.id); setMenuOrderId(null) }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                        >
                          <StickyNote className="w-3.5 h-3.5" /> Add Note
                        </button>
                        <button
                          onClick={() => setMenuOrderId(null)}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload Doc
                        </button>
                      </div>
                    )}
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
            Showing {(data.page - 1) * data.per_page + 1}–{Math.min(data.page * data.per_page, data.total)} of {data.total}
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

      {/* Detail Side Panel */}
      {(detailOrder || detailLoading) && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={closeDetail} />
          <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-white dark:bg-gray-800 shadow-xl z-50 overflow-y-auto">
            {detailLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-500">Loading order details...</div>
              </div>
            ) : detailOrder && (
              <div className="p-6">
                {/* Panel Header */}
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{detailOrder.entity_name}</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {FILING_TYPE_LABELS[detailOrder.filing_type] || detailOrder.filing_type} — {detailOrder.jurisdiction_name || detailOrder.jurisdiction_code}
                    </p>
                  </div>
                  <button onClick={closeDetail} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                {/* Order Info Grid */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <InfoItem label="Client" value={detailOrder.client_name || detailOrder.client_id} />
                  <InfoItem label="Entity Type" value={detailOrder.entity_type} />
                  <InfoItem label="Domestic/Foreign" value={detailOrder.domestic_foreign === 'domestic' ? 'Domestic' : 'Foreign'} />
                  <InfoItem label="Speed Tier" value={(detailOrder.speed_tier || 'standard').replace('_', ' ')} />
                  <InfoItem label="State Fee" value={`$${Number(detailOrder.state_fee || 0).toFixed(2)}`} />
                  <InfoItem label="Elite Fee" value={`$${Number(detailOrder.elite_fee || 0).toFixed(2)}`} />
                  <InfoItem label="Total" value={`$${Number(detailOrder.total_amount || 0).toFixed(2)}`} />
                  <InfoItem label="Created" value={new Date(detailOrder.created_at).toLocaleDateString()} />
                </div>

                {/* Status Change */}
                <div className="mb-6">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Status</label>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[detailOrder.status] || 'bg-gray-100'}`}>
                      {STATUS_LABELS[detailOrder.status] || detailOrder.status}
                    </span>
                    {VALID_NEXT_STATUSES[detailOrder.status] && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) handleStatusChange(detailOrder.id, e.target.value)
                        }}
                        className="text-xs px-2 py-1 border border-gray-300 rounded bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="">Change to...</option>
                        {(VALID_NEXT_STATUSES[detailOrder.status] ?? []).map(s => (
                          <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Assign */}
                <div className="mb-6">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Assigned To</label>
                  <select
                    value={detailOrder.assigned_to || ''}
                    onChange={(e) => {
                      if (e.target.value) handleAssign(detailOrder.id, e.target.value)
                    }}
                    className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(tm => (
                      <option key={tm.id} value={tm.id}>{tm.first_name} {tm.last_name}</option>
                    ))}
                  </select>
                </div>

                {/* Priority */}
                <div className="mb-6">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Priority</label>
                  <div className="flex gap-2">
                    {['normal', 'high', 'urgent'].map(p => (
                      <button
                        key={p}
                        onClick={async () => {
                          await fetch(`/api/service-orders/${detailOrder.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ priority: p }),
                          })
                          openDetail(detailOrder.id)
                          fetchOrders()
                        }}
                        className={`px-3 py-1 rounded text-xs font-medium capitalize ${
                          detailOrder.priority === p
                            ? PRIORITY_COLORS[p]
                            : 'bg-gray-50 text-gray-400 dark:bg-gray-700 dark:text-gray-500'
                        } hover:opacity-80 transition-opacity`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Due Date */}
                <div className="mb-6">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={detailOrder.due_date ? detailOrder.due_date.split('T')[0] : ''}
                    onChange={async (e) => {
                      await fetch(`/api/service-orders/${detailOrder.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ due_date: e.target.value }),
                      })
                      openDetail(detailOrder.id)
                      fetchOrders()
                    }}
                    className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>

                {/* Activity Log */}
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Activity Log
                  </h3>
                  {activityLog.length === 0 ? (
                    <p className="text-xs text-gray-400">No activity yet</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {activityLog.map(entry => (
                        <div key={entry.id} className="flex items-start gap-2 text-xs">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                          <div>
                            <span className="text-gray-700 dark:text-gray-300">{entry.description}</span>
                            <span className="ml-2 text-gray-400">
                              {new Date(entry.created_at).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <StickyNote className="w-4 h-4" /> Notes
                  </h3>
                  {notes.length > 0 && (
                    <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
                      {notes.map(note => (
                        <div key={note.id} className={`p-2 rounded text-xs ${
                          note.is_internal
                            ? 'bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800'
                            : 'bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600'
                        }`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-gray-600 dark:text-gray-400">
                              {note.is_internal ? 'Internal' : 'External'}
                            </span>
                            <span className="text-gray-400">{new Date(note.created_at).toLocaleString()}</span>
                          </div>
                          <p className="text-gray-700 dark:text-gray-300">{note.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Add a note..."
                      className="flex-1 text-xs px-3 py-2 border border-gray-300 rounded-lg bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      onKeyDown={(e) => { if (e.key === 'Enter') addNote() }}
                    />
                    <label className="flex items-center gap-1 text-xs text-gray-500">
                      <input
                        type="checkbox"
                        checked={newNoteInternal}
                        onChange={(e) => setNewNoteInternal(e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      Internal
                    </label>
                    <button
                      onClick={addNote}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ── Sub-components ──────────────────────────────────────────────────

function ThHeader({
  label,
  sortKey,
  sortBy,
  sortDir,
  onSort,
}: {
  label: string
  sortKey?: string
  sortBy?: string
  sortDir?: string
  onSort?: (key: string) => void
}) {
  const isSorted = sortKey && sortBy === sortKey
  return (
    <th
      className={`px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider ${
        sortKey ? 'cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none' : ''
      }`}
      onClick={() => sortKey && onSort?.(sortKey)}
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

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="text-sm text-gray-900 dark:text-white capitalize">{value}</dd>
    </div>
  )
}
