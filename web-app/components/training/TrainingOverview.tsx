'use client'
import React, { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import BackButton from '@/components/BackButton'
import Header from '@/components/Header'
import {
  Users, GraduationCap, BarChart3, AlertCircle, RefreshCw,
  Download, Search, ChevronDown,
} from 'lucide-react'
// directApi removed — use Next.js proxy to include service key

// ── Types ────────────────────────────────────────────────────────────────────
interface CourseBreakdown {
  course_name: string
  total_enrolled: number
  completed: number
  completion_rate: number
}

interface ClientTrainingSummary {
  client_id: string
  client_name: string
  nmls_number: string | null
  talentlms_branch_name: string | null
  total_learners: number
  total_enrollments: number
  completed: number
  not_started: number
  in_progress: number
  never_logged_in: number
  overdue_count: number
  completion_rate: number
  synced_at: string | null
  courses: CourseBreakdown[]
}

interface OverdueLearner {
  client_id: string
  client_name: string
  person_name: string
  person_email: string
  course_name: string
  due_date: string
  days_overdue: number
  status: string
}

interface TrainingOverviewData {
  total_clients: number
  total_learners: number
  total_completed: number
  total_enrollments: number
  avg_completion_rate: number
  never_logged_in_count: number
  never_logged_in_pct: number
  overdue_count: number
  overdue_learner_count: number
  synced_at: string | null
  training_year: number
  clients: ClientTrainingSummary[]
  overdue_learners: OverdueLearner[]
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function rateColor(rate: number): string {
  if (rate >= 80) return '#28A745'
  if (rate >= 60) return '#F5A623'
  return '#DC3545'
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return '--'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ── Skeleton ─────────────────────────────────────────────────────────────────
function Skeleton({ width, height = 20 }: { width: number | string; height?: number }) {
  return (
    <div
      style={{
        width, height, borderRadius: 4,
        background: 'linear-gradient(90deg, #F1F5F9 25%, #E2E8F0 50%, #F1F5F9 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.5s infinite',
      }}
    />
  )
}

// ── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, valueColor, dot }: {
  label: string; value: string | number; sub?: string; valueColor?: string; dot?: boolean
}) {
  return (
    <div style={{
      background: 'white', border: '1px solid #E2E8F0', borderRadius: 8,
      padding: 24, flex: '1 1 180px', minWidth: 160,
    }}>
      <div style={{
        fontSize: 12, fontWeight: 600, color: '#6B7280',
        textTransform: 'uppercase', letterSpacing: '0.05em',
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        {label}
        {dot && <span style={{ color: '#DC3545', fontSize: 14, lineHeight: 1 }}>{'\u25CF'}</span>}
      </div>
      <div style={{
        fontSize: 36, fontWeight: 700, color: valueColor || '#1B3A5C', marginTop: 8,
      }}>
        {value}
      </div>
      {sub && (
        <div style={{
          fontSize: 13, color: valueColor || '#6B7280', marginTop: 4,
        }}>
          {sub}
        </div>
      )}
    </div>
  )
}

// ── Horizontal Bar Chart ─────────────────────────────────────────────────────
function CompletionByBranch({ clients }: { clients: ClientTrainingSummary[] }) {
  const top10 = [...clients]
    .sort((a, b) => b.completion_rate - a.completion_rate)
    .slice(0, 10)

  return (
    <div style={{
      background: 'white', border: '1px solid #E2E8F0', borderRadius: 8,
      padding: 24, flex: '1 1 400px',
    }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C', marginBottom: 16 }}>
        Completion Rate by Branch (Top 10)
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {top10.map(c => {
          const name = (c.talentlms_branch_name || c.client_name || '').slice(0, 14)
          const display = name.length < (c.talentlms_branch_name || c.client_name || '').length
            ? name + '\u2026' : name
          return (
            <div key={c.client_id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                fontSize: 12, color: '#374151', width: 110, flexShrink: 0,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {display}
              </div>
              <div style={{ flex: 1, height: 20, background: '#F1F5F9', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  width: `${Math.min(c.completion_rate, 100)}%`, height: '100%',
                  background: rateColor(c.completion_rate), borderRadius: 4,
                  transition: 'width 0.3s ease',
                }} />
              </div>
              <div style={{
                fontSize: 12, fontWeight: 600, color: rateColor(c.completion_rate),
                width: 44, textAlign: 'right', flexShrink: 0,
              }}>
                {c.completion_rate}%
              </div>
            </div>
          )
        })}
        {top10.length === 0 && (
          <div style={{ fontSize: 13, color: '#94A3B8', textAlign: 'center', padding: 20 }}>
            No branch data available
          </div>
        )}
      </div>
    </div>
  )
}

// ── Activity Chart (weekly) ──────────────────────────────────────────────────
interface ActivityWeek { week: string; completions: number; logins: number }

function TrainingActivityChart() {
  const [activity, setActivity] = useState<ActivityWeek[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch('/api/training/activity')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setActivity(d)
        else setError(true)
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  const maxVal = Math.max(1, ...activity.map(w => Math.max(w.completions, w.logins)))

  return (
    <div style={{
      background: 'white', border: '1px solid #E2E8F0', borderRadius: 8,
      padding: 24, flex: '1 1 400px',
    }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C', marginBottom: 16 }}>
        Training Activity (Last 8 Weeks)
      </div>
      <div style={{
        display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around',
        height: 160, padding: '0 8px',
      }}>
        {loading ? (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100%', width: '100%', color: '#94A3B8', fontSize: 13,
          }}>
            Loading activity data...
          </div>
        ) : error ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            height: '100%', width: '100%', gap: 8,
          }}>
            <AlertCircle style={{ width: 24, height: 24, color: '#DC3545' }} />
            <span style={{ color: '#DC3545', fontSize: 13, fontWeight: 500 }}>
              Unable to load activity data
            </span>
            <span style={{ color: '#94A3B8', fontSize: 12 }}>
              Please try refreshing the page
            </span>
          </div>
        ) : activity.length === 0 ? (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100%', width: '100%', color: '#94A3B8', fontSize: 13,
          }}>
            No activity data yet
          </div>
        ) : (
          activity.map((w, i) => (
            <div key={i} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
              flex: 1,
            }}>
              <div style={{
                display: 'flex', gap: 2, alignItems: 'flex-end', height: 140,
              }}>
                <div
                  title={`${w.completions} completions`}
                  style={{
                    width: 14, borderRadius: '3px 3px 0 0', background: '#28A745',
                    height: `${Math.max(4, (w.completions / maxVal) * 130)}px`,
                    transition: 'height 0.3s ease',
                  }}
                />
                <div
                  title={`${w.logins} logins`}
                  style={{
                    width: 14, borderRadius: '3px 3px 0 0', background: '#93C5FD',
                    height: `${Math.max(4, (w.logins / maxVal) * 130)}px`,
                    transition: 'height 0.3s ease',
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 8, padding: '0 4px' }}>
        {activity.map((w, i) => (
          <div key={i} style={{ fontSize: 10, color: '#94A3B8', textAlign: 'center', flex: 1 }}>{w.week}</div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 12, justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: '#28A745' }} />
          <span style={{ fontSize: 11, color: '#6B7280' }}>Completions</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: '#93C5FD' }} />
          <span style={{ fontSize: 11, color: '#6B7280' }}>Logins</span>
        </div>
      </div>
    </div>
  )
}

// ── Client Card ──────────────────────────────────────────────────────────────
function ClientCard({ client }: { client: ClientTrainingSummary }) {
  const router = useRouter()
  return (
    <div
      style={{
        background: 'white', border: '1px solid #E2E8F0', borderRadius: 8,
        padding: 20, cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s',
      }}
      onClick={() => router.push(`/clients/${client.client_id}?tab=training`)}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'
        ;(e.currentTarget as HTMLElement).style.borderColor = '#CBD5E1'
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.boxShadow = 'none'
        ;(e.currentTarget as HTMLElement).style.borderColor = '#E2E8F0'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{
            fontWeight: 700, color: '#1B3A5C', fontSize: 15,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {client.client_name}
          </div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
            {client.nmls_number ? `NMLS #${client.nmls_number}` : 'No NMLS'} {'\u00B7'} {client.total_learners} learner{client.total_learners !== 1 ? 's' : ''}
          </div>
        </div>
        <div style={{
          fontSize: 24, fontWeight: 700, color: rateColor(client.completion_rate),
          flexShrink: 0, marginLeft: 12,
        }}>
          {client.completion_rate}%
        </div>
      </div>
      {/* Overall progress bar */}
      <div style={{ background: '#F1F5F9', borderRadius: 4, height: 8, marginTop: 12 }}>
        <div style={{
          width: `${Math.min(client.completion_rate, 100)}%`,
          background: rateColor(client.completion_rate),
          borderRadius: 4, height: '100%',
          transition: 'width 0.3s ease',
        }} />
      </div>
      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 6 }}>
        {client.completed} of {client.total_enrollments} course enrollments completed
      </div>
      {/* Per-course breakdown */}
      {client.courses && client.courses.length > 0 && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {client.courses.map((course, i) => {
            const name = course.course_name.length > 30
              ? course.course_name.slice(0, 28) + '\u2026'
              : course.course_name
            return (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                  <span style={{ fontSize: 11, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, marginRight: 8 }}
                    title={course.course_name}>
                    {name}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: rateColor(course.completion_rate), flexShrink: 0 }}>
                    {course.completion_rate}%
                  </span>
                </div>
                <div style={{ background: '#F1F5F9', borderRadius: 3, height: 4 }}>
                  <div style={{
                    width: `${Math.min(course.completion_rate, 100)}%`,
                    background: rateColor(course.completion_rate),
                    borderRadius: 3, height: '100%',
                  }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
      {client.never_logged_in > 0 && (
        <div style={{ fontSize: 11, color: '#DC3545', marginTop: 8 }}>
          {client.never_logged_in} of {client.total_learners} never logged in
        </div>
      )}
      {client.overdue_count > 0 && (
        <div style={{ fontSize: 11, color: '#F5A623', marginTop: 2 }}>
          {client.overdue_count} overdue
        </div>
      )}
    </div>
  )
}

// ── Overdue Table ────────────────────────────────────────────────────────────
function OverdueTable({ learners }: { learners: OverdueLearner[] }) {
  return (
    <div style={{
      background: 'white', border: '1px solid #E2E8F0', borderRadius: 8, overflow: 'hidden',
    }}>
      <div style={{
        padding: '16px 20px', borderBottom: '1px solid #E2E8F0',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <AlertCircle style={{ width: 16, height: 16, color: '#DC3545' }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C' }}>Overdue Learners</span>
        {learners.length > 0 && (
          <span style={{
            fontSize: 11, fontWeight: 600, color: 'white', background: '#DC3545',
            borderRadius: 10, padding: '1px 8px',
          }}>
            {learners.length}
          </span>
        )}
      </div>
      {learners.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
          No learners are overdue. All course expirations are current.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
                {['Branch', 'Learner', 'Course', 'Due Date', 'Action'].map(h => (
                  <th key={h} style={{
                    padding: '10px 16px', textAlign: 'left', fontWeight: 600,
                    color: '#374151', fontSize: 11, textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {learners.map((l, i) => (
                <tr key={`${l.person_email}-${l.course_name}-${i}`} style={{ borderBottom: '1px solid #E5E7EB' }}>
                  <td style={{ padding: '10px 16px', fontSize: 13, color: '#374151' }}>{l.client_name}</td>
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>{l.person_name}</div>
                    <div style={{ fontSize: 11, color: '#9CA3AF' }}>{l.person_email}</div>
                  </td>
                  <td style={{ padding: '10px 16px', fontSize: 13, color: '#374151' }}>{l.course_name}</td>
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ fontSize: 13, color: '#DC3545', fontWeight: 500 }}>{fmtDate(l.due_date)}</div>
                    <div style={{ fontSize: 11, color: '#DC3545' }}>{l.days_overdue}d overdue</div>
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <button
                      disabled
                      style={{
                        fontSize: 11, fontWeight: 500, color: '#94A3B8',
                        background: '#F1F5F9', border: '1px solid #E2E8F0',
                        borderRadius: 4, padding: '4px 10px', cursor: 'not-allowed',
                      }}
                    >
                      Send Reminder
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────
export function TrainingOverview() {
  const [data, setData] = useState<TrainingOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('az')
  const currentYear = new Date().getFullYear()
  const [yearFilter, setYearFilter] = useState(currentYear)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/training/overview?year=${yearFilter}`)
      .then(r => r.json())
      .then(d => {
        if (d?.error) throw new Error(d.error)
        setData(d)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [yearFilter])

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/training/sync-all', { method: 'POST' })
      const result = await res.json()
      if (result?.ok) {
        // Poll for updated data after giving sync time to process
        const poll = async (retries: number) => {
          if (retries <= 0) { setSyncing(false); return }
          await new Promise(r => setTimeout(r, 5000))
          try {
            const fresh = await fetch(`/api/training/overview?year=${yearFilter}`).then(r => r.json())
            if (fresh && !fresh.error) {
              setData(fresh)
              setSyncing(false)
            } else {
              poll(retries - 1)
            }
          } catch {
            poll(retries - 1)
          }
        }
        poll(12) // poll up to 60 seconds
      } else {
        setSyncing(false)
      }
    } catch {
      setSyncing(false)
    }
  }

  const handleExport = () => {
    window.print()
  }

  // Filter + sort clients
  const filteredClients = useMemo(() => {
    if (!data?.clients) return []
    let list = [...data.clients]

    // Search
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(c =>
        c.client_name.toLowerCase().includes(q) ||
        (c.talentlms_branch_name || '').toLowerCase().includes(q) ||
        (c.nmls_number || '').includes(q)
      )
    }

    // Status filter
    if (statusFilter === 'at_risk') {
      list = list.filter(c => c.completion_rate < 60 && c.total_learners > 0)
    } else if (statusFilter === 'on_track') {
      list = list.filter(c => c.completion_rate >= 60)
    } else if (statusFilter === 'no_data') {
      list = list.filter(c => c.total_learners === 0)
    }

    // Sort
    if (sortBy === 'az') list.sort((a, b) => a.client_name.localeCompare(b.client_name))
    else if (sortBy === 'lowest') list.sort((a, b) => a.completion_rate - b.completion_rate)
    else if (sortBy === 'highest') list.sort((a, b) => b.completion_rate - a.completion_rate)
    else if (sortBy === 'overdue') list.sort((a, b) => b.overdue_count - a.overdue_count)

    return list
  }, [data?.clients, search, statusFilter, sortBy])

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Skeleton width={300} height={28} />
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} style={{ flex: '1 1 180px', minWidth: 160 }}>
              <Skeleton width="100%" height={100} />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <Skeleton width="50%" height={280} />
          <Skeleton width="50%" height={280} />
        </div>
        <Skeleton width="100%" height={40} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} width="100%" height={140} />
          ))}
        </div>
        <style>{`@keyframes shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }`}</style>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <AlertCircle style={{ width: 32, height: 32, color: '#DC3545', margin: '0 auto 12px' }} />
        <div style={{ fontSize: 15, fontWeight: 600, color: '#374151' }}>Failed to load training data</div>
        <div style={{ fontSize: 13, color: '#9CA3AF', marginTop: 4 }}>{error}</div>
      </div>
    )
  }

  const syncedStr = data?.synced_at
    ? new Date(data.synced_at).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit',
      })
    : null

  const trainingActions = (
    <div style={{ display: 'flex', gap: 8 }}>
      <button
        onClick={handleExport}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '8px 16px', background: 'white', border: '1px solid #D1D5DB',
          borderRadius: 6, fontSize: 13, color: '#374151', cursor: 'pointer',
          fontWeight: 500,
        }}
      >
        <Download style={{ width: 14, height: 14 }} />
        Export Report
      </button>
      <button
        onClick={handleSync}
        disabled={syncing}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '8px 16px', background: '#035F9E', border: 'none',
          borderRadius: 6, fontSize: 13, color: 'white', cursor: syncing ? 'not-allowed' : 'pointer',
          fontWeight: 500, opacity: syncing ? 0.7 : 1,
        }}
      >
        <RefreshCw style={{ width: 14, height: 14, animation: syncing ? 'spin 1s linear infinite' : 'none' }} />
        {syncing ? 'Syncing...' : 'Sync All Clients'}
      </button>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <Header
        title="Training Overview"
        subtitle={`All ${data?.total_clients || 0} clients${syncedStr ? ` · TalentLMS synced ${syncedStr}` : ''}`}
        actions={trainingActions}
      />
      <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 20, flex: 1, overflowY: 'auto' }}>

      {/* ── KPI Cards ── */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <KpiCard label="Total Clients" value={data?.total_clients || 0} sub="Active branches" />
        <KpiCard label="Total Learners" value={data?.total_learners || 0} sub="Across all branches" />
        <KpiCard
          label="Avg Completion"
          value={`${(data?.avg_completion_rate || 0).toFixed(1)}%`}
          sub={`${data?.total_completed || 0} of ${data?.total_enrollments || 0} enrollments complete`}
          valueColor={rateColor(data?.avg_completion_rate || 0)}
        />
        <KpiCard
          label="Overdue Courses"
          value={data?.overdue_count || 0}
          sub={`${data?.overdue_learner_count || 0} learner${(data?.overdue_learner_count || 0) !== 1 ? 's' : ''} affected`}
          dot
        />
        <KpiCard
          label="Never Logged In"
          value={data?.never_logged_in_count || 0}
          valueColor="#DC3545"
          sub={`${(data?.never_logged_in_pct || 0).toFixed(1)}% of all learners`}
        />
      </div>

      {/* ── Charts Row ── */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <CompletionByBranch clients={data?.clients || []} />
        <TrainingActivityChart />
      </div>

      {/* ── Search + Filter + Sort ── */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 360 }}>
          <Search style={{
            position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
            width: 14, height: 14, color: '#9CA3AF',
          }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search branches..."
            style={{
              width: '100%', paddingLeft: 32, paddingRight: 12,
              paddingTop: 8, paddingBottom: 8,
              border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 13,
              outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>
        <div style={{ position: 'relative' }}>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 32px 8px 12px', border: '1px solid #D1D5DB',
              borderRadius: 6, fontSize: 13, color: '#374151', background: 'white',
              appearance: 'none', cursor: 'pointer',
            }}
          >
            <option value="">All Statuses</option>
            <option value="at_risk">At Risk</option>
            <option value="on_track">On Track</option>
            <option value="no_data">No Data</option>
          </select>
          <ChevronDown style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            width: 14, height: 14, color: '#9CA3AF', pointerEvents: 'none',
          }} />
        </div>
        <div style={{ position: 'relative' }}>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{
              padding: '8px 32px 8px 12px', border: '1px solid #D1D5DB',
              borderRadius: 6, fontSize: 13, color: '#374151', background: 'white',
              appearance: 'none', cursor: 'pointer',
            }}
          >
            <option value="az">Sort: A-Z</option>
            <option value="lowest">Lowest Completion</option>
            <option value="highest">Highest Completion</option>
            <option value="overdue">Most Overdue</option>
          </select>
          <ChevronDown style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            width: 14, height: 14, color: '#9CA3AF', pointerEvents: 'none',
          }} />
        </div>
        <div style={{ position: 'relative' }}>
          <select
            value={yearFilter}
            onChange={e => setYearFilter(Number(e.target.value))}
            style={{
              padding: '8px 32px 8px 12px', border: '1px solid #D1D5DB',
              borderRadius: 6, fontSize: 13, color: '#374151', background: 'white',
              appearance: 'none', cursor: 'pointer',
            }}
          >
            {[currentYear, currentYear - 1, currentYear - 2].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <ChevronDown style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            width: 14, height: 14, color: '#9CA3AF', pointerEvents: 'none',
          }} />
        </div>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9CA3AF' }}>
          {filteredClients.length} client{filteredClients.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Client Cards Grid ── */}
      {filteredClients.length === 0 ? (
        <div style={{
          padding: 40, textAlign: 'center', color: '#94A3B8', fontSize: 13,
          background: 'white', border: '1px solid #E2E8F0', borderRadius: 8,
        }}>
          No clients match the current filters.
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 16,
        }}>
          {filteredClients.map(c => <ClientCard key={c.client_id} client={c} />)}
        </div>
      )}

      {/* ── Overdue Learners Table ── */}
      <OverdueTable learners={data?.overdue_learners || []} />

      <style>{`
        @keyframes shimmer { 0% { background-position: 200% 0 } 100% { background-position: -200% 0 } }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
      </div>
    </div>
  )
}
