'use client'
import React, { useEffect, useState, useMemo } from 'react'
import {
  GraduationCap, Users, BookOpen, CheckCircle, Clock, XCircle,
  RefreshCw, Search, ChevronDown, ChevronRight, AlertTriangle,
  BarChart3, UserX,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList,
} from 'recharts'
import ClientTabHeader from './ClientTabHeader'

// ── Types ────────────────────────────────────────────────────────────────────
interface TrainingSummary {
  configured: boolean
  branch_id: number | null
  nmls_number: string | null
  company_name: string | null
  branch_name: string | null
  total_users: number
  total_courses: number
  total_enrollments: number
  completed: number
  in_progress: number
  not_started: number
  failed: number
  completion_rate: number
  overdue_count: number
  never_logged_in: number
  synced_at: string | null
  training_year: number
}

interface TrainingRecord {
  id: string
  person_name: string
  person_email: string
  talentlms_user_id: number
  course_name: string
  talentlms_course_id: number
  status: string
  completion_percentage: number
  enrolled_at: string | null
  completed_at: string | null
  due_date: string | null
  never_logged_in?: boolean
  user_type?: string
  is_overdue?: boolean
  days_overdue?: number
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmt(d?: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function statusConfig(s: string, isOverdue?: boolean) {
  if (isOverdue && s !== 'completed') {
    return { label: 'Overdue', bg: '#FEE2E2', color: '#DC3545', Icon: XCircle }
  }
  switch ((s || '').toLowerCase()) {
    case 'completed': return { label: 'Completed', bg: '#DCFCE7', color: '#16A34A', Icon: CheckCircle }
    case 'in_progress': return { label: 'In Progress', bg: '#FEF3C7', color: '#D97706', Icon: Clock }
    case 'failed': return { label: 'Failed', bg: '#FEE2E2', color: '#DC2626', Icon: XCircle }
    default: return { label: 'Not Started', bg: '#F1F5F9', color: '#94A3B8', Icon: XCircle }
  }
}

function isRecordOverdue(r: TrainingRecord): boolean {
  if (r.is_overdue) return true
  if (!r.due_date || r.status === 'completed') return false
  return new Date(r.due_date) < new Date()
}

function StatusBadge({ status, isOverdue }: { status: string; isOverdue?: boolean }) {
  const { label, bg, color } = statusConfig(status, isOverdue)
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4,
      background: bg, color, fontSize: 11, fontWeight: 600,
      padding: '2px 8px', borderRadius: 20 }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
      {label}
    </span>
  )
}

function ProgressBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? '#16A34A' : pct >= 40 ? '#D97706' : '#E5E7EB'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: '#F1F5F9', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: pct >= 80 ? '#16A34A' : pct >= 40 ? '#D97706' : '#94A3B8', borderRadius: 3 }} />
      </div>
      <span style={{ fontSize: 12, color: '#374151', fontWeight: 500, minWidth: 32, textAlign: 'right' }}>{pct}%</span>
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, color = '#035F9E', sub }: any) {
  return (
    <div style={{
      background: 'white', border: '1px solid #E5E7EB', borderRadius: 8,
      padding: '16px 20px', flex: '1 1 160px', minWidth: 140,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#6B7280' }}>{label}</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#1B3A5C', marginTop: 4 }}>{value}</div>
          {sub && <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{sub}</div>}
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: 8, background: `${color}15`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Icon style={{ width: 20, height: 20, color }} />
        </div>
      </div>
    </div>
  )
}

// ── Learner row (expandable) ─────────────────────────────────────────────────
function LearnerRow({ name, email, records, courseFilter, statusFilter }: {
  name: string; email: string; records: TrainingRecord[]
  courseFilter: string; statusFilter: string
}) {
  const [open, setOpen] = useState(false)

  const filtered = records.filter(r => {
    if (courseFilter && !r.course_name.toLowerCase().includes(courseFilter.toLowerCase())) return false
    if (statusFilter && r.status !== statusFilter) return false
    return true
  })

  if (filtered.length === 0) return null

  const completed = filtered.filter(r => r.status === 'completed').length
  const totalPct = Math.round(filtered.reduce((s, r) => s + r.completion_percentage, 0) / filtered.length)
  const allDone = completed === filtered.length
  // Check learner-level attributes from first record
  const firstRec = filtered[0]
  const isNeverLoggedIn = firstRec?.never_logged_in === true
  const isBranchAdmin = (firstRec?.user_type || '').toLowerCase() === 'branch-admin'

  return (
    <>
      {/* Learner header row */}
      <tr
        onClick={() => setOpen(o => !o)}
        style={{ cursor: 'pointer', background: open ? '#F8FAFF' : 'white',
          borderBottom: '1px solid #E5E7EB' }}
        onMouseEnter={e => { if (!open) (e.currentTarget as HTMLElement).style.background = '#F9FAFB' }}
        onMouseLeave={e => { if (!open) (e.currentTarget as HTMLElement).style.background = 'white' }}
      >
        <td style={{ padding: '10px 16px', width: 32 }}>
          {open
            ? <ChevronDown style={{ width: 14, height: 14, color: '#6B7280' }} />
            : <ChevronRight style={{ width: 14, height: 14, color: '#9CA3AF' }} />}
        </td>
        <td style={{ padding: '10px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontWeight: 600, fontSize: 13, color: '#111827' }}>{name}</span>
            {isNeverLoggedIn && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#FEE2E2', color: '#DC3545', fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 10 }}>
                Never Logged In
              </span>
            )}
            {isBranchAdmin && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#E0F7FA', color: '#4BACC6', fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 10 }}>
                Admin
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 1 }}>{email}</div>
        </td>
        <td style={{ padding: '10px 16px', fontSize: 12, color: '#6B7280' }}>
          {filtered.length} course{filtered.length !== 1 ? 's' : ''} assigned
        </td>
        <td style={{ padding: '10px 16px' }} />
        <td style={{ padding: '10px 16px', minWidth: 160 }}>
          <ProgressBar pct={totalPct} />
        </td>
        <td style={{ padding: '10px 16px' }}>
          {allDone
            ? <StatusBadge status="completed" />
            : <span style={{ fontSize: 12, color: '#6B7280' }}>{completed}/{filtered.length} done</span>}
        </td>
        <td style={{ padding: '10px 16px' }} />
      </tr>

      {/* Expanded course rows */}
      {open && filtered.map((r, i) => {
        const overdue = isRecordOverdue(r)
        return (
          <tr key={r.id || i} style={{ background: '#F8FAFF', borderBottom: '1px solid #EFF2F7' }}>
            <td style={{ padding: '8px 16px' }} />
            <td style={{ padding: '8px 16px 8px 32px' }}>
              <div style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{r.course_name}</div>
            </td>
            <td style={{ padding: '8px 16px', fontSize: 12, color: '#6B7280' }}>
              {fmt(r.enrolled_at)}
            </td>
            <td style={{ padding: '8px 16px', fontSize: 12, color: '#6B7280' }}>
              {fmt(r.completed_at)}
            </td>
            <td style={{ padding: '8px 16px', minWidth: 160 }}>
              <ProgressBar pct={r.completion_percentage} />
            </td>
            <td style={{ padding: '8px 16px' }}>
              <StatusBadge status={r.status} isOverdue={overdue} />
            </td>
            <td style={{ padding: '8px 16px', fontSize: 11, color: overdue ? '#DC3545' : '#9CA3AF', fontWeight: overdue ? 500 : 400 }}>
              {r.due_date
                ? `Due: ${new Date(r.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                : '\u2014'}
            </td>
          </tr>
        )
      })}
    </>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function TrainingTab({ clientId, nmlsId }: { clientId: string; nmlsId?: string | null }) {
  const [summary, setSummary] = useState<TrainingSummary | null>(null)
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [branchInput, setBranchInput] = useState('')
  const [branchNameInput, setBranchNameInput] = useState('')

  // Filters
  const [userSearch, setUserSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [viewMode, setViewMode] = useState<'learner'|'course'>('learner')
  const [yearFilter, setYearFilter] = useState<number>(new Date().getFullYear())
  const currentYear = new Date().getFullYear()
  const yearOptions = [currentYear, currentYear - 1, currentYear - 2]

  // ── Load ───────────────────────────────────────────────────────────────────
  const load = async () => {
    setLoading(true); setError(null)
    try {
      const [sRes, rRes] = await Promise.all([
        fetch(`/api/clients/${clientId}/training/summary`),
        fetch(`/api/clients/${clientId}/training/records?training_year=${yearFilter}&per_page=1000`),
      ])
      const summaryData: TrainingSummary | null = sRes.ok ? await sRes.json() : null
      setSummary(summaryData)

      if (rRes.ok) {
        const data = await rRes.json()
        setRecords(Array.isArray(data) ? data : data.items || [])
      }

      // Auto-sync if configured but never synced
      if (summaryData?.configured && !summaryData.synced_at) {
        setSyncing(true)
        try { await fetch(`/api/clients/${clientId}/training/sync`, { method: 'POST' }) } catch { /* */ }
        await new Promise(r => setTimeout(r, 4000))
        setSyncing(false)
        load()
      }
    } catch { setError('Failed to load training data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [clientId, yearFilter])

  const triggerSync = async () => {
    setSyncing(true)
    try { await fetch(`/api/clients/${clientId}/training/sync`, { method: 'POST' }) } catch { /* */ }
    setTimeout(() => { load(); setSyncing(false) }, 3000)
  }

  const saveConfig = async () => {
    await fetch(`/api/clients/${clientId}/training/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ talentlms_branch_id: parseInt(branchInput), talentlms_branch_name: branchNameInput }),
    })
    load()
  }

  // ── Derived data ───────────────────────────────────────────────────────────
  const uniqueCourses = useMemo(() =>
    [...new Set(records.map(r => r.course_name))].sort(), [records])

  // Group records by learner
  const learnerMap = useMemo(() => {
    const map = new Map<string, { email: string; records: TrainingRecord[] }>()
    for (const r of records) {
      const key = r.person_name || r.person_email || `user_${r.talentlms_user_id}`
      if (!map.has(key)) map.set(key, { email: r.person_email, records: [] })
      map.get(key)!.records.push(r)
    }
    return map
  }, [records])

  // Filter learners by user search
  const filteredLearners = useMemo(() => {
    const q = userSearch.toLowerCase()
    return [...learnerMap.entries()]
      .filter(([name, { email }]) =>
        !q || name.toLowerCase().includes(q) || email.toLowerCase().includes(q))
      .sort(([a], [b]) => a.localeCompare(b))
  }, [learnerMap, userSearch])

  // KPIs come from the summary endpoint (full-client aggregate). Records is
  // paginated (25 by default) so its counts would only reflect a slice.
  // Expiring-soon is computed from records since summary doesn't expose it.
  const kpi = useMemo(() => {
    const now = new Date()
    const in30 = new Date(now.getTime() + 30 * 86400000)
    const expiringSoon = records.filter(r => {
      if (!r.due_date || r.status === 'completed') return false
      const d = new Date(r.due_date)
      return d >= now && d <= in30
    }).length
    const total = summary?.total_enrollments ?? records.length
    const comp = summary?.completed ?? records.filter(r => r.status === 'completed').length
    const prog = summary?.in_progress ?? records.filter(r => r.status === 'in_progress').length
    const none = summary?.not_started ?? records.filter(r => r.status === 'not_started').length
    const fail = records.filter(r => r.status === 'failed').length
    const rate = total ? Math.round((comp / total) * 100) : 0
    const overdue = summary?.overdue_count ?? records.filter(r => isRecordOverdue(r)).length
    const learners = summary?.total_users ?? learnerMap.size
    const neverLoggedIn = summary?.never_logged_in ?? 0
    return { total, comp, prog, none, fail, rate, learners, overdue, expiringSoon, neverLoggedIn }
  }, [records, learnerMap, summary])


  // Course-first grouping
  const courseMap = useMemo(() => {
    const map = new Map<string, { courseId: number; records: TrainingRecord[] }>()
    for (const r of records) {
      if (!map.has(r.course_name)) map.set(r.course_name, { courseId: r.talentlms_course_id, records: [] })
      map.get(r.course_name)!.records.push(r)
    }
    return map
  }, [records])

  const filteredCourses = useMemo(() => {
    return [...courseMap.entries()]
      .filter(([name]) => !courseFilter || name.toLowerCase().includes(courseFilter.toLowerCase()))
      .sort(([a], [b]) => a.localeCompare(b))
  }, [courseMap, courseFilter])

  // ── Render states ──────────────────────────────────────────────────────────
  if (loading || syncing) return (
    <div className="w-full">
      <ClientTabHeader
        title="Training"
        subtitle="Compliance training tracks and completions"
      />
      <div style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
          <RefreshCw style={{ width: 18, height: 18, color: '#94A3B8', animation: 'spin 1s linear infinite' }} />
          <span style={{ marginLeft: 8, color: '#6B7280', fontSize: 14 }}>
            {syncing ? 'Syncing from TalentLMS...' : 'Loading...'}
          </span>
        </div>
      </div>
    </div>
  )

  if (!summary?.configured) return (
    <div className="w-full">
      <ClientTabHeader
        title="Training"
        subtitle="Compliance training tracks and completions"
      />
      <div style={{ padding: 40, textAlign: 'center', maxWidth: 520, margin: '0 auto' }}>
        <GraduationCap style={{ width: 48, height: 48, color: '#CBD5E1', margin: '0 auto 16px' }} />
        <div style={{ fontSize: 18, fontWeight: 600, color: '#374151', marginBottom: 8 }}>TalentLMS Not Linked</div>
        {nmlsId && (
          <div style={{ color: '#6B7280', fontSize: 13, background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: 6, padding: '10px 16px', marginBottom: 20, textAlign: 'left' }}>
            <strong>Auto-link:</strong> In TalentLMS → Branches → Edit → Description → type <code style={{ background: '#E0F2FE', padding: '1px 6px', borderRadius: 3 }}>{nmlsId}</code> → Save, then refresh.
          </div>
        )}
        <div style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 8 }}>Or enter Branch ID manually:</div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <input placeholder="Branch ID" value={branchInput} onChange={e => setBranchInput(e.target.value)}
            style={{ border: '1px solid #D1D5DB', borderRadius: 6, padding: '7px 12px', fontSize: 13, width: 120 }} />
          <input placeholder="Name (optional)" value={branchNameInput} onChange={e => setBranchNameInput(e.target.value)}
            style={{ border: '1px solid #D1D5DB', borderRadius: 6, padding: '7px 12px', fontSize: 13, width: 160 }} />
          <button onClick={saveConfig} disabled={!branchInput}
            style={{ background: '#035F9E', color: 'white', border: 'none', borderRadius: 6, padding: '7px 16px', fontSize: 13, cursor: 'pointer' }}>
            Save
          </button>
        </div>
      </div>
    </div>
  )

  // ── Main view ──────────────────────────────────────────────────────────────
  const syncedStr = summary?.synced_at
    ? new Date(summary.synced_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : null

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Training"
        subtitle={`Compliance training tracks and completions${summary.branch_name ? ' — ' + summary.branch_name : summary.company_name ? ' — ' + summary.company_name : ''}`}
      />
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div>
          {syncedStr && <p style={{ fontSize: 11, color: '#9CA3AF', margin: '2px 0 0' }}>Last synced {syncedStr}</p>}
        </div>
        <button onClick={triggerSync} disabled={syncing}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px',
            background: 'white', border: '1px solid #D1D5DB', borderRadius: 6,
            fontSize: 12, color: '#374151', cursor: 'pointer' }}>
          <RefreshCw style={{ width: 13, height: 13, animation: syncing ? 'spin 1s linear infinite' : 'none' }} />
          Sync Now
        </button>
      </div>

      {/* ── Alert Banner ── */}
      {(kpi.neverLoggedIn > 0 || kpi.overdue > 0) && (
        <div style={{ background: '#FFF7ED', border: '1px solid #F5A623', borderRadius: 8, padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <AlertTriangle style={{ width: 16, height: 16, color: '#F5A623', flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 13, color: '#92400E' }}>
            {kpi.neverLoggedIn > 0 && `${kpi.neverLoggedIn} learner${kpi.neverLoggedIn !== 1 ? 's' : ''} have never logged into TalentLMS.`}
            {kpi.overdue > 0 && ` ${kpi.overdue} course${kpi.overdue !== 1 ? 's' : ''} overdue.`}
          </span>
        </div>
      )}

      {/* ── KPI row ── */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <KpiCard icon={Users}        label="Learners"     value={kpi.learners} color="#035F9E" sub="Unique learners" />
        <KpiCard icon={Clock}        label="In Progress"  value={kpi.prog}     color="#D97706" sub={`${kpi.prog} enrollment${kpi.prog !== 1 ? 's' : ''}`} />
        <KpiCard icon={XCircle}      label="Not Started"  value={kpi.none}     color="#94A3B8" sub={`${kpi.none} enrollment${kpi.none !== 1 ? 's' : ''}`} />
        <KpiCard
          icon={GraduationCap}
          label="Completion Rate"
          value={`${kpi.rate}%`}
          color={kpi.rate >= 80 ? '#16A34A' : kpi.rate >= 60 ? '#D97706' : '#DC2626'}
          sub={`${kpi.comp} of ${kpi.total} enrollments complete`}
        />
        <KpiCard icon={Clock} label="Expiring Soon" value={kpi.expiringSoon} color="#F5A623" sub="Due within 30 days" />
        <KpiCard icon={AlertTriangle} label="Never Logged In" value={kpi.neverLoggedIn} color="#DC3545" sub={`${kpi.neverLoggedIn} of ${kpi.learners} learner${kpi.learners !== 1 ? 's' : ''}`} />
      </div>

      {/* ── Completion bar ── */}
      <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Overall Completion</span>
          <span style={{ fontSize: 12, color: '#6B7280' }}>{kpi.comp} completed · {kpi.prog} in progress · {kpi.none} not started{kpi.fail > 0 ? ` · ${kpi.fail} failed` : ''}</span>
        </div>
        <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', gap: 1 }}>
          <div style={{ width: `${kpi.total ? (kpi.comp / kpi.total) * 100 : 0}%`, background: '#16A34A' }} />
          <div style={{ width: `${kpi.total ? (kpi.prog / kpi.total) * 100 : 0}%`, background: '#D97706' }} />
          <div style={{ width: `${kpi.total ? (kpi.fail / kpi.total) * 100 : 0}%`, background: '#DC2626' }} />
          <div style={{ flex: 1, background: '#E5E7EB' }} />
        </div>
        <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
          {[['#16A34A', 'Completed'], ['#D97706', 'In Progress'], ['#DC2626', 'Failed'], ['#E5E7EB', 'Not Started']].map(([c, l]) => (
            <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: c }} />
              <span style={{ fontSize: 11, color: '#6B7280' }}>{l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Course Completion Chart ── */}
      {(() => {
        const chartData = [...courseMap.entries()].map(([name, { records: cRecs }]) => {
          const total = cRecs.length
          const comp = cRecs.filter(r => r.status === 'completed').length
          const prog = cRecs.filter(r => r.status === 'in_progress').length
          const notStarted = cRecs.filter(r => r.status === 'not_started').length
          const failed = cRecs.filter(r => r.status === 'failed').length
          const pct = total ? Math.round((comp / total) * 100) : 0
          // Truncate long course names
          const shortName = name.length > 40 ? name.slice(0, 37) + '...' : name
          return { name: shortName, fullName: name, completed: comp, inProgress: prog, notStarted, failed, total, pct }
        }).sort((a, b) => a.pct - b.pct)

        if (chartData.length === 0) return null

        return (
          <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <BarChart3 style={{ width: 16, height: 16, color: '#6366F1' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>Completion by Course</span>
              <span style={{ fontSize: 11, color: '#9CA3AF', marginLeft: 4 }}>{chartData.length} course{chartData.length !== 1 ? 's' : ''}</span>
            </div>
            <div style={{ width: '100%', height: Math.max(220, chartData.length * 40 + 40) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 40, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`}
                    tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={200}
                    tick={{ fontSize: 11, fill: '#374151' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value: number, name: string, props: any) => {
                      const d = props.payload
                      return [`${d.pct}% (${d.completed}/${d.total})`, 'Completion']
                    }}
                    labelFormatter={(label: string, payload: any[]) => payload?.[0]?.payload?.fullName || label}
                    contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #E5E7EB' }}
                  />
                  <Bar dataKey="pct" radius={[0, 4, 4, 0]} barSize={20}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.pct >= 80 ? '#16A34A' : entry.pct >= 50 ? '#D97706' : '#DC2626'} />
                    ))}
                    <LabelList dataKey="pct" position="right" formatter={(v: number) => `${v}%`}
                      style={{ fontSize: 11, fontWeight: 600, fill: '#374151' }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )
      })()}

      {/* ── Never Logged In Learners ── */}
      {(() => {
        // Get unique learners who never logged in
        const neverLoggedInMap = new Map<number, { name: string; email: string; courses: number }>()
        for (const r of records) {
          if (r.never_logged_in && !neverLoggedInMap.has(r.talentlms_user_id)) {
            neverLoggedInMap.set(r.talentlms_user_id, {
              name: r.person_name || r.person_email,
              email: r.person_email,
              courses: 0,
            })
          }
          if (r.never_logged_in) {
            neverLoggedInMap.get(r.talentlms_user_id)!.courses++
          }
        }
        const neverLoggedIn = [...neverLoggedInMap.values()].sort((a, b) => a.name.localeCompare(b.name))

        if (neverLoggedIn.length === 0) return null

        return (
          <div style={{ background: 'white', border: '1px solid #FCA5A5', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', background: '#FEF2F2', borderBottom: '1px solid #FCA5A5',
              display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserX style={{ width: 16, height: 16, color: '#DC2626' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#991B1B' }}>
                Never Logged In ({neverLoggedIn.length} learner{neverLoggedIn.length !== 1 ? 's' : ''})
              </span>
              <span style={{ fontSize: 11, color: '#B91C1C', marginLeft: 4 }}>
                These learners have never accessed TalentLMS
              </span>
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #F3F4F6', position: 'sticky', top: 0, background: 'white' }}>
                    <th style={{ padding: '8px 18px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Name</th>
                    <th style={{ padding: '8px 18px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Email</th>
                    <th style={{ padding: '8px 18px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Courses Assigned</th>
                  </tr>
                </thead>
                <tbody>
                  {neverLoggedIn.map((l, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #F9FAFB' }}>
                      <td style={{ padding: '8px 18px', color: '#111827', fontWeight: 500 }}>{l.name}</td>
                      <td style={{ padding: '8px 18px', color: '#6B7280' }}>{l.email}</td>
                      <td style={{ padding: '8px 18px', color: '#6B7280' }}>{l.courses}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      })()}

      {/* ── Filters ── */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
          <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#9CA3AF' }} />
          <input
            value={userSearch}
            onChange={e => setUserSearch(e.target.value)}
            placeholder="Search by learner name or email…"
            style={{ width: '100%', paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8,
              border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        <select value={yearFilter} onChange={e => setYearFilter(Number(e.target.value))}
          style={{ padding: '8px 28px 8px 10px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 13, color: '#374151', background: 'white', flex: '0 0 auto' }}>
          {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)}
          style={{ padding: '8px 28px 8px 10px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 13, color: '#374151', background: 'white', flex: '0 0 auto' }}>
          <option value="">All Courses</option>
          {uniqueCourses.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          style={{ padding: '8px 28px 8px 10px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 13, color: '#374151', background: 'white', flex: '0 0 auto' }}>
          <option value="">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In Progress</option>
          <option value="not_started">Not Started</option>
          <option value="failed">Failed</option>
        </select>
        {(userSearch || courseFilter || statusFilter) && (
          <button onClick={() => { setUserSearch(''); setCourseFilter(''); setStatusFilter('') }}
            style={{ fontSize: 12, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px' }}>
            Clear filters
          </button>
        )}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9CA3AF' }}>
          {filteredLearners.length} learner{filteredLearners.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── View toggle + Table ── */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
        <button onClick={() => setViewMode('learner')}
          style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 12, fontWeight: 500,
            background: viewMode === 'learner' ? '#1B3A5C' : 'white',
            color: viewMode === 'learner' ? 'white' : '#374151', cursor: 'pointer' }}>
          By Learner
        </button>
        <button onClick={() => setViewMode('course')}
          style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 12, fontWeight: 500,
            background: viewMode === 'course' ? '#1B3A5C' : 'white',
            color: viewMode === 'course' ? 'white' : '#374151', cursor: 'pointer' }}>
          By Course
        </button>
      </div>
      {viewMode === 'learner' ? (
        <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
                  <th style={{ width: 32, padding: '10px 16px' }} />
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Learner</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Course / Date Assigned</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Completed</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: 160 }}>Progress</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Due</th>
                </tr>
              </thead>
              <tbody>
                {filteredLearners.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
                    {userSearch ? `No learners match "${userSearch}"` : 'No training records found'}
                  </td></tr>
                ) : filteredLearners.map(([name, { email, records: recs }]) => (
                  <LearnerRow key={name} name={name} email={email} records={recs}
                    courseFilter={courseFilter} statusFilter={statusFilter} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ── By Course view ── */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredCourses.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>No courses found</div>
          ) : filteredCourses.map(([courseName, { records: cRecs }]) => {
            const comp = cRecs.filter(r => r.status === 'completed').length
            const prog = cRecs.filter(r => r.status === 'in_progress').length
            const total = cRecs.length
            const pct = total ? Math.round((comp / total) * 100) : 0
            const filtered = cRecs.filter(r => !statusFilter || r.status === statusFilter)
            return (
              <div key={courseName} style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', background: '#F8FAFC', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <BookOpen style={{ width: 15, height: 15, color: '#6366F1', flexShrink: 0 }} />
                  <span style={{ fontWeight: 600, color: '#111827', fontSize: 13, flex: 1 }}>{courseName}</span>
                  <span style={{ fontSize: 12, color: '#6B7280' }}>{comp}/{total} completed</span>
                  <div style={{ width: 120, height: 6, borderRadius: 3, background: '#E5E7EB', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: pct >= 80 ? '#16A34A' : pct >= 50 ? '#D97706' : '#DC2626' }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: pct >= 80 ? '#16A34A' : pct >= 50 ? '#D97706' : '#DC2626', minWidth: 36 }}>{pct}%</span>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <th style={{ padding: '8px 16px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Learner</th>
                      <th style={{ padding: '8px 16px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Status</th>
                      <th style={{ padding: '8px 16px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Progress</th>
                      <th style={{ padding: '8px 16px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Completed</th>
                      <th style={{ padding: '8px 16px', textAlign: 'left', fontWeight: 600, color: '#6B7280', fontSize: 11, textTransform: 'uppercase' }}>Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #F9FAFB' }}>
                        <td style={{ padding: '8px 16px', color: '#374151' }}>{r.person_name || r.person_email}</td>
                        <td style={{ padding: '8px 16px' }}><StatusBadge status={r.status} isOverdue={isRecordOverdue(r)} /></td>
                        <td style={{ padding: '8px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 80, height: 5, borderRadius: 3, background: '#E5E7EB', overflow: 'hidden' }}>
                              <div style={{ width: `${r.completion_percentage}%`, height: '100%', background: '#035F9E' }} />
                            </div>
                            <span style={{ fontSize: 11, color: '#6B7280' }}>{r.completion_percentage}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '8px 16px', color: '#6B7280', fontSize: 11 }}>{r.completed_at ? fmt(r.completed_at) : '—'}</td>
                        <td style={{ padding: '8px 16px', color: '#6B7280', fontSize: 11 }}>
                          {r.due_date ? new Date(r.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    </div>
  )
}
