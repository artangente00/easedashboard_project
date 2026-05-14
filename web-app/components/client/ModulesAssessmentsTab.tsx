'use client'

import React, { useEffect, useState } from 'react'
import ClientTabHeader from './ClientTabHeader'

// ── Types ─────────────────────────────────────────────────────────────────────

type StatusState = 'active' | 'warning' | 'critical' | 'not_configured'

interface ModuleStatus {
  state: StatusState
  label: string
}

interface ModuleDef {
  id: string
  category: string
  name: string
  description: string
  endpoint: string
  isLive: boolean
  navRoute?: string   // If set, "View" navigates here instead of opening slide-out
}

interface ModuleData {
  status: ModuleStatus
  metric: string
  isLoading: boolean
}

interface ModulesAssessmentsTabProps {
  clientId: string
}

// ── Status badge styles ───────────────────────────────────────────────────────

const BADGE_STYLES: Record<StatusState, React.CSSProperties> = {
  active:         { background: '#F0FDF4', color: '#28A745', border: '1px solid #BBF7D0' },
  warning:        { background: '#FFFBEB', color: '#F5A623', border: '1px solid #FDE68A' },
  critical:       { background: '#FEF2F2', color: '#DC3545', border: '1px solid #FECACA' },
  not_configured: { background: '#F9FAFB', color: '#9CA3AF', border: '1px solid #E5E7EB' },
}

// ── Helper: compute generic status from a list of items ───────────────────────

function genericStatus(items: any[]): ModuleStatus {
  if (!items.length) return { state: 'not_configured', label: 'No Records' }
  const hasOverdue = items.some(i => {
    const s = (i.status ?? i.sar_status ?? '').toLowerCase()
    return s === 'overdue' || s === 'past_due' || s === 'expired'
  })
  if (hasOverdue) return { state: 'critical', label: 'Overdue Items' }
  return { state: 'active', label: 'Active' }
}

// ── Helper: compute status per-module given raw response ──────────────────────

function computeModuleData(id: string, raw: any): { status: ModuleStatus; metric: string } {
  const items: any[] = Array.isArray(raw) ? raw : (raw?.items ?? [])

  switch (id) {
    case 'consumer-complaints': {
      const overdue = items.filter(c => {
        if (['resolved', 'closed', 'dismissed'].includes((c.status ?? '').toLowerCase())) return false
        return (Date.now() - new Date(c.date_received).getTime()) > 30 * 24 * 60 * 60 * 1000
      }).length
      const status: ModuleStatus =
        overdue > 0      ? { state: 'critical',       label: `${overdue} Overdue` } :
        items.length > 0 ? { state: 'active',         label: 'Active' } :
                           { state: 'not_configured', label: 'No Records' }
      return { status, metric: `${items.length} total complaints` }
    }
    case 'sar-tracker': {
      const pastDeadline = items.filter(s => {
        if (['filed', 'closed', 'not_required'].includes((s.sar_status ?? '').toLowerCase())) return false
        return s.sar_deadline && new Date(s.sar_deadline) < new Date()
      }).length
      const status: ModuleStatus =
        pastDeadline > 0 ? { state: 'critical',       label: `${pastDeadline} Past Deadline` } :
        items.length > 0 ? { state: 'active',         label: 'Active' } :
                           { state: 'not_configured', label: 'No Records' }
      return { status, metric: `${items.length} total SARs` }
    }
    case 'policies': {
      const approved = items
        .filter(p => p.approved_at)
        .sort((a, b) => new Date(b.approved_at).getTime() - new Date(a.approved_at).getTime())
      const mostRecent = approved[0]
      if (!mostRecent) {
        return {
          status: { state: 'warning', label: 'No Approved P&P' },
          metric: 'No approved policies on record',
        }
      }
      const monthsAgo = (Date.now() - new Date(mostRecent.approved_at).getTime()) / (1000 * 60 * 60 * 24 * 30)
      const status: ModuleStatus =
        monthsAgo <= 12 ? { state: 'active',   label: 'Current' } :
        monthsAgo <= 18 ? { state: 'warning',  label: 'Review Due' } :
                          { state: 'critical', label: 'Overdue' }
      return { status, metric: `Last approved: ${new Date(mostRecent.approved_at).toLocaleDateString()}` }
    }
    case 'training': {
      const pct: number | null = raw?.completion_pct ?? raw?.avg_completion ?? null
      const status: ModuleStatus =
        pct === null ? { state: 'not_configured', label: 'No Data' } :
        pct >= 80    ? { state: 'active',         label: `${pct}% Complete` } :
        pct >= 60    ? { state: 'warning',        label: `${pct}% Complete` } :
                       { state: 'critical',       label: `${pct}% Complete` }
      const metric = raw?.total_learners ? `${raw.total_learners} enrolled learners` : `${items.length} records`
      return { status, metric }
    }
    case 'mcr-filings': {
      const mcr = items.filter(f => f.filing_source === 'MCR' || f.filing_type === 'MCR')
      const overdue = mcr.filter(f =>
        ['overdue', 'not_started'].includes((f.status ?? '').toLowerCase()) &&
        new Date(f.due_date) < new Date()
      ).length
      const status: ModuleStatus =
        overdue > 0    ? { state: 'critical',       label: `${overdue} Overdue` } :
        mcr.length > 0 ? { state: 'active',         label: 'Filed' } :
                         { state: 'not_configured', label: 'No Records' }
      return { status, metric: `${mcr.length} MCR filings` }
    }
    case 'state-filings': {
      const state = items.filter(f => f.filing_source === 'state' || f.filing_type === 'state')
      const overdue = state.filter(f =>
        ['overdue', 'not_started'].includes((f.status ?? '').toLowerCase()) &&
        f.due_date && new Date(f.due_date) < new Date()
      ).length
      const status: ModuleStatus =
        overdue > 0      ? { state: 'critical',       label: `${overdue} Overdue` } :
        state.length > 0 ? { state: 'active',         label: 'Active' } :
                           { state: 'not_configured', label: 'No Records' }
      return { status, metric: `${state.length} state filings` }
    }
    case 'vendor-management':
      return { status: genericStatus(items), metric: `${items.length} vendors` }
    case 'bsa-risk':
      return { status: genericStatus(items), metric: `${items.length} assessments` }
    case 'loan-qc':
      return { status: genericStatus(items), metric: `${items.length} QC reviews` }
    case 'i9-audit':
      return { status: genericStatus(items), metric: `${items.length} audits` }
    case 'lo-comp-audit':
      return { status: genericStatus(items), metric: `${items.length} audits` }
    case 'marketing-review':
      return { status: genericStatus(items), metric: `${items.length} reviews` }
    case 'regulatory-exams':
      return { status: genericStatus(items), metric: `${items.length} examinations` }
    default:
      return { status: genericStatus(items), metric: `${items.length} records` }
  }
}

// ── ModuleEmptyState ──────────────────────────────────────────────────────────

function ModuleEmptyState({ module, onAdd }: { module: ModuleDef; onAdd: () => void }) {
  const emptyMessages: Record<string, string> = {
    'consumer-complaints': 'No complaints on record. Log complaints as they are received.',
    'sar-tracker':         'No suspicious activity reports. File SARs within 30 days of detection.',
    'vendor-management':   'No vendors tracked. Add third-party vendors for due diligence tracking.',
    'bsa-risk':            'No BSA assessments on record. Annual BSA audit required by 31 CFR 1029.210.',
    'loan-qc':             'No QC reviews on record. Add pre-fund and post-close loan reviews.',
    'i9-audit':            'No I-9 audits. Verify employment eligibility documentation.',
    'lo-comp-audit':       'No compensation audits. Review LO comp plans for Reg Z compliance.',
    'marketing-review':    'No marketing reviews. Submit materials for RESPA/TILA compliance review.',
    'policies':            'No policies on record. Upload and track P&P documents here.',
    'mcr-filings':         'No MCR filings. Quarterly mortgage call reports are due to NMLS.',
    'state-filings':       'No state filings on record.',
    'regulatory-exams':    'No examinations scheduled. Track upcoming regulatory exams here.',
    'training':            'No training data. Sync TalentLMS to import training records.',
  }
  return (
    <div style={{ textAlign: 'center', paddingTop: 60, color: '#6B7280' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
      <div style={{ fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 8 }}>
        No records yet
      </div>
      <div style={{ fontSize: 13, maxWidth: 320, margin: '0 auto 20px', lineHeight: 1.5 }}>
        {emptyMessages[module.id] ?? 'No records found.'}
      </div>
      <button onClick={onAdd} style={{
        background: '#1B3A5C', color: 'white', border: 'none', borderRadius: 6,
        padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
        fontFamily: 'Inter, sans-serif',
      }}>
        + Add First Record
      </button>
    </div>
  )
}

// ── ModuleDataTable ───────────────────────────────────────────────────────────

function ModuleDataTable({ module, data }: { module: ModuleDef; data: any[] }) {
  if (!data.length) return null

  const skipCols = new Set(['id', 'client_id', 'deleted_at', 'created_by_id', 'updated_at'])
  const allKeys = Object.keys(data[0]).filter(k => !skipCols.has(k))
  const cols = allKeys.slice(0, 6)

  const formatValue = (val: any): string => {
    if (val === null || val === undefined) return '—'
    if (typeof val === 'boolean') return val ? 'Yes' : 'No'
    if (typeof val === 'object') return JSON.stringify(val).slice(0, 50)
    const s = String(val)
    if (s.match(/^\d{4}-\d{2}-\d{2}/)) {
      try { return new Date(s).toLocaleDateString() } catch { return s }
    }
    return s.length > 60 ? s.slice(0, 60) + '…' : s
  }

  const headerLabel = (key: string) =>
    key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

  const isStatusCol = (col: string) => col.includes('status')

  const statusBg = (val: string) => {
    const v = val.toLowerCase()
    if (v.includes('active') || v.includes('complete') || v.includes('approved') || v.includes('filed')) return { bg: '#D1FAE5', fg: '#065F46' }
    if (v.includes('expired') || v.includes('overdue') || v.includes('past')) return { bg: '#FEE2E2', fg: '#991B1B' }
    return { bg: '#F3F4F6', fg: '#374151' }
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: '#F8FAFC' }}>
            {cols.map(col => (
              <th key={col} style={{
                padding: '10px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600,
                color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em',
                borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap',
              }}>
                {headerLabel(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.slice(0, 50).map((row, i) => (
            <tr
              key={row.id ?? i}
              style={{ borderBottom: '1px solid #f3f4f6' }}
              onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#F8FAFC' }}
              onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'white' }}
            >
              {cols.map(col => {
                const raw = row[col]
                const formatted = formatValue(raw)
                if (isStatusCol(col)) {
                  const { bg, fg } = statusBg(formatted)
                  return (
                    <td key={col} style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600,
                        background: bg, color: fg,
                      }}>
                        {formatted}
                      </span>
                    </td>
                  )
                }
                return (
                  <td key={col} style={{ padding: '10px 12px', color: '#374151', verticalAlign: 'top' }}>
                    {formatted}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length > 50 && (
        <div style={{ padding: '12px 0', textAlign: 'center', fontSize: 12, color: '#9CA3AF' }}>
          Showing 50 of {data.length} records
        </div>
      )}
    </div>
  )
}

// ── Module Card ───────────────────────────────────────────────────────────────

interface ModuleCardProps {
  mod: ModuleDef
  data: ModuleData
  onOpen: () => void
}

function ModuleCard({ mod, data, onOpen }: ModuleCardProps) {
  const badgeStyle = BADGE_STYLES[data.status.state]
  return (
    <div style={{
      background: 'white',
      border: '1px solid #e5e7eb',
      borderRadius: 8,
      padding: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      minHeight: 140,
    }}>
      {/* Header: name + badge */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: '#111827', lineHeight: '1.3' }}>
          {mod.name}
        </span>
        {data.isLoading ? (
          <span style={{
            fontSize: 11, padding: '2px 8px', borderRadius: 12,
            background: '#F3F4F6', color: '#9CA3AF', border: '1px solid #E5E7EB',
            whiteSpace: 'nowrap', flexShrink: 0,
          }}>
            Loading…
          </span>
        ) : (
          <span style={{
            fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 12,
            whiteSpace: 'nowrap', flexShrink: 0,
            ...badgeStyle,
          }}>
            {data.status.label}
          </span>
        )}
      </div>

      {/* Description */}
      <p style={{
        fontSize: 12, color: '#6B7280', margin: 0, lineHeight: '1.5',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}>
        {mod.description}
      </p>

      {/* Metric */}
      {data.metric && (
        <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
          {data.metric}
        </span>
      )}

      {/* CTA */}
      <div style={{ marginTop: 'auto' }}>
        <button
          onClick={onOpen}
          style={{
            fontSize: 13, fontWeight: 600,
            color: 'white', background: '#1B3A5C',
            border: 'none', borderRadius: 6,
            padding: '6px 14px', cursor: 'pointer',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          View
        </button>
      </div>
    </div>
  )
}

// ── Category Header ───────────────────────────────────────────────────────────

function CategoryHeader({ label }: { label: string }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 700, color: '#6B7280',
      textTransform: 'uppercase', letterSpacing: '0.08em',
      borderBottom: '1px solid #e5e7eb', paddingBottom: 8,
      marginBottom: 12, marginTop: 28,
    }}>
      {label}
    </div>
  )
}

// ── Slide-out Panel ───────────────────────────────────────────────────────────

interface SlideOutPanelProps {
  module: ModuleDef
  data: any[]
  loading: boolean
  onClose: () => void
}

function SlideOutPanel({ module, data, loading, onClose }: SlideOutPanelProps) {
  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 40 }}
      />
      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: 600,
        background: 'white', zIndex: 50, display: 'flex', flexDirection: 'column',
        boxShadow: '-4px 0 24px rgba(0,0,0,0.15)',
        fontFamily: 'Inter, sans-serif',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid #e5e7eb',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1B3A5C', margin: 0 }}>
              {module.name}
            </h2>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '4px 0 0' }}>
              {module.description}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#6B7280', fontSize: 20, padding: 4, lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {loading ? (
            <div style={{ color: '#9CA3AF', textAlign: 'center', paddingTop: 40 }}>
              Loading…
            </div>
          ) : data.length === 0 ? (
            <ModuleEmptyState module={module} onAdd={() => { /* TODO: Add form */ }} />
          ) : (
            <ModuleDataTable module={module} data={data} />
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid #e5e7eb',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ fontSize: 12, color: '#9CA3AF' }}>{data.length} records</span>
          <button style={{
            background: '#1B3A5C', color: 'white', border: 'none', borderRadius: 6,
            padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'Inter, sans-serif',
          }}>
            + Add New
          </button>
        </div>
      </div>
    </>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

const LOADING_MODULE_DATA: ModuleData = {
  status: { state: 'not_configured', label: '…' },
  metric: '',
  isLoading: true,
}

export default function ModulesAssessmentsTab({ clientId }: ModulesAssessmentsTabProps) {
  // Module definitions — all isLive: true, backends confirmed
  const MODULES: ModuleDef[] = [
    // Trackers (Consumer Complaints, SAR Tracker, Vendor Management) were
    // removed — they're already first-class tabs on the client profile top nav
    // (?tab=complaints, ?tab=sar-tracker, ?tab=vendor-management), so showing
    // them here duplicated the same feature in two places.
    // AUDITS & ASSESSMENTS
    { id: 'bsa-risk',            category: 'Audits & Assessments', name: 'BSA Risk Assessment',   description: 'Annual Bank Secrecy Act risk assessment covering customer base, products, services, and geographic risk.',                       endpoint: `/api/clients/${clientId}/assessments?type=BSA`,     isLive: true, navRoute: `/clients/${clientId}/services/bsa-risk` },
    { id: 'loan-qc',             category: 'Audits & Assessments', name: 'Loan Quality Control',  description: 'Pre-fund and post-close QC reviews to identify defects, track remediation, and maintain investor compliance.',                   endpoint: `/api/clients/${clientId}/loan-audits`,              isLive: true, navRoute: `/loan-audits` },
    { id: 'i9-audit',            category: 'Audits & Assessments', name: 'I9 Audit',              description: 'Verify I-9 Employment Eligibility Verification forms for completeness, accuracy, and timeliness.',                              endpoint: `/api/clients/${clientId}/assessments?type=I9`,      isLive: true, navRoute: `/clients/${clientId}/i9-audits` },
    { id: 'lo-comp-audit',       category: 'Audits & Assessments', name: 'LO Compensation Audit', description: 'Review loan officer compensation plans for Regulation Z compliance and consistent compensation policies.',                       endpoint: `/api/clients/${clientId}/assessments?type=LO_Comp`, isLive: true, navRoute: `/clients/${clientId}/lo-comp-audits` },
    { id: 'marketing-review',    category: 'Audits & Assessments', name: 'Marketing Review',      description: 'Review advertising and marketing materials for RESPA, TILA, ECOA, and state regulatory compliance.',                             endpoint: `/api/clients/${clientId}/assessments?type=Marketing`,isLive: true, navRoute: `/clients/${clientId}/services/consumer-complaint-program-review` },
    // Policies & Procedures, Regulatory Exams, Training & CE, MCR Filings,
    // and State Filings were removed — each duplicates a first-class tab on
    // the client profile top nav (?tab=policies, ?tab=examinations,
    // ?tab=training) or a dedicated sidebar page (/mortgage-call-report,
    // /state-filings). Keeping them here created two doors to the same room.
  ]

  // Per-module status state (keyed by id)
  const [moduleDataMap, setModuleDataMap] = useState<Record<string, ModuleData>>(() =>
    Object.fromEntries(MODULES.map(m => [m.id, { ...LOADING_MODULE_DATA }]))
  )

  // Slide-out panel state
  const [activeModule, setActiveModule] = useState<ModuleDef | null>(null)
  const [panelData,    setPanelData]    = useState<any[]>([])
  const [panelLoading, setPanelLoading] = useState(false)

  // ── Fetch all module statuses on mount ───────────────────────────────────
  useEffect(() => {
    if (!clientId) return

    MODULES.forEach(mod => {
      fetch(mod.endpoint)
        .then(r => r.json())
        .then(raw => {
          const { status, metric } = computeModuleData(mod.id, raw)
          setModuleDataMap(prev => ({ ...prev, [mod.id]: { status, metric, isLoading: false } }))
        })
        .catch(() => {
          setModuleDataMap(prev => ({
            ...prev,
            [mod.id]: { status: { state: 'not_configured', label: 'Error' }, metric: '', isLoading: false },
          }))
        })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId])

  // ── Open module — navigate if full page exists, else slide-out ──────────
  const openModule = async (mod: ModuleDef) => {
    if (mod.navRoute) {
      window.location.href = mod.navRoute
      return
    }
    setActiveModule(mod)
    setPanelLoading(true)
    try {
      const res = await fetch(mod.endpoint)
      const raw = await res.json()
      setPanelData(Array.isArray(raw) ? raw : (raw?.items ?? []))
    } catch {
      setPanelData([])
    }
    setPanelLoading(false)
  }

  const closePanel = () => {
    setActiveModule(null)
    setPanelData([])
  }

  // ── Group modules by category ────────────────────────────────────────────
  const categories = Array.from(new Set(MODULES.map(m => m.category)))

  return (
    <div className="w-full" style={{ fontFamily: 'Inter, sans-serif' }}>
      <ClientTabHeader
        title="Modules & Assessments"
        subtitle="Compliance module coverage and self-assessments"
      />
      <div style={{ padding: 24 }}>
      {/* Render by category. Hide the category header when there's only
          one category — it's redundant noise above a single grid. */}
      {categories.map(cat => {
        const mods = MODULES.filter(m => m.category === cat)
        return (
          <React.Fragment key={cat}>
            {categories.length > 1 && <CategoryHeader label={cat} />}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {mods.map(mod => (
                <ModuleCard
                  key={mod.id}
                  mod={mod}
                  data={moduleDataMap[mod.id] ?? LOADING_MODULE_DATA}
                  onOpen={() => openModule(mod)}
                />
              ))}
            </div>
          </React.Fragment>
        )
      })}

      {/* Slide-out panel */}
      {activeModule && (
        <SlideOutPanel
          module={activeModule}
          data={panelData}
          loading={panelLoading}
          onClose={closePanel}
        />
      )}
      </div>
    </div>
  )
}
