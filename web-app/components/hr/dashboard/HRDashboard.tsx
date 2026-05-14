'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Clock, Calendar, FileText, Loader2, Building2, CheckSquare } from 'lucide-react'

const T = {
  navy:    '#1B3A5C',
  blue:    '#035F9E',
  teal:    '#4BACC6',
  green:   '#28A745',
  orange:  '#F5A623',
  red:     '#DC3545',
  border:  '#E2E8F0',
  bg:      '#FAFBFC',
  gray500: '#6B7280',
  gray600: '#4B5563',
  white:   '#FFFFFF',
}

interface DashboardMetrics {
  headcount: {
    total: number
    byDepartment: Array<{ department: string; count: number }>
    byClassification: Array<{ classification: string; count: number }>
  }
  timeTracking: { pendingApprovals: number }
  pto: {
    pendingRequests: number
    totalUsed: number
    totalBalance: number
    upcomingThisWeek?: number
    upcomingThisMonth?: number
  }
  compliance: { unsignedDocuments: number }
  checklists: { activeOnboarding: number; activeOffboarding: number }
  benefits: { activeEnrollments: number; byType: Array<{ type: string; count: number }> }
}

function StatCard({
  label, value,
}: {
  label: string
  value: number
  icon?: React.ComponentType<any>
  accent?: string
}) {
  return (
    <div style={{
      background: '#FFFFFF',
      border: '1px solid #E5E7EB',
      borderRadius: 8,
      padding: '20px 24px',
      flex: 1,
      minWidth: 0,
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{value}</div>
    </div>
  )
}

export default function HRDashboard() {
  const router = useRouter()
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { loadMetrics() }, [])

  const loadMetrics = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/hr/dashboard/metrics')
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `HTTP ${res.status}`)
      }
      setMetrics(await res.json())
    } catch (err: any) {
      console.error('HR metrics error:', err)
      setError(err.message)
      setMetrics({
        headcount: { total: 0, byDepartment: [], byClassification: [] },
        timeTracking: { pendingApprovals: 0 },
        pto: { pendingRequests: 0, totalUsed: 0, totalBalance: 0 },
        compliance: { unsignedDocuments: 0 },
        checklists: { activeOnboarding: 0, activeOffboarding: 0 },
        benefits: { activeEnrollments: 0, byType: [] },
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 0' }}>
        <Loader2 style={{ width: 20, height: 20, color: T.blue, animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 10, color: T.gray500, fontSize: 14 }}>Loading...</span>
      </div>
    )
  }

  if (!metrics) return null

  const sectionCard: React.CSSProperties = {
    background: T.white,
    border: `1px solid ${T.border}`,
    borderRadius: 6,
    padding: 20,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPI row */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <StatCard label="Total Employees"        value={metrics.headcount.total}                 icon={Users}       accent={T.blue}   />
        <StatCard label="Pending Time Approvals" value={metrics.timeTracking.pendingApprovals}    icon={Clock}       accent={T.orange} />
        <StatCard label="Pending PTO Requests"   value={metrics.pto.pendingRequests}              icon={Calendar}    accent={T.green}  />
        <StatCard label="Unsigned Documents"     value={metrics.compliance.unsignedDocuments}     icon={FileText}    accent={T.red}    />
      </div>

      {/* Secondary row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

        {/* PTO Overview */}
        <div style={sectionCard}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: T.navy }}>PTO Overview</span>
            <button
              onClick={() => router.push('/hr-team-management?tab=pto-calendar')}
              style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: T.blue, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}
            >
              <Calendar style={{ width: 13, height: 13 }} />
              View Calendar
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Total Used',    value: `${metrics.pto.totalUsed.toFixed(1)} days` },
              { label: 'Total Balance', value: `${metrics.pto.totalBalance.toFixed(1)} days` },
              ...(metrics.pto.upcomingThisWeek  != null ? [{ label: 'Upcoming This Week',  value: `${metrics.pto.upcomingThisWeek} requests` }] : []),
              ...(metrics.pto.upcomingThisMonth != null ? [{ label: 'Upcoming This Month', value: `${metrics.pto.upcomingThisMonth} requests` }] : []),
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: T.gray600 }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: T.navy }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Active Checklists */}
        <div style={sectionCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <CheckSquare style={{ width: 14, height: 14, color: T.gray500 }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: T.navy }}>Active Checklists</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Onboarding',   value: metrics.checklists.activeOnboarding },
              { label: 'Offboarding',  value: metrics.checklists.activeOffboarding },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: T.gray600 }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: T.navy }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Headcount by Department */}
      {metrics.headcount.byDepartment.length > 0 && (
        <div style={sectionCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <Building2 style={{ width: 14, height: 14, color: T.gray500 }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: T.navy }}>Headcount by Department</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {metrics.headcount.byDepartment.map(({ department, count }) => (
              <div key={department} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: T.gray600 }}>{department}</span>
                <span style={{
                  fontSize: 11, fontWeight: 600, color: T.blue,
                  background: '#EFF6FF', padding: '2px 8px', borderRadius: 10,
                }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
