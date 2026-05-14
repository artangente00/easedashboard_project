'use client'

import { useMemo } from 'react'
import { AlertTriangle } from 'lucide-react'
import type { PTORequest, Conflict } from '@/lib/pto-helpers'
import { getRequestTypeColor, getStatusStyle, hasConflict, formatDate } from '@/lib/pto-helpers'

interface PTOCalendarWeekProps {
  weekStart: Date
  requests: PTORequest[]
  conflicts: Conflict[]
  onRequestClick: (request: PTORequest) => void
}

export default function PTOCalendarWeek({
  weekStart,
  requests,
  conflicts,
  onRequestClick,
}: PTOCalendarWeekProps) {
  const weekDays = useMemo(() => {
    const days: Date[] = []
    const start = new Date(weekStart)
    for (let i = 0; i < 7; i++) {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      days.push(day)
    }
    return days
  }, [weekStart])

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const getRequestsForDate = (date: Date): PTORequest[] => {
    const dateStr = date.toISOString().split('T')[0] ?? ''
    return requests.filter(req => {
      const reqStart = new Date(req.start_date)
      const reqEnd = new Date(req.end_date)
      const dateOnly = new Date(dateStr)
      return dateOnly >= reqStart && dateOnly <= reqEnd
    })
  }

  const isToday = (date: Date): boolean => {
    return date.toDateString() === today.toDateString()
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

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)' }}>
        {weekDays.map((date, index) => {
          const dateRequests = getRequestsForDate(date)
          const dateStr = date.toISOString().split('T')[0] ?? ''

          return (
            <div
              key={dateStr}
              style={{
                borderRight: index < 6 ? '1px solid #E2E8F0' : undefined,
                padding: 16,
                background: isToday(date) ? '#EFF6FF' : '#FFFFFF',
              }}
            >
              {/* Day Header */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>
                  {dayNames[index]}
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 600,
                    color: isToday(date) ? '#035F9E' : '#111827',
                  }}
                >
                  {date.getDate()}
                </div>
                <div style={{ fontSize: 11, color: '#6B7280' }}>
                  {date.toLocaleDateString('en-US', { month: 'short' })}
                </div>
              </div>

              {/* Requests */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {dateRequests.length === 0 ? (
                  <p style={{ fontSize: 11, color: '#9CA3AF' }}>No requests</p>
                ) : (
                  dateRequests.map(request => {
                    const hasConflictFlag = hasConflict(request.id, conflicts)

                    return (
                      <div
                        key={request.id}
                        style={{
                          fontSize: 11,
                          padding: 8,
                          borderRadius: 4,
                          cursor: 'pointer',
                          ...getRequestStyle(request),
                        }}
                        onClick={() => onRequestClick(request)}
                        title={`${request.employee.first_name} ${request.employee.last_name} - ${request.request_type}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                          {hasConflictFlag && (
                            <AlertTriangle style={{ width: 12, height: 12, flexShrink: 0 }} />
                          )}
                          <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {request.employee.first_name} {request.employee.last_name}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, opacity: 0.9 }}>
                          {request.request_type} &bull; {request.total_days} days
                        </div>
                        <div style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>
                          {request.status}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
