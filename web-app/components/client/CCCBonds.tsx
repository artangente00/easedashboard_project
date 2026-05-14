'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Shield, Search, X, AlertTriangle, CheckCircle } from 'lucide-react'
import { api } from '@/lib/api-client'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Bond {
  id: string
  client_id: string
  state: string
  license_id?: string
  license_name?: string
  license_name_type?: string
  license_number?: string
  required_amount?: number
  current_amount?: number
  bond_provider?: string
  bond_number?: string
  effective_date?: string
  expiration_date?: string
  premium_amount?: number
  status?: string
  renewal_status?: string
  esb_status?: string
  provider_contact_name?: string
  provider_contact_phone?: string
  provider_contact_email?: string
  notes?: string
}

interface BondTier {
  id: string
  state_name: string
  license_name: string
  applies_to: string
  requirement_type: string
  required_bond_amount: string
  tier_metric_name?: string
  tier_metric_definition?: string
  tier_condition?: string
  statute_citation?: string
}

interface BondDetail {
  bond: Bond
  requirement_tiers: BondTier[]
}

interface Props {
  clientId: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(d?: string) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return d
  }
}

function fmtCurrency(n?: number) {
  if (n == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

function daysUntil(d?: string) {
  if (!d) return null
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status?: string }) {
  const s = (status || '').toLowerCase()
  const map: Record<string, { bg: string; color: string; label: string }> = {
    active:      { bg: '#D1FAE5', color: '#28A745', label: 'Active' },
    current:     { bg: '#D1FAE5', color: '#28A745', label: 'Current' },
    expired:     { bg: '#FEE2E2', color: '#DC3545', label: 'Expired' },
    expiring:    { bg: '#FEF3C7', color: '#D97706', label: 'Expiring' },
    cancelled:   { bg: '#F3F4F6', color: '#6B7280', label: 'Cancelled' },
    insufficient: { bg: '#FEE2E2', color: '#DC3545', label: 'Insufficient' },
    pending:     { bg: '#FEF3C7', color: '#D97706', label: 'Pending' },
  }
  const cfg = map[s] || { bg: '#F3F4F6', color: '#6B7280', label: status || 'Unknown' }
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 600, backgroundColor: cfg.bg, color: cfg.color, whiteSpace: 'nowrap',
    }}>
      {cfg.label}
    </span>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CCCBonds({ clientId }: Props) {
  const [bonds, setBonds] = useState<Bond[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<BondDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get<{ items: Bond[] }>(`/clients/${clientId}/bonds`)
      setBonds(r.items || [])
    } catch {
      setBonds([])
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  const loadDetail = async (bond: Bond) => {
    setDetailLoading(true)
    try {
      const r = await api.get<BondDetail>(`/clients/${clientId}/bonds/${bond.id}`)
      setSelected(r)
    } catch {
      setSelected({ bond, requirement_tiers: [] })
    } finally {
      setDetailLoading(false)
    }
  }

  const filtered = bonds.filter(b => {
    if (filterStatus && (b.status || '').toLowerCase() !== filterStatus) return false
    if (search) {
      const q = search.toLowerCase()
      const searchable = [b.state, b.bond_provider, b.license_name, b.license_name_type, b.bond_number].filter(Boolean).join(' ').toLowerCase()
      if (!searchable.includes(q)) return false
    }
    return true
  })

  // KPIs
  const totalValue = bonds.reduce((s, b) => s + (b.current_amount || 0), 0)
  const insufficient = bonds.filter(b => b.required_amount && b.current_amount && b.current_amount < b.required_amount).length
  const expiringSoon = bonds.filter(b => {
    const d = daysUntil(b.expiration_date)
    return d !== null && d >= 0 && d <= 60 && (b.status || '').toLowerCase() !== 'expired'
  }).length
  const expired = bonds.filter(b => (b.status || '').toLowerCase() === 'expired' || (daysUntil(b.expiration_date) !== null && daysUntil(b.expiration_date)! < 0)).length

  const thStyle: React.CSSProperties = {
    padding: '8px 12px', fontSize: 11, fontWeight: 600, color: '#6B7280',
    textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'left',
    borderBottom: '1px solid #E5E7EB', whiteSpace: 'nowrap', background: '#F9FAFB',
  }
  const tdStyle: React.CSSProperties = {
    padding: '10px 12px', fontSize: 12, color: '#374151',
    borderBottom: '1px solid #F3F4F6', verticalAlign: 'middle',
  }
  const selectStyle: React.CSSProperties = {
    padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
    borderRadius: 4, color: '#374151', background: '#fff', cursor: 'pointer', outline: 'none',
  }

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', position: 'relative' }}>
      {/* KPI Strip */}
      <div style={{
        display: 'flex', gap: 16, padding: '12px 16px', borderBottom: '1px solid #E5E7EB',
        background: '#FAFBFC', flexWrap: 'wrap',
      }}>
        {[
          { label: 'Total Bonds', value: String(bonds.length), color: '#1B3A5C' },
          { label: 'Total Value', value: fmtCurrency(totalValue), color: '#1B3A5C' },
          { label: 'Insufficient', value: String(insufficient), color: insufficient > 0 ? '#DC3545' : '#6B7280' },
          { label: 'Expiring ≤ 60D', value: String(expiringSoon), color: expiringSoon > 0 ? '#D97706' : '#6B7280' },
          { label: 'Expired', value: String(expired), color: expired > 0 ? '#DC3545' : '#6B7280' },
        ].map(k => (
          <div key={k.label} style={{ minWidth: 90 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: k.color }}>{k.value}</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 16px', borderBottom: '1px solid #E5E7EB', background: '#fff',
        flexWrap: 'wrap', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, maxWidth: 260 }}>
          <Search size={13} style={{ color: '#9CA3AF' }} />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search bonds..."
            style={{
              flex: 1, padding: '5px 8px', fontSize: 12, border: '1px solid #E5E7EB',
              borderRadius: 4, outline: 'none', color: '#374151',
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select style={selectStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button onClick={load} style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '5px 10px', fontSize: 12, border: '1px solid #E5E7EB',
            borderRadius: 4, background: '#fff', color: '#6B7280', cursor: 'pointer',
          }}>
            <RefreshCw size={11} /> Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, color: '#9CA3AF', fontSize: 13 }}>
          <RefreshCw size={14} style={{ marginRight: 8 }} /> Loading bonds...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#F0FDFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={22} style={{ color: '#4BACC6' }} />
            </div>
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>
            {bonds.length === 0 ? 'No bonds found' : 'No bonds match your filters'}
          </p>
          <p style={{ fontSize: 12, color: '#9CA3AF', maxWidth: 360, margin: '0 auto' }}>
            {bonds.length === 0 ? 'Surety bonds will appear here once tracked.' : 'Try clearing filters to see all bonds.'}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['State', 'License', 'Required', 'Current', 'Provider', 'Renewal Date', 'Status', 'Renewal'].map(col => (
                  <th key={col} style={thStyle}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((b, i) => {
                const isInsufficient = b.required_amount && b.current_amount && b.current_amount < b.required_amount
                const daysLeft = daysUntil(b.expiration_date)
                return (
                  <tr
                    key={b.id || i}
                    onClick={() => loadDetail(b)}
                    style={{ background: '#fff', transition: 'background 0.15s', cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F9FAFB' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#fff' }}
                  >
                    <td style={{ ...tdStyle, fontWeight: 600, color: '#1B3A5C' }}>{b.state}</td>
                    <td style={{ ...tdStyle, maxWidth: 180 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {b.license_name || b.license_name_type || '—'}
                      </div>
                      {b.license_number && <div style={{ fontSize: 11, color: '#9CA3AF' }}>#{b.license_number}</div>}
                    </td>
                    <td style={tdStyle}>{fmtCurrency(b.required_amount)}</td>
                    <td style={tdStyle}>
                      <span style={{ color: isInsufficient ? '#DC3545' : '#374151', fontWeight: isInsufficient ? 600 : 400 }}>
                        {fmtCurrency(b.current_amount)}
                      </span>
                      {isInsufficient && <AlertTriangle size={12} style={{ color: '#DC3545', marginLeft: 4, verticalAlign: 'middle' }} />}
                    </td>
                    <td style={{ ...tdStyle, color: '#6B7280' }}>{b.bond_provider || '—'}</td>
                    <td style={tdStyle}>
                      <div style={{ fontSize: 12, color: daysLeft !== null && daysLeft <= 60 ? '#D97706' : '#6B7280' }}>
                        {fmtDate(b.expiration_date)}
                      </div>
                      {daysLeft !== null && daysLeft <= 60 && daysLeft >= 0 && (
                        <div style={{ fontSize: 11, color: '#D97706' }}>{daysLeft}d left</div>
                      )}
                    </td>
                    <td style={tdStyle}><StatusBadge status={b.status} /></td>
                    <td style={tdStyle}><StatusBadge status={b.renewal_status || 'N/A'} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div style={{
            padding: '8px 16px', borderTop: '1px solid #F3F4F6',
            fontSize: 11, color: '#9CA3AF', background: '#FAFAFA',
          }}>
            {filtered.length} bond{filtered.length !== 1 ? 's' : ''}
            {(filterStatus || search) && ` (filtered from ${bonds.length})`}
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      {selected && (
        <div style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, width: 480,
          background: '#fff', boxShadow: '-4px 0 20px rgba(0,0,0,0.08)', zIndex: 50,
          display: 'flex', flexDirection: 'column', borderLeft: '1px solid #E5E7EB',
        }}>
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '16px 20px', borderBottom: '1px solid #E5E7EB',
          }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#1B3A5C' }}>
                {selected.bond.state} — Bond
              </div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                {selected.bond.bond_provider || 'No provider'} · {selected.bond.bond_number || 'No bond #'}
              </div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
              <X size={18} style={{ color: '#6B7280' }} />
            </button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: 32, color: '#9CA3AF', fontSize: 13 }}>Loading...</div>
            ) : (
              <>
                {/* Bond Details */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Bond Details
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[
                      { label: 'Required Amount', value: fmtCurrency(selected.bond.required_amount) },
                      { label: 'Current Amount', value: fmtCurrency(selected.bond.current_amount) },
                      { label: 'Premium', value: fmtCurrency(selected.bond.premium_amount) },
                      { label: 'Status', value: selected.bond.status || '—' },
                      { label: 'Effective Date', value: fmtDate(selected.bond.effective_date) },
                      { label: 'Expiration Date', value: fmtDate(selected.bond.expiration_date) },
                      { label: 'ESB Status', value: selected.bond.esb_status || '—' },
                      { label: 'Renewal Status', value: selected.bond.renewal_status || '—' },
                    ].map(f => (
                      <div key={f.label} style={{ padding: '8px 10px', background: '#F9FAFB', borderRadius: 6 }}>
                        <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 2 }}>{f.label}</div>
                        <div style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{f.value}</div>
                      </div>
                    ))}
                  </div>
                  {/* Sufficiency indicator */}
                  {selected.bond.required_amount && selected.bond.current_amount && (
                    <div style={{
                      marginTop: 10, padding: '8px 12px', borderRadius: 6,
                      background: selected.bond.current_amount >= selected.bond.required_amount ? '#D1FAE5' : '#FEE2E2',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      {selected.bond.current_amount >= selected.bond.required_amount
                        ? <><CheckCircle size={14} style={{ color: '#28A745' }} /><span style={{ fontSize: 12, color: '#28A745', fontWeight: 600 }}>Bond meets requirement</span></>
                        : <><AlertTriangle size={14} style={{ color: '#DC3545' }} /><span style={{ fontSize: 12, color: '#DC3545', fontWeight: 600 }}>Bond below requirement by {fmtCurrency(selected.bond.required_amount - selected.bond.current_amount)}</span></>
                      }
                    </div>
                  )}
                </div>

                {/* Provider Contact */}
                {(selected.bond.provider_contact_name || selected.bond.provider_contact_phone || selected.bond.provider_contact_email) && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Provider Contact
                    </div>
                    <div style={{ padding: '10px 12px', background: '#F9FAFB', borderRadius: 6 }}>
                      {selected.bond.provider_contact_name && <div style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>{selected.bond.provider_contact_name}</div>}
                      {selected.bond.provider_contact_phone && <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{selected.bond.provider_contact_phone}</div>}
                      {selected.bond.provider_contact_email && <div style={{ fontSize: 12, color: '#2563EB', marginTop: 2 }}>{selected.bond.provider_contact_email}</div>}
                    </div>
                  </div>
                )}

                {/* Tiered Requirements */}
                {selected.requirement_tiers.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      State Bond Tiers ({selected.requirement_tiers.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {selected.requirement_tiers.map((t, i) => (
                        <div key={t.id || i} style={{
                          padding: '8px 12px', background: '#F9FAFB', borderRadius: 6,
                          borderLeft: '3px solid #4BACC6',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C' }}>
                              {t.required_bond_amount ? `$${Number(t.required_bond_amount).toLocaleString()}` : '—'}
                            </span>
                            <span style={{ fontSize: 11, color: '#6B7280' }}>{t.applies_to || ''}</span>
                          </div>
                          {t.tier_condition && <div style={{ fontSize: 11, color: '#6B7280', marginTop: 3 }}>{t.tier_condition}</div>}
                          {t.statute_citation && <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>Statute: {t.statute_citation}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                {selected.bond.notes && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#1B3A5C', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Notes
                    </div>
                    <div style={{ fontSize: 12, color: '#6B7280', padding: '8px 10px', background: '#F9FAFB', borderRadius: 6, whiteSpace: 'pre-wrap' }}>
                      {selected.bond.notes}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
