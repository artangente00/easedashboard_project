'use client'

import { useState, useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Calendar, List, LayoutGrid, Filter, X, Loader2, Download } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import PTOCalendarMonth from './PTOCalendarMonth'
import PTOCalendarWeek from './PTOCalendarWeek'
import PTOCalendarList from './PTOCalendarList'
import PTOCalendarFilters from './PTOCalendarFilters'
import PTOCalendarLegend from './PTOCalendarLegend'
import PTOCalendarStats from './PTOCalendarStats'
import PTOCapacityIndicator from './PTOCapacityIndicator'
import PTOCalendarRequestModal from './PTOCalendarRequestModal'
import type { PTORequest, Conflict, CoverageData } from '@/lib/pto-helpers'

type ViewMode = 'month' | 'week' | 'list'

interface CalendarData {
  requests: PTORequest[]
  conflicts: Conflict[]
  coverage: CoverageData
}

interface PTOCalendarViewProps {
  initialDate?: Date
}

export default function PTOCalendarView({ initialDate }: PTOCalendarViewProps) {
  const { user } = useAuth()
  const [viewMode, setViewMode] = useState<ViewMode>('month')
  const [currentDate, setCurrentDate] = useState(initialDate || new Date())
  const [showFilters, setShowFilters] = useState(false)
  const [loading, setLoading] = useState(true)
  const [calendarData, setCalendarData] = useState<CalendarData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<PTORequest | null>(null)
  const [showRequestModal, setShowRequestModal] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const [filters, setFilters] = useState({
    employeeIds: [] as string[],
    departments: [] as string[],
    requestTypes: [] as string[],
    statuses: [] as string[],
    includeDenied: false,
  })

  const dateRange = useMemo(() => {
    const start = new Date(currentDate)
    const end = new Date(currentDate)

    if (viewMode === 'month') {
      start.setDate(1)
      start.setHours(0, 0, 0, 0)
      end.setMonth(end.getMonth() + 1)
      end.setDate(0)
      end.setHours(23, 59, 59, 999)
    } else if (viewMode === 'week') {
      const day = start.getDay()
      start.setDate(start.getDate() - day)
      start.setHours(0, 0, 0, 0)
      end.setDate(start.getDate() + 6)
      end.setHours(23, 59, 59, 999)
    } else {
      start.setMonth(start.getMonth() - 1)
      start.setDate(1)
      start.setHours(0, 0, 0, 0)
      end.setMonth(end.getMonth() + 2)
      end.setDate(0)
      end.setHours(23, 59, 59, 999)
    }

    return { start, end }
  }, [currentDate, viewMode])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadCalendarData()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [dateRange.start.toISOString(), dateRange.end.toISOString(), JSON.stringify(filters)])

  const loadCalendarData = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      params.append('startDate', dateRange.start.toISOString().split('T')[0] ?? '')
      params.append('endDate', dateRange.end.toISOString().split('T')[0] ?? '')

      if (filters.employeeIds.length > 0) {
        filters.employeeIds.forEach(id => params.append('employeeIds[]', id))
      }
      if (filters.departments.length > 0) {
        filters.departments.forEach(dept => params.append('departments[]', dept))
      }
      if (filters.requestTypes.length > 0) {
        filters.requestTypes.forEach(type => params.append('requestTypes[]', type))
      }
      if (filters.statuses.length > 0) {
        filters.statuses.forEach(status => params.append('statuses[]', status))
      }
      if (filters.includeDenied) {
        params.append('includeDenied', 'true')
      }

      const response = await fetch(`/api/hr/pto-requests/calendar?${params.toString()}`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to load calendar data')
      }

      const data = await response.json()
      setCalendarData(data)
    } catch (err: any) {
      console.error('Error loading calendar data:', err)
      setError(err.message || 'Failed to load calendar data')
    } finally {
      setLoading(false)
    }
  }

  const navigateDate = (direction: 'prev' | 'next' | 'today') => {
    const newDate = new Date(currentDate)

    if (direction === 'today') {
      setCurrentDate(new Date())
    } else if (direction === 'prev') {
      if (viewMode === 'month') {
        newDate.setMonth(newDate.getMonth() - 1)
      } else if (viewMode === 'week') {
        newDate.setDate(newDate.getDate() - 7)
      } else {
        newDate.setMonth(newDate.getMonth() - 1)
      }
      setCurrentDate(newDate)
    } else {
      if (viewMode === 'month') {
        newDate.setMonth(newDate.getMonth() + 1)
      } else if (viewMode === 'week') {
        newDate.setDate(newDate.getDate() + 7)
      } else {
        newDate.setMonth(newDate.getMonth() + 1)
      }
      setCurrentDate(newDate)
    }
  }

  const getDateLabel = () => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    } else if (viewMode === 'week') {
      const weekStart = new Date(dateRange.start)
      const weekEnd = new Date(dateRange.end)
      return `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
    } else {
      return 'PTO Requests'
    }
  }

  const activeFilterCount = useMemo(() => {
    return (
      filters.employeeIds.length +
      filters.departments.length +
      filters.requestTypes.length +
      filters.statuses.length +
      (filters.includeDenied ? 1 : 0)
    )
  }, [filters])

  const handleExport = () => {
    if (!calendarData || typeof document === 'undefined') return

    const headers = ['Employee', 'Employee ID', 'Department', 'Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reason']
    const rows = calendarData.requests.map(req => [
      `${req.employee.first_name} ${req.employee.last_name}`,
      req.employee.employee_id,
      req.employee.department || 'Unassigned',
      req.request_type,
      req.start_date,
      req.end_date,
      req.total_days.toString(),
      req.status,
      req.reason || '',
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pto-calendar-${currentDate.toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (loading && !calendarData) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 }}>
        <Loader2 style={{ width: 32, height: 32, color: '#035F9E', animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 12, color: '#4B5563' }}>Loading calendar...</span>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>PTO Calendar</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => navigateDate('prev')}
              style={{ padding: 8, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
              aria-label="Previous"
            >
              <ChevronLeft style={{ width: 20, height: 20, color: '#4B5563' }} />
            </button>
            <button
              onClick={() => navigateDate('today')}
              style={{ padding: '8px 16px', fontSize: 13, fontWeight: 500, color: '#374151', borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              Today
            </button>
            <button
              onClick={() => navigateDate('next')}
              style={{ padding: 8, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
              aria-label="Next"
            >
              <ChevronRight style={{ width: 20, height: 20, color: '#4B5563' }} />
            </button>
            <div style={{ marginLeft: 16, fontSize: 18, fontWeight: 600, color: '#111827' }}>
              {getDateLabel()}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* View Mode Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #D1D5DB', borderRadius: 6, overflow: 'hidden' }}>
            <button
              onClick={() => setViewMode('month')}
              style={{
                padding: '8px 12px',
                border: 'none',
                cursor: 'pointer',
                ...(viewMode === 'month'
                  ? { background: '#035F9E', color: '#FFFFFF' }
                  : { background: '#FFFFFF', color: '#374151' }),
              }}
              title="Month View"
            >
              <LayoutGrid style={{ width: 16, height: 16 }} />
            </button>
            <button
              onClick={() => setViewMode('week')}
              style={{
                padding: '8px 12px',
                border: 'none',
                cursor: 'pointer',
                ...(viewMode === 'week'
                  ? { background: '#035F9E', color: '#FFFFFF' }
                  : { background: '#FFFFFF', color: '#374151' }),
              }}
              title="Week View"
            >
              <Calendar style={{ width: 16, height: 16 }} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '8px 12px',
                border: 'none',
                cursor: 'pointer',
                ...(viewMode === 'list'
                  ? { background: '#035F9E', color: '#FFFFFF' }
                  : { background: '#FFFFFF', color: '#374151' }),
              }}
              title="List View"
            >
              <List style={{ width: 16, height: 16 }} />
            </button>
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              borderRadius: 6,
              cursor: 'pointer',
              border: 'none',
              ...(showFilters
                ? { background: '#035F9E', color: '#FFFFFF' }
                : { background: '#FFFFFF', color: '#374151', border: '1px solid #D1D5DB' }),
            }}
          >
            <Filter style={{ width: 16, height: 16 }} />
            Filters
            {activeFilterCount > 0 && (
              <span style={{ padding: '2px 8px', background: '#1D4ED8', borderRadius: 9999, fontSize: 11, fontWeight: 500, color: '#FFFFFF' }}>
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Export Button */}
          {isAdmin && calendarData && (
            <button
              onClick={handleExport}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#FFFFFF', color: '#374151', border: '1px solid #D1D5DB', borderRadius: 6, cursor: 'pointer' }}
            >
              <Download style={{ width: 16, height: 16 }} />
              Export
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: 16 }}>
          <p style={{ fontSize: 13, color: '#991B1B' }}>{error}</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: showFilters ? 'repeat(4,1fr)' : '1fr', gap: 24 }}>
        {/* Main Calendar Area */}
        <div style={{ gridColumn: showFilters ? 'span 3' : 'span 4' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256, background: '#FFFFFF', borderRadius: 6 }}>
              <Loader2 style={{ width: 32, height: 32, color: '#035F9E', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : calendarData ? (
            <>
              {viewMode === 'month' && (
                <PTOCalendarMonth
                  currentDate={currentDate}
                  requests={calendarData.requests}
                  conflicts={calendarData.conflicts}
                  onRequestClick={(request) => {
                    setSelectedRequest(request)
                    setShowRequestModal(true)
                  }}
                  onDateClick={(date) => {
                    console.log('Date clicked:', date)
                  }}
                />
              )}
              {viewMode === 'week' && (
                <PTOCalendarWeek
                  weekStart={dateRange.start}
                  requests={calendarData.requests}
                  conflicts={calendarData.conflicts}
                  onRequestClick={(request) => {
                    setSelectedRequest(request)
                    setShowRequestModal(true)
                  }}
                />
              )}
              {viewMode === 'list' && (
                <PTOCalendarList
                  requests={calendarData.requests}
                  conflicts={calendarData.conflicts}
                  onRequestClick={(request) => {
                    setSelectedRequest(request)
                    setShowRequestModal(true)
                  }}
                />
              )}
            </>
          ) : (
            <div style={{ background: '#FFFFFF', borderRadius: 6, padding: 48, textAlign: 'center' }}>
              <p style={{ color: '#6B7280' }}>No calendar data available</p>
            </div>
          )}
        </div>

        {/* Filter Sidebar */}
        {showFilters && (
          <div style={{ gridColumn: 'span 1' }}>
            <PTOCalendarFilters
              filters={filters}
              onFiltersChange={setFilters}
              onClose={() => setShowFilters(false)}
            />
          </div>
        )}
      </div>

      {/* Legend and Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 24 }}>
        <PTOCalendarLegend />
        {calendarData && (
          <>
            <PTOCalendarStats requests={calendarData.requests} />
            <PTOCapacityIndicator
              coverage={calendarData.coverage}
              currentDate={currentDate}
            />
          </>
        )}
      </div>

      {/* Request Details Modal */}
      <PTOCalendarRequestModal
        isOpen={showRequestModal}
        onClose={() => {
          setShowRequestModal(false)
          setSelectedRequest(null)
        }}
        request={selectedRequest}
        onUpdate={() => {
          loadCalendarData()
        }}
      />
    </div>
  )
}
