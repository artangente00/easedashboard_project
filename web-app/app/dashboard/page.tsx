'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import ComplianceCalendar from '@/components/calendar/ComplianceCalendar'
import CalendarEventModal from '@/components/calendar/CalendarEventModal'
import EventDetailModal from '@/components/calendar/EventDetailModal'
import { CalendarEvent } from '@/components/calendar/calendarUtils'

// ─── Interfaces (unchanged from original) ────────────────────────────────────

interface DashboardMetrics {
  summary: {
    totalClients: number
    needsAssessment: number
    averageRiskScore: string
    highRiskClients: number
    inProgressAudits: number
  }
  bsaRiskAssessment: {
    clientsOverdue: number
    overdueClients: Array<{ id: string; name: string }>
  }
  complianceHuddle: {
    completedThisMonth: number
    outstandingFollowUps: number
  }
  policiesProcedures: {
    percentUpdatedThisYear: number
    overdueForReview: number
    missingAcknowledgment: number
  }
  companyLicensing: {
    openOrders: number
    recentlyApproved: number
    pendingAgencyAction: number
    deficiencies: number
    averageTurnaroundDays: number
    mapData: Record<string, { approved: number; pending: number; deficient: number }>
  }
  mloLicensing: {
    openFiles: number
  }
  mloTraining: {
    annualCompletionPercent: number
    coursesOverdue: number
    coursesExpiring30Days: number
  }
  mortgageCallReport: {
    completionPercent: number
    clientsMissingData: number
  }
  loanAudits: {
    filesAuditedThisMonth: number
    averageFindingsPerFile: number
    topFindings: string[]
  }
  examinations: {
    activeExams: number
    deadlinesApproaching: number
    outstandingCorrectiveActions: number
  }
  complianceCommittee: {
    nextMeetingDate: string | null
    openActionItems: number
  }
  bsaAmlOfacAudit: {
    clientsMissingAudit: number
    clientsList: Array<{ id: string; name: string }>
  }
  registeredAgentServices: {
    totalEntitiesManaged: number
    averagePerClient: number
    percentWithActiveCoverage: number
  }
  openTasksByCategory: Record<string, number>
  tickets?: {
    openTickets: number
    byQueue: Record<string, number>
    averageResponseTime: number
    slaCompliance: number
  }
  projects?: {
    activeProjects: number
    atRiskProjects: number
    completionRate: number
  }
  sarReports?: {
    overdueSARs: number
    dueSoonSARs: number
    filingComplianceRate: number
  }
  consumerComplaints?: {
    openComplaints: number
    unresolvedOver30Days: number
    byCategory: Record<string, number>
  }
  auditFindings?: {
    criticalFindings: number
    highPriorityFindings: number
    topClients: Array<{ id: string; name: string; count: number }>
  }
  stateFilings?: {
    overdueFilings: number
    upcomingDeadlines: number
  }
  operationalMetrics?: {
    serviceWorkload: {
      companyLicensing: {
        byStatus: Record<string, number>
        totalActive: number
        stuckCount: number
        completedLast7Days: number
        completedLast30Days: number
        averageCompletionDays: number
      }
      mloLicensing: {
        byStatus: Record<string, number>
        totalActive: number
        stuckCount: number
        completedLast7Days: number
        completedLast30Days: number
        averageCompletionDays: number
      }
      stateFilings: {
        totalActive: number
        overdue: number
        dueSoon: number
      }
      projects: {
        totalActive: number
        atRisk: number
        completionRate: number
      }
      tickets: {
        totalActive: number
        slaCompliance: number
        averageResponseTime: number
      }
    }
    teamWorkload: Array<{
      userId: string
      userName: string
      totalAssigned: number
      activeItems: number
      stuckItems: number
      completedThisMonth: number
    }>
    completionThroughput: {
      serviceOrdersCompletedLast7Days: number
      serviceOrdersCompletedLast30Days: number
      projectsCompletedLast7Days: number
      tasksCompletedLast7Days: number
      averageCompletionTimeByService: Record<string, number>
    }
    bottlenecks: Array<{
      serviceType: string
      count: number
      averageAge: number
      topStuckItems: Array<{ id: string; clientName: string; age: number }>
    }>
    deadlineRisk: {
      dueWithin7Days: number
      overdue: number
      byServiceType: Record<string, number>
    }
    summary: {
      totalActiveServiceOrders: number
      itemsAtRisk: number
      completionsThisWeek: number
      teamUtilizationPercent: number
      openTickets: number
      openTasks: number
      overdueTasks: number
      openProjects: number
      overdueProjects: number
      overdueTicketsOutsideSLA: number
    }
  }
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const T = {
  bg: '#FAFBFC',
  cardBorder: '1px solid #E5E7EB',
  cardRadius: 8,
  cardPad: 24,
  labelColor: '#6B7280',
  labelSize: 12,
  valueColor: '#111827',
  valueSize: 36,
  subtextColor: '#9CA3AF',
  subtextSize: 12,
  thColor: '#6B7280',
  thSize: 12,
  rowColor: '#111827',
  rowSize: 13,
  sectionTitleSize: 14,
  blue: '#035F9E',
  active: '#16A34A',
  warning: '#F59E0B',
  critical: '#EF4444',
  pending: '#6366F1',
} as const

// ─── Small helpers ────────────────────────────────────────────────────────────

function card(extra?: React.CSSProperties): React.CSSProperties {
  return {
    background: '#fff',
    border: T.cardBorder,
    borderRadius: T.cardRadius,
    padding: T.cardPad,
    ...extra,
  }
}

function kpiLabel(text: string) {
  return (
    <span style={{
      fontSize: T.labelSize,
      fontWeight: 600,
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      color: T.labelColor,
    }}>
      {text}
    </span>
  )
}

function healthColor(score: number): string {
  if (score > 66) return T.active
  if (score >= 34) return T.warning
  return T.critical
}

function daysLeftColor(days: number): string {
  if (days < 14) return T.critical
  if (days < 30) return T.warning
  return T.active
}

function StatusDot({ status, isActive }: { status?: string; isActive?: boolean }) {
  const s = (status || '').toLowerCase()
  let color: string = T.subtextColor
  let label = status || 'Unknown'
  if (isActive === true || s === 'active') { color = T.active; label = 'Active' }
  else if (s === 'warning' || s === 'at_risk') { color = T.warning; label = 'At Risk' }
  else if (s === 'critical' || s === 'inactive') { color = T.critical; label = 'Inactive' }
  else if (s === 'pending' || s === 'onboarding') { color = T.pending; label = 'Pending' }
  else if (isActive === false) { color = T.critical; label = 'Inactive' }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0, display: 'inline-block' }} />
      <span style={{ fontSize: 12, color: T.rowColor }}>{label}</span>
    </span>
  )
}

function HealthBadge({ score }: { score: number }) {
  const color = healthColor(score)
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      background: color + '18',
      color,
      fontSize: 12,
      fontWeight: 600,
    }}>
      {score}%
    </span>
  )
}

function DashboardHealthCell({ score }: { score: number | null }) {
  if (score === null) return <span style={{ fontSize: 12, color: T.subtextColor }}>—</span>
  if (score === 0) return <span style={{ fontSize: 12, color: T.subtextColor, fontStyle: 'italic' }}>Pending</span>
  return <HealthBadge score={score} />
}

function DaysLeftBadge({ days }: { days: number }) {
  const color = daysLeftColor(days)
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 4,
      background: color + '18',
      color,
      fontSize: 12,
      fontWeight: 600,
    }}>
      {days}d
    </span>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { clients, healthScores, refreshHealthScores } = useClients()

  // === EXISTING state (unchanged) ===
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})

  // === NEW state ===
  const [expiringLicenses, setExpiringLicenses] = useState<any[]>([])
  const [showEventModal, setShowEventModal] = useState(false)
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0)
  const [microsoftConnected, setMicrosoftConnected] = useState(false)
  const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null)
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)

  // Client portal redirect (unchanged)
  useEffect(() => {
    if (user && !user.isEaseTeam && user.clientId) {
      router.replace(`/clients/${user.clientId}?tab=dashboard`)
    }
  }, [user, router])

  // Existing metrics fetch (unchanged)
  useEffect(() => {
    fetchMetrics()

    // Safety net: Force loading to false after 10 seconds
    const safetyTimeout = setTimeout(() => {
      console.warn('⚠️ Dashboard: Safety timeout - forcing loading to false')
      setLoading(false)
      setMetrics((prevMetrics) => {
        if (!prevMetrics) {
          return getDefaultMetrics()
        }
        return prevMetrics
      })
    }, 10000)

    return () => clearTimeout(safetyTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // New: fetch supplemental data
  useEffect(() => {
    fetchExpiringLicenses()
  }, [])

  // ── getDefaultMetrics (unchanged) ──────────────────────────────────────────

  const getDefaultMetrics = (): DashboardMetrics => ({
    summary: {
      totalClients: 0,
      needsAssessment: 0,
      averageRiskScore: '0.0',
      highRiskClients: 0,
      inProgressAudits: 0,
    },
    bsaRiskAssessment: { clientsOverdue: 0, overdueClients: [] },
    complianceHuddle: { completedThisMonth: 0, outstandingFollowUps: 0 },
    policiesProcedures: { percentUpdatedThisYear: 0, overdueForReview: 0, missingAcknowledgment: 0 },
    companyLicensing: { openOrders: 0, recentlyApproved: 0, pendingAgencyAction: 0, deficiencies: 0, averageTurnaroundDays: 0, mapData: {} },
    mloLicensing: { openFiles: 0 },
    mloTraining: { annualCompletionPercent: 0, coursesOverdue: 0, coursesExpiring30Days: 0 },
    mortgageCallReport: { completionPercent: 0, clientsMissingData: 0 },
    loanAudits: { filesAuditedThisMonth: 0, averageFindingsPerFile: 0, topFindings: [] },
    examinations: { activeExams: 0, deadlinesApproaching: 0, outstandingCorrectiveActions: 0 },
    complianceCommittee: { nextMeetingDate: null, openActionItems: 0 },
    bsaAmlOfacAudit: { clientsMissingAudit: 0, clientsList: [] },
    registeredAgentServices: { totalEntitiesManaged: 0, averagePerClient: 0, percentWithActiveCoverage: 0 },
    openTasksByCategory: {},
    tickets: { openTickets: 0, byQueue: {}, averageResponseTime: 0, slaCompliance: 0 },
    projects: { activeProjects: 0, atRiskProjects: 0, completionRate: 0 },
    sarReports: { overdueSARs: 0, dueSoonSARs: 0, filingComplianceRate: 0 },
    consumerComplaints: { openComplaints: 0, unresolvedOver30Days: 0, byCategory: {} },
    auditFindings: { criticalFindings: 0, highPriorityFindings: 0, topClients: [] },
    stateFilings: { overdueFilings: 0, upcomingDeadlines: 0 },
    operationalMetrics: {
      serviceWorkload: {
        companyLicensing: { byStatus: {}, totalActive: 0, stuckCount: 0, completedLast7Days: 0, completedLast30Days: 0, averageCompletionDays: 0 },
        mloLicensing: { byStatus: {}, totalActive: 0, stuckCount: 0, completedLast7Days: 0, completedLast30Days: 0, averageCompletionDays: 0 },
        stateFilings: { totalActive: 0, overdue: 0, dueSoon: 0 },
        projects: { totalActive: 0, atRisk: 0, completionRate: 0 },
        tickets: { totalActive: 0, slaCompliance: 0, averageResponseTime: 0 },
      },
      teamWorkload: [],
      completionThroughput: { serviceOrdersCompletedLast7Days: 0, serviceOrdersCompletedLast30Days: 0, projectsCompletedLast7Days: 0, tasksCompletedLast7Days: 0, averageCompletionTimeByService: {} },
      bottlenecks: [],
      deadlineRisk: { dueWithin7Days: 0, overdue: 0, byServiceType: {} },
      summary: {
        totalActiveServiceOrders: 0,
        itemsAtRisk: 0,
        completionsThisWeek: 0,
        teamUtilizationPercent: 0,
        openTickets: 0,
        openTasks: 0,
        overdueTasks: 0,
        openProjects: 0,
        overdueProjects: 0,
        overdueTicketsOutsideSLA: 0,
      },
    },
  })

  // ── fetchMetrics (unchanged) ───────────────────────────────────────────────

  const fetchMetrics = async () => {
    try {
      console.log('🔄 Dashboard: Starting metrics fetch...')
      setLoading(true)

      const controller = new AbortController()
      const timeoutId = setTimeout(() => {
        controller.abort()
      }, 8000)

      try {
        const response = await fetch('/api/dashboard/metrics', {
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
        })

        clearTimeout(timeoutId)

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const data = await response.json()
        console.log('✅ Dashboard: Got metrics from API', data)

        if (data && typeof data === 'object' && !data.error) {
          // Deep-merge API response with defaults to ensure all nested fields exist
          setMetrics({ ...getDefaultMetrics(), ...data,
            summary: { ...getDefaultMetrics().summary, ...(data.summary || {}) },
            mloTraining: { ...getDefaultMetrics().mloTraining, ...(data.mloTraining || {}) },
            companyLicensing: { ...getDefaultMetrics().companyLicensing, ...(data.companyLicensing || {}) },
            tickets: { ...getDefaultMetrics().tickets, ...(data.tickets || {}) },
            projects: { ...getDefaultMetrics().projects, ...(data.projects || {}) },
          })
          setLoading(false)
        } else {
          console.warn('⚠️ Dashboard: Invalid metrics data, using defaults', data)
          setMetrics(getDefaultMetrics())
          setLoading(false)
        }
      } catch (fetchErr: any) {
        clearTimeout(timeoutId)
        if (fetchErr.name === 'AbortError') {
          console.warn('⚠️ Dashboard: Request timeout, using default metrics')
        } else {
          console.error('❌ Dashboard: Error fetching metrics:', fetchErr)
        }
        setMetrics(getDefaultMetrics())
        setLoading(false)
      }
    } catch (error: any) {
      console.error('❌ Dashboard: Unexpected error:', error)
      setMetrics(getDefaultMetrics())
      setLoading(false)
    }
  }

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  // ── New fetch helpers ──────────────────────────────────────────────────────

  const fetchExpiringLicenses = async () => {
    try {
      const res = await fetch('/api/company-licenses/all')
      if (!res.ok) return
      const data = await res.json()
      if (!Array.isArray(data)) return
      const now = Date.now()
      const thirtyDays = 30 * 24 * 60 * 60 * 1000
      const expiring = data
        .filter((lic: any) => {
          const due = lic.dueDate || lic.due_date || lic.expiration_date || lic.expires_date
          if (!due) return false
          const ms = new Date(due).getTime() - now
          return ms > 0 && ms <= thirtyDays
        })
        .sort((a: any, b: any) => {
          const aDate = a.dueDate || a.due_date || a.expiration_date || a.expires_date || ''
          const bDate = b.dueDate || b.due_date || b.expiration_date || b.expires_date || ''
          return new Date(aDate).getTime() - new Date(bDate).getTime()
        })
        .slice(0, 10)
      setExpiringLicenses(expiring)
    } catch (e) {
      console.warn('Dashboard: Could not fetch expiring licenses', e)
    }
  }

  // ── Derived values ─────────────────────────────────────────────────────────

  const displayMetrics = metrics || getDefaultMetrics()

  const activeClientCount = clients.length > 0
    ? clients.filter((c: any) => c.is_active !== false).length
    : displayMetrics.summary.totalClients
  const totalClientCount = clients.length > 0
    ? clients.length
    : displayMetrics.summary.totalClients

  // Derive Open Tickets from clients data (faster than waiting for metrics)
  const clientOpenTickets = clients.length > 0
    ? clients.reduce((sum: number, c: any) => sum + (c.open_ticket_count || 0), 0)
    : null
  const openTickets = clientOpenTickets
    ?? displayMetrics.operationalMetrics?.summary.openTickets
    ?? displayMetrics.tickets?.openTickets
    ?? 0
  const highPriorityTickets = displayMetrics.operationalMetrics?.summary.overdueTicketsOutsideSLA ?? 0

  const expiringCount = expiringLicenses.length

  // Derive avg health from batch scores (faster than waiting for metrics)
  const healthScoreValues = Object.values(healthScores)
  const batchAvgHealth = healthScoreValues.length > 0
    ? Math.round(healthScoreValues.reduce((a, b) => a + b, 0) / healthScoreValues.length)
    : 0
  const rawScore = parseFloat(displayMetrics.summary.averageRiskScore || '0')
  const metricsHealth = rawScore > 10 ? Math.round(rawScore) : Math.round(rawScore * 10)
  const healthScore = batchAvgHealth > 0 ? batchAvgHealth : metricsHealth

  // Don't render EASE dashboard for client users
  if (user && !user.isEaseTeam && user.clientId) return null

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <Layout>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: T.bg }}>
        <Header
          title="Dashboard"
          subtitle="EASE Compliance — All Clients"
        />
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', background: T.bg }}>

          {/* ── KPI row ────────────────────────────────────────────────────── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>

            {/* Card 1 — Active Clients */}
            <div style={card()}>
              <div style={{ marginBottom: 12 }}>{kpiLabel('Active Clients')}</div>
              <div style={{ fontSize: T.valueSize, fontWeight: 700, color: T.valueColor, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {activeClientCount}
              </div>
              <div style={{ marginTop: 6, fontSize: T.subtextSize, color: T.subtextColor }}>
                {totalClientCount} total managed
              </div>
            </div>

            {/* Card 2 — Open Tickets */}
            <div style={card()}>
              <div style={{ marginBottom: 12 }}>{kpiLabel('Open Tickets')}</div>
              <div style={{ fontSize: T.valueSize, fontWeight: 700, color: T.valueColor, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {openTickets}
              </div>
              <div style={{ marginTop: 6, fontSize: T.subtextSize, display: 'flex', alignItems: 'center', gap: 5 }}>
                {highPriorityTickets > 0 ? (
                  <>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: T.critical, display: 'inline-block', flexShrink: 0 }} />
                    <span style={{ color: T.critical, fontWeight: 600 }}>{highPriorityTickets} high priority</span>
                  </>
                ) : (
                  <span style={{ color: T.subtextColor }}>0 high priority</span>
                )}
              </div>
            </div>

            {/* Card 3 — Expiring Licenses */}
            <div style={card()}>
              <div style={{ marginBottom: 12 }}>{kpiLabel('Expiring Licenses')}</div>
              <div style={{ fontSize: T.valueSize, fontWeight: 700, color: T.valueColor, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {expiringCount}
              </div>
              <div style={{ marginTop: 6, fontSize: T.subtextSize, color: T.subtextColor }}>
                within 30 days
              </div>
            </div>

            {/* Card 4 — Avg Health Score */}
            <div style={card()}>
              <div style={{ marginBottom: 12 }}>{kpiLabel('Avg Health Score')}</div>
              <div style={{
                fontSize: T.valueSize,
                fontWeight: 700,
                color: healthScore > 0 ? healthColor(healthScore) : '#9CA3AF',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1,
              }}>
                {healthScore > 0 ? `${healthScore}%` : '--'}
              </div>
              <div style={{ marginTop: 6, fontSize: T.subtextSize, color: T.subtextColor, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Minus size={12} />
                vs last month
              </div>
            </div>
          </div>

          {/* ── Client Overview section ─────────────────────────────────────── */}
          <div style={{ marginBottom: 20 }}>

            {/* Left — Client Overview */}
            <div style={card({ padding: 0 })}>
              <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6' }}>
                <span style={{ fontSize: T.sectionTitleSize, fontWeight: 600, color: T.valueColor }}>Client Overview</span>
              </div>

              {/* Table header */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '10px 20px', borderBottom: '1px solid #F3F4F6' }}>
                {['CLIENT', 'STATUS', 'LICENSES', 'HEALTH', 'TICKETS'].map(h => (
                  <span key={h} style={{ fontSize: T.thSize, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: T.thColor, textAlign: (h === 'LICENSES' || h === 'TICKETS') ? 'center' : undefined }}>
                    {h}
                  </span>
                ))}
              </div>

              {/* Rows */}
              {clients.slice(0, 8).map((client: any) => (
                  <div
                    key={client.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
                      padding: '0 20px',
                      alignItems: 'center',
                      height: 44,
                      borderBottom: '1px solid #F3F4F6',
                      cursor: 'pointer',
                    }}
                    onClick={() => router.push(`/clients/${client.id}`)}
                  >
                    <div>
                      <div style={{ fontSize: T.rowSize, color: T.blue, fontWeight: 500 }}>{client.name}</div>
                      {client.nmls_id && (
                        <div style={{ fontSize: 11, color: T.subtextColor }}>NMLS {client.nmls_id}</div>
                      )}
                    </div>
                    <div><StatusDot status={client.status} isActive={client.is_active} /></div>
                    <div style={{ fontSize: T.rowSize, color: T.rowColor, fontVariantNumeric: 'tabular-nums', textAlign: 'center' }}>
                      {client.license_count ?? '—'}
                    </div>
                    <div>
                      <DashboardHealthCell score={healthScores[client.id] ?? null} />
                    </div>
                    <div style={{ fontSize: T.rowSize, color: T.rowColor, fontVariantNumeric: 'tabular-nums', textAlign: 'center' }}>
                      {client.open_ticket_count ?? 0}
                    </div>
                  </div>
              ))}

              {clients.length === 0 && (
                <div style={{ padding: '24px 20px', textAlign: 'center', fontSize: 13, color: T.subtextColor }}>
                  {loading ? 'Loading clients…' : 'No clients found'}
                </div>
              )}

              <div style={{ padding: '10px 20px' }}>
                <button
                  onClick={() => router.push('/clients')}
                  style={{ fontSize: 12, color: T.blue, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  View all clients →
                </button>
              </div>
            </div>

          </div>

          {/* ── Compliance Calendar (full-width) ────────────────────────────── */}
          <div style={{ marginTop: 20 }}>
            <ComplianceCalendar
              key={calendarRefreshKey}
              showFilters={true}
              clients={clients.map((c: any) => ({ id: c.id, name: c.name }))}
              onAddEvent={() => setShowEventModal(true)}
              onMicrosoftStatusChange={setMicrosoftConnected}
              onEventClick={(event) => setDetailEvent(event)}
            />
          </div>

        </div>
      </div>

      {showEventModal && (
        <CalendarEventModal
          clients={clients.map((c: any) => ({ id: c.id, name: c.name }))}
          onClose={() => setShowEventModal(false)}
          onSaved={() => setCalendarRefreshKey(k => k + 1)}
          microsoftConnected={microsoftConnected}
        />
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          clients={clients.map((c: any) => ({ id: c.id, name: c.name }))}
          onClose={() => setDetailEvent(null)}
          onEdit={(ev) => { setDetailEvent(null); setEditEvent(ev) }}
          onDelete={() => { setDetailEvent(null); setCalendarRefreshKey(k => k + 1) }}
          microsoftConnected={microsoftConnected}
        />
      )}

      {editEvent && (
        <CalendarEventModal
          mode="edit"
          event={editEvent}
          clients={clients.map((c: any) => ({ id: c.id, name: c.name }))}
          onClose={() => setEditEvent(null)}
          onSaved={() => { setEditEvent(null); setCalendarRefreshKey(k => k + 1) }}
          microsoftConnected={microsoftConnected}
        />
      )}
    </Layout>
  )
}
