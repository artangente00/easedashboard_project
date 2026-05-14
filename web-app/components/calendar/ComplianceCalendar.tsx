'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Calendar, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import MicrosoftConnectButton from './MicrosoftConnectButton'
import WeekView from './WeekView'
import DayView from './DayView'
import {
  CalendarEvent,
  CalendarViewMode,
  EVENT_TYPE_COLORS,
  EVENT_TYPE_LABELS,
  DAYS,
  MONTHS,
  getEventColor,
  isSameDay,
  getEventsForDate,
  getDateRangeForView,
  getWeekStart,
  getWeekEnd,
  formatDateShort,
} from './calendarUtils'

export type { CalendarEvent }

export interface ComplianceCalendarProps {
  clientId?: string
  showFilters?: boolean
  compact?: boolean
  onEventClick?: (event: CalendarEvent) => void
  onAddEvent?: () => void
  clients?: Array<{ id: string; name: string }>
  onMicrosoftStatusChange?: (connected: boolean) => void
}

// ─── Day Popover ────────────────────────────────────────────────────────────

function DayPopover({
  events, date, onClose, onEventClick
}: {
  events: CalendarEvent[]
  date: Date
  onClose: () => void
  onEventClick?: (e: CalendarEvent) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [onClose])

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute', bottom: '100%', left: 0, zIndex: 1000,
        background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10,
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: 12,
        minWidth: 240, maxWidth: 320, marginBottom: 4,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 13, color: '#111827' }}>
          {date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
        </span>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 2 }}>
          <X size={14} />
        </button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 240, overflowY: 'auto' }}>
        {events.map(ev => {
          const color = getEventColor(ev)
          return (
            <button
              key={ev.id}
              onClick={() => { onEventClick?.(ev); onClose() }}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 8px',
                background: color + '12', border: `1px solid ${color}30`,
                borderRadius: 6, cursor: 'pointer', textAlign: 'left', width: '100%',
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0, marginTop: 3 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: '#111827', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ev.title}
                </div>
                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>
                  {EVENT_TYPE_LABELS[ev.event_type] || ev.event_type}
                  {ev.client_name && ` \u00B7 ${ev.client_name}`}
                  {ev.state && ` \u00B7 ${ev.state}`}
                </div>
                {ev.online_meeting_url && (
                  <a
                    href={ev.online_meeting_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 3,
                      fontSize: 11, color: '#035F9E', marginTop: 2,
                      textDecoration: 'underline', cursor: 'pointer',
                    }}
                  >
                    Join Meeting
                  </a>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Day Cell ───────────────────────────────────────────────────────────────

function DayCell({
  date, isCurrentMonth, isToday, events, compact, onEventClick
}: {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  events: CalendarEvent[]
  compact?: boolean
  onEventClick?: (e: CalendarEvent) => void
}) {
  const [showPopover, setShowPopover] = useState(false)
  const isWeekend = date.getDay() === 0 || date.getDay() === 6
  const maxLabels = compact ? 2 : 3

  let bg = '#fff'
  if (isToday) bg = '#EFF6FF'
  else if (isWeekend) bg = '#F9FAFB'
  if (!isCurrentMonth) bg = '#F3F4F6'

  const textColor = isCurrentMonth ? '#111827' : '#9CA3AF'

  return (
    <div
      onClick={() => events.length > 0 && setShowPopover(true)}
      style={{
        background: bg, border: '1px solid #E5E7EB',
        padding: compact ? '6px 4px' : '6px 6px',
        aspectRatio: '1',
        position: 'relative', cursor: events.length > 0 ? 'pointer' : 'default',
        overflow: showPopover ? 'visible' : 'hidden',
        zIndex: showPopover ? 100 : 'auto',
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* Date number */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
        marginBottom: 4,
      }}>
        <span style={{
          fontSize: 13, fontWeight: isToday ? 700 : 400,
          color: isToday ? '#fff' : textColor,
          ...(isToday ? {
            background: '#035F9E', borderRadius: '50%',
            width: 26, height: 26, display: 'flex', alignItems: 'center',
            justifyContent: 'center', lineHeight: 1,
          } : {}),
        }}>
          {date.getDate()}
        </span>
      </div>

      {/* Event labels (Outlook-style) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minHeight: 0 }}>
        {events.slice(0, maxLabels).map((ev, i) => {
          const color = getEventColor(ev)
          return (
            <div
              key={ev.id + i}
              style={{
                fontSize: 10, lineHeight: '14px',
                padding: '1px 4px', borderRadius: 3,
                background: color + '20', color: color,
                fontWeight: 500,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}
              title={ev.title}
            >
              {ev.title}
            </div>
          )
        })}
        {events.length > maxLabels && (
          <span style={{
            fontSize: 10, color: '#6B7280', fontWeight: 500, paddingLeft: 2,
          }}>
            +{events.length - maxLabels} more
          </span>
        )}
      </div>

      {showPopover && (
        <DayPopover
          events={events}
          date={date}
          onClose={() => setShowPopover(false)}
          onEventClick={onEventClick}
        />
      )}
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function ComplianceCalendar({
  clientId,
  showFilters = false,
  compact = false,
  onEventClick,
  onAddEvent,
  clients = [],
  onMicrosoftStatusChange,
}: ComplianceCalendarProps) {
  // Initial state seeds are deterministic constants so SSR and first
  // client paint produce identical HTML — the calendar grid is gated on
  // `mounted` and hidden behind a loading shell until then. The post-mount
  // effect below snaps to today's date once hydration is complete,
  // avoiding React #418.
  const [currentYear, setCurrentYear] = useState(2024)
  const [currentMonth, setCurrentMonth] = useState(0)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filterClientId, setFilterClientId] = useState(clientId || '')
  const [filterEventType, setFilterEventType] = useState('')
  const [microsoftConnected, setMicrosoftConnected] = useState(false)
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month')
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date(2024, 0, 1))
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    setCurrentYear(today.getFullYear())
    setCurrentMonth(today.getMonth())
    setSelectedDate(today)
    setMounted(true)
  }, [])

  function handleMicrosoftStatus(connected: boolean) {
    setMicrosoftConnected(connected)
    onMicrosoftStatusChange?.(connected)
  }

  // Fetch events when view/month/filters change
  const fetchEvents = useCallback(async () => {
    if (!mounted) return
    setLoading(true)
    try {
      const { startDate, endDate } = getDateRangeForView(viewMode, currentYear, currentMonth, selectedDate)
      const params = new URLSearchParams({ start_date: startDate, end_date: endDate })

      const cid = clientId || filterClientId
      if (cid) params.set('client_id', cid)
      if (filterEventType) params.set('event_type', filterEventType)

      const res = await fetch(`/api/calendar/events?${params}`)
      if (!res.ok) { setEvents([]); return }
      const data = await res.json()
      setEvents(data.items || [])
    } catch {
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [mounted, viewMode, currentYear, currentMonth, selectedDate, clientId, filterClientId, filterEventType])

  useEffect(() => { fetchEvents() }, [fetchEvents])

  // Navigation (view-aware)
  function navigatePrev() {
    if (viewMode === 'month') {
      if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1) }
      else setCurrentMonth(m => m - 1)
    } else if (viewMode === 'week') {
      setSelectedDate(d => {
        const prev = new Date(d)
        prev.setDate(prev.getDate() - 7)
        return prev
      })
    } else {
      setSelectedDate(d => {
        const prev = new Date(d)
        prev.setDate(prev.getDate() - 1)
        return prev
      })
    }
  }

  function navigateNext() {
    if (viewMode === 'month') {
      if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1) }
      else setCurrentMonth(m => m + 1)
    } else if (viewMode === 'week') {
      setSelectedDate(d => {
        const next = new Date(d)
        next.setDate(next.getDate() + 7)
        return next
      })
    } else {
      setSelectedDate(d => {
        const next = new Date(d)
        next.setDate(next.getDate() + 1)
        return next
      })
    }
  }

  function goToday() {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    setSelectedDate(new Date(now))
    setCurrentYear(now.getFullYear())
    setCurrentMonth(now.getMonth())
  }

  // Sync month/year when selectedDate changes (for week/day views)
  useEffect(() => {
    if (viewMode !== 'month') {
      setCurrentYear(selectedDate.getFullYear())
      setCurrentMonth(selectedDate.getMonth())
    }
  }, [selectedDate, viewMode])

  // Header title per view
  function getHeaderTitle(): string {
    if (viewMode === 'month') {
      return `${MONTHS[currentMonth]} ${currentYear}`
    }
    if (viewMode === 'week') {
      const weekStart = getWeekStart(selectedDate)
      const weekEnd = getWeekEnd(selectedDate)
      if (weekStart.getMonth() === weekEnd.getMonth()) {
        return `${formatDateShort(weekStart)} \u2013 ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`
      }
      return `${formatDateShort(weekStart)} \u2013 ${formatDateShort(weekEnd)}, ${weekEnd.getFullYear()}`
    }
    // day
    return selectedDate.toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    })
  }

  // Render a deterministic shell on SSR and first client paint so React
  // hydration completes against matching HTML. The post-mount effect flips
  // `mounted` to true after hydration, at which point we render the real
  // calendar with today's actual date.
  if (!mounted) {
    return (
      <div style={{
        background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB',
        padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13,
      }}>
        Loading calendar…
      </div>
    )
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Build month calendar grid (only used in month view)
  const firstDay = new Date(currentYear, currentMonth, 1)
  const lastDay = new Date(currentYear, currentMonth + 1, 0)
  const startOffset = firstDay.getDay()

  const cells: Date[] = []
  for (let i = startOffset; i > 0; i--) {
    cells.push(new Date(currentYear, currentMonth, 1 - i))
  }
  for (let d = 1; d <= lastDay.getDate(); d++) {
    cells.push(new Date(currentYear, currentMonth, d))
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]!
    cells.push(new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1))
  }

  const weeks: Date[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7))
  }

  // Count events for legend
  const typeCounts: Record<string, number> = {}
  events.forEach(ev => {
    typeCounts[ev.event_type] = (typeCounts[ev.event_type] || 0) + 1
  })

  return (
    <div style={{
      background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px',
        background: '#F9FAFB', borderBottom: '1px solid #E5E7EB',
        flexWrap: 'wrap', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={16} color="#035F9E" />
          <button onClick={navigatePrev} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#374151', lineHeight: 1, padding: '2px 6px', borderRadius: 4 }}>
            <ChevronLeft size={16} />
          </button>
          <h3 style={{ fontWeight: 700, fontSize: 15, color: '#111827', minWidth: 180, textAlign: 'center', margin: 0 }}>
            {getHeaderTitle()}
          </h3>
          <button onClick={navigateNext} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#374151', lineHeight: 1, padding: '2px 6px', borderRadius: 4 }}>
            <ChevronRight size={16} />
          </button>
          <button
            onClick={goToday}
            style={{ padding: '3px 10px', fontSize: 11, border: '1px solid #D1D5DB', borderRadius: 5, background: '#fff', cursor: 'pointer', color: '#374151' }}
          >
            Today
          </button>

          {/* View Switcher */}
          <div style={{
            display: 'flex', borderRadius: 6, overflow: 'hidden',
            border: '1px solid #D1D5DB', marginLeft: 4,
          }}>
            {(['month', 'week', 'day'] as CalendarViewMode[]).map((v, i) => (
              <button
                key={v}
                onClick={() => setViewMode(v)}
                style={{
                  padding: '3px 12px', fontSize: 11, fontWeight: 500,
                  border: 'none', cursor: 'pointer',
                  background: viewMode === v ? '#035F9E' : '#fff',
                  color: viewMode === v ? '#fff' : '#374151',
                  borderRight: i < 2 ? '1px solid #D1D5DB' : 'none',
                }}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {loading && <span style={{ fontSize: 11, color: '#9CA3AF' }}>Loading...</span>}
          <MicrosoftConnectButton onStatusChange={handleMicrosoftStatus} />
          {onAddEvent && (
            <button
              onClick={onAddEvent}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                padding: '4px 10px', fontSize: 12, fontWeight: 500,
                background: '#035F9E', color: '#fff', border: 'none',
                borderRadius: 6, cursor: 'pointer',
              }}
            >
              <Plus size={14} /> Add Event
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && !clientId && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px',
          borderBottom: '1px solid #F3F4F6', background: '#FAFBFC',
        }}>
          <select
            value={filterClientId}
            onChange={e => setFilterClientId(e.target.value)}
            style={{ fontSize: 12, padding: '4px 8px', border: '1px solid #D1D5DB', borderRadius: 5, background: '#fff', color: '#374151' }}
          >
            <option value="">All Clients</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={filterEventType}
            onChange={e => setFilterEventType(e.target.value)}
            style={{ fontSize: 12, padding: '4px 8px', border: '1px solid #D1D5DB', borderRadius: 5, background: '#fff', color: '#374151' }}
          >
            <option value="">All Event Types</option>
            {Object.entries(EVENT_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      )}

      {/* ─── Month View ─────────────────────────────────────────────────── */}
      {viewMode === 'month' && (
        <>
          {/* Day headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
            {DAYS.map(d => (
              <div key={d} style={{
                padding: '8px', textAlign: 'center', fontSize: 12,
                fontWeight: 600, color: '#6B7280', background: '#F9FAFB',
                borderBottom: '1px solid #E5E7EB',
              }}>
                {d}
              </div>
            ))}
          </div>

          {/* Weeks */}
          {weeks.map((week, wi) => (
            <div key={wi} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
              {week.map((date, di) => (
                <DayCell
                  key={di}
                  date={date}
                  isCurrentMonth={date.getMonth() === currentMonth}
                  isToday={isSameDay(date, today)}
                  events={getEventsForDate(events, date)}
                  compact={compact}
                  onEventClick={onEventClick}
                />
              ))}
            </div>
          ))}
        </>
      )}

      {/* ─── Week View ─────────────────────────────────────────────────── */}
      {viewMode === 'week' && (
        <WeekView
          selectedDate={selectedDate}
          events={events}
          onEventClick={(ev) => onEventClick?.(ev)}
          compact={compact}
        />
      )}

      {/* ─── Day View ──────────────────────────────────────────────────── */}
      {viewMode === 'day' && (
        <DayView
          selectedDate={selectedDate}
          events={events}
          onEventClick={(ev) => onEventClick?.(ev)}
          compact={compact}
        />
      )}

      {/* Legend */}
      {Object.keys(typeCounts).length > 0 && (
        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: 12, padding: '8px 16px',
          borderTop: '1px solid #E5E7EB', background: '#F9FAFB',
        }}>
          {Object.entries(typeCounts).map(([type, count]) => (
            <span key={type} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6B7280' }}>
              <span style={{
                width: 8, height: 8, borderRadius: '50%',
                background: EVENT_TYPE_COLORS[type] || '#6B7280',
              }} />
              {EVENT_TYPE_LABELS[type] || type} ({count})
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
