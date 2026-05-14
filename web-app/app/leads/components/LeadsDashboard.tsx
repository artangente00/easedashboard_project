'use client'

import { useState, useMemo } from 'react'
import { Clock } from 'lucide-react'
import { BRAND, GRAY, STATUS, STAT_LABEL, STAT_NUMBER } from '@/lib/design-tokens'

interface DashboardData {
  totalLeads: number
  activeLeads: number
  convertedLeads: number
  convertedLeadsData?: Array<{ id: string; converted_at: string | null }>
  followUpsDueToday: number
  proposalsInPlay: number
  avgLeadAgeDays: number
  countsByStatus: Record<string, number>
  countsByOwner: Array<{ name: string; count: number }>
  countsBySource: Array<{ name: string; count: number }>
  followUpBuckets: {
    dueToday: number
    overdue: number
    noNextFollowUp: number
    stale30Plus: number
  }
  hotLeads: Array<{ id: string; name: string; company: string; status: string; priority: string }>
  recentActivities: Array<{
    id: string
    timestamp: string
    type: string
    summary: string
    actorName: string | null
    leadName: string
    companyName: string
  }>
  pipelineMrr: number
  conversionFunnel: Array<{ stage: string; count: number; cumulative: number; rate: number }>
  agingByStage: Array<{ stage: string; count: number; avgDays: number }>
}

interface LeadsDashboardProps {
  data: DashboardData
  onNavigateToLeads?: (filters: { status?: string; dateRange?: string; followUpDueToday?: boolean }) => void
}

const cardStyle: React.CSSProperties = {
  background: GRAY.white, borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  padding: 24, border: `1px solid ${GRAY[200]}`,
}
const headingStyle: React.CSSProperties = {
  fontSize: 16, fontWeight: 600, color: GRAY[700], marginBottom: 16,
}

function fmtStatus(s: string) {
  return s.replace(/_/g, ' ').toLowerCase().split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

export default function LeadsDashboard({ data, onNavigateToLeads }: LeadsDashboardProps) {
  const pipelineTotal = Object.values(data.countsByStatus).reduce((s, c) => s + c, 0)
  const [convertedDateRange, setConvertedDateRange] = useState('all')

  const convertedCount = useMemo(() => {
    if (!data.convertedLeadsData || convertedDateRange === 'all') return data.convertedLeads
    const now = new Date()
    const days: Record<string, number> = { lastMonth: 30, threeMonths: 90, sixMonths: 180, year: 365 }
    const d = days[convertedDateRange]
    if (!d) return data.convertedLeads
    const start = new Date(now.getTime() - d * 86400000)
    return data.convertedLeadsData.filter(l => l.converted_at && new Date(l.converted_at) >= start).length
  }, [data.convertedLeadsData, data.convertedLeads, convertedDateRange])

  const nav = (filters: any) => onNavigateToLeads && onNavigateToLeads(filters)

  const kpiCards = [
    { label: 'Total Leads', value: String(data.totalLeads), onClick: () => nav({}) },
    { label: 'Active Leads', value: String(data.activeLeads), onClick: () => nav({ status: 'active' }) },
    { label: 'Follow-Ups Due Today', value: String(data.followUpsDueToday), onClick: () => nav({ followUpDueToday: true }) },
    { label: 'Proposals In Play', value: String(data.proposalsInPlay), onClick: () => nav({ status: 'PROPOSAL_SENT' }) },
    { label: 'Pipeline MRR', value: `$${data.pipelineMrr.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, onClick: () => nav({ status: 'active' }), isMoney: true },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16 }}>
        {kpiCards.map((card, i) => (
          <div key={i} onClick={card.onClick} style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px', cursor: 'pointer' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 8 }}>{card.label}</div>
            <div style={{ fontSize: 36, fontWeight: 700, color: (card as any).isMoney ? '#16A34A' : GRAY[900], lineHeight: 1 }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Converted + Avg Lead Age */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div
          onClick={() => nav({ status: 'CONVERTED', dateRange: convertedDateRange })}
          style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px', cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>Converted</div>
            <select
              onClick={e => e.stopPropagation()}
              value={convertedDateRange}
              onChange={e => setConvertedDateRange(e.target.value)}
              style={{ fontSize: 12, border: '1px solid #E5E7EB', borderRadius: 4, padding: '3px 8px', background: '#fff', color: '#111827' }}
            >
              <option value="all">All Time</option>
              <option value="lastMonth">Last Month</option>
              <option value="threeMonths">Three Months</option>
              <option value="sixMonths">Six Months</option>
              <option value="year">Year</option>
            </select>
          </div>
          <div style={{ fontSize: 36, fontWeight: 700, color: GRAY[900], lineHeight: 1 }}>{convertedCount}</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 8 }}>Avg Lead Age</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: GRAY[900], lineHeight: 1 }}>{data.avgLeadAgeDays}d</div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Pipeline by Status */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Pipeline by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(data.countsByStatus).map(([status, count]) => {
              const pct = pipelineTotal > 0 ? (count / pipelineTotal) * 100 : 0
              return (
                <div key={status}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 13, color: '#374151' }}>{fmtStatus(status)}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{count}</span>
                  </div>
                  <div style={{ width: '100%', background: '#E5E7EB', borderRadius: 99, height: 6 }}>
                    <div style={{ width: `${pct}%`, background: '#035F9E', borderRadius: 99, height: 6, transition: 'width 0.3s' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Leads by Source */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Leads by Source</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.countsBySource.slice(0, 8).map(item => (
              <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                  {fmtStatus(item.name)}
                </span>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Follow-Up Health + By Owner */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Follow-Up Health */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Follow-Up Health</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'Due Today',       value: data.followUpBuckets.dueToday,       bg: '#DCFCE7', color: '#16A34A' },
              { label: 'Overdue',          value: data.followUpBuckets.overdue,         bg: '#FEE2E2', color: '#DC3545' },
              { label: 'No Follow-Up Set', value: data.followUpBuckets.noNextFollowUp, bg: '#FEF9C3', color: '#D97706' },
              { label: 'Stale (30+ days)', value: data.followUpBuckets.stale30Plus,    bg: '#FEF3C7', color: '#F97316' },
            ].map(b => (
              <div key={b.label} style={{ padding: 12, background: b.bg, borderRadius: 8 }}>
                <p style={{ fontSize: 24, fontWeight: 700, color: b.color }}>{b.value}</p>
                <p style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>{b.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Leads by Owner */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Leads by Owner</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.countsByOwner.slice(0, 8).map(item => {
              const pct = data.totalLeads > 0 ? (item.count / data.totalLeads) * 100 : 0
              return (
                <div key={item.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 13, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>{item.name}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{item.count}</span>
                  </div>
                  <div style={{ width: '100%', background: '#E5E7EB', borderRadius: 99, height: 5 }}>
                    <div style={{ width: `${pct}%`, background: '#2E75B6', borderRadius: 99, height: 5 }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Conversion Funnel + Lead Aging */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Conversion Funnel */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Conversion Funnel</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.conversionFunnel.map((step, i) => {
              const maxCount = data.conversionFunnel[0]?.count || 1
              const pct = maxCount > 0 ? (step.count / maxCount) * 100 : 0
              return (
                <div key={step.stage}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 13, color: '#374151' }}>{fmtStatus(step.stage)}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
                      {step.count} <span style={{ fontSize: 11, color: '#9CA3AF' }}>({step.rate}%)</span>
                    </span>
                  </div>
                  <div style={{ width: '100%', background: '#E5E7EB', borderRadius: 99, height: 6 }}>
                    <div style={{
                      width: `${Math.max(pct, 2)}%`,
                      background: i === data.conversionFunnel.length - 1 ? '#16A34A' : '#035F9E',
                      borderRadius: 99, height: 6, transition: 'width 0.3s',
                    }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Lead Aging by Stage */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Lead Aging by Stage</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.agingByStage
              .filter(s => !['CONVERTED', 'NOT_INTERESTED'].includes(s.stage))
              .map(item => {
              const maxDays = Math.max(...data.agingByStage.map(s => s.avgDays), 1)
              const pct = (item.avgDays / maxDays) * 100
              const isHigh = item.avgDays > 30
              return (
                <div key={item.stage}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 13, color: '#374151' }}>{fmtStatus(item.stage)}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: isHigh ? '#F97316' : '#111827' }}>
                      {item.avgDays}d avg <span style={{ fontSize: 11, color: '#9CA3AF' }}>({item.count})</span>
                    </span>
                  </div>
                  <div style={{ width: '100%', background: '#E5E7EB', borderRadius: 99, height: 6 }}>
                    <div style={{
                      width: `${Math.max(pct, 2)}%`,
                      background: isHigh ? '#F97316' : '#2E75B6',
                      borderRadius: 99, height: 6,
                    }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Hot Leads + Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Hot Leads */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Hot Leads</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {data.hotLeads.length === 0 ? (
              <p style={{ fontSize: 13, color: '#9CA3AF' }}>No hot leads</p>
            ) : data.hotLeads.map(lead => (
              <div key={lead.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px', borderRadius: 6 }}
                onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                onMouseLeave={e => (e.currentTarget.style.background = '')}
              >
                <div style={{ overflow: 'hidden' }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.name}</p>
                  <p style={{ fontSize: 11, color: '#9CA3AF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.company}</p>
                </div>
                <span style={{
                  fontSize: 12, fontWeight: 600, textTransform: 'uppercase',
                  color: lead.priority === 'HOT' ? STATUS.danger : STATUS.warningOrange,
                  flexShrink: 0, marginLeft: 8,
                }}>
                  {lead.priority}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div style={cardStyle}>
          <h3 style={headingStyle}>Recent Activity</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 320, overflowY: 'auto' }}>
            {data.recentActivities.length === 0 ? (
              <p style={{ fontSize: 13, color: '#9CA3AF' }}>No recent activity</p>
            ) : data.recentActivities.map(activity => (
              <div key={activity.id} style={{ display: 'flex', gap: 10 }}>
                <div style={{ width: 30, height: 30, background: '#F3F4F6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Clock style={{ width: 14, height: 14, color: '#6B7280' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activity.summary}</p>
                  <p style={{ fontSize: 11, color: '#9CA3AF' }}>
                    {activity.leadName} · {activity.actorName || 'System'} · {new Date(activity.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
