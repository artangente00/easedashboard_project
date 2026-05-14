'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import type { PTORequest, Conflict } from '@/lib/pto-helpers'
import { getRequestTypeColor, getStatusStyle, hasConflict, formatDate } from '@/lib/pto-helpers'

interface PTOCalendarMonthProps {
  currentDate: Date
  requests: PTORequest[]
  conflicts: Conflict[]
  onRequestClick: (request: PTORequest) => void
  onDateClick: (date: Date) => void
}

export default function PTOCalendarMonth({
  currentDate,
  requests,
  conflicts,
  onRequestClick,
  onDateClick,
}: PTOCalendarMonthProps) {
  const [hoveredRequest, setHoveredRequest] = useState<string | null>(null)

  const monthData = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const firstDayOfWeek = firstDay.getDay()

    const dates: Date[] = []
    for (let i = 1; i <= daysInMonth; i++) {
      dates.push(new Date(year, month, i))
    }

    const requestsByDate = new Map<string, PTORequest[]>()
    requests.forEach(req => {
      const reqStart = new Date(req.start_date)
      const reqEnd = new Date(req.end_date)

      let current = new Date(reqStart)
      while (current <= reqEnd) {
        const dateStr = current.toISOString().split('T')[0] ?? ''
        if (!requestsByDate.has(dateStr)) {
          requestsByDate.set(dateStr, [])
        }
        requestsByDate.get(dateStr)!.push(req)
        current.setDate(current.getDate() + 1)
      }
    })

    return { dates, firstDayOfWeek, daysInMonth, requestsByDate }
  }, [currentDate, requests])

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const getRequestsForDate = (date: Date): PTORequest[] => {
    const dateStr = date.toISOString().split('T')[0] ?? ''
    return monthData.requestsByDate.get(dateStr) || []
  }

  const isToday = (date: Date): boolean => {
    return date.toDateString() === today.toDateString()
  }

  const isWeekend = (date: Date): boolean => {
    const day = date.getDay()
    return day === 0 || day === 6
  }

  const getRequestStyle = (request: PTORequest) => {
    const color = getRequestTypeColor(request.request_type)
    const statusStyle = getStatusStyle(request.status)
    const hasConflictFlag = hasConflict(request.id, conflicts)

    return {
      backgroundColor: statusStyle.opacity < 1 ? `${color}${Math.round(statusStyle.opacity * 255).toString(16).padStart(2, '0')}` : color,
      borderStyle: statusStyle.borderStyle,
      borderColor: hasConflictFlag ? '#ef4444' : color,
      borderWidth: '2px',
      color: '#ffffff',
    }
  }

  const getRequestSpans = (date: Date): Array<{ request: PTORequest; isStart: boolean; isEnd: boolean; spanDays: number }> => {
    const dateStr = date.toISOString().split('T')[0] ?? ''
    const requestsOnDate = getRequestsForDate(date)

    return requestsOnDate.map(req => {
      const reqStart = new Date(req.start_date)
      const reqEnd = new Date(req.end_date)
      const dateOnly = new Date(dateStr)

      const isStart = reqStart.toDateString() === dateOnly.toDateString()
      const isEnd = reqEnd.toDateString() === dateOnly.toDateString()
      const diffTime = Math.abs(reqEnd.getTime() - reqStart.getTime())
      const spanDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1

      return { request: req, isStart, isEnd, spanDays }
    })
  }

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
      {/* Day Headers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', borderBottom: '1px solid #E2E8F0' }}>
        {dayNames.map(day => (
          <div
            key={day}
            style={{ padding: 12, textAlign: 'center', fontSize: 13, fontWeight: 600, color: '#374151', background: '#FAFBFC' }}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)' }}>
        {/* Empty cells for days before month starts */}
        {Array.from({ length: monthData.firstDayOfWeek }).map((_, i) => (
          <div
            key={`empty-${i}`}
            style={{ minHeight: 120, borderRight: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0', background: '#FAFBFC' }}
          />
        ))}

        {/* Calendar Days */}
        {monthData.dates.map((date, index) => {
          const dateRequests = getRequestsForDate(date)
          const requestSpans = getRequestSpans(date)
          const dateStr = date.toISOString().split('T')[0] ?? ''

          return (
            <div
              key={dateStr}
              style={{
                minHeight: 120,
                borderRight: '1px solid #E2E8F0',
                borderBottom: '1px solid #E2E8F0',
                padding: 8,
                cursor: 'pointer',
                background: isToday(date) ? '#EFF6FF' : isWeekend(date) ? '#FAFBFC' : '#FFFFFF',
              }}
              onClick={() => onDateClick(date)}
            >
              {/* Date Number */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: isToday(date) ? 700 : 500,
                    color: isToday(date) ? '#035F9E' : '#111827',
                  }}
                >
                  {date.getDate()}
                </span>
                {dateRequests.length > 3 && (
                  <span style={{ fontSize: 11, color: '#6B7280' }}>
                    +{dateRequests.length - 3}
                  </span>
                )}
              </div>

              {/* PTO Requests */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {requestSpans.slice(0, 3).map(({ request, isStart, spanDays }) => {
                  const hasConflictFlag = hasConflict(request.id, conflicts)

                  return (
                    <div
                      key={request.id}
                      style={{
                        fontSize: 11,
                        padding: '4px 8px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        position: 'relative',
                        zIndex: hoveredRequest === request.id ? 10 : undefined,
                        ...getRequestStyle(request),
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        onRequestClick(request)
                      }}
                      onMouseEnter={() => setHoveredRequest(request.id)}
                      onMouseLeave={() => setHoveredRequest(null)}
                      title={`${request.employee.first_name} ${request.employee.last_name} - ${request.request_type} (${request.total_days} days) - ${request.status}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {hasConflictFlag && (
                          <AlertTriangle style={{ width: 12, height: 12, flexShrink: 0 }} />
                        )}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {request.employee.first_name} {request.employee.last_name}
                        </span>
                      </div>

                      {/* Tooltip */}
                      {hoveredRequest === request.id && (
                        <div style={{ position: 'absolute', left: 0, top: '100%', marginTop: 4, width: 256, padding: 12, background: '#111827', color: '#FFFFFF', fontSize: 11, borderRadius: 6, boxShadow: '0 4px 6px rgba(0,0,0,0.1)', zIndex: 50, pointerEvents: 'none' }}>
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>
                            {request.employee.first_name} {request.employee.last_name}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div>Type: {request.request_type}</div>
                            <div>Days: {request.total_days}</div>
                            <div>Status: {request.status}</div>
                            <div>Date: {formatDate(request.start_date)} - {formatDate(request.end_date)}</div>
                            {request.reason && (
                              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #374151' }}>
                                {request.reason}
                              </div>
                            )}
                            {hasConflictFlag && (
                              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #DC3545', color: '#FCA5A5' }}>
                                Overlapping request detected
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
