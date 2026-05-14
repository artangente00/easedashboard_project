'use client'

import { useState, useEffect, useCallback } from 'react'
import { AlertTriangle, CheckCircle2, Clock, ChevronRight, TrendingUp } from 'lucide-react'
import HealthScoreBreakdown from './HealthScoreBreakdown'
import ClientTabHeader from './ClientTabHeader'

// ─── Types ───────────────────────────────────────────────────────────────────

interface OverviewViewProps {
  clientId: string
}

interface Dimension {
  score: number
  weight: number
  label: string
  detail: string
  data_available: boolean
}

interface HealthScoreData {
  client_id: string
  score: number
  grade: string
  computed_at: string
  dimensions: Record<string, Dimension>
}

interface Deadline {
  id: string
  label: string
  module: string
  dueDate: Date
  status: 'overdue' | 'urgent' | 'upcoming'
  link: string
}

interface TaskItem {
  id: string
  due_date?: string
  status?: string
  priority?: string
  title?: string
  description?: string
}

interface ObligationItem {
  id: string
  due_date?: string
  obligation_type?: string
  state?: string
  status?: string
}

interface FilingItem {
  id: string
  due_date?: string
  filing_type?: string
  state?: string
  filing_source?: string
  status?: string
}

// ─── Constants ───────────────────────────────────────────────────────────────

const statusColor: Record<string, string> = {
  good: '#28A745',
  watch: '#F5A623',
  critical: '#DC3545',
  'no-data': '#9CA3AF',
}

const statusLabel: Record<string, string> = {
  good: 'Good',
  watch: 'Watch',
  critical: 'Action Needed',
  'no-data': 'No Data',
}

const dimensionTabLink: Record<string, string> = {
  license_status: '?tab=ccc',
  open_issues: '?tab=tasks',
  training: '?tab=training',
  policies: '?tab=modules',
  bsa_audit: '?tab=modules',
  consumer_complaints: '?tab=modules',
  sar_compliance: '?tab=modules',
  onboarding: '?tab=company-profile',
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function statusFromScore(score: number, dataAvailable: boolean): 'good' | 'watch' | 'critical' | 'no-data' {
  if (!dataAvailable) return 'no-data'
  if (score >= 80) return 'good'
  if (score >= 60) return 'watch'
  return 'critical'
}

function deadlineStatus(dueDate: Date): 'overdue' | 'urgent' | 'upcoming' {
  const now = new Date()
  const diffDays = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  if (diffDays < 0) return 'overdue'
  if (diffDays < 30) return 'urgent'
  return 'upcoming'
}

const COMPLETED_STATUSES = new Set(['completed', 'done', 'cancelled', 'closed'])

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <h3 style={{
        fontSize: 14, fontWeight: 700, color: '#1B3A5C', margin: 0,
        textTransform: 'uppercase', letterSpacing: '0.05em',
      }}>{title}</h3>
      {subtitle && (
        <p style={{ fontSize: 12, color: '#9CA3AF', margin: '2px 0 0' }}>{subtitle}</p>
      )}
    </div>
  )
}

function SkeletonRect({ width = '100%', height = 16, radius = 6, style = {} }: {
  width?: string | number; height?: number; radius?: number; style?: React.CSSProperties
}) {
  return (
    <div style={{
      width, height, borderRadius: radius,
      background: 'linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%)',
      backgroundSize: '200% 100%',
      animation: 'skeletonPulse 1.5s ease-in-out infinite',
      ...style,
    }} />
  )
}

// ─── Section 2: Module Status Cards ──────────────────────────────────────────

function ModuleStatusCards({ data, loading, error }: { data: HealthScoreData | null; loading: boolean; error: boolean }) {
  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 16px' }}>
            <SkeletonRect height={14} width="60%" style={{ marginBottom: 10 }} />
            <SkeletonRect height={12} width="80%" style={{ marginBottom: 8 }} />
            <SkeletonRect height={11} width="40%" />
          </div>
        ))}
      </div>
    )
  }

  if (error || !data?.dimensions) {
    return (
      <div style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: 13, padding: '16px 0' }}>
        Could not load module status.
      </div>
    )
  }

  const dims = Object.entries(data.dimensions)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
      {dims.map(([key, dim]) => {
        const status = statusFromScore(dim.score, dim.data_available)
        const link = dimensionTabLink[key] || '?tab=overview'
        return (
          <div key={key} style={{
            background: 'white', border: '1px solid #e5e7eb', borderRadius: 8,
            padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C' }}>{dim.label}</span>
              <span style={{
                display: 'flex', alignItems: 'center', gap: 4, fontSize: 11,
                color: statusColor[status], fontWeight: 600,
              }}>
                <span style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: statusColor[status], display: 'inline-block', flexShrink: 0,
                }} />
                {statusLabel[status]}
              </span>
            </div>
            <div style={{ fontSize: 12, color: '#6B7280', lineHeight: '1.4' }}>{dim.detail}</div>
            <a href={link} style={{ fontSize: 11, color: '#035F9E', textDecoration: 'none', marginTop: 2 }}>
              View →
            </a>
          </div>
        )
      })}
    </div>
  )
}

// ─── Section 3: Critical Deadlines ───────────────────────────────────────────

function CriticalDeadlines({ clientId }: { clientId: string }) {
  const [deadlines, setDeadlines] = useState<Deadline[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const [obligationsData, filingsData, tasksData] = await Promise.all([
          fetch(`/api/clients/${clientId}/obligations`).then(r => r.json()).catch(() => ({ items: [] })),
          fetch(`/api/clients/${clientId}/filings`).then(r => r.json()).catch(() => ({ items: [] })),
          fetch(`/api/tasks?clientId=${clientId}&limit=50`).then(r => r.json()).catch(() => ({ items: [] })),
        ])

        const all: Deadline[] = []

        const obligations: ObligationItem[] = obligationsData?.items || []
        for (const o of obligations) {
          if (!o.due_date) continue
          const dueDate = new Date(o.due_date)
          if (isNaN(dueDate.getTime())) continue
          all.push({
            id: `obl-${o.id}`,
            label: [o.obligation_type, o.state].filter(Boolean).join(' — ') || 'Obligation',
            module: 'Obligations',
            dueDate,
            status: deadlineStatus(dueDate),
            link: '?tab=modules',
          })
        }

        const filings: FilingItem[] = filingsData?.items || (Array.isArray(filingsData) ? filingsData : [])
        for (const f of filings) {
          if (!f.due_date) continue
          const dueDate = new Date(f.due_date)
          if (isNaN(dueDate.getTime())) continue
          all.push({
            id: `fil-${f.id}`,
            label: [f.filing_type || f.filing_source, f.state].filter(Boolean).join(' — ') || 'Filing',
            module: 'Filings',
            dueDate,
            status: deadlineStatus(dueDate),
            link: '?tab=modules',
          })
        }

        const tasks: TaskItem[] = tasksData?.items || (Array.isArray(tasksData) ? tasksData : [])
        for (const t of tasks) {
          if (!t.due_date) continue
          if (t.status && COMPLETED_STATUSES.has(t.status.toLowerCase())) continue
          const dueDate = new Date(t.due_date)
          if (isNaN(dueDate.getTime())) continue
          all.push({
            id: `tsk-${t.id}`,
            label: t.title || t.description || 'Task',
            module: 'Tasks',
            dueDate,
            status: deadlineStatus(dueDate),
            link: '?tab=tasks',
          })
        }

        all.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
        setDeadlines(all.slice(0, 5))
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [clientId])

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
            <SkeletonRect width={56} height={48} radius={6} style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <SkeletonRect height={13} width="70%" style={{ marginBottom: 6 }} />
              <SkeletonRect height={11} width="40%" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: 13, padding: '16px 0' }}>
        Could not load deadlines.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {deadlines.map(d => (
        <div key={d.id} style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '10px 0', borderBottom: '1px solid #f3f4f6',
        }}>
          {/* Date column */}
          <div style={{
            width: 56, flexShrink: 0, textAlign: 'center',
            background: d.status === 'overdue' ? '#FEE2E2' : d.status === 'urgent' ? '#FEF3C7' : '#F0FDF4',
            borderRadius: 6, padding: '4px 0',
          }}>
            <div style={{
              fontSize: 16, fontWeight: 800,
              color: d.status === 'overdue' ? '#DC3545' : d.status === 'urgent' ? '#D97706' : '#28A745',
            }}>
              {d.dueDate.getDate()}
            </div>
            <div style={{ fontSize: 10, color: '#6B7280' }}>
              {d.dueDate.toLocaleString('en-US', { month: 'short' })}
            </div>
          </div>

          {/* Label + module */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#1B3A5C', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {d.label}
            </div>
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{d.module}</div>
          </div>

          {/* Status badge */}
          <span style={{
            fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, whiteSpace: 'nowrap',
            background: d.status === 'overdue' ? '#FEE2E2' : d.status === 'urgent' ? '#FEF3C7' : '#F0FDF4',
            color: d.status === 'overdue' ? '#DC3545' : d.status === 'urgent' ? '#D97706' : '#16A34A',
          }}>
            {d.status === 'overdue' ? 'Overdue' : d.status === 'urgent' ? 'Due Soon' : 'Upcoming'}
          </span>
        </div>
      ))}
      {deadlines.length === 0 && (
        <div style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: 13, padding: '16px 0' }}>
          No upcoming deadlines found.
        </div>
      )}
    </div>
  )
}

// ─── Section 4: Tasks by Priority ────────────────────────────────────────────

function TasksByPriority({ clientId }: { clientId: string }) {
  const [counts, setCounts] = useState({ p1: 0, p2: 0, p3: 0, p4: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    async function load() {
      try {
        // Try the stats endpoint first; fall back to manual grouping
        const stats = await fetch(`/api/tasks/stats?clientId=${clientId}`)
          .then(r => r.ok ? r.json() : null)
          .catch(() => null)

        if (stats && (stats.by_priority || stats.priority_breakdown)) {
          const pb = stats.by_priority || stats.priority_breakdown
          setCounts({
            p1: pb.p1 ?? pb.critical ?? pb['P1'] ?? 0,
            p2: pb.p2 ?? pb.high ?? pb['P2'] ?? 0,
            p3: pb.p3 ?? pb.medium ?? pb['P3'] ?? 0,
            p4: pb.p4 ?? pb.low ?? pb['P4'] ?? 0,
          })
          setTotal(stats.total ?? 0)
        } else {
          // Fall back to fetching tasks and grouping manually
          const data = await fetch(`/api/tasks?clientId=${clientId}&limit=200`)
            .then(r => r.json())
            .catch(() => ({ items: [] }))
          const tasks: TaskItem[] = data?.items || (Array.isArray(data) ? data : [])
          const open = tasks.filter(t => t.status && !COMPLETED_STATUSES.has(t.status.toLowerCase()))
          const p = { p1: 0, p2: 0, p3: 0, p4: 0 }
          for (const t of open) {
            const pri = (t.priority || '').toLowerCase()
            if (pri === 'p1' || pri === 'critical') p.p1++
            else if (pri === 'p2' || pri === 'high') p.p2++
            else if (pri === 'p3' || pri === 'medium') p.p3++
            else if (pri === 'p4' || pri === 'low') p.p4++
          }
          setCounts(p as any)
          setTotal(open.length)
        }
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [clientId])

  const priorities = [
    { label: 'P1 — Critical', count: counts.p1, color: '#DC3545', bg: '#FEE2E2', key: 'p1' },
    { label: 'P2 — High',     count: counts.p2, color: '#F5A623', bg: '#FEF3C7', key: 'p2' },
    { label: 'P3 — Medium',   count: counts.p3, color: '#035F9E', bg: '#EFF6FF', key: 'p3' },
    { label: 'P4 — Low',      count: counts.p4, color: '#9CA3AF', bg: '#F9FAFB', key: 'p4' },
  ]

  if (loading) {
    return (
      <div style={{ display: 'flex', gap: 12 }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{ flex: 1, background: '#f3f4f6', borderRadius: 8, padding: '14px 16px', textAlign: 'center' }}>
            <SkeletonRect height={28} width={40} style={{ margin: '0 auto 8px' }} />
            <SkeletonRect height={11} width="80%" style={{ margin: '0 auto' }} />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: 13, padding: '16px 0' }}>
        Could not load task data.
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        {priorities.map(p => (
          <div
            key={p.key}
            style={{ flex: 1, background: p.bg, borderRadius: 8, padding: '14px 16px', textAlign: 'center', cursor: 'pointer' }}
            onClick={() => { window.location.href = `?tab=tasks&priority=${p.key}` }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, color: p.color }}>{p.count}</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>{p.label}</div>
          </div>
        ))}
      </div>
      <div style={{ textAlign: 'right' }}>
        <a href="?tab=tasks" style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 12, color: '#035F9E', textDecoration: 'none', fontWeight: 500,
        }}>
          View all tasks
          <ChevronRight size={14} />
        </a>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function OverviewView({ clientId }: OverviewViewProps) {
  // Lift health data fetch to parent — shared by HealthScoreBreakdown and ModuleStatusCards
  const [healthData, setHealthData] = useState<HealthScoreData | null>(null)
  const [healthLoading, setHealthLoading] = useState(true)
  const [healthError, setHealthError] = useState(false)

  const fetchHealthData = useCallback((bust?: boolean) => {
    if (!clientId) return
    const url = bust
      ? `/api/clients/${clientId}/health-score?bust=${Date.now()}`
      : `/api/clients/${clientId}/health-score`
    setHealthError(false)
    fetch(url)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => { setHealthData(d); setHealthLoading(false) })
      .catch(() => { setHealthError(true); setHealthLoading(false) })
  }, [clientId])

  useEffect(() => {
    fetchHealthData()
  }, [fetchHealthData])

  const handleHealthRefresh = useCallback(() => {
    setHealthLoading(true)
    fetchHealthData(true)
  }, [fetchHealthData])

  return (
    <>
      {/* Skeleton pulse keyframes */}
      <style>{`
        @keyframes skeletonPulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>

      <ClientTabHeader
        title="Overview"
        subtitle="Cross-module health view — compliance status at a glance"
      />
      <div style={{
        padding: 24,
        background: '#F8FAFC',
        minHeight: '100vh',
        fontFamily: 'Inter, sans-serif',
      }}>
        {/* Section 1: Health Score */}
        <section style={{ marginBottom: 32 }}>
          <SectionHeader title="Compliance Health Score" />
          <HealthScoreBreakdown
            clientId={clientId}
            externalData={healthData}
            externalLoading={healthLoading}
            externalError={healthError}
            onRefresh={handleHealthRefresh}
          />
        </section>

        {/* Section 2: Module Status Cards */}
        <section style={{ marginBottom: 32 }}>
          <SectionHeader title="Module Status" />
          <ModuleStatusCards data={healthData} loading={healthLoading} error={healthError} />
        </section>

        {/* Section 3 + 4: two-column layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

          {/* Section 3: Critical Deadlines */}
          <section style={{
            background: 'white', border: '1px solid #e5e7eb',
            borderRadius: 10, padding: '16px 20px',
          }}>
            <SectionHeader title="Critical Deadlines" subtitle="Next 5 across all modules" />
            <CriticalDeadlines clientId={clientId} />
          </section>

          {/* Section 4: Open Tasks by Priority */}
          <section style={{
            background: 'white', border: '1px solid #e5e7eb',
            borderRadius: 10, padding: '16px 20px',
          }}>
            <SectionHeader title="Open Tasks by Priority" />
            <TasksByPriority clientId={clientId} />
          </section>

        </div>
      </div>
    </>
  )
}
