'use client'

import { CalendarEvent, DAYS, getWeekStart, isSameDay } from './calendarUtils'
import TimeGrid from './TimeGrid'

interface WeekViewProps {
  selectedDate: Date
  events: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  compact?: boolean
}

export default function WeekView({ selectedDate, events, onEventClick, compact }: WeekViewProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const weekStart = getWeekStart(selectedDate)
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })

  return (
    <div>
      {/* Column headers: Sun 8, Mon 9, ... */}
      <div style={{
        display: 'grid', gridTemplateColumns: '56px repeat(7, 1fr)',
        borderBottom: '1px solid #E5E7EB',
      }}>
        {/* Spacer for time column */}
        <div />
        {dates.map((d, i) => {
          const isToday = isSameDay(d, today)
          return (
            <div
              key={i}
              style={{
                textAlign: 'center', padding: '6px 0',
                borderLeft: '1px solid #E5E7EB',
              }}
            >
              <div style={{
                fontSize: 11, fontWeight: 600,
                color: isToday ? '#035F9E' : '#6B7280',
                textTransform: 'uppercase',
              }}>
                {DAYS[d.getDay()]}
              </div>
              <div style={{
                fontSize: 20, fontWeight: isToday ? 700 : 400,
                color: isToday ? '#fff' : '#111827',
                ...(isToday ? {
                  background: '#035F9E', borderRadius: '50%',
                  width: 32, height: 32, display: 'inline-flex',
                  alignItems: 'center', justifyContent: 'center', lineHeight: 1,
                } : {}),
              }}>
                {d.getDate()}
              </div>
            </div>
          )
        })}
      </div>

      <TimeGrid
        dates={dates}
        events={events}
        onEventClick={onEventClick}
        compact={compact}
      />
    </div>
  )
}
