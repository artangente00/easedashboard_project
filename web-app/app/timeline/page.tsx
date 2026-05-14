'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import { Calendar, ChevronLeft, ChevronRight, Clock, AlertCircle } from 'lucide-react'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'

interface Task {
  id: string
  name: string
  status: string
  priority: string
  dueDate?: string | null
  clientName?: string | null
  assigneeName?: string | null
  projectName?: string | null
}

const T = {
  navy: '#1B3A5C',
  blue: '#035F9E',
  green: '#16A34A',
  orange: '#F97316',
  red: '#DC3545',
  gray500: '#6B7280',
  gray200: '#E5E7EB',
  gray100: '#F3F4F6',
  gray50: '#F9FAFB',
}

function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function formatWeekLabel(start: Date): string {
  const end = addDays(start, 6)
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', opts)}`
}

function getStatusColor(status: string): string {
  const s = status?.toUpperCase()
  if (s === 'DONE' || s === 'COMPLETED') return T.green
  if (s === 'IN_PROGRESS') return T.blue
  if (s === 'BLOCKED') return T.red
  return T.gray500
}

function getPriorityColor(priority: string): string {
  const p = priority?.toUpperCase()
  if (p === 'CRITICAL') return T.red
  if (p === 'HIGH') return '#B91C1C'
  if (p === 'MEDIUM') return T.orange
  return T.gray500
}

function TimelineContent() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [weekOffset, setWeekOffset] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch('/api/tasks?per_page=200&tab=all-open')
        if (!response.ok) {
          // Surface the failure rather than silently rendering "0 tasks /
          // No tasks due this week" — the audit caught this masking real
          // server errors as a healthy empty state.
          setError(`Could not load tasks (status ${response.status}).`)
          setTasks([])
          return
        }
        const data = await response.json()
        const items = Array.isArray(data) ? data : (data.items ?? data.tasks ?? [])
        setTasks(items)
      } catch (err) {
        console.error('Error fetching tasks:', err)
        setError('Network error while loading tasks. Check your connection and try again.')
        setTasks([])
      } finally {
        setLoading(false)
      }
    }
    fetchTasks()
  }, [reloadKey])

  const now = new Date()
  const baseWeekStart = getWeekStart(now)
  const viewStart = addDays(baseWeekStart, weekOffset * 7)

  // Group tasks into weeks (show 4 weeks at a time)
  const weeks: { label: string; start: Date; end: Date; tasks: Task[] }[] = []
  for (let i = 0; i < 4; i++) {
    const start = addDays(viewStart, i * 7)
    const end = addDays(start, 6)
    const weekTasks = tasks.filter(t => {
      if (!t.dueDate) return false
      const d = new Date(t.dueDate)
      return d >= start && d <= end
    })
    weeks.push({ label: formatWeekLabel(start), start, end, tasks: weekTasks })
  }

  // Tasks with no due date
  const undatedTasks = tasks.filter(t => !t.dueDate)

  // Overdue tasks — past their due date and not yet done. Without this bucket
  // the page renders 0 tasks per week even when many overdue items exist
  // (they all sit before the visible 4-week window).
  const overdueTasks = tasks.filter(t => {
    if (!t.dueDate) return false
    const d = new Date(t.dueDate)
    if (d >= now) return false
    const s = (t.status || '').toUpperCase()
    return s !== 'DONE' && s !== 'COMPLETED' && s !== 'CANCELLED'
  })

  return (
    <div style={{ padding: 24, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Calendar style={{ width: 24, height: 24, color: T.navy }} />
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#111827' }}>Timeline View</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => setWeekOffset(w => w - 4)}
            style={{
              display: 'flex', alignItems: 'center', padding: '6px 12px',
              border: `1px solid ${T.gray200}`, borderRadius: 6, background: 'white',
              cursor: 'pointer', fontSize: 13, color: T.gray500,
            }}
          >
            <ChevronLeft size={16} /> Previous
          </button>
          <button
            onClick={() => setWeekOffset(0)}
            style={{
              padding: '6px 16px', border: `1px solid ${T.gray200}`, borderRadius: 6,
              background: weekOffset === 0 ? T.navy : 'white',
              color: weekOffset === 0 ? 'white' : T.gray500,
              cursor: 'pointer', fontSize: 13, fontWeight: 500,
            }}
          >
            Today
          </button>
          <button
            onClick={() => setWeekOffset(w => w + 4)}
            style={{
              display: 'flex', alignItems: 'center', padding: '6px 12px',
              border: `1px solid ${T.gray200}`, borderRadius: 6, background: 'white',
              cursor: 'pointer', fontSize: 13, color: T.gray500,
            }}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {error ? (
        <div style={{
          background: 'white', borderRadius: 8, border: `1px solid ${T.gray200}`,
          padding: 32, textAlign: 'center',
        }}>
          <AlertCircle size={32} style={{ color: T.red, marginBottom: 8 }} />
          <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 4 }}>
            Couldn’t load timeline
          </div>
          <div style={{ fontSize: 13, color: T.gray500, marginBottom: 16 }}>{error}</div>
          <button
            onClick={() => setReloadKey(k => k + 1)}
            style={{
              padding: '8px 20px', background: T.navy, color: 'white',
              border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500,
            }}
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: T.gray500 }}>Loading timeline...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {overdueTasks.length > 0 && (
            <div style={{
              background: 'white', borderRadius: 8,
              border: `1px solid ${T.red}`, overflow: 'hidden',
            }}>
              <div style={{
                padding: '12px 16px', background: '#FEF2F2',
                borderBottom: `1px solid ${T.gray200}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={14} style={{ color: T.red }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: T.red }}>Overdue</span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
                    background: T.red, color: 'white',
                  }}>
                    PAST DUE
                  </span>
                </div>
                <span style={{ fontSize: 12, color: T.gray500 }}>
                  {overdueTasks.length} task{overdueTasks.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div>
                {overdueTasks.slice(0, 25).map(task => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 16px', borderBottom: `1px solid ${T.gray100}`,
                      cursor: 'pointer',
                    }}
                    onClick={() => window.location.href = `/tasks`}
                  >
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                      background: getStatusColor(task.status),
                    }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#035F9E' }}>
                        {task.name}
                      </span>
                      {task.clientName && (
                        <span style={{ fontSize: 11, color: T.gray500, marginLeft: 8 }}>
                          {task.clientName}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      {task.priority && (
                        <span style={{
                          fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                          color: getPriorityColor(task.priority),
                        }}>
                          {task.priority}
                        </span>
                      )}
                      {task.assigneeName && (
                        <span style={{ fontSize: 11, color: T.gray500 }}>{task.assigneeName}</span>
                      )}
                      {task.dueDate && (
                        <span style={{
                          fontSize: 11, color: T.red, fontWeight: 600,
                        }}>
                          {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {overdueTasks.length > 25 && (
                  <div style={{ padding: '10px 16px', fontSize: 12, color: T.gray500 }}>
                    + {overdueTasks.length - 25} more overdue tasks
                  </div>
                )}
              </div>
            </div>
          )}
          {weeks.map((week, wi) => {
            const isCurrentWeek = week.start <= now && week.end >= now
            return (
              <div key={wi} style={{
                background: 'white', borderRadius: 8,
                border: `1px solid ${isCurrentWeek ? T.blue : T.gray200}`,
                overflow: 'hidden',
              }}>
                <div style={{
                  padding: '12px 16px', background: isCurrentWeek ? '#EFF6FF' : T.gray50,
                  borderBottom: `1px solid ${T.gray200}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: isCurrentWeek ? T.blue : T.navy }}>
                      {week.label}
                    </span>
                    {isCurrentWeek && (
                      <span style={{
                        fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
                        background: T.blue, color: 'white',
                      }}>
                        CURRENT WEEK
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: T.gray500 }}>
                    {week.tasks.length} task{week.tasks.length !== 1 ? 's' : ''}
                  </span>
                </div>
                {week.tasks.length === 0 ? (
                  <div style={{ padding: '16px 20px', color: T.gray500, fontSize: 13 }}>
                    No tasks due this week
                  </div>
                ) : (
                  <div>
                    {week.tasks.map(task => {
                      const overdue = task.dueDate && new Date(task.dueDate) < now &&
                        !['DONE', 'COMPLETED', 'CANCELLED'].includes(task.status?.toUpperCase())
                      return (
                        <div
                          key={task.id}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '10px 16px', borderBottom: `1px solid ${T.gray100}`,
                            cursor: 'pointer',
                          }}
                          onClick={() => window.location.href = `/tasks`}
                        >
                          <div style={{
                            width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                            background: getStatusColor(task.status),
                          }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 13, fontWeight: 500, color: '#035F9E' }}>
                              {task.name}
                            </span>
                            {task.clientName && (
                              <span style={{ fontSize: 11, color: T.gray500, marginLeft: 8 }}>
                                {task.clientName}
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            {task.priority && (
                              <span style={{
                                fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                                color: getPriorityColor(task.priority),
                              }}>
                                {task.priority}
                              </span>
                            )}
                            {task.assigneeName && (
                              <span style={{ fontSize: 11, color: T.gray500 }}>{task.assigneeName}</span>
                            )}
                            {task.dueDate && (
                              <span style={{
                                fontSize: 11, display: 'flex', alignItems: 'center', gap: 3,
                                color: overdue ? T.red : T.gray500,
                                fontWeight: overdue ? 600 : 400,
                              }}>
                                {overdue && <AlertCircle size={11} />}
                                {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}

          {/* Undated tasks */}
          {undatedTasks.length > 0 && (
            <div style={{
              background: 'white', borderRadius: 8,
              border: `1px solid ${T.gray200}`, overflow: 'hidden',
            }}>
              <div style={{
                padding: '12px 16px', background: T.gray50,
                borderBottom: `1px solid ${T.gray200}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={14} style={{ color: T.gray500 }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: T.gray500 }}>No Due Date</span>
                </div>
                <span style={{ fontSize: 12, color: T.gray500 }}>
                  {undatedTasks.length} task{undatedTasks.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div>
                {undatedTasks.slice(0, 10).map(task => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 16px', borderBottom: `1px solid ${T.gray100}`,
                      cursor: 'pointer',
                    }}
                    onClick={() => window.location.href = `/tasks`}
                  >
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                      background: getStatusColor(task.status),
                    }} />
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#035F9E', flex: 1 }}>
                      {task.name}
                    </span>
                    {task.clientName && (
                      <span style={{ fontSize: 11, color: T.gray500 }}>{task.clientName}</span>
                    )}
                  </div>
                ))}
                {undatedTasks.length > 10 && (
                  <div style={{ padding: '10px 16px', fontSize: 12, color: T.gray500 }}>
                    + {undatedTasks.length - 10} more tasks without due dates
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function TimelinePage() {
  return (
    <Layout>
      <PageErrorBoundary pageName="Timeline">
        <TimelineContent />
      </PageErrorBoundary>
    </Layout>
  )
}
