'use client'

import { CalendarEvent, DAYS, isSameDay } from './calendarUtils'
import TimeGrid from './TimeGrid'

interface DayViewProps {
  selectedDate: Date
  events: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  compact?: boolean
}

export default function DayView({ selectedDate, events, onEventClick, compact }: DayViewProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const isToday = isSameDay(selectedDate, today)

  return (
    <div>
      {/* Day header */}
      <div style={{
        textAlign: 'center', padding: '8px 0',
        borderBottom: '1px solid #E5E7EB',
      }}>
        <div style={{
          fontSize: 12, fontWeight: 600,
          color: isToday ? '#035F9E' : '#6B7280',
          textTransform: 'uppercase',
        }}>
          {DAYS[selectedDate.getDay()]}
        </div>
        <div style={{
          fontSize: 26, fontWeight: isToday ? 700 : 400,
          color: isToday ? '#fff' : '#111827',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          ...(isToday ? {
            background: '#035F9E', borderRadius: '50%',
            width: 40, height: 40, lineHeight: 1,
          } : {}),
        }}>
          {selectedDate.getDate()}
        </div>
      </div>

      <TimeGrid
        dates={[selectedDate]}
        events={events}
        onEventClick={onEventClick}
        compact={compact}
      />
    </div>
  )
}
