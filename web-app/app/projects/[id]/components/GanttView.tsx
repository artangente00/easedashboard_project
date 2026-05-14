'use client'

import { useRef, useState, useCallback, useEffect } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GanttTask {
  id: string
  name: string
  status: string
  priority: string
  startDate?: string | null
  dueDate?: string | null
  createdAt?: string | null
  assigneeName?: string | null
  parentTaskId?: string | null
  dependsOnTaskId?: string | null
  estimatedHours?: number | null
  waitingOn?: string | null
  isClientVisible?: boolean | null
  completionPercent?: number | null
}

export interface GanttMilestone {
  id: string
  title: string
  targetDate: string
  achievedAt?: string | null
}

export interface GanttViewProps {
  tasks: GanttTask[]
  milestones?: GanttMilestone[]
  startDate?: string
  endDate?: string
  onTaskClick?: (taskId: string) => void
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  in_progress: '#035F9E',
  IN_PROGRESS: '#035F9E',
  completed:   '#16A34A',
  DONE:        '#16A34A',
  blocked:     '#DC3545',
  BLOCKED:     '#DC3545',
  open:        '#9CA3AF',
  TODO:        '#9CA3AF',
  default:     '#2E75B6',
}

const STATUS_DARK: Record<string, string> = {
  in_progress: '#1D4ED8',
  IN_PROGRESS: '#1D4ED8',
  completed:   '#1E7E34',
  DONE:        '#1E7E34',
  blocked:     '#A71D2A',
  BLOCKED:     '#A71D2A',
  open:        '#6B7280',
  TODO:        '#6B7280',
  default:     '#3A8FAF',
}

const LEFT_COL = 260
const ROW_H    = 38
const HEADER_H = 48
const BAR_H    = 22
const BAR_Y    = (ROW_H - BAR_H) / 2

function getStatusColor(status: string): string {
  return STATUS_COLORS[status] ?? STATUS_COLORS.default ?? '#3A8FAF'
}
function getStatusDark(status: string): string {
  return STATUS_DARK[status] ?? STATUS_DARK.default ?? '#2E7D9F'
}

type Granularity = 'day' | 'week' | 'month'

// ─── Date helpers ─────────────────────────────────────────────────────────────

function parseDate(s: string | null | undefined): Date | null {
  if (!s) return null
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function startOfWeek(d: Date): Date {
  const day = d.getDay()
  return startOfDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() - day))
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

function addWeeks(d: Date, n: number): Date {
  return addDays(d, n * 7)
}

function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1)
}

function diffDays(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

function fmtShort(d: Date, g: Granularity): string {
  if (g === 'day')   return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  if (g === 'week')  return `W${getWeekNumber(d)} ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

function getWeekNumber(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - start.getTime()) / 86400000 + start.getDay() + 1) / 7)
}

function getInitials(name: string | null | undefined): string {
  if (!name) return '?'
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2)
}

// ─── Build column array ───────────────────────────────────────────────────────

function buildColumns(start: Date, end: Date, g: Granularity): Date[] {
  const cols: Date[] = []
  let cur = g === 'day' ? startOfDay(start) : g === 'week' ? startOfWeek(start) : startOfMonth(start)
  const endT = end.getTime()
  while (cur.getTime() <= endT) {
    cols.push(new Date(cur))
    if (g === 'day')   cur = addDays(cur, 1)
    else if (g === 'week')  cur = addWeeks(cur, 1)
    else               cur = addMonths(cur, 1)
  }
  return cols
}

function colWidth(g: Granularity): number {
  if (g === 'day')   return 52
  if (g === 'week')  return 100
  return 90
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function GanttView({ tasks, milestones = [], startDate, endDate, onTaskClick }: GanttViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [granularity, setGranularity] = useState<Granularity>('week')
  const [tooltip, setTooltip] = useState<{ x: number; y: number; task: GanttTask } | null>(null)
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set())

  // ── Determine date range ──────────────────────────────────────────────────

  const today = startOfDay(new Date())

  const tasksWithDates = tasks.filter(t => t.dueDate || t.startDate)

  const autoStart = (() => {
    if (startDate) return startOfDay(new Date(startDate))
    const dates = tasksWithDates.flatMap(t => [parseDate(t.startDate), parseDate(t.dueDate)]).filter(Boolean) as Date[]
    if (!dates.length) return addDays(today, -7)
    return startOfDay(new Date(Math.min(...dates.map(d => d.getTime()))))
  })()

  const autoEnd = (() => {
    if (endDate) return startOfDay(new Date(endDate))
    const dates = tasksWithDates.flatMap(t => [parseDate(t.startDate), parseDate(t.dueDate)]).filter(Boolean) as Date[]
    if (!dates.length) return addDays(today, 14)
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())))
    return addDays(maxDate, 14)
  })()

  const dayRange = diffDays(autoStart, autoEnd)
  const autoGranularity: Granularity = dayRange < 30 ? 'day' : dayRange < 90 ? 'week' : 'month'

  // Sync initial granularity
  useEffect(() => { setGranularity(autoGranularity) }, [autoGranularity])

  const cols = buildColumns(autoStart, autoEnd, granularity)
  const cw   = colWidth(granularity)
  const totalW = cols.length * cw

  // ── Position helpers ──────────────────────────────────────────────────────

  function dateToX(d: Date): number {
    const ratio = (d.getTime() - autoStart.getTime()) / (autoEnd.getTime() - autoStart.getTime())
    return Math.max(0, ratio * totalW)
  }

  const todayX = dateToX(today)

  // ── Scroll to today ───────────────────────────────────────────────────────

  const scrollToToday = useCallback(() => {
    if (!scrollRef.current) return
    scrollRef.current.scrollLeft = Math.max(0, todayX - scrollRef.current.clientWidth / 2)
  }, [todayX])

  useEffect(() => { scrollToToday() }, [scrollToToday])

  // ── Empty state ───────────────────────────────────────────────────────────

  if (tasksWithDates.length === 0 && milestones.length === 0) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#6B7280' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📅</div>
        <div style={{ fontWeight: 600, fontSize: 16, color: '#374151' }}>No tasks with due dates</div>
        <div style={{ marginTop: 6, fontSize: 14 }}>Add due dates to tasks to see the timeline</div>
      </div>
    )
  }

  // ── Build row list (respecting parent/child order) ───────────────────────

  const topLevel = tasks.filter(t => !t.parentTaskId)
  const childrenMap: Record<string, GanttTask[]> = {}
  tasks.forEach(t => {
    if (t.parentTaskId) {
      if (!childrenMap[t.parentTaskId]) childrenMap[t.parentTaskId] = []
      childrenMap[t.parentTaskId]!.push(t)
    }
  })

  const rows: { task: GanttTask; depth: number }[] = []
  function addRows(tList: GanttTask[], depth: number) {
    tList.forEach(t => {
      rows.push({ task: t, depth })
      if (childrenMap[t.id]) addRows(childrenMap[t.id]!, depth + 1)
    })
  }
  addRows(topLevel, 0)

  // ── Dependency arrows ─────────────────────────────────────────────────────

  const idxById = new Map(rows.map(({ task }, i) => [task.id, i]))

  const arrows: { x1: number; y1: number; x2: number; y2: number }[] = []
  rows.forEach(({ task }, i) => {
    if (!task.dependsOnTaskId) return
    const depIdx = idxById.get(task.dependsOnTaskId)
    if (depIdx == null) return
    const depRow = rows[depIdx]
    if (!depRow) return
    const depTask = depRow.task
    const depEnd = parseDate(depTask.dueDate)
    const thisStart = parseDate(task.startDate) ?? parseDate(task.dueDate)
    if (!depEnd || !thisStart) return
    const x1 = dateToX(depEnd)
    const x2 = dateToX(thisStart)
    const y1 = HEADER_H + depIdx * ROW_H + ROW_H / 2
    const y2 = HEADER_H + i * ROW_H + ROW_H / 2
    arrows.push({ x1, y1, x2, y2 })
  })

  const svgH = HEADER_H + rows.length * ROW_H + 20

  // ── Export ────────────────────────────────────────────────────────────────

  const handleExport = () => {
    const style = document.createElement('style')
    style.innerHTML = `@media print { body * { visibility: hidden; } #gantt-print-area, #gantt-print-area * { visibility: visible; } #gantt-print-area { position: fixed; top:0; left:0; width:100%; } }`
    document.head.appendChild(style)
    window.print()
    document.head.removeChild(style)
  }

  return (
    <div style={{ fontFamily: 'inherit', userSelect: 'none' }}>
      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 1, background: '#F3F4F6', borderRadius: 8, padding: 3 }}>
          {(['day', 'week', 'month'] as Granularity[]).map(g => (
            <button
              key={g}
              onClick={() => setGranularity(g)}
              style={{
                padding: '4px 12px', fontSize: 13, borderRadius: 6, border: 'none', cursor: 'pointer',
                background: granularity === g ? '#fff' : 'transparent',
                color: granularity === g ? '#111827' : '#6B7280',
                boxShadow: granularity === g ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                fontWeight: granularity === g ? 600 : 400,
              }}
            >
              {g.charAt(0).toUpperCase() + g.slice(1)}
            </button>
          ))}
        </div>
        <button
          onClick={scrollToToday}
          style={{ padding: '4px 12px', fontSize: 13, borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', cursor: 'pointer', color: '#374151' }}
        >
          Today
        </button>
        <button
          onClick={handleExport}
          style={{ padding: '4px 12px', fontSize: 13, borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', cursor: 'pointer', color: '#374151', marginLeft: 'auto' }}
        >
          Export
        </button>
      </div>

      {/* Main layout */}
      <div id="gantt-print-area" style={{ display: 'flex', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', background: '#fff', position: 'relative' }}>

        {/* Left column */}
        <div style={{ width: LEFT_COL, minWidth: LEFT_COL, borderRight: '1px solid #E5E7EB', flexShrink: 0, zIndex: 2 }}>
          {/* Header */}
          <div style={{ height: HEADER_H, display: 'flex', alignItems: 'center', padding: '0 12px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', fontWeight: 600, fontSize: 13, color: '#374151' }}>
            Task
          </div>
          {/* Rows */}
          {rows.map(({ task, depth }, i) => {
            const statusColor = task.waitingOn && task.waitingOn !== 'NONE' ? '#F97316' : getStatusColor(task.status)
            return (
              <div
                key={task.id}
                style={{
                  height: ROW_H, display: 'flex', alignItems: 'center',
                  padding: `0 8px 0 ${12 + depth * 16}px`,
                  background: i % 2 === 0 ? '#fff' : '#FAFAFA',
                  borderBottom: '1px solid #F3F4F6',
                  gap: 6,
                  overflow: 'hidden',
                }}
              >
                {/* Status dot */}
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
                {/* Name */}
                <span style={{ fontSize: 12, color: '#111827', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={task.name}>
                  {task.name}
                </span>
                {/* Assignee initials */}
                {task.assigneeName && (
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', background: '#1B3A5C',
                    color: '#fff', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, fontWeight: 600,
                  }}>
                    {getInitials(task.assigneeName)}
                  </div>
                )}
              </div>
            )
          })}
          {/* Milestone rows */}
          {milestones.map((m, i) => (
            <div
              key={m.id}
              style={{
                height: ROW_H, display: 'flex', alignItems: 'center', padding: '0 12px',
                background: (rows.length + i) % 2 === 0 ? '#fff' : '#FAFAFA',
                borderBottom: '1px solid #F3F4F6', gap: 6,
              }}
            >
              <span style={{ fontSize: 14 }}>◆</span>
              <span style={{ fontSize: 12, color: '#1B3A5C', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</span>
            </div>
          ))}
        </div>

        {/* Right scrollable area */}
        <div ref={scrollRef} style={{ flex: 1, overflowX: 'auto', overflowY: 'hidden', position: 'relative' }}>
          <svg
            width={totalW}
            height={svgH}
            style={{ display: 'block', minWidth: totalW }}
          >
            {/* Striped row backgrounds */}
            {rows.map((_, i) => (
              <rect
                key={i}
                x={0} y={HEADER_H + i * ROW_H}
                width={totalW} height={ROW_H}
                fill={i % 2 === 0 ? '#fff' : '#FAFAFA'}
              />
            ))}
            {milestones.map((_, i) => (
              <rect
                key={`ms-bg-${i}`}
                x={0} y={HEADER_H + (rows.length + i) * ROW_H}
                width={totalW} height={ROW_H}
                fill={(rows.length + i) % 2 === 0 ? '#fff' : '#FAFAFA'}
              />
            ))}

            {/* Column headers + grid lines */}
            {cols.map((colDate, ci) => {
              const x = ci * cw
              return (
                <g key={ci}>
                  <line x1={x} y1={0} x2={x} y2={svgH} stroke="#F3F4F6" strokeWidth={1} />
                  <text x={x + 4} y={HEADER_H - 10} fontSize={10} fill="#9CA3AF">{fmtShort(colDate, granularity)}</text>
                </g>
              )
            })}

            {/* Header background */}
            <rect x={0} y={0} width={totalW} height={HEADER_H} fill="#F9FAFB" />
            <line x1={0} y1={HEADER_H} x2={totalW} y2={HEADER_H} stroke="#E5E7EB" strokeWidth={1} />

            {/* Re-draw column labels on top */}
            {cols.map((colDate, ci) => {
              const x = ci * cw
              return (
                <text key={`lbl-${ci}`} x={x + 4} y={HEADER_H - 10} fontSize={10} fill="#6B7280">{fmtShort(colDate, granularity)}</text>
              )
            })}

            {/* Today vertical line */}
            {todayX >= 0 && todayX <= totalW && (
              <line
                x1={todayX} y1={HEADER_H}
                x2={todayX} y2={svgH}
                stroke="#DC3545" strokeWidth={1.5} strokeDasharray="4 3"
              />
            )}

            {/* Dependency arrows */}
            {arrows.map((a, i) => (
              <g key={i}>
                <line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="#D1D5DB" strokeWidth={1} markerEnd="url(#arrowhead)" />
              </g>
            ))}
            <defs>
              <marker id="arrowhead" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L6,3 z" fill="#D1D5DB" />
              </marker>
            </defs>

            {/* Task bars */}
            {rows.map(({ task }, rowIdx) => {
              const taskStart = parseDate(task.startDate) ?? parseDate(task.dueDate)
              const taskEnd   = parseDate(task.dueDate) ?? taskStart
              if (!taskStart || !taskEnd) return null

              const x1 = dateToX(startOfDay(taskStart))
              const x2 = dateToX(startOfDay(taskEnd))
              const bw = Math.max(x2 - x1, 4)
              const by = HEADER_H + rowIdx * ROW_H + BAR_Y

              const isWaiting = task.waitingOn && task.waitingOn !== 'NONE'
              const isClientWait = isWaiting && task.waitingOn?.toUpperCase().includes('CLIENT')
              const barColor = isWaiting ? '#F97316' : getStatusColor(task.status)
              const darkColor = isWaiting ? '#D4891F' : getStatusDark(task.status)

              const pct = task.completionPercent ?? 0

              return (
                <g
                  key={task.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onTaskClick?.(task.id)}
                  onMouseEnter={e => {
                    const rect = (e.currentTarget as SVGGElement).closest('svg')!.getBoundingClientRect()
                    setTooltip({ x: e.clientX - rect.left + 10, y: e.clientY - rect.top - 10, task })
                  }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  {/* Bar background */}
                  <rect x={x1} y={by} width={bw} height={BAR_H} rx={4} fill={barColor} opacity={0.9} />
                  {/* Progress fill */}
                  {pct > 0 && (
                    <rect x={x1} y={by} width={bw * pct / 100} height={BAR_H} rx={4} fill={darkColor} />
                  )}
                  {/* CLIENT badge */}
                  {isClientWait && (
                    <text x={x1 + 4} y={by + BAR_H / 2 + 4} fontSize={9} fill="#fff" fontWeight={700}>CLIENT</text>
                  )}
                </g>
              )
            })}

            {/* Milestone diamonds */}
            {milestones.map((m, mi) => {
              const mDate = parseDate(m.targetDate)
              if (!mDate) return null
              const mx = dateToX(startOfDay(mDate))
              const my = HEADER_H + (rows.length + mi) * ROW_H + ROW_H / 2
              const color = m.achievedAt ? '#16A34A' : '#1B3A5C'
              const s = 9
              return (
                <polygon
                  key={m.id}
                  points={`${mx},${my - s} ${mx + s},${my} ${mx},${my + s} ${mx - s},${my}`}
                  fill={color}
                />
              )
            })}

            {/* Tooltip (rendered inside SVG as foreignObject) */}
            {tooltip && (
              <foreignObject x={Math.min(tooltip.x, totalW - 220)} y={Math.max(tooltip.y - 80, 0)} width={210} height={120}>
                <div
                  style={{
                    background: '#1B3A5C', color: '#fff', borderRadius: 8, padding: '10px 14px',
                    fontSize: 12, lineHeight: 1.5, boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                    pointerEvents: 'none',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 13 }}>{tooltip.task.name}</div>
                  {tooltip.task.startDate && <div>Start: {new Date(tooltip.task.startDate).toLocaleDateString()}</div>}
                  {tooltip.task.dueDate && <div>Due: {new Date(tooltip.task.dueDate).toLocaleDateString()}</div>}
                  {tooltip.task.assigneeName && <div>Assignee: {tooltip.task.assigneeName}</div>}
                  {tooltip.task.estimatedHours != null && <div>Est: {tooltip.task.estimatedHours}h</div>}
                </div>
              </foreignObject>
            )}
          </svg>
        </div>
      </div>
    </div>
  )
}
