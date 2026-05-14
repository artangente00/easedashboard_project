// ─── Calendar shared types, constants, and helpers ──────────────────────────

export interface CalendarEvent {
  id: string
  client_id: string | null
  client_name?: string
  title: string
  description?: string
  event_type: string
  start_date: string
  end_date?: string
  start_time?: string
  end_time?: string
  all_day: boolean
  source: string
  state?: string
  color?: string
  location?: string
  online_meeting_url?: string
  attendees?: Array<{ email: string; name?: string }>
}

export type CalendarViewMode = 'month' | 'week' | 'day'

export const EVENT_TYPE_COLORS: Record<string, string> = {
  filing_deadline: '#EF4444',
  license_expiration: '#F59E0B',
  mcr_due: '#035F9E',
  sos_filing: '#6366F1',
  obligation_due: '#D97706',
  meeting: '#16A34A',
  custom: '#6B7280',
}

export const EVENT_TYPE_LABELS: Record<string, string> = {
  filing_deadline: 'Filing Deadline',
  license_expiration: 'License Expiration',
  mcr_due: 'MCR Due',
  sos_filing: 'SoS Filing',
  obligation_due: 'Obligation Due',
  meeting: 'Meeting',
  custom: 'Custom',
}

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function getEventColor(event: CalendarEvent): string {
  return event.color || EVENT_TYPE_COLORS[event.event_type] || '#6B7280'
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
}

export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  d.setDate(d.getDate() - d.getDay()) // Sunday
  d.setHours(0, 0, 0, 0)
  return d
}

export function getWeekEnd(date: Date): Date {
  const start = getWeekStart(date)
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  return end
}

export function timeToMinutes(timeStr: string): number {
  const [h = 0, m = 0] = timeStr.split(':').map(Number)
  return h * 60 + (m || 0)
}

export function formatTime12h(timeStr: string): string {
  const [h = 0, m = 0] = timeStr.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${(m || 0).toString().padStart(2, '0')} ${ampm}`
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

export function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function getDateRangeForView(
  view: CalendarViewMode,
  year: number,
  month: number,
  selectedDate: Date,
): { startDate: string; endDate: string } {
  if (view === 'month') {
    return {
      startDate: new Date(year, month, 1).toISOString().split('T')[0] ?? '',
      endDate: new Date(year, month + 1, 0).toISOString().split('T')[0] ?? '',
    }
  }
  if (view === 'week') {
    const weekStart = getWeekStart(selectedDate)
    const weekEnd = getWeekEnd(selectedDate)
    return {
      startDate: weekStart.toISOString().split('T')[0] ?? '',
      endDate: weekEnd.toISOString().split('T')[0] ?? '',
    }
  }
  // day
  const dateStr = selectedDate.toISOString().split('T')[0] ?? ''
  return { startDate: dateStr, endDate: dateStr }
}

export function getEventsForDate(events: CalendarEvent[], d: Date): CalendarEvent[] {
  return events.filter(ev => {
    const sd = new Date(ev.start_date + 'T00:00:00')
    if (ev.end_date) {
      const ed = new Date(ev.end_date + 'T00:00:00')
      return d >= sd && d <= ed
    }
    return isSameDay(sd, d)
  })
}

export function getAllDayEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.filter(ev => ev.all_day || !ev.start_time)
}

export function getTimedEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.filter(ev => !ev.all_day && ev.start_time)
}
