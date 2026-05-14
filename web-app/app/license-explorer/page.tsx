'use client'

import { useState, useEffect, useMemo } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'

// ─── Design Tokens ────────────────────────────────────────────────────────────
const C = {
  primary: '#035F9E',
  accent: '#2E75B6',
  red: '#DC3545',
  amber: '#D97706',
  green: '#16A34A',
  border: '#E5E7EB',
  bg: '#FFFFFF',
  text: '#1B3A5C',
  muted: '#6B7280',
  surface: '#FAFBFC',
} as const

// ─── Types ────────────────────────────────────────────────────────────────────
interface LicenseReq {
  id: string
  state: string
  license_name: string
  license_type: string
  total_cost: number
  bond_amount: string
  bond_cost: string
  net_worth: string
  bg_check: boolean
  experience: string
  num_requirements: number
  review_time: number
  ease_score: number
  first_wave: boolean
  notes: string | null
}

interface LicenseStats {
  total_licenses: number
  total_states: number
  avg_cost: number
  min_cost: number
  max_cost: number
  avg_ease: number
  first_wave_count: number
  cheapest_state: string | null
  most_expensive_state: string | null
  easiest_state: string | null
}

interface SetupCost {
  id: string
  state: string
  dba_fee: number | null
  dba_total: number | null
  llc_dom: number | null
  llc_for: number | null
  llc_dom_total: number | null
  llc_for_total: number | null
  corp_dom: number | null
  corp_for: number | null
  corp_dom_total: number | null
  corp_for_total: number | null
}

interface MloCost {
  id: string
  state: string
  app_fee: number
  lic_fee: number
  nmls_fee: number
  sponsor_nmls: number
  sponsor_fee: number
  credit_cost: number
  bg_cost: number
  total_initial: number
  total_all_in: number
  notes: string | null
}

interface ChecklistItem {
  item_num: number
  name: string
  description: string
  submission_method: string
}
interface ChecklistLicense {
  license_name: string
  overview: Record<string, string>
  requirements: ChecklistItem[]
  fees: Record<string, number>
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number | null | undefined) =>
  n == null ? 'N/A' : `$${Math.round(n).toLocaleString()}`

function EaseBadge({ score }: { score: number }) {
  const bg = score >= 60 ? '#DCFCE7' : score >= 40 ? '#FEF9C3' : '#FEE2E2'
  const color = score >= 60 ? C.green : score >= 40 ? C.amber : C.red
  return (
    <span
      style={{
        padding: '2px 8px',
        borderRadius: '10px',
        fontSize: '12px',
        fontWeight: 600,
        background: bg,
        color,
        display: 'inline-block',
      }}
    >
      {score}
    </span>
  )
}

function KpiCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: 8,
        padding: '20px 24px',
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#6B7280',
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{sub}</div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function LicenseExplorerPage() {
  const [tab, setTab] = useState<'licenses' | 'setup' | 'report'>('licenses')

  const tabLabels = ['License Requirements', 'State Setup Costs', 'Report Generator']
  const tabKeys = ['licenses', 'setup', 'report'] as const

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Mortgage License Explorer" subtitle="Multi-state licensing requirements, costs, and report generator" />
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: '20px' }}>
        {tabKeys.map((t, i) => {
          const active = tab === t
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '10px 20px',
                background: active ? C.primary : C.bg,
                color: active ? '#fff' : C.muted,
                border: `1px solid ${active ? C.primary : C.border}`,
                borderRadius:
                  i === 0 ? '8px 0 0 8px' : i === tabKeys.length - 1 ? '0 8px 8px 0' : '0',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {tabLabels[i]}
            </button>
          )
        })}
      </div>

      {tab === 'licenses' && <LicensesTab />}
      {tab === 'setup' && <SetupTab />}
      {tab === 'report' && <ReportTab />}
        </div>
      </div>
    </Layout>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 1: License Requirements
// ═══════════════════════════════════════════════════════════════════════════════
function LicensesTab() {
  const [data, setData] = useState<LicenseReq[]>([])
  const [stats, setStats] = useState<LicenseStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [stateFilter, setStateFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [fwFilter, setFwFilter] = useState('')
  const [maxCost, setMaxCost] = useState('')
  const [minEase, setMinEase] = useState('')
  const [sortCol, setSortCol] = useState('ease_score')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [modalData, setModalData] = useState<ChecklistLicense | null>(null)
  const [modalLicense, setModalLicense] = useState<LicenseReq | null>(null)

  const openChecklist = async (lic: LicenseReq) => {
    setModalLicense(lic)
    setModalOpen(true)
    setModalLoading(true)
    try {
      const res = await fetch(`/api/reference/checklist/${encodeURIComponent(lic.state)}`)
      if (!res.ok) throw new Error('Not found')
      const stateData: ChecklistLicense[] = await res.json()
      const match =
        stateData.find(
          (c) =>
            lic.license_name.toLowerCase().includes(c.license_name.toLowerCase()) ||
            c.license_name.toLowerCase().includes(lic.license_name.toLowerCase())
        ) || stateData[0]
      setModalData(match || null)
    } catch {
      setModalData(null)
    }
    setModalLoading(false)
  }

  useEffect(() => {
    Promise.all([
      fetch('/api/reference/licenses?limit=500').then((r) => r.json()),
      fetch('/api/reference/licenses/stats').then((r) => r.json()),
    ])
      .then(([d, s]) => {
        const list = Array.isArray(d) ? d : (d?.items ?? [])
        if (!Array.isArray(d) && !d?.items) {
          setFetchError(JSON.stringify(d))
        }
        setData(list)
        setStats(s)
        setLoading(false)
      })
      .catch((e) => {
        setFetchError(String(e))
        setLoading(false)
      })
  }, [])

  const states = useMemo(() => [...new Set(data.map((d) => d.state))].sort(), [data])
  const types = useMemo(
    () =>
      [...new Set(data.flatMap((d) => d.license_type.split(', ').map((t) => t.trim())))].sort(),
    [data]
  )

  const filtered = useMemo(() => {
    let f = [...data]
    if (stateFilter) f = f.filter((d) => d.state === stateFilter)
    if (typeFilter) f = f.filter((d) => d.license_type.includes(typeFilter))
    if (fwFilter === 'yes') f = f.filter((d) => d.first_wave)
    if (fwFilter === 'no') f = f.filter((d) => !d.first_wave)
    if (maxCost) f = f.filter((d) => d.total_cost <= parseFloat(maxCost))
    if (minEase) f = f.filter((d) => d.ease_score >= parseFloat(minEase))
    f.sort((a, b) => {
      const av = (a as any)[sortCol]
      const bv = (b as any)[sortCol]
      const cmp = typeof av === 'string' ? av.localeCompare(bv) : av - bv
      return sortDir === 'asc' ? cmp : -cmp
    })
    return f
  }, [data, stateFilter, typeFilter, fwFilter, maxCost, minEase, sortCol, sortDir])

  const handleSort = (col: string) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortCol(col)
      setSortDir('desc')
    }
  }

  if (loading)
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: C.muted }}>Loading...</div>
    )

  if (fetchError)
    return (
      <div style={{ padding: '24px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6 }}>
        <div style={{ fontWeight: 600, color: C.red, marginBottom: 8 }}>Failed to load license data</div>
        <pre style={{ fontSize: 12, color: C.muted, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{fetchError}</pre>
      </div>
    )

  return (
    <>
      {/* Filters */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          alignItems: 'end',
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: '8px',
          padding: '14px 18px',
          marginBottom: '16px',
        }}
      >
        <FilterSelect label="State" value={stateFilter} onChange={setStateFilter} options={states} />
        <FilterSelect
          label="License Type"
          value={typeFilter}
          onChange={setTypeFilter}
          options={types}
        />
        <FilterSelect
          label="First Wave"
          value={fwFilter}
          onChange={setFwFilter}
          options={['yes', 'no']}
          labels={['Yes', 'No']}
        />
        <FilterInput label="Max Cost ($)" value={maxCost} onChange={setMaxCost} placeholder="e.g. 2000" />
        <FilterInput label="Min Ease" value={minEase} onChange={setMinEase} placeholder="e.g. 60" />
        <button
          onClick={() => {
            setStateFilter('')
            setTypeFilter('')
            setFwFilter('')
            setMaxCost('')
            setMinEase('')
          }}
          style={{
            padding: '7px 14px',
            border: `1px solid ${C.border}`,
            borderRadius: '5px',
            background: C.bg,
            cursor: 'pointer',
            fontSize: '12px',
            color: C.muted,
          }}
        >
          Reset
        </button>
      </div>

      {/* KPIs */}
      {stats && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <KpiCard
            label="Licenses"
            value={filtered.length}
            sub={`${new Set(filtered.map((d) => d.state)).size} states`}
          />
          <KpiCard
            label="Avg Cost"
            value={fmt(
              Math.round(
                filtered.reduce((s, d) => s + d.total_cost, 0) / (filtered.length || 1)
              )
            )}
          />
          <KpiCard
            label="Avg Ease"
            value={(
              filtered.reduce((s, d) => s + d.ease_score, 0) /
              (filtered.length || 1)
            ).toFixed(1)}
            sub={`${filtered.filter((d) => d.first_wave).length} First Wave`}
          />
          <KpiCard
            label="Avg Review"
            value={`${Math.round(
              filtered.reduce((s, d) => s + d.review_time, 0) / (filtered.length || 1)
            )} days`}
          />
        </div>
      )}

      {/* Table */}
      <div
        style={{
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: '8px',
          overflow: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr>
              {[
                ['state', 'State'],
                ['license_name', 'License'],
                ['license_type', 'Type'],
                ['total_cost', 'Cost'],
                ['bond_amount', 'Bond'],
                ['net_worth', 'Net Worth'],
                ['num_requirements', 'Reqs'],
                ['review_time', 'Review'],
                ['ease_score', 'Ease'],
                ['first_wave', '1st Wave'],
              ].map(([col = '', label = '']) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderBottom: `2px solid ${C.border}`,
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px',
                    color: C.muted,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    userSelect: 'none',
                  }}
                >
                  {label} {sortCol === col ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr
                key={d.id}
                onClick={() => openChecklist(d)}
                style={{
                  borderBottom: '1px solid #F1F5F9',
                  cursor: 'pointer',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = C.surface)}
                onMouseLeave={(e) => (e.currentTarget.style.background = '')}
              >
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>{d.state}</td>
                <td
                  style={{
                    padding: '10px 12px',
                    maxWidth: '250px',
                    color: C.primary,
                    textDecoration: 'underline',
                    textDecorationColor: '#ccc',
                  }}
                >
                  {d.license_name}
                </td>
                <td style={{ padding: '10px 12px' }}>{d.license_type}</td>
                <td
                  style={{
                    padding: '10px 12px',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {fmt(d.total_cost)}
                </td>
                <td style={{ padding: '10px 12px', fontSize: '12px' }}>{d.bond_amount}</td>
                <td style={{ padding: '10px 12px', fontSize: '12px' }}>{d.net_worth}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                  {d.num_requirements}
                </td>
                <td style={{ padding: '10px 12px', textAlign: 'center' }}>{d.review_time}d</td>
                <td style={{ padding: '10px 12px' }}>
                  <EaseBadge score={d.ease_score} />
                </td>
                <td
                  style={{
                    padding: '10px 12px',
                    color: d.first_wave ? C.accent : C.muted,
                    fontWeight: d.first_wave ? 600 : 400,
                  }}
                >
                  {d.first_wave ? 'Yes' : 'No'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Checklist Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            padding: '40px 20px',
            overflowY: 'auto',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: C.bg,
              borderRadius: '12px',
              maxWidth: '800px',
              width: '100%',
              maxHeight: 'calc(100vh - 80px)',
              overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: `1px solid ${C.border}`,
                position: 'sticky',
                top: 0,
                background: C.bg,
                zIndex: 1,
                borderRadius: '12px 12px 0 0',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <div>
                  <h2
                    style={{
                      fontSize: '18px',
                      fontWeight: 700,
                      color: C.primary,
                      marginBottom: '4px',
                    }}
                  >
                    {modalLicense?.state}
                  </h2>
                  <p style={{ fontSize: '14px', color: C.text, fontWeight: 600 }}>
                    {modalLicense?.license_name}
                  </p>
                  <p style={{ fontSize: '12px', color: C.muted }}>{modalLicense?.license_type}</p>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  style={{
                    border: 'none',
                    background: 'none',
                    fontSize: '24px',
                    cursor: 'pointer',
                    color: C.muted,
                    padding: '4px 8px',
                    lineHeight: 1,
                  }}
                >
                  x
                </button>
              </div>

              {modalLicense && (
                <div
                  style={{
                    display: 'flex',
                    gap: '16px',
                    marginTop: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: '12px' }}>
                    <strong>Cost:</strong> {fmt(modalLicense.total_cost)}
                  </div>
                  <div style={{ fontSize: '12px' }}>
                    <strong>Bond:</strong> {modalLicense.bond_amount}
                  </div>
                  <div style={{ fontSize: '12px' }}>
                    <strong>Net Worth:</strong> {modalLicense.net_worth}
                  </div>
                  <div style={{ fontSize: '12px' }}>
                    <strong>Review:</strong> {modalLicense.review_time} days
                  </div>
                  <div style={{ fontSize: '12px' }}>
                    <strong>Ease:</strong> <EaseBadge score={modalLicense.ease_score} />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px' }}>
              {modalLoading && (
                <div style={{ textAlign: 'center', padding: '40px', color: C.muted }}>
                  Loading requirements...
                </div>
              )}

              {!modalLoading && !modalData && (
                <div style={{ textAlign: 'center', padding: '40px', color: C.muted }}>
                  No detailed checklist data available for this license yet.
                </div>
              )}

              {!modalLoading && modalData && (
                <>
                  {Object.keys(modalData.overview).length > 0 && (
                    <div style={{ marginBottom: '24px' }}>
                      <h3
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          color: C.primary,
                          marginBottom: '12px',
                          borderBottom: `2px solid ${C.accent}`,
                          paddingBottom: '4px',
                        }}
                      >
                        License Overview
                      </h3>
                      {Object.entries(modalData.overview).map(([key, value]) => (
                        <div key={key} style={{ marginBottom: '12px' }}>
                          <div
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.4px',
                              color: C.primary,
                              marginBottom: '3px',
                            }}
                          >
                            {key}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: C.text,
                              lineHeight: 1.6,
                              whiteSpace: 'pre-wrap',
                            }}
                          >
                            {value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {modalData.requirements.length > 0 && (
                    <div>
                      <h3
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          color: C.primary,
                          marginBottom: '12px',
                          borderBottom: `2px solid ${C.accent}`,
                          paddingBottom: '4px',
                        }}
                      >
                        Application Requirements ({modalData.requirements.length} items)
                      </h3>
                      {modalData.requirements.map((req, i) => (
                        <div
                          key={i}
                          style={{
                            padding: '12px 16px',
                            marginBottom: '8px',
                            background: i % 2 === 0 ? C.surface : C.bg,
                            border: `1px solid ${C.border}`,
                            borderRadius: '6px',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              gap: '10px',
                              alignItems: 'flex-start',
                            }}
                          >
                            <div
                              style={{
                                minWidth: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                background: C.primary,
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '12px',
                                fontWeight: 700,
                                flexShrink: 0,
                              }}
                            >
                              {req.item_num}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div
                                style={{
                                  fontSize: '13px',
                                  fontWeight: 600,
                                  color: C.text,
                                  marginBottom: '4px',
                                }}
                              >
                                {req.name}
                              </div>
                              <div
                                style={{
                                  fontSize: '12px',
                                  color: C.text,
                                  lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {req.description}
                              </div>
                              {req.submission_method && (
                                <div
                                  style={{
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    color: C.accent,
                                    marginTop: '6px',
                                    letterSpacing: '0.5px',
                                  }}
                                >
                                  Via: {req.submission_method}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 2: State Setup Costs
// ═══════════════════════════════════════════════════════════════════════════════
function SetupTab() {
  const [data, setData] = useState<SetupCost[]>([])
  const [loading, setLoading] = useState(true)
  const [stateFilter, setStateFilter] = useState('')
  const [entityType, setEntityType] = useState<'LLC' | 'Corp'>('LLC')

  useEffect(() => {
    fetch('/api/reference/setup-costs?limit=200')
      .then((r) => r.json())
      .then((d) => {
        setData(d)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const states = useMemo(() => data.map((d) => d.state).sort(), [data])
  const filtered = useMemo(() => {
    let f = [...data]
    if (stateFilter) f = f.filter((d) => d.state === stateFilter)
    return f.sort((a, b) => a.state.localeCompare(b.state))
  }, [data, stateFilter])

  const domKey = entityType === 'LLC' ? 'llc_dom_total' : 'corp_dom_total'
  const forKey = entityType === 'LLC' ? 'llc_for_total' : 'corp_for_total'
  const regDomKey = entityType === 'LLC' ? 'llc_dom' : 'corp_dom'
  const regForKey = entityType === 'LLC' ? 'llc_for' : 'corp_for'

  if (loading)
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: C.muted }}>Loading...</div>
    )

  const validRows = filtered.filter((d) => (d as any)[domKey] != null)
  const avgDom = validRows.length
    ? Math.round(validRows.reduce((s, d) => s + ((d as any)[domKey] || 0), 0) / validRows.length)
    : 0
  const avgFor = validRows.length
    ? Math.round(validRows.reduce((s, d) => s + ((d as any)[forKey] || 0), 0) / validRows.length)
    : 0

  return (
    <>
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'end',
          flexWrap: 'wrap',
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: '8px',
          padding: '14px 18px',
          marginBottom: '16px',
        }}
      >
        <FilterSelect
          label="State"
          value={stateFilter}
          onChange={setStateFilter}
          options={states}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <label
            style={{
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: C.muted,
            }}
          >
            Entity Type
          </label>
          <div style={{ display: 'flex', gap: 0 }}>
            {(['LLC', 'Corp'] as const).map((t, i) => (
              <button
                key={t}
                onClick={() => setEntityType(t)}
                style={{
                  padding: '7px 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: entityType === t ? C.primary : C.bg,
                  color: entityType === t ? '#fff' : C.muted,
                  border: `1px solid ${entityType === t ? C.primary : C.border}`,
                  borderRadius: i === 0 ? '5px 0 0 5px' : '0 5px 5px 0',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary */}
      <div
        style={{
          background: `linear-gradient(135deg, ${C.primary}, #1d4ed8)`,
          color: '#fff',
          borderRadius: '8px',
          padding: '20px 24px',
          marginBottom: '16px',
        }}
      >
        <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>
          {entityType} Setup Costs ({filtered.length} states)
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
          }}
        >
          <div
            style={{
              background: 'rgba(255,255,255,0.12)',
              borderRadius: '8px',
              padding: '12px 16px',
            }}
          >
            <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase' }}>
              Avg Domestic
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '2px' }}>
              {fmt(avgDom)}
            </div>
          </div>
          <div
            style={{
              background: 'rgba(255,255,255,0.12)',
              borderRadius: '8px',
              padding: '12px 16px',
            }}
          >
            <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase' }}>
              Avg Foreign
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '2px' }}>
              {fmt(avgFor)}
            </div>
          </div>
          <div
            style={{
              background: 'rgba(255,255,255,0.12)',
              borderRadius: '8px',
              padding: '12px 16px',
            }}
          >
            <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase' }}>
              Total RA Cost
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '2px' }}>
              {fmt(filtered.length * 125)}
            </div>
            <div style={{ fontSize: '11px', opacity: 0.7, marginTop: '1px' }}>$125/state/yr</div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: '8px',
          overflow: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr>
              {['State', 'DBA Fee', 'DBA+RA', 'Dom Reg', 'For Reg', 'Dom Total', 'For Total'].map(
                (h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderBottom: `2px solid ${C.border}`,
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px',
                      color: C.muted,
                    }}
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>{d.state}</td>
                <td style={{ padding: '10px 12px' }}>
                  {d.dba_fee != null ? fmt(d.dba_fee) : 'Varies'}
                </td>
                <td style={{ padding: '10px 12px' }}>
                  {d.dba_total != null ? fmt(d.dba_total) : 'Varies'}
                </td>
                <td style={{ padding: '10px 12px' }}>{fmt((d as any)[regDomKey])}</td>
                <td style={{ padding: '10px 12px' }}>{fmt((d as any)[regForKey])}</td>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                  {fmt((d as any)[domKey])}
                </td>
                <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                  {fmt((d as any)[forKey])}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 3: Report Generator
// ═══════════════════════════════════════════════════════════════════════════════
type LicSelections = Record<string, number[]>

function parseBondMin(bondStr: string): number {
  const m = bondStr.match(/\$([\d,]+)/)
  return m ? parseInt((m[1] ?? '0').replace(/,/g, '')) : 0
}

function ReportTab() {
  const [allLicenses, setAllLicenses] = useState<LicenseReq[]>([])
  const [setupCosts, setSetupCosts] = useState<SetupCost[]>([])
  const [mloCosts, setMloCosts] = useState<MloCost[]>([])
  const [clientName, setClientName] = useState('')
  const [homeState, setHomeState] = useState('')
  const [entityType, setEntityType] = useState<'LLC' | 'Corp'>('LLC')
  const [dbaNames, setDbaNames] = useState<string[]>([''])
  const [easeFee, setEaseFee] = useState('650')
  const [compLicenses, setCompLicenses] = useState('5')
  const [mloCount, setMloCount] = useState('0')
  const [selectedStates, setSelectedStates] = useState<Set<string>>(new Set())
  const [step, setStep] = useState<'config' | 'pick' | 'report'>('config')
  const [licSelections, setLicSelections] = useState<LicSelections>({})
  const [reportData, setReportData] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/reference/licenses?limit=500').then((r) => r.json()),
      fetch('/api/reference/setup-costs?limit=200').then((r) => r.json()),
      fetch('/api/reference/mlo-costs?limit=200').then((r) => r.json()),
    ])
      .then(([l, s, m]) => {
        setAllLicenses(l)
        setSetupCosts(s)
        setMloCosts(m)
      })
      .catch(() => {})
  }, [])

  const states = useMemo(() => [...new Set(allLicenses.map((d) => d.state))].sort(), [allLicenses])
  const fwStates = useMemo(
    () => new Set(allLicenses.filter((d) => d.first_wave).map((d) => d.state)),
    [allLicenses]
  )
  const setupMap = useMemo(
    () => Object.fromEntries(setupCosts.map((s) => [s.state, s])),
    [setupCosts]
  )
  const mloMap = useMemo(
    () => Object.fromEntries(mloCosts.map((m) => [m.state, m])),
    [mloCosts]
  )

  const toggleState = (s: string) => {
    setSelectedStates((prev) => {
      const n = new Set(prev)
      n.has(s) ? n.delete(s) : n.add(s)
      return n
    })
  }

  const licsForState = (state: string) => allLicenses.filter((l) => l.state === state)

  const configureLicenses = () => {
    if (!selectedStates.size) return alert('Please select at least one state.')
    if (!homeState) return alert('Please select a formation state.')
    const sel: LicSelections = {}
    ;[...selectedStates].sort().forEach((state) => {
      const lics = licsForState(state)
      if (lics.length === 0) return
      let cheapIdx = 0
      lics.forEach((l, i) => {
        if (l.total_cost < (lics[cheapIdx]?.total_cost ?? Infinity)) cheapIdx = i
      })
      sel[state] = [cheapIdx]
    })
    setLicSelections(sel)
    setStep('pick')
  }

  const updateLicSelection = (state: string, rowIdx: number, licIdx: number) => {
    setLicSelections((prev) => {
      const n = { ...prev }
      n[state] = [...(n[state] || [0])]
      n[state][rowIdx] = licIdx
      return n
    })
  }

  const addLicenseRow = (state: string) => {
    const lics = licsForState(state)
    if (lics.length <= 1) return alert('Only one license type available in ' + state)
    setLicSelections((prev) => {
      const n = { ...prev }
      n[state] = [...(n[state] || [0]), 0]
      return n
    })
  }

  const removeLicenseRow = (state: string, rowIdx: number) => {
    setLicSelections((prev) => {
      const n = { ...prev }
      n[state] = (n[state] ?? []).filter((_, i) => i !== rowIdx)
      return n
    })
  }

  const autoPickCheapest = () => {
    setLicSelections((prev) => {
      const n: LicSelections = {}
      Object.keys(prev).forEach((state) => {
        const lics = licsForState(state)
        let cheapIdx = 0
        lics.forEach((l, i) => {
          if (l.total_cost < (lics[cheapIdx]?.total_cost ?? Infinity)) cheapIdx = i
        })
        n[state] = (prev[state] ?? []).map(() => cheapIdx)
      })
      return n
    })
  }

  const generateReport = () => {
    const dbaList = dbaNames.filter((n) => n.trim())
    const hasDBA = dbaList.length > 0
    const nMlo = parseInt(mloCount) || 0
    const fee = parseFloat(easeFee) || 650
    const comp = parseInt(compLicenses) || 5
    const et = entityType

    const rows: any[] = []
    const sortedStates = Object.keys(licSelections).sort()
    sortedStates.forEach((state) => {
      const lics = licsForState(state)
      const setup = setupMap[state] || ({} as any)
      const isDom = state === homeState
      const regKey =
        et === 'LLC'
          ? isDom
            ? 'llc_dom'
            : 'llc_for'
          : isDom
          ? 'corp_dom'
          : 'corp_for'
      const regFee = ((setup as any)[regKey] || 0) + 100
      const dbaFee = (setup as SetupCost).dba_total || 0
      const selections = licSelections[state] || [0]

      selections.forEach((licIdx, si) => {
        const lic = lics[licIdx] ?? lics[0]
        if (!lic) return
        const bondNum = parseBondMin(lic.bond_amount)
        const bondCost = Math.round((bondNum * 7) / 1000)
        rows.push({
          state,
          licenseName: lic.license_name,
          licenseType: lic.license_type,
          licenseCost: lic.total_cost,
          bondAmt: lic.bond_amount,
          bondNum,
          bondCost,
          isDom,
          regType: isDom ? 'Domestic' : 'Foreign',
          regFee: si === 0 ? regFee : 0,
          dbaFee: si === 0 ? dbaFee : 0,
          easeScore: lic.ease_score,
          firstWave: lic.first_wave,
          isAdditional: si > 0,
        })
      })
    })

    const uniqueStates = [...new Set(rows.map((r) => r.state))]
    const nStates = uniqueStates.length
    const nLicenses = rows.length
    const billable = Math.max(0, nLicenses - comp)
    const totalEASE = billable * fee
    const totalLicense = rows.reduce((s: number, r: any) => s + r.licenseCost, 0)
    const totalBond = rows.reduce((s: number, r: any) => s + r.bondCost, 0)
    const totalReg = rows
      .filter((r: any) => !r.isAdditional)
      .reduce((s: number, r: any) => s + r.regFee, 0)
    const totalDBA = hasDBA
      ? rows
          .filter((r: any) => !r.isAdditional)
          .reduce((s: number, r: any) => s + r.dbaFee, 0) * dbaList.length
      : 0
    const totalRA = nStates * 125
    const totalMLO =
      nMlo > 0
        ? uniqueStates.reduce((s, st) => {
            const mc = mloMap[st]
            return s + (mc ? mc.total_all_in : 300) * nMlo
          }, 0)
        : 0
    const grandTotal = totalEASE + totalLicense + totalBond + totalReg + totalDBA + totalRA + totalMLO

    setReportData({
      client: clientName || '[Client Name]',
      rows,
      uniqueStates,
      nStates,
      nLicenses,
      billable,
      totalEASE,
      totalLicense,
      totalBond,
      totalReg,
      totalDBA,
      totalRA,
      totalMLO,
      grandTotal,
      hasDBA,
      dbaList,
      nMlo,
      fee,
      comp,
      et,
    })
    setStep('report')
  }

  const thStyle: React.CSSProperties = {
    textAlign: 'left',
    padding: '8px 10px',
    background: '#F0F2F5',
    border: `1px solid ${C.border}`,
    fontSize: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  }
  const tdStyle: React.CSSProperties = {
    padding: '8px 10px',
    border: '1px solid #F0F0F0',
    fontSize: '12px',
  }
  const cfStyle: React.CSSProperties = { ...tdStyle, fontVariantNumeric: 'tabular-nums' }
  const totalRowStyle: React.CSSProperties = { background: '#F0F2F5', fontWeight: 700 }

  const SectionHead = ({ num, title }: { num: number; title: string }) => (
    <h3
      style={{
        fontSize: '15px',
        fontWeight: 600,
        color: C.primary,
        marginTop: '24px',
        marginBottom: '12px',
        borderBottom: `2px solid ${C.accent}`,
        paddingBottom: '4px',
      }}
    >
      {num}. {title}
    </h3>
  )

  // ── STEP 1: Configuration ──
  if (step === 'config') {
    return (
      <div
        style={{
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '16px',
        }}
      >
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: C.text, marginBottom: '16px' }}>
          Configure Client Report
        </h3>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <FormField label="Client / Company Name">
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Equity Capital Mortgage Group"
              style={inputStyle}
            />
          </FormField>
          <FormField label="Formation State">
            <select value={homeState} onChange={(e) => setHomeState(e.target.value)} style={inputStyle}>
              <option value="">-- Select --</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Entity Type">
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as any)}
              style={inputStyle}
            >
              <option value="LLC">LLC</option>
              <option value="Corp">Corporation</option>
            </select>
          </FormField>
        </div>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <FormField label="EASE Fee / License">
            <input
              type="number"
              value={easeFee}
              onChange={(e) => setEaseFee(e.target.value)}
              style={{ ...inputStyle, width: '80px' }}
            />
          </FormField>
          <FormField label="Complimentary Licenses">
            <input
              type="number"
              value={compLicenses}
              onChange={(e) => setCompLicenses(e.target.value)}
              style={{ ...inputStyle, width: '60px' }}
            />
          </FormField>
          <FormField label="# MLOs to Register">
            <input
              type="number"
              value={mloCount}
              onChange={(e) => setMloCount(e.target.value)}
              style={{ ...inputStyle, width: '60px' }}
            />
          </FormField>
        </div>

        <FormField label="DBA / Trade Names">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {dbaNames.map((name, i) => (
              <div key={i} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input
                  value={name}
                  onChange={(e) => {
                    const n = [...dbaNames]
                    n[i] = e.target.value
                    setDbaNames(n)
                  }}
                  placeholder={i === 0 ? 'e.g. Equity CMG (leave blank if none)' : 'Additional DBA'}
                  style={{ ...inputStyle, minWidth: '240px' }}
                />
                {i > 0 && (
                  <button
                    onClick={() => setDbaNames(dbaNames.filter((_, j) => j !== i))}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: C.red,
                      cursor: 'pointer',
                      fontSize: '14px',
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={() => setDbaNames([...dbaNames, ''])}
              style={{
                border: `1px solid ${C.border}`,
                borderRadius: '4px',
                background: C.bg,
                padding: '4px 10px',
                fontSize: '11px',
                cursor: 'pointer',
                color: C.primary,
                width: 'fit-content',
              }}
            >
              + Add DBA
            </button>
          </div>
        </FormField>

        <FormField label="Select States">
          <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
            <button onClick={() => setSelectedStates(new Set(states))} style={smallBtn}>
              Select All
            </button>
            <button onClick={() => setSelectedStates(new Set())} style={smallBtn}>
              Clear All
            </button>
            <button onClick={() => setSelectedStates(new Set(fwStates))} style={smallBtn}>
              First Wave Only
            </button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '4px',
              maxHeight: '250px',
              overflowY: 'auto',
              border: `1px solid ${C.border}`,
              borderRadius: '5px',
              padding: '8px',
            }}
          >
            {states.map((s) => (
              <label
                key={s}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  padding: '3px 6px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedStates.has(s)}
                  onChange={() => toggleState(s)}
                  style={{ accentColor: C.accent }}
                />
                {s}
              </label>
            ))}
          </div>
        </FormField>

        <div style={{ marginTop: '16px' }}>
          <button
            onClick={configureLicenses}
            style={{
              padding: '10px 28px',
              border: 'none',
              borderRadius: '5px',
              background: C.primary,
              color: '#fff',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Configure Licenses
          </button>
        </div>
      </div>
    )
  }

  // ── STEP 2: License Picker ──
  if (step === 'pick') {
    return (
      <div
        style={{
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>
            Select License Type Per State
          </h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={autoPickCheapest}
              style={{ ...smallBtn, color: C.accent, fontWeight: 600 }}
            >
              Auto-Pick Cheapest
            </button>
            <button onClick={() => setStep('config')} style={smallBtn}>
              Back
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '140px 1fr 90px 70px',
            gap: '8px',
            padding: '6px 12px',
            borderBottom: `2px solid ${C.border}`,
            fontSize: '10px',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            color: C.muted,
          }}
        >
          <div>State</div>
          <div>License</div>
          <div>Cost</div>
          <div>Ease</div>
        </div>

        {Object.keys(licSelections)
          .sort()
          .map((state) => {
            const lics = licsForState(state)
            const selections = licSelections[state] || [0]
            return (
              <div key={state} style={{ borderBottom: `1px solid ${C.border}` }}>
                {selections.map((licIdx, si) => {
                  const lic = lics[licIdx] ?? lics[0]
                  if (!lic) return null
                  return (
                    <div
                      key={si}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '140px 1fr 90px 70px',
                        gap: '8px',
                        padding: '8px 12px',
                        alignItems: 'center',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: si === 0 ? 600 : 400,
                          color: si === 0 ? C.text : C.muted,
                        }}
                      >
                        {si === 0 ? state : `\u2514 ${state} #${si + 1}`}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <select
                          value={licIdx}
                          onChange={(e) =>
                            updateLicSelection(state, si, parseInt(e.target.value))
                          }
                          style={{ ...inputStyle, minWidth: '200px', flex: 1 }}
                        >
                          {lics.map((l, i) => (
                            <option key={i} value={i}>
                              {l.license_name} ({l.license_type}) — {fmt(l.total_cost)}
                            </option>
                          ))}
                        </select>
                        {si > 0 && (
                          <button
                            onClick={() => removeLicenseRow(state, si)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: C.red,
                              cursor: 'pointer',
                              fontSize: '16px',
                            }}
                          >
                            x
                          </button>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {fmt(lic.total_cost)}
                      </div>
                      <div>
                        <EaseBadge score={lic.ease_score} />
                      </div>
                    </div>
                  )
                })}
                {lics.length > 1 && (
                  <div style={{ padding: '2px 12px 8px' }}>
                    <button
                      onClick={() => addLicenseRow(state)}
                      style={{
                        ...smallBtn,
                        color: C.accent,
                        fontSize: '10px',
                        padding: '2px 8px',
                      }}
                    >
                      + Add license in {state}
                    </button>
                  </div>
                )}
              </div>
            )
          })}

        <div style={{ marginTop: '16px' }}>
          <button
            onClick={generateReport}
            style={{
              padding: '10px 28px',
              border: 'none',
              borderRadius: '5px',
              background: C.accent,
              color: '#fff',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Generate Report
          </button>
        </div>
      </div>
    )
  }

  // ── STEP 3: Report Output ──
  if (step === 'report' && reportData) {
    const r = reportData
    const today = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    const nMlo = r.nMlo
    let secNum = 0

    return (
      <div>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button onClick={() => setStep('pick')} style={smallBtn}>
            Back to License Picker
          </button>
          <button onClick={() => setStep('config')} style={smallBtn}>
            Start Over
          </button>
          <button
            onClick={() => window.print()}
            style={{ ...smallBtn, color: C.primary, fontWeight: 600 }}
          >
            Print Report
          </button>
        </div>

        <div
          style={{
            background: C.bg,
            border: `1px solid ${C.border}`,
            borderRadius: '8px',
            padding: '24px',
          }}
        >
          <h2
            style={{
              fontSize: '18px',
              fontWeight: 700,
              color: C.primary,
              marginBottom: '4px',
              textAlign: 'center',
            }}
          >
            Multi-State Licensing Cost Summary
          </h2>
          <p
            style={{
              fontSize: '13px',
              color: C.muted,
              textAlign: 'center',
              marginBottom: '2px',
            }}
          >
            Prepared for {r.client}
          </p>
          <p
            style={{
              fontSize: '13px',
              color: C.muted,
              textAlign: 'center',
              marginBottom: '16px',
            }}
          >
            {today}
          </p>

          <p style={{ fontSize: '12px', color: C.text, marginBottom: '16px', lineHeight: 1.6 }}>
            This summary provides an all-in cost estimate for obtaining {r.nLicenses} mortgage
            license{r.nLicenses > 1 ? 's' : ''}, registering a{' '}
            {r.et === 'LLC' ? 'LLC' : 'corporation'} entity in each state
            {r.hasDBA
              ? `, filing DBA/trade name registrations for ${r.dbaList
                  .map((n: string) => `"${n}"`)
                  .join(', ')}`
              : ''}
            , obtaining registered agent services, surety bonds
            {nMlo > 0 ? `, and registering ${nMlo} individual MLO(s)` : ''} across{' '}
            <strong>{r.nStates} states</strong>. All figures represent initial application and
            first-year costs.
          </p>
          <p style={{ fontSize: '12px', color: C.text, marginBottom: '20px' }}>
            <strong>EASE Service Fee:</strong> ${r.fee} per company license. The first {r.comp}{' '}
            state licenses are provided at no charge as part of the engagement.
          </p>

          {/* Executive Cost Summary */}
          <h3
            style={{
              fontSize: '15px',
              fontWeight: 600,
              color: C.primary,
              marginBottom: '12px',
              borderBottom: `2px solid ${C.accent}`,
              paddingBottom: '4px',
            }}
          >
            Executive Cost Summary
          </h3>
          <table
            style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', marginBottom: '24px' }}
          >
            <tbody>
              <SummaryRow
                label={`EASE Licensing Service Fee (${r.billable} licenses @ $${r.fee}; ${r.comp} complimentary)`}
                value={fmt(r.totalEASE)}
              />
              <SummaryRow
                label={`State License Application & NMLS Fees (${r.nLicenses} licenses across ${r.nStates} states)`}
                value={fmt(r.totalLicense)}
              />
              <SummaryRow
                label="Surety Bond Premiums (@ $7.00 per $1,000)"
                value={fmt(r.totalBond)}
              />
              <SummaryRow
                label={`${r.et} Foreign Entity Registration (${r.nStates} states)`}
                value={fmt(r.totalReg)}
              />
              {r.hasDBA && (
                <SummaryRow
                  label={`DBA/Trade Name Registration${r.dbaList.length > 1 ? ` (${r.dbaList.length} DBAs)` : ` "${r.dbaList[0]}"`} (${r.nStates} states)`}
                  value={fmt(r.totalDBA)}
                />
              )}
              <SummaryRow
                label={`Registered Agent Services (${r.nStates} states @ $125/yr)`}
                value={fmt(r.totalRA)}
              />
              {nMlo > 0 && (
                <SummaryRow
                  label={`MLO Individual State Registration (${nMlo} MLO x ${r.nStates} states)`}
                  value={fmt(r.totalMLO)}
                />
              )}
              <tr style={{ background: C.primary }}>
                <td
                  style={{
                    padding: '10px 14px',
                    fontWeight: 700,
                    color: '#fff',
                    fontSize: '14px',
                  }}
                >
                  TOTAL ALL-IN COST
                </td>
                <td
                  style={{
                    padding: '10px 14px',
                    fontWeight: 700,
                    color: '#fff',
                    fontSize: '14px',
                    textAlign: 'right',
                  }}
                >
                  {fmt(r.grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Section 1: License Cost Breakdown */}
          <SectionHead num={++secNum} title="Company License Cost Breakdown" />
          <div style={{ overflow: 'auto', marginBottom: '24px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['State', 'License Name', 'License Fees', 'Bond Amount', 'Bond Cost', 'State Total'].map(
                    (h) => (
                      <th key={h} style={thStyle}>
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row: any, i: number) => (
                  <tr key={i}>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{row.state}</td>
                    <td style={tdStyle}>{row.licenseName}</td>
                    <td style={cfStyle}>{fmt(row.licenseCost)}</td>
                    <td style={tdStyle}>{row.bondAmt}</td>
                    <td style={cfStyle}>{fmt(row.bondCost)}</td>
                    <td style={{ ...cfStyle, fontWeight: 700 }}>
                      {fmt(row.licenseCost + row.bondCost)}
                    </td>
                  </tr>
                ))}
                <tr style={totalRowStyle}>
                  <td colSpan={2} style={tdStyle}>
                    <strong>TOTALS</strong>
                  </td>
                  <td style={cfStyle}>
                    <strong>{fmt(r.totalLicense)}</strong>
                  </td>
                  <td style={tdStyle}></td>
                  <td style={cfStyle}>
                    <strong>{fmt(r.totalBond)}</strong>
                  </td>
                  <td style={cfStyle}>
                    <strong>{fmt(r.totalLicense + r.totalBond)}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 2: Entity Registration */}
          <SectionHead num={++secNum} title={`${r.et} Entity Registration`} />
          <p style={{ fontSize: '11px', color: C.muted, marginBottom: '8px' }}>
            Each state requires {r.client} to register as a{' '}
            {r.rows[0]?.isDom ? 'domestic' : 'foreign'} {r.et} (formed in {homeState}). Cost
            includes state filing fee + Third Party Registered Agent service fee.
          </p>
          <div style={{ overflow: 'auto', marginBottom: '24px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['State', 'Dom/Foreign', 'Fee'].map((h) => (
                    <th key={h} style={thStyle}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.rows
                  .filter((row: any) => !row.isAdditional)
                  .map((row: any, i: number) => (
                    <tr key={i}>
                      <td style={tdStyle}>{row.state}</td>
                      <td style={tdStyle}>{row.regType}</td>
                      <td style={{ ...cfStyle, fontWeight: 700 }}>{fmt(row.regFee)}</td>
                    </tr>
                  ))}
                <tr style={totalRowStyle}>
                  <td colSpan={2} style={tdStyle}>
                    <strong>TOTALS</strong>
                  </td>
                  <td style={cfStyle}>
                    <strong>{fmt(r.totalReg)}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 3: DBA (if applicable) */}
          {r.hasDBA && (
            <>
              <SectionHead num={++secNum} title="DBA / Trade Name Registration" />
              {r.dbaList.length > 1 && (
                <p style={{ fontSize: '11px', color: C.muted, marginBottom: '8px' }}>
                  Registering {r.dbaList.length} DBA/trade names:{' '}
                  {r.dbaList.map((n: string) => `"${n}"`).join(', ')}. Cost includes state filing
                  fee + Third Party Registered Agent service fee per DBA.
                </p>
              )}
              <div style={{ overflow: 'auto', marginBottom: '24px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>State</th>
                      <th style={thStyle}>Fee per DBA</th>
                      {r.dbaList.length > 1 && <th style={thStyle}>x {r.dbaList.length} DBAs</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {r.rows
                      .filter((row: any) => !row.isAdditional)
                      .map((row: any, i: number) => (
                        <tr key={i}>
                          <td style={tdStyle}>{row.state}</td>
                          <td style={{ ...cfStyle, fontWeight: 700 }}>{fmt(row.dbaFee)}</td>
                          {r.dbaList.length > 1 && (
                            <td style={{ ...cfStyle, fontWeight: 700 }}>
                              {fmt(row.dbaFee * r.dbaList.length)}
                            </td>
                          )}
                        </tr>
                      ))}
                    <tr style={totalRowStyle}>
                      <td style={tdStyle}>
                        <strong>TOTALS</strong>
                      </td>
                      <td style={cfStyle}>
                        <strong>
                          {fmt(
                            r.rows
                              .filter((row: any) => !row.isAdditional)
                              .reduce((s: number, row: any) => s + row.dbaFee, 0)
                          )}
                        </strong>
                      </td>
                      {r.dbaList.length > 1 && (
                        <td style={cfStyle}>
                          <strong>{fmt(r.totalDBA)}</strong>
                        </td>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Section N: MLO Registration (if applicable) */}
          {nMlo > 0 && (
            <>
              <SectionHead num={++secNum} title="MLO Individual State Registration" />
              <p style={{ fontSize: '11px', color: C.muted, marginBottom: '8px' }}>
                Per-MLO registration costs include: state application fee, license/registration
                fee, NMLS processing fee ($35), NMLS sponsorship fee, state sponsorship fee, credit
                report, and FBI background check where required by the state. Costs shown are per
                MLO.
              </p>
              <div style={{ overflow: 'auto', marginBottom: '24px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      {[
                        'State',
                        'App Fee',
                        'License Fee',
                        'NMLS',
                        'Sponsor',
                        'CR + BG',
                        'Per MLO',
                      ].map((h) => (
                        <th key={h} style={thStyle}>
                          {h}
                        </th>
                      ))}
                      {nMlo > 1 && <th style={thStyle}>x {nMlo} MLOs</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {r.uniqueStates.map((st: string) => {
                      const mc = mloMap[st] || {
                        app_fee: 0,
                        lic_fee: 0,
                        nmls_fee: 35,
                        sponsor_nmls: 35,
                        sponsor_fee: 0,
                        credit_cost: 15,
                        bg_cost: 36.25,
                        total_all_in: 300,
                      }
                      const perMlo = mc.total_all_in
                      return (
                        <tr key={st}>
                          <td style={tdStyle}>{st}</td>
                          <td style={cfStyle}>{fmt(mc.app_fee)}</td>
                          <td style={cfStyle}>{fmt(mc.lic_fee)}</td>
                          <td style={cfStyle}>{fmt(mc.nmls_fee + (mc.sponsor_nmls || 0))}</td>
                          <td style={cfStyle}>{fmt(mc.sponsor_fee)}</td>
                          <td style={cfStyle}>{fmt(mc.credit_cost + mc.bg_cost)}</td>
                          <td style={{ ...cfStyle, fontWeight: 700 }}>{fmt(perMlo)}</td>
                          {nMlo > 1 && (
                            <td style={{ ...cfStyle, fontWeight: 700 }}>
                              {fmt(perMlo * nMlo)}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                    <tr style={totalRowStyle}>
                      <td colSpan={6} style={tdStyle}>
                        <strong>TOTALS</strong>
                      </td>
                      <td style={cfStyle}>
                        <strong>
                          {fmt(
                            r.uniqueStates.reduce(
                              (s: number, st: string) => s + (mloMap[st]?.total_all_in || 300),
                              0
                            )
                          )}
                        </strong>
                      </td>
                      {nMlo > 1 && (
                        <td style={cfStyle}>
                          <strong>{fmt(r.totalMLO)}</strong>
                        </td>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Notes & Assumptions */}
          <SectionHead num={++secNum} title="Notes & Assumptions" />
          <div style={{ fontSize: '12px', color: C.text, lineHeight: 1.7 }}>
            <p>
              <strong>Surety Bond Premium:</strong> Calculated at $7.00 per $1,000 of required bond
              amount. Actual premium may vary based on the applicant&apos;s credit profile.
            </p>
            <p style={{ marginTop: '6px' }}>
              <strong>Registered Agent:</strong> $125.00 per state per year. Required in each state
              where the company is licensed.
            </p>
            <p style={{ marginTop: '6px' }}>
              <strong>Entity Registration:</strong> {r.et}{' '}
              {homeState === 'Delaware' ? 'domestic' : 'foreign'} registration required in{' '}
              {r.nStates === 1 ? 'the selected state' : `all ${r.nStates} states`}. Formation
              state: {homeState}.
            </p>
            {r.hasDBA && (
              <p style={{ marginTop: '6px' }}>
                <strong>DBA/Trade Name{r.dbaList.length > 1 ? 's' : ''}:</strong>{' '}
                {r.dbaList.map((n: string) => `"${n}"`).join(', ')} — Filed as Other Trade Name
                (OTN) in NMLS and as a state-level DBA/trade name registration. Some states require
                county- or city-level filings; estimated costs used.
              </p>
            )}
            {nMlo > 0 && (
              <p style={{ marginTop: '6px' }}>
                <strong>MLO Registration:</strong> Per-state costs sourced from NMLS License
                Requirements and Fees Chart. Includes application fee, license fee, NMLS processing
                ($35), sponsorship fees, credit report ($15 where required), and FBI background
                check ($36.25 where required).
              </p>
            )}
            <p style={{ marginTop: '12px', fontStyle: 'italic', color: C.muted }}>
              All fees are subject to change by the respective state agencies and NMLS. This
              estimate is valid as of the date above.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return null
}

// ─── Shared Components ────────────────────────────────────────────────────────
function FilterSelect({
  label,
  value,
  onChange,
  options,
  labels,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
  labels?: string[]
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
      <label
        style={{
          fontSize: '10px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          color: C.muted,
        }}
      >
        {label}
      </label>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
        <option value="">All</option>
        {options.map((o, i) => (
          <option key={o} value={o}>
            {labels?.[i] ?? o}
          </option>
        ))}
      </select>
    </div>
  )
}

function FilterInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
      <label
        style={{
          fontSize: '10px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          color: C.muted,
        }}
      >
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
      />
    </div>
  )
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px' }}>
      <label
        style={{
          fontSize: '10px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          color: C.muted,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
      <td style={{ padding: '10px 14px', fontWeight: 600 }}>{label}</td>
      <td
        style={{
          padding: '10px 14px',
          fontWeight: 700,
          textAlign: 'right',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </td>
    </tr>
  )
}

const inputStyle: React.CSSProperties = {
  padding: '7px 10px',
  border: '1px solid #ddd',
  borderRadius: '5px',
  fontSize: '12px',
  background: '#fff',
  minWidth: '140px',
}

const smallBtn: React.CSSProperties = {
  padding: '4px 10px',
  border: '1px solid #ddd',
  borderRadius: '4px',
  background: '#fff',
  fontSize: '11px',
  cursor: 'pointer',
}
