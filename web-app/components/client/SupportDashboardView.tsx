'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { Search, Plus, Mail } from 'lucide-react'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'
import { useAuth } from '@/context/AuthContext'
import NewTicketModal from '../tickets/NewTicketModal'
// recharts-based chart — lazy-load so the chart code only ships when this view mounts.
const SupportActivityChart = dynamic(() => import('./SupportActivityChart'), { ssr: false })
import SupportStatusPanel from './SupportStatusPanel'
import SupportRequestTable from './SupportRequestTable'
import SupportRequestDetailView from './SupportRequestDetailView'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { toastError } from '@/components/ui/Toast'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'

interface SupportDashboardViewProps {
  clientId: string
}

type ViewMode = 'company' | 'my'
type StatusFilter = 'all' | 'open' | 'closed'

interface ActivityStats {
  activity: Array<{
    month: string
    count: number
    byCategory: Record<string, number> // Dynamic category keys (service IDs)
  }>
  statusCounts: {
    open: number
    inProgress: number
    waitingOnYou: number
    submitted: number
    closed: number
  }
}

function SupportDashboardViewInner({ clientId }: SupportDashboardViewProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [stats, setStats] = useState<ActivityStats | null>(null)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingStats, setLoadingStats] = useState(true)
  const [showNewTicketModal, setShowNewTicketModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('company')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch tickets
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        clientId,
        viewMode
      })

      if (debouncedSearch) {
        params.set('search', debouncedSearch)
      }

      // Apply status filter
      if (statusFilter === 'open') {
        params.set('status', 'NEW,OPEN,PENDING_CLIENT,PENDING_INTERNAL,ESCALATED,REOPENED')
      } else if (statusFilter === 'closed') {
        params.set('status', 'RESOLVED,CLOSED')
      }

      const response = await fetch(`/api/tickets?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        setTickets(Array.isArray(data) ? data : (data?.tickets ?? data?.items ?? data?.data ?? []))
      } else {
        const error = await response.json().catch(() => ({ error: 'Failed to fetch requests' }))
        toastError(error.error || 'Failed to fetch support requests')
      }
    } catch (error) {
      console.error('Error fetching tickets:', error)
      toastError('Failed to load support requests. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [clientId, viewMode, debouncedSearch, statusFilter])

  // Fetch statistics
  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true)
      const response = await fetch(`/api/tickets/client-stats?clientId=${clientId}&months=6&viewMode=${viewMode}`)
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoadingStats(false)
    }
  }, [clientId, viewMode])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const handleTicketCreated = (ticket: Ticket) => {
    setTickets(prev => [ticket, ...(prev ?? [])])
    setSelectedTicketId(ticket.id)
    setShowNewTicketModal(false)
    fetchStats() // Refresh stats
  }

  const handleTicketUpdate = () => {
    fetchTickets()
    fetchStats()
  }

  const handleStatusClick = (status: string) => {
    // Map status keys to filters
    if (status === 'open' || status === 'inProgress' || status === 'waitingOnYou' || status === 'submitted') {
      setStatusFilter('open')
    } else if (status === 'closed') {
      setStatusFilter('closed')
    } else {
      setStatusFilter('all')
    }
  }

  const handleRowClick = (ticketId: string) => {
    setSelectedTicketId(ticketId)
  }

  const handleCloseDetail = () => {
    setSelectedTicketId(null)
    fetchTickets() // Refresh to get any updates
    fetchStats()
  }

  // If detail view is open, show it
  if (selectedTicketId) {
    return (
      <SupportRequestDetailView
        ticketId={selectedTicketId}
        clientId={clientId}
        onClose={handleCloseDetail}
        onUpdate={handleTicketUpdate}
      />
    )
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Support Tickets"
        subtitle="Open tickets and support requests"
        actions={
          !isClientViewer ? (
            <button onClick={() => setShowNewTicketModal(true)} style={clientPrimaryButtonStyle}>
              <Plus size={15} />
              Create Support Request
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 24 }} className="h-full flex flex-col space-y-6">
      {/* Search bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search support requests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isClientViewer}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* View Mode Toggle */}
        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() => !isClientViewer && setViewMode('company')}
            disabled={isClientViewer}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              viewMode === 'company'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            } ${isClientViewer ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            Company Requests (All)
          </button>
          <button
            onClick={() => !isClientViewer && setViewMode('my')}
            disabled={isClientViewer}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              viewMode === 'my'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            } ${isClientViewer ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            My Requests
          </button>
        </div>
      </div>

      {/* Chart and Status Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Last 6 Months
          </h3>
          {loadingStats ? (
            <div className="h-64 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : stats ? (
            <SupportActivityChart data={stats.activity} />
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
              No activity data available
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          {loadingStats ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <div className="animate-pulse space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
                ))}
              </div>
            </div>
          ) : stats ? (
            <SupportStatusPanel statusCounts={stats.statusCounts} onStatusClick={handleStatusClick} />
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <p className="text-gray-500 dark:text-gray-400">No status data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Case Detail List
          </h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            disabled={isClientViewer}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="all">All Cases</option>
            <option value="open">Open Cases</option>
            <option value="closed">Closed Cases</option>
          </select>
        </div>

        <SupportRequestTable
          tickets={tickets}
          onRowClick={handleRowClick}
          loading={loading}
        />
      </div>

      {/* New Ticket Modal */}
      {showNewTicketModal && (
        <NewTicketModal
          clientId={clientId}
          onClose={() => setShowNewTicketModal(false)}
          onCreated={handleTicketCreated}
        />
      )}
      </div>
    </div>
  )
}

export default function SupportDashboardView({ clientId }: SupportDashboardViewProps) {
  return (
    <PageErrorBoundary pageName="Support Requests">
      <SupportDashboardViewInner clientId={clientId} />
    </PageErrorBoundary>
  )
}
