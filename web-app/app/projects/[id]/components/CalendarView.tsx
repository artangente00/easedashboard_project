'use client'

import { useState, useRef, useEffect } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CalendarTask {
  id: string
  name: string
  priority?: string | null
  status?: string | null
  dueDate?: string | null
}

export interface CalendarMilestone {
  id: string
  title: string
  targetDate: string
  achievedAt?: string | null
}

export interface CalendarViewProps {
  tasks: CalendarTask[]
  milestones?: CalendarMilestone[]
  onTaskClick?: (taskId: string) => void
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PRIORITY_COLORS: Record<string, string> = {
  critical: '#DC3545',
  CRITICAL: '#DC3545',
  high:     '#F97316',
  HIGH:     '#F97316',
  medium:   '#035F9E',
  MEDIUM:   '#035F9E',
  low:      '#9CA3AF',
  LOW:      '#9CA3AF',
}

function getPriorityColor(priority: string | null | undefined): string {
  if (!priority) return '#035F9E'
  return PRIORITY_COLORS[priority] ?? '#035F9E'
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

// ─── Popover ─────────────────────────────────────────────────────────────────

function Popover({
  tasks, milestones, date, onClose, onTaskClick
}: {
  tasks: CalendarTask[]
  milestones: CalendarMilestone[]
  date: Date
  onClose: () => void
  onTaskClick?: (id: string) => void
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
        position: 'absolute', top: '100%', left: 0, zIndex: 1000,
        background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10,
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: 12, minWidth: 220, maxWidth: 280,
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 13, color: '#1B3A5C', marginBottom: 8 }}>
        {date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {tasks.map(t => (
          <button
            key={t.id}
            onClick={() => { onTaskClick?.(t.id); onClose() }}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px',
              background: getPriorityColor(t.priority) + '15',
              border: `1px solid ${getPriorityColor(t.priority)}40`,
              borderRadius: 6, cursor: 'pointer', textAlign: 'left', fontSize: 12, color: '#111827',
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: getPriorityColor(t.priority), flexShrink: 0 }} />
            {t.name}
          </button>
        ))}
        {milestones.map(m => (
          <div
            key={m.id}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px',
              background: '#1B3A5C15', border: '1px solid #1B3A5C40',
              borderRadius: 6, fontSize: 12, color: '#1B3A5C', fontWeight: 600,
            }}
          >
            <span>◆</span> {m.title}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── DayCell ─────────────────────────────────────────────────────────────────

function DayCell({
  date, isCurrentMonth, isToday, tasks, milestones, onTaskClick
}: {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  tasks: CalendarTask[]
  milestones: CalendarMilestone[]
  onTaskClick?: (id: string) => void
}) {
  const [showPopover, setShowPopover] = useState(false)
  const isWeekend = date.getDay() === 0 || date.getDay() === 6
  const displayTasks = tasks.slice(0, 3)
  const extraCount = tasks.length - 3

  let bg = '#fff'
  if (isToday) bg = '#1B3A5C'
  else if (isWeekend) bg = '#F9FAFB'
  if (!isCurrentMonth) bg = '#F3F4F6'

  const textColor = isToday ? '#fff' : isCurrentMonth ? '#111827' : '#9CA3AF'

  return (
    <div
      style={{
        background: bg, border: '1px solid #E5E7EB', padding: 6,
        minHeight: 90, position: 'relative', verticalAlign: 'top',
      }}
    >
      {/* Day number */}
      <div style={{
        fontSize: 12, fontWeight: isToday ? 700 : 400,
        color: isToday ? '#fff' : textColor, marginBottom: 4,
      }}>
        {date.getDate()}
      </div>

      {/* Task chips */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {displayTasks.map(t => (
          <button
            key={t.id}
            onClick={() => onTaskClick?.(t.id)}
            style={{
              display: 'block', width: '100%', textAlign: 'left',
              background: getPriorityColor(t.priority),
              color: '#fff', border: 'none', borderRadius: 3,
              fontSize: 10, padding: '2px 5px', cursor: 'pointer',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}
            title={t.name}
          >
            {t.name}
          </button>
        ))}

        {/* Milestone diamonds */}
        {milestones.map(m => (
          <div
            key={m.id}
            style={{ fontSize: 10, color: isToday ? '#fff' : '#1B3A5C', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}
          >
            <span style={{ color: m.achievedAt ? '#16A34A' : (isToday ? '#fff' : '#1B3A5C') }}>◆</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</span>
          </div>
        ))}

        {/* +N more */}
        {extraCount > 0 && (
          <button
            onClick={() => setShowPopover(true)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', fontSize: 10,
              color: isToday ? '#93C5FD' : '#6B7280', textAlign: 'left', padding: '1px 0',
            }}
          >
            +{extraCount} more
          </button>
        )}
      </div>

      {/* Popover */}
      {showPopover && (
        <Popover
          tasks={tasks}
          milestones={milestones}
          date={date}
          onClose={() => setShowPopover(false)}
          onTaskClick={onTaskClick}
        />
      )}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CalendarView({ tasks, milestones = [], onTaskClick }: CalendarViewProps) {
  const today = startOfDay(new Date())
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())

  function prevMonth() {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1) }
    else setCurrentMonth(m => m - 1)
  }
  function nextMonth() {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1) }
    else setCurrentMonth(m => m + 1)
  }
  function goToday() {
    setCurrentYear(today.getFullYear())
    setCurrentMonth(today.getMonth())
  }

  // Build calendar grid
  const firstDay = new Date(currentYear, currentMonth, 1)
  const lastDay  = new Date(currentYear, currentMonth + 1, 0)
  const startOffset = firstDay.getDay() // 0=Sun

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

  // Map tasks to days
  function getTasksForDate(d: Date): CalendarTask[] {
    return tasks.filter(t => {
      if (!t.dueDate) return false
      return isSameDay(startOfDay(new Date(t.dueDate)), d)
    })
  }
  function getMilestonesForDate(d: Date): CalendarMilestone[] {
    return milestones.filter(m => {
      if (!m.targetDate) return false
      return isSameDay(startOfDay(new Date(m.targetDate)), d)
    })
  }

  const weeks: Date[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7))
  }

  return (
    <div style={{ fontFamily: 'inherit', background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={prevMonth} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#374151', lineHeight: 1, padding: '2px 6px', borderRadius: 4 }}>‹</button>
          <h3 style={{ fontWeight: 700, fontSize: 15, color: '#1B3A5C', minWidth: 160, textAlign: 'center', margin: 0 }}>
            {MONTHS[currentMonth]} {currentYear}
          </h3>
          <button onClick={nextMonth} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#374151', lineHeight: 1, padding: '2px 6px', borderRadius: 4 }}>›</button>
        </div>
        <button
          onClick={goToday}
          style={{ padding: '4px 12px', fontSize: 12, border: '1px solid #D1D5DB', borderRadius: 6, background: '#fff', cursor: 'pointer', color: '#374151' }}
        >
          Today
        </button>
      </div>

      {/* Day headers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {DAYS.map(d => (
          <div key={d} style={{ padding: '6px 8px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6B7280', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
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
              tasks={getTasksForDate(date)}
              milestones={getMilestonesForDate(date)}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
