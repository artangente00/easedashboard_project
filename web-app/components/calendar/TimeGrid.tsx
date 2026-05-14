'use client'

import { useEffect, useRef } from 'react'
import {
  CalendarEvent,
  getEventsForDate,
  getAllDayEvents,
  getTimedEvents,
  getEventColor,
  timeToMinutes,
  formatTime12h,
} from './calendarUtils'

const HOUR_HEIGHT = 60 // px per hour row
const HOURS = Array.from({ length: 24 }, (_, i) => i)

interface TimeGridProps {
  dates: Date[]
  events: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  compact?: boolean
}

function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM'
  if (hour < 12) return `${hour} AM`
  if (hour === 12) return '12 PM'
  return `${hour - 12} PM`
}

function calculateTop(ev: CalendarEvent): number {
  if (!ev.start_time) return 0
  const minutes = timeToMinutes(ev.start_time)
  return (minutes / 60) * HOUR_HEIGHT
}

function calculateHeight(ev: CalendarEvent): number {
  if (!ev.start_time || !ev.end_time) return HOUR_HEIGHT // default 1 hour
  const startMin = timeToMinutes(ev.start_time)
  const endMin = timeToMinutes(ev.end_time)
  const durationMin = Math.max(endMin - startMin, 15) // minimum 15 min display
  return (durationMin / 60) * HOUR_HEIGHT
}

/** Lay out overlapping events into side-by-side columns. */
function layoutOverlaps(events: CalendarEvent[]): Map<string, { col: number; totalCols: number }> {
  const result = new Map<string, { col: number; totalCols: number }>()
  if (events.length === 0) return result

  // Sort by start time, then by duration (longer first)
  const sorted = [...events].sort((a, b) => {
    const aStart = a.start_time ? timeToMinutes(a.start_time) : 0
    const bStart = b.start_time ? timeToMinutes(b.start_time) : 0
    if (aStart !== bStart) return aStart - bStart
    const aEnd = a.end_time ? timeToMinutes(a.end_time) : aStart + 60
    const bEnd = b.end_time ? timeToMinutes(b.end_time) : bStart + 60
    return (bEnd - bStart) - (aEnd - aStart)
  })

  // Group overlapping events into clusters
  const clusters: CalendarEvent[][] = []
  let currentCluster: CalendarEvent[] = []
  let clusterEnd = -1

  for (const ev of sorted) {
    const start = ev.start_time ? timeToMinutes(ev.start_time) : 0
    const end = ev.end_time ? timeToMinutes(ev.end_time) : start + 60
    if (currentCluster.length === 0 || start < clusterEnd) {
      currentCluster.push(ev)
      clusterEnd = Math.max(clusterEnd, end)
    } else {
      clusters.push(currentCluster)
      currentCluster = [ev]
      clusterEnd = end
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster)

  // Assign columns within each cluster
  for (const cluster of clusters) {
    const columns: CalendarEvent[][] = []
    for (const ev of cluster) {
      const start = ev.start_time ? timeToMinutes(ev.start_time) : 0
      let placed = false
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c]!
        const last = col[col.length - 1]!
        const lastEnd = last.end_time ? timeToMinutes(last.end_time) : (last.start_time ? timeToMinutes(last.start_time) + 60 : 60)
        if (start >= lastEnd) {
          col.push(ev)
          result.set(ev.id, { col: c, totalCols: 0 })
          placed = true
          break
        }
      }
      if (!placed) {
        columns.push([ev])
        result.set(ev.id, { col: columns.length - 1, totalCols: 0 })
      }
    }
    const totalCols = columns.length
    for (const ev of cluster) {
      const entry = result.get(ev.id)!
      entry.totalCols = totalCols
    }
  }

  return result
}

export default function TimeGrid({ dates, events, onEventClick }: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to 7am on mount
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 7 * HOUR_HEIGHT
    }
  }, [])

  const colCount = dates.length
  const gridCols = `56px repeat(${colCount}, 1fr)`

  // Collect all-day events per date
  const allDayByDate = dates.map(d => {
    const dayEvents = getEventsForDate(events, d)
    return getAllDayEvents(dayEvents)
  })
  const hasAllDay = allDayByDate.some(arr => arr.length > 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* All-day row */}
      {hasAllDay && (
        <div style={{
          display: 'grid', gridTemplateColumns: gridCols,
          borderBottom: '2px solid #E5E7EB',
        }}>
          <div style={{
            padding: '6px 4px', fontSize: 10, color: '#9CA3AF',
            fontWeight: 600, textAlign: 'right', textTransform: 'uppercase',
          }}>
            All day
          </div>
          {allDayByDate.map((dayEvents, i) => (
            <div
              key={i}
              style={{
                borderLeft: '1px solid #E5E7EB', padding: '4px 3px',
                display: 'flex', flexDirection: 'column', gap: 2,
                minHeight: 28,
              }}
            >
              {dayEvents.map(ev => {
                const color = getEventColor(ev)
                return (
                  <div
                    key={ev.id}
                    onClick={() => onEventClick(ev)}
                    style={{
                      fontSize: 11, padding: '2px 6px', borderRadius: 3,
                      background: color + '20', color: color, fontWeight: 500,
                      cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap', borderLeft: `3px solid ${color}`,
                    }}
                    title={ev.title}
                  >
                    {ev.title}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* Scrollable time grid */}
      <div
        ref={scrollRef}
        style={{ overflowY: 'auto', maxHeight: 600 }}
      >
        <div style={{
          display: 'grid', gridTemplateColumns: gridCols,
          position: 'relative',
        }}>
          {/* Hours column */}
          <div>
            {HOURS.map(h => (
              <div
                key={h}
                style={{
                  height: HOUR_HEIGHT, borderBottom: '1px solid #F3F4F6',
                  fontSize: 11, color: '#9CA3AF', paddingRight: 6,
                  textAlign: 'right', paddingTop: 2, boxSizing: 'border-box',
                }}
              >
                {formatHourLabel(h)}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {dates.map((d, colIdx) => {
            const dayEvents = getEventsForDate(events, d)
            const timedEvents = getTimedEvents(dayEvents)
            const layout = layoutOverlaps(timedEvents)

            return (
              <div
                key={colIdx}
                style={{ position: 'relative', borderLeft: '1px solid #E5E7EB' }}
              >
                {/* Hour grid lines */}
                {HOURS.map(h => (
                  <div
                    key={h}
                    style={{
                      height: HOUR_HEIGHT,
                      borderBottom: '1px solid #F3F4F6',
                      boxSizing: 'border-box',
                    }}
                  />
                ))}

                {/* Positioned event blocks (absolute) */}
                {timedEvents.map(ev => {
                  const top = calculateTop(ev)
                  const height = calculateHeight(ev)
                  const color = getEventColor(ev)
                  const pos = layout.get(ev.id) || { col: 0, totalCols: 1 }
                  const widthPct = 100 / pos.totalCols
                  const leftPct = pos.col * widthPct
                  return (
                    <div
                      key={ev.id}
                      onClick={(e) => { e.stopPropagation(); onEventClick(ev) }}
                      style={{
                        position: 'absolute',
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                        top, height: Math.max(height, 22),
                        background: color + '18', borderLeft: `3px solid ${color}`,
                        borderRadius: 4, padding: '2px 6px',
                        fontSize: 11, overflow: 'hidden', cursor: 'pointer',
                        zIndex: 1,
                        display: 'flex', flexDirection: 'column',
                        boxSizing: 'border-box',
                      }}
                      title={ev.title}
                    >
                      <div style={{ fontWeight: 600, color, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', boxSizing: 'border-box', flexShrink: 0 }}>
                        {ev.title}
                      </div>
                      {height >= 36 && ev.start_time && (
                        <div style={{ color: '#6B7280', fontSize: 10, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {formatTime12h(ev.start_time)}
                          {ev.end_time && ` \u2013 ${formatTime12h(ev.end_time)}`}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
