'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import {
  Users, DollarSign, TrendingUp, Target, Award, ChevronDown, ChevronUp,
  CheckCircle2, XCircle, AlertCircle, Clock, Building2, BarChart2, Layers
} from 'lucide-react'

// ── Types ────────────────────────────────────────────────────────────────────

interface ClientRow {
  id: string
  company_name: string
  nmls_number: string | null
  status: string
  relationship_owner: string | null
  client_type: string | null
  service_tier: string | null
  tier_status: string | null
  total_monthly_revenue: number | null
  annual_value: number | null
  num_los: number | null
  num_states_licensed: number | null
  num_svc_contracted: number | null
  num_svc_performing: number | null
  talentlms_branch_id: string | null
  monthly_subscription: number | null
  billing_type: string | null
  discount_pct: number | null
  discount_status: string | null
  handles_registered_agent: boolean | null
  contract_renewal_date: string | null
}

interface SummaryData {
  total_clients: number
  active_clients: number
  mrr: number
  arr: number
  arr_goal: number
  arr_progress_pct: number
}

// ── Constants ─────────────────────────────────────────────────────────────────

const ARR_GOAL = 1_750_000

const TIER_COLORS: Record<string, string> = {
  'Launch':           '#7C3AED',
  'Grow':             '#035F9E',
  'Scale':            '#0891B2',
  'Thrive':           '#059669',
  'Enterprise':       '#D97706',
  'Enterprise Plus':  '#DC2626',
  'Legacy':           '#6B7280',
  'À La Carte Only':  '#9CA3AF',
}

const TIER_ORDER = [
  'Launch', 'Grow', 'Scale', 'Thrive', 'Enterprise', 'Enterprise Plus', 'Legacy', 'À La Carte Only'
]

const SERVICES = [
  'Compliance Huddle', 'Policies & Procedures', 'Exam Support',
  'Compliance Trainings', 'Reporting', 'Company Licensing', 'LO Licensing',
  'Loan Audits', 'Marketing Review', 'BSA/AML & OFAC Audit', 'IT/GLBA Audit'
]

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmt$ = (n: number | null | undefined, dec = 0) =>
  n == null ? '—' : '$' + n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })

const fmtPct = (n: number) => n.toFixed(1) + '%'

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { bg: string; color: string }> = {
    Active:   { bg: '#D1FAE5', color: '#065F46' },
    'At Risk':{ bg: '#FEF3C7', color: '#92400E' },
    Churned:  { bg: '#FEE2E2', color: '#991B1B' },
    Prospect: { bg: '#F3F4F6', color: '#374151' },
    Inactive: { bg: '#F3F4F6', color: '#6B7280' },
  }
  const s = cfg[status] ?? cfg['Inactive'] ?? { bg: '#F3F4F6', color: '#6B7280' }
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600
    }}>
      {status}
    </span>
  )
}

function TierBadge({ tier }: { tier: string | null }) {
  if (!tier) return <span style={{ color: '#9CA3AF', fontSize: 12 }}>—</span>
  const color = TIER_COLORS[tier] ?? '#6B7280'
  return (
    <span style={{
      background: color + '18', color, border: `1px solid ${color}40`,
      padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap'
    }}>
      {tier}
    </span>
  )
}

function ProgressBar({ pct, color = '#035F9E' }: { pct: number; color?: string }) {
  const clamped = Math.min(100, Math.max(0, pct))
  return (
    <div style={{ background: '#E5E7EB', borderRadius: 4, height: 6, width: '100%', overflow: 'hidden' }}>
      <div style={{ width: `${clamped}%`, background: color, height: '100%', borderRadius: 4, transition: 'width 0.3s' }} />
    </div>
  )
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8,
      padding: '16px', ...style
    }}>
      {children}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 12, fontWeight: 700, color: '#1B3A5C', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
      {children}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

interface TeamMember {
  id: string
  full_name: string | null
  email: string | null
  role: string | null
}

export default function ClientRevenuePage() {
  const [clients, setClients] = useState<ClientRow[]>([])
  const [summary, setSummary] = useState<SummaryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [workloadOpen, setWorkloadOpen] = useState(false)
  const [sortCol, setSortCol] = useState<string>('total_monthly_revenue')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [savingOwnerFor, setSavingOwnerFor] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/revenue/clients').then(r => r.json()).catch(() => []),
      fetch('/api/revenue/summary').then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/team-members').then(r => r.json()).catch(() => null),
    ]).then(([c, s, t]) => {
      setClients(Array.isArray(c) ? c : [])
      setSummary(s && typeof s === 'object' && !Array.isArray(s) ? s : null)
      const items = Array.isArray(t) ? t : (t?.items ?? [])
      setTeamMembers(Array.isArray(items) ? items : [])
      setLoading(false)
    })
  }, [])

  async function updateClientOwner(clientId: string, ownerId: string | null) {
    setSavingOwnerFor(clientId)
    try {
      const res = await fetch(`/api/clients/${clientId}/relationship-owner`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner_id: ownerId }),
      })
      if (!res.ok) throw new Error(await res.text())
      const ownerName = ownerId
        ? (teamMembers.find(m => m.id === ownerId)?.full_name ?? null)
        : null
      setClients(prev => prev.map(c =>
        c.id === clientId ? { ...c, relationship_owner: ownerName } : c
      ))
    } catch (err) {
      console.error('[client-revenue] owner update failed:', err)
      alert('Failed to update owner — see console for details')
    } finally {
      setSavingOwnerFor(null)
    }
  }

  // ── Derived metrics ──────────────────────────────────────────────────────

  const metrics = useMemo(() => {
    const active = clients.filter(c => c.status === 'Active')
    const mrr = active.reduce((s, c) => s + (c.total_monthly_revenue ?? 0), 0)
    const arr = mrr * 12
    const avgRev = active.length ? mrr / active.length : 0
    const arrPct = ARR_GOAL ? (arr / ARR_GOAL) * 100 : 0
    const onTrack = arrPct >= 78

    const statusCount = clients.reduce((acc, c) => {
      acc[c.status] = (acc[c.status] ?? 0) + 1; return acc
    }, {} as Record<string, number>)

    // Revenue by owner
    const byOwner = Object.entries(
      clients.reduce((acc, c) => {
        const owner = c.relationship_owner ?? 'Unassigned'
        if (!acc[owner]) acc[owner] = { clients: 0, rev: 0 }
        acc[owner].clients++
        acc[owner].rev += c.total_monthly_revenue ?? 0
        return acc
      }, {} as Record<string, { clients: number; rev: number }>)
    ).sort((a, b) => b[1].rev - a[1].rev)

    // Goals
    const totalNonDeleted = clients.length
    const raClients = clients.filter(c => c.handles_registered_agent).length
    const raPct = totalNonDeleted ? (raClients / totalNonDeleted) * 100 : 0

    // AuditHound — approximate via talentlms presence as proxy for now (no audithound_enrolled field)
    // We'll show N/A if we can't compute
    const auditHoundClients = clients.filter(c => c.talentlms_branch_id).length
    const auditHoundPct = totalNonDeleted ? (auditHoundClients / totalNonDeleted) * 100 : 0

    // Renewals
    const now = new Date()
    const in30 = new Date(now); in30.setDate(in30.getDate() + 30)
    const in90 = new Date(now); in90.setDate(in90.getDate() + 90)
    const renewals30 = clients.filter(c => {
      if (!c.contract_renewal_date) return false
      const d = new Date(c.contract_renewal_date)
      return d >= now && d <= in30
    })
    const renewals31_90 = clients.filter(c => {
      if (!c.contract_renewal_date) return false
      const d = new Date(c.contract_renewal_date)
      return d > in30 && d <= in90
    })

    // Discount
    const discountActive = clients.filter(c => c.discount_status === 'Active' || (c.discount_pct && c.discount_pct > 0 && c.discount_status !== 'Expired')).length
    const discountExpired = clients.filter(c => c.discount_status === 'Expired').length
    const noDiscount = clients.filter(c => !c.discount_pct || c.discount_pct === 0).length

    // Billing type
    const billingTypes = clients.reduce((acc, c) => {
      const bt = c.billing_type ?? 'Unknown'
      acc[bt] = (acc[bt] ?? 0) + 1; return acc
    }, {} as Record<string, number>)

    // Tier breakdown
    const tierBreakdown = TIER_ORDER.map(tier => {
      const rows = clients.filter(c => c.service_tier === tier)
      const rev = rows.reduce((s, c) => s + (c.total_monthly_revenue ?? 0), 0)
      const avg = rows.length ? rev / rows.length : 0
      return { tier, count: rows.length, rev, avg, pct: totalNonDeleted ? (rows.length / totalNonDeleted) * 100 : 0 }
    }).filter(t => t.count > 0)

    return {
      mrr, arr, arrPct, avgRev, onTrack,
      activeCount: active.length,
      statusCount, byOwner,
      raPct, raClients,
      auditHoundPct, auditHoundClients,
      renewals30, renewals31_90,
      discountActive, discountExpired, noDiscount,
      billingTypes, tierBreakdown,
      totalNonDeleted,
    }
  }, [clients])

  // ── Filtered client table ────────────────────────────────────────────────

  const filteredClients = useMemo(() => {
    let rows = clients
    if (search) {
      const q = search.toLowerCase()
      rows = rows.filter(c =>
        c.company_name?.toLowerCase().includes(q) ||
        c.nmls_number?.toLowerCase().includes(q) ||
        c.relationship_owner?.toLowerCase().includes(q)
      )
    }
    if (tierFilter) rows = rows.filter(c => c.service_tier === tierFilter)
    if (statusFilter) rows = rows.filter(c => c.status === statusFilter)

    rows = [...rows].sort((a, b) => {
      let av: any = (a as any)[sortCol] ?? ''
      let bv: any = (b as any)[sortCol] ?? ''
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return rows
  }, [clients, search, tierFilter, statusFilter, sortCol, sortDir])

  function toggleSort(col: string) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('desc') }
  }

  const displayArr = summary?.arr ?? metrics.arr
  const displayMrr = summary?.mrr ?? metrics.mrr
  const displayArrPct = summary?.arr_progress_pct ?? metrics.arrPct
  const displayActive = summary?.active_clients ?? metrics.activeCount
  const displayTotal = summary?.total_clients ?? metrics.totalNonDeleted

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: '#6B7280', fontFamily: 'Inter, system-ui, sans-serif' }}>
        Loading revenue data…
      </div>
    )
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Revenue Dashboard" subtitle="EASE Contract & Revenue — 2026 Performance" />
        <div className="flex-1 overflow-y-auto p-8">
        <div style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>

      {/* ── Row 1: KPI Bar ─────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 20 }}>

        {/* Total Clients */}
        <Card>
          <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Clients</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#1B3A5C', marginTop: 8 }}>{displayTotal}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{displayActive} active</div>
        </Card>

        {/* Monthly Revenue */}
        <Card>
          <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Monthly Revenue</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#1B3A5C', marginTop: 8 }}>{fmt$(displayMrr)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>MRR</div>
        </Card>

        {/* Annual Revenue */}
        <Card>
          <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Annual Revenue</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#1B3A5C', marginTop: 8 }}>{fmt$(displayArr)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>ARR (MRR × 12)</div>
        </Card>

        {/* Avg Rev / Client */}
        <Card>
          <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Avg Rev / Client</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#1B3A5C', marginTop: 8 }}>{fmt$(metrics.avgRev)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>active clients</div>
        </Card>

        {/* ARR Goal Progress */}
        <Card>
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>ARR Goal Progress</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1B3A5C', marginTop: 8 }}>{fmtPct(displayArrPct)}</div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>of {fmt$(ARR_GOAL)} goal</div>
          </div>
          <ProgressBar pct={displayArrPct} color={displayArrPct >= 78 ? '#059669' : '#DC3545'} />
        </Card>

        {/* 2026 Status */}
        <Card>
          <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>2026 Status</div>
          <div style={{
            marginTop: 8,
            fontSize: 13, fontWeight: 700,
            color: metrics.onTrack ? '#065F46' : '#991B1B',
          }}>
            {metrics.onTrack ? 'On Track' : 'Behind'}
          </div>
        </Card>
      </div>

      {/* ── Row 2: Three Column Layout ──────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>

        {/* LEFT — Client Status + Revenue by Owner */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Card>
            <SectionTitle>Client Status</SectionTitle>
            {[
              { label: 'Active',   color: '#065F46', bg: '#D1FAE5', key: 'Active' },
              { label: 'At Risk',  color: '#92400E', bg: '#FEF3C7', key: 'At Risk' },
              { label: 'Churned',  color: '#991B1B', bg: '#FEE2E2', key: 'Churned' },
              { label: 'Prospect', color: '#374151', bg: '#F3F4F6', key: 'Prospect' },
            ].map(({ label, color, bg, key }) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: '#374151' }}>{label}</span>
                <span style={{ background: bg, color, padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                  {metrics.statusCount[key] ?? 0}
                </span>
              </div>
            ))}
            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 8, marginTop: 4, display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, color: '#374151', fontWeight: 600 }}>Total</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C' }}>{displayTotal}</span>
            </div>
          </Card>

          <Card>
            <SectionTitle>Revenue by Owner</SectionTitle>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                  <th style={{ textAlign: 'left', padding: '4px 0', color: '#6B7280', fontWeight: 600 }}>Owner</th>
                  <th style={{ textAlign: 'center', padding: '4px 0', color: '#6B7280', fontWeight: 600 }}>Clients</th>
                  <th style={{ textAlign: 'right', padding: '4px 0', color: '#6B7280', fontWeight: 600 }}>Monthly Rev</th>
                </tr>
              </thead>
              <tbody>
                {metrics.byOwner.map(([owner, { clients: cnt, rev }]) => (
                  <tr key={owner} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '5px 0', color: '#374151' }}>{owner}</td>
                    <td style={{ textAlign: 'center', color: '#374151' }}>{cnt}</td>
                    <td style={{ textAlign: 'right', color: '#059669', fontWeight: 500 }}>{fmt$(rev)}</td>
                  </tr>
                ))}
                {metrics.byOwner.length === 0 && (
                  <tr><td colSpan={3} style={{ color: '#9CA3AF', padding: '8px 0', textAlign: 'center' }}>No data</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        </div>

        {/* MIDDLE — Goals Tracker + Renewals */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Card>
            <SectionTitle>2026 Goals Tracker</SectionTitle>
            {[
              {
                label: '% Clients Using Registered Agent',
                target: '100%',
                current: fmtPct(metrics.raPct),
                pct: metrics.raPct,
                color: metrics.raPct >= 100 ? '#059669' : metrics.raPct >= 75 ? '#D97706' : '#DC3545',
              },
              {
                label: '$1,750,000 ARR',
                target: fmt$(ARR_GOAL),
                current: fmt$(displayArr),
                pct: displayArrPct,
                color: displayArrPct >= 78 ? '#059669' : '#DC3545',
              },
              {
                label: '50% AuditHound Adoption',
                target: '50%',
                current: fmtPct(metrics.auditHoundPct),
                pct: (metrics.auditHoundPct / 50) * 100,
                color: metrics.auditHoundPct >= 50 ? '#059669' : metrics.auditHoundPct >= 35 ? '#D97706' : '#DC3545',
              },
            ].map(({ label, target, current, pct, color }) => (
              <div key={label} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{label}</span>
                  <span style={{
                    background: color + '18', color,
                    padding: '1px 7px', borderRadius: 10, fontSize: 11, fontWeight: 600
                  }}>
                    {pct >= 100 ? 'Done' : pct >= 78 ? 'On Track' : 'Behind'}
                  </span>
                </div>
                <ProgressBar pct={Math.min(pct, 100)} color={color} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                  <span style={{ fontSize: 11, color: '#6B7280' }}>Current: {current}</span>
                  <span style={{ fontSize: 11, color: '#6B7280' }}>Target: {target}</span>
                </div>
              </div>
            ))}
          </Card>

          <Card>
            <SectionTitle>Upcoming Renewals</SectionTitle>
            {[
              {
                label: 'Next 30 Days',
                rows: metrics.renewals30,
                color: '#DC3545',
              },
              {
                label: '31–90 Days',
                rows: metrics.renewals31_90,
                color: '#D97706',
              },
            ].map(({ label, rows, color }) => {
              const rev = rows.reduce((s, c) => s + (c.total_monthly_revenue ?? 0), 0)
              return (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #F3F4F6' }}>
                  <div>
                    <div style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>{label}</div>
                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>Rev at risk: {fmt$(rev)}</div>
                  </div>
                  <span style={{
                    background: rows.length ? color + '18' : '#F3F4F6',
                    color: rows.length ? color : '#9CA3AF',
                    padding: '3px 12px', borderRadius: 12, fontSize: 14, fontWeight: 700
                  }}>
                    {rows.length}
                  </span>
                </div>
              )
            })}
            {metrics.renewals30.length === 0 && metrics.renewals31_90.length === 0 && (
              <div style={{ fontSize: 12, color: '#9CA3AF', textAlign: 'center', padding: '8px 0' }}>
                No renewal dates on file
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT — Discount, Billing, AuditHound */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          <Card>
            <SectionTitle>Discount Status</SectionTitle>
            {[
              { label: 'Active Discounts',  val: metrics.discountActive,  color: '#D97706', bg: '#FEF3C7' },
              { label: 'Expired Discounts', val: metrics.discountExpired,  color: '#DC3545', bg: '#FEE2E2' },
              { label: 'No Discount',       val: metrics.noDiscount,       color: '#6B7280', bg: '#F3F4F6' },
            ].map(({ label, val, color, bg }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: '#374151' }}>{label}</span>
                <span style={{ background: bg, color, padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                  {val}
                </span>
              </div>
            ))}
            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 8, marginTop: 4, display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, color: '#374151', fontWeight: 600 }}>Total</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C' }}>{displayTotal}</span>
            </div>
          </Card>

          <Card>
            <SectionTitle>Billing Type</SectionTitle>
            {[
              { label: 'Monthly Subscription', key: 'Subscription' },
              { label: 'Monthly Subscription', key: 'Monthly Subscription' },
              { label: 'À La Carte Only',       key: 'À La Carte' },
              { label: 'Hybrid',                key: 'Hybrid' },
            ]
              .reduce((acc, item) => {
                // Merge "Subscription" + "Monthly Subscription"
                const existing = acc.find(a => a.label === item.label)
                if (existing) { existing.val += (metrics.billingTypes[item.key] ?? 0); return acc }
                acc.push({ label: item.label, val: metrics.billingTypes[item.key] ?? 0 })
                return acc
              }, [] as { label: string; val: number }[])
              .concat(
                Object.entries(metrics.billingTypes)
                  .filter(([k]) => !['Subscription','Monthly Subscription','À La Carte','Hybrid'].includes(k))
                  .map(([k, v]) => ({ label: k, val: v }))
              )
              .filter(r => r.val > 0)
              .map(({ label, val }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: '#374151' }}>{label}</span>
                <span style={{ background: '#EFF6FF', color: '#035F9E', padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                  {val}
                </span>
              </div>
            ))}
            {Object.keys(metrics.billingTypes).length === 0 && (
              <div style={{ fontSize: 12, color: '#9CA3AF', textAlign: 'center' }}>No billing data</div>
            )}
          </Card>

          <Card>
            <SectionTitle>AuditHound Metrics</SectionTitle>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: '#374151' }}>Clients Enrolled</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C' }}>{metrics.auditHoundClients}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: '#374151' }}>LOs Covered</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#1B3A5C' }}>
                {clients.filter(c => c.talentlms_branch_id).reduce((s, c) => s + (c.num_los ?? 0), 0).toLocaleString()}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: '#374151' }}>Monthly Revenue</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#059669' }}>
                {fmt$(clients.filter(c => c.talentlms_branch_id).reduce((s, c) => s + (c.total_monthly_revenue ?? 0), 0))}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#374151' }}>Annual Revenue</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#059669' }}>
                {fmt$(clients.filter(c => c.talentlms_branch_id).reduce((s, c) => s + (c.total_monthly_revenue ?? 0), 0) * 12)}
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* ── Row 3: Service & Workload (collapsible) ─────────────────────────── */}
      <Card style={{ marginBottom: 20 }}>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
          onClick={() => setWorkloadOpen(o => !o)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={16} color="#1B3A5C" />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Service &amp; Workload
            </span>
          </div>
          {workloadOpen ? <ChevronUp size={16} color="#6B7280" /> : <ChevronDown size={16} color="#6B7280" />}
        </div>

        {workloadOpen && (
          <div style={{ marginTop: 16 }}>
            {/* Service Tier Breakdown */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', marginBottom: 8 }}>Service Tier Breakdown</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #E5E7EB' }}>
                    {['Tier', 'Clients', 'Monthly Rev', 'Avg Rev/Client', '% of Clients'].map(h => (
                      <th key={h} style={{ padding: '6px 12px', textAlign: h === 'Tier' ? 'left' : 'right', color: '#6B7280', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {metrics.tierBreakdown.map(({ tier, count, rev, avg, pct }) => (
                    <tr key={tier} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '8px 12px' }}><TierBadge tier={tier} /></td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: '#374151' }}>{count}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: '#059669', fontWeight: 500 }}>{fmt$(rev)}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', color: '#374151' }}>{fmt$(avg)}</td>
                      <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                          <span style={{ color: '#374151', minWidth: 36, textAlign: 'right' }}>{fmtPct(pct)}</span>
                          <div style={{ width: 60 }}><ProgressBar pct={pct} color={TIER_COLORS[tier] ?? '#035F9E'} /></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {metrics.tierBreakdown.length === 0 && (
                    <tr><td colSpan={5} style={{ padding: '12px', textAlign: 'center', color: '#9CA3AF' }}>No tier data</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Service Adoption */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', marginBottom: 8 }}>Service Adoption</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #E5E7EB' }}>
                    {['Service', 'Contracted', 'Performing', 'Gap', 'Gap %'].map(h => (
                      <th key={h} style={{ padding: '6px 12px', textAlign: h === 'Service' ? 'left' : 'right', color: '#6B7280', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SERVICES.map(svc => {
                    // We don't have per-service data without a separate API — show placeholder
                    return (
                      <tr key={svc} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={{ padding: '7px 12px', color: '#374151' }}>{svc}</td>
                        <td style={{ padding: '7px 12px', textAlign: 'right', color: '#6B7280' }}>—</td>
                        <td style={{ padding: '7px 12px', textAlign: 'right', color: '#6B7280' }}>—</td>
                        <td style={{ padding: '7px 12px', textAlign: 'right', color: '#6B7280' }}>—</td>
                        <td style={{ padding: '7px 12px', textAlign: 'right', color: '#6B7280' }}>—</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>

      {/* ── Row 4: Client Table ──────────────────────────────────────────────── */}
      <Card>
        {/* Table controls */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={16} color="#1B3A5C" />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#1B3A5C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Clients ({filteredClients.length})
            </span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              placeholder="Search clients…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                padding: '6px 12px', border: '1px solid #E5E7EB', borderRadius: 6,
                fontSize: 13, outline: 'none', color: '#374151', minWidth: 180
              }}
            />
            <select
              value={tierFilter}
              onChange={e => setTierFilter(e.target.value)}
              style={{ padding: '6px 10px', border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 13, color: '#374151' }}
            >
              <option value="">All Tiers</option>
              {TIER_ORDER.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 13, color: '#374151' }}
            >
              <option value="">All Statuses</option>
              {['Active','At Risk','Churned','Prospect','Inactive'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #E5E7EB', background: '#F9FAFB' }}>
                {[
                  { label: 'CLIENT',      col: 'company_name' },
                  { label: 'NMLS',        col: 'nmls_number' },
                  { label: 'OWNER',       col: 'relationship_owner' },
                  { label: 'TIER',        col: 'service_tier' },
                  { label: 'LOs',         col: 'num_los' },
                  { label: 'STATES',      col: 'num_states_licensed' },
                  { label: 'SVCS C/P',    col: 'num_svc_performing' },
                  { label: 'MONTHLY REV', col: 'total_monthly_revenue' },
                  { label: 'ARR',         col: 'annual_value' },
                  { label: 'STATUS',      col: 'status' },
                  { label: 'TALENTLMS',   col: 'talentlms_branch_id' },
                ].map(({ label, col }) => (
                  <th
                    key={col}
                    onClick={() => toggleSort(col)}
                    style={{
                      padding: '8px 10px',
                      textAlign: ['total_monthly_revenue','annual_value','num_los','num_states_licensed','num_svc_performing'].includes(col) ? 'right' : 'left',
                      color: sortCol === col ? '#1B3A5C' : '#6B7280',
                      fontWeight: 600, fontSize: 11, cursor: 'pointer',
                      whiteSpace: 'nowrap', userSelect: 'none'
                    }}
                  >
                    {label} {sortCol === col ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredClients.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #F3F4F6' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}
                >
                  <td style={{ padding: '8px 10px', maxWidth: 200 }}>
                    <Link href={`/clients/${c.id}`} style={{ color: '#035F9E', fontWeight: 500, textDecoration: 'none', fontSize: 12 }}>
                      {c.company_name}
                    </Link>
                  </td>
                  <td style={{ padding: '8px 10px', color: '#6B7280', fontFamily: 'monospace', fontSize: 11 }}>
                    {c.nmls_number ?? '—'}
                  </td>
                  <td style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>
                    <select
                      value={teamMembers.find(m => m.full_name === c.relationship_owner)?.id ?? ''}
                      onChange={e => updateClientOwner(c.id, e.target.value || null)}
                      disabled={savingOwnerFor === c.id}
                      style={{
                        padding: '3px 4px',
                        fontSize: 12,
                        color: c.relationship_owner ? '#374151' : '#9CA3AF',
                        border: '1px solid #E5E7EB',
                        borderRadius: 4,
                        background: savingOwnerFor === c.id ? '#F3F4F6' : '#fff',
                        maxWidth: 140,
                        cursor: savingOwnerFor === c.id ? 'wait' : 'pointer',
                      }}
                      onClick={e => e.stopPropagation()}
                    >
                      <option value="">— Unassigned —</option>
                      {teamMembers.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.full_name || m.email || m.id.slice(0, 8)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '8px 10px' }}>
                    <TierBadge tier={c.service_tier} />
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: '#374151' }}>
                    {c.num_los ?? '—'}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: '#374151' }}>
                    {c.num_states_licensed ?? '—'}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: '#374151', fontFamily: 'monospace' }}>
                    {(c.num_svc_performing != null && c.num_svc_contracted != null)
                      ? `${c.num_svc_performing}/${c.num_svc_contracted}`
                      : '—'}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: '#059669', fontWeight: 500 }}>
                    {fmt$(c.total_monthly_revenue)}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: '#374151' }}>
                    {fmt$(c.annual_value ?? (c.total_monthly_revenue != null ? c.total_monthly_revenue * 12 : null))}
                  </td>
                  <td style={{ padding: '8px 10px' }}>
                    <StatusBadge status={c.status} />
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    {c.talentlms_branch_id
                      ? <CheckCircle2 size={14} color="#059669" />
                      : <XCircle size={14} color="#9CA3AF" />}
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF' }}>
                    No clients match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
        </div>
      </div>
    </Layout>
  )
}
