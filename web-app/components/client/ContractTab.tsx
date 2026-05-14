'use client'

/**
 * ContractTab — Interactive per-client contract & service management
 * Replaces EASE Contract_Service_Revenue Dashboard.xlsx
 */

import React, { useEffect, useReducer, useCallback, useState } from 'react'
import {
  DollarSign, Users, MapPin, Calendar, Briefcase, TrendingUp,
  AlertTriangle, CheckCircle, ChevronDown, Save, ToggleLeft,
  ToggleRight, Info, Tag, Clock, Zap, Shield, CreditCard,
  RefreshCw, Edit3,
} from 'lucide-react'

// ─── Design tokens ────────────────────────────────────────────────────────────
const NAVY   = '#1B3A5C'
const BLUE   = '#035F9E'
const GREEN  = '#28A745'
const ORANGE = '#F5A623'
const RED    = '#DC3545'
const GRAY   = '#6B7280'
const LIGHT  = '#F9FAFB'
const BORDER = '#E5E7EB'

// ─── Pricing constants (mirrors backend / MSA v4) ─────────────────────────────
const TIER_PRICES: Record<string, number> = {
  'Launch': 999, 'Grow': 1499, 'Scale': 2599,
  'Thrive': 4999, 'Enterprise': 5999, 'Enterprise Plus': 7999,
  'Legacy': 0, 'A La Carte Only': 0,
}

const TIERS = Object.keys(TIER_PRICES)

const LO_BANDS = [
  { band: 1, label: '1–9 LOs',       lo_min: 1,   lo_max: 9,    monthly_fee: 10   },
  { band: 2, label: '10–24 LOs',     lo_min: 10,  lo_max: 24,   monthly_fee: 30   },
  { band: 3, label: '25–50 LOs',     lo_min: 25,  lo_max: 50,   monthly_fee: 70   },
  { band: 4, label: '51–200 LOs',    lo_min: 51,  lo_max: 200,  monthly_fee: 150  },
  { band: 5, label: '201–400 LOs',   lo_min: 201, lo_max: 400,  monthly_fee: 500  },
  { band: 6, label: '401–750 LOs',   lo_min: 401, lo_max: 750,  monthly_fee: 800  },
  { band: 7, label: '751–1000 LOs',  lo_min: 751, lo_max: 1000, monthly_fee: 1300 },
]

// Tier group for à la carte pricing
function getTierGroup(tier: string | null): 'launch_grow' | 'scale' | 'thrive_enterprise' {
  if (!tier) return 'launch_grow'
  if (['Launch', 'Grow'].includes(tier)) return 'launch_grow'
  if (tier === 'Scale') return 'scale'
  return 'thrive_enterprise'
}

// Resolve a service's unit price based on current tier group
function resolveUnitPrice(svc: ServiceRow, tierGroup: string): number {
  if (svc.price_flat != null) return Number(svc.price_flat)
  if (tierGroup === 'launch_grow') return Number(svc.price_launch_grow ?? 0)
  if (tierGroup === 'scale') return Number(svc.price_scale ?? 0)
  return Number(svc.price_thrive_ent ?? 0)
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface ServiceRow {
  id: string
  service_name: string
  service_category: string
  is_contracted: boolean
  is_performing: boolean
  contracted_date: string | null
  billing_frequency: string
  pricing_tier_group: string
  unit_price: number
  quantity: number
  line_total: number
  notes: string | null
  // catalog pricing
  price_launch_grow: number | null
  price_scale: number | null
  price_thrive_ent: number | null
  price_flat: number | null
  catalog_billing_frequency: string | null
  is_tier_included: boolean
}

interface ContractData {
  id: string
  company_name: string
  nmls_number: string | null
  status: string
  service_tier: string | null
  billing_type: string | null
  monthly_subscription: number
  monthly_alacarte: number
  total_monthly_revenue: number
  annual_value: number
  contract_start_date: string | null
  contract_end_date: string | null
  auto_renew: boolean
  discount_pct: number
  discount_status: string | null
  discount_expires: string | null
  relationship_owner: string | null
  tier_status: string | null
  internal_notes: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  billing_status: string | null
  num_los: number
  num_states_licensed: number
  num_svc_contracted: number
  num_svc_performing: number
  lo_band: number | null
  lo_band_fee: number
  preferred_partner_credit: number
  // SOS fields from onboarding Plan & Services (migration 112).
  engagement_type: string | null
  alacarte_band: string | null
  pipeline_mgmt_model: string | null
  pipeline_mgmt_level: number | null
  is_legacy_contract: boolean
  services: ServiceRow[]
}

// ─── Small components ─────────────────────────────────────────────────────────
function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
      {children}
    </div>
  )
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function Inp({
  value, onChange, type = 'text', disabled = false, placeholder = '',
}: {
  value: any; onChange: (v: any) => void; type?: string; disabled?: boolean; placeholder?: string
}) {
  const cls = disabled
    ? 'w-full px-3 py-2 border border-slate-200 rounded-md text-sm text-slate-500 bg-slate-50 cursor-not-allowed'
    : 'w-full px-3 py-2 border border-slate-300 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#035F9E]/30 focus:border-[#035F9E] transition-colors'
  return (
    <input
      type={type}
      value={value ?? ''}
      disabled={disabled}
      placeholder={placeholder}
      onChange={e => onChange(type === 'number' ? (e.target.value === '' ? 0 : Number(e.target.value)) : e.target.value)}
      className={cls}
    />
  )
}

function Sel({ value, onChange, options }: {
  value: any; onChange: (v: string) => void
  options: Array<{ value: string; label: string }>
}) {
  return (
    <div className="relative">
      <select
        value={value ?? ''}
        onChange={e => onChange(e.target.value)}
        className="w-full appearance-none px-3 pr-9 py-2 border border-slate-300 rounded-md text-sm text-slate-900 bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#035F9E]/30 focus:border-[#035F9E] transition-colors"
      >
        <option value="">— select —</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
    </div>
  )
}

function Toggle({ checked, onChange, disabled = false }: {
  checked: boolean; onChange: (v: boolean) => void; disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${checked ? 'bg-[#035F9E]' : 'bg-slate-300'}`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  )
}

function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span style={{ color, background: bg }} className="inline-flex items-center text-xs font-semibold rounded px-2 py-0.5 whitespace-nowrap">
      {label}
    </span>
  )
}

function fmt$(n: number | null | undefined) {
  if (n == null) return '$0.00'
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div className="bg-white rounded-lg border border-slate-200" style={style}>
      {children}
    </div>
  )
}

function CardTitle({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
      <Icon className="w-4 h-4 text-[#1B3A5C]" />
      <h3 className="text-base font-semibold text-[#1B3A5C]">{children}</h3>
    </div>
  )
}

// Category sort order
const CAT_ORDER = ['Compliance', 'Licensing', 'Audits', 'Assessments', 'Training', 'Operations']

// ─── Main component ───────────────────────────────────────────────────────────
export default function ContractTab({ clientId }: { clientId: string }) {
  const [data, setData] = useState<ContractData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingServiceId, setSavingServiceId] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<ContractData>>({})
  // Ship H7 — tier-mismatch warnings. Backend computes drift from local data
  // (no live Stripe call) and returns reason strings.
  const [mismatch, setMismatch] = useState<{ has_mismatch: boolean; reasons: string[] } | null>(null)
  const [services, setServices] = useState<ServiceRow[]>([])
  // Stripe MRR — what the client is actually billed monthly (source of truth
  // per F-019). The contract-spec MRR (computed from the SOS) is shown
  // alongside as a "Contract MRR" comparison; mismatches are flagged.
  const [stripeMonthlyMrr, setStripeMonthlyMrr] = useState<number | null>(null)
  const [stripeMrrError, setStripeMrrError] = useState<string | null>(null)

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const r = await fetch(`/api/clients/${clientId}/contract`)
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const d: ContractData = await r.json()
      setData(d)
      setForm(d)
      const sortedSvcs = [...(d.services || [])].sort((a, b) => {
        const ai = CAT_ORDER.indexOf(a.service_category)
        const bi = CAT_ORDER.indexOf(b.service_category)
        if (ai !== bi) return ai - bi
        return a.service_name.localeCompare(b.service_name)
      })
      setServices(sortedSvcs)
      // Fire and forget — mismatch is informational, never blocks the page.
      fetch(`/api/clients/${clientId}/tier-mismatch`)
        .then((res) => (res.ok ? res.json() : null))
        .then((m) => m && setMismatch(m))
      // Fetch Stripe-actual MRR. Stripe is the source of truth for billing
      // (F-019) — contract spec is what we *intend* to charge, Stripe is
      // what we *do* charge. Sum the monthly-equivalent of every active
      // subscription. Yearly subs amortized to monthly.
      fetch(`/api/billing/subscriptions/${clientId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((subs: any[] | null) => {
          if (!subs || !Array.isArray(subs)) return
          // Stripe `amount` is in cents (e.g. 300000 = $3,000.00 / month).
          // Convert to dollars for the headline KPI.
          const totalMonthlyCents = subs
            .filter(s => ['active', 'trialing', 'past_due'].includes(s.status))
            .reduce((sum, s) => {
              const monthlyCents = s.interval === 'year' ? (s.amount / 12) : s.amount
              return sum + (monthlyCents || 0)
            }, 0)
          setStripeMonthlyMrr(totalMonthlyCents / 100)
          setStripeMrrError(null)
        })
        .catch(err => {
          setStripeMrrError(err?.message || 'Failed to load Stripe MRR')
        })
        .catch(() => {})
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => { load() }, [load])

  // ── Derived pricing values ─────────────────────────────────────────────────
  const tierGroup = getTierGroup(form.service_tier ?? null)
  const tierSubPrice = TIER_PRICES[form.service_tier ?? ''] ?? 0

  const loBandFee = (() => {
    if (!form.lo_band) return 0
    const b = LO_BANDS.find(x => x.band === Number(form.lo_band))
    return b ? b.monthly_fee : 0
  })()

  const partnerCredit = Number(form.preferred_partner_credit ?? 0)

  // Monthly recurring à la carte (contracted, not tier-included, monthly)
  const recurringAlacarte = services
    .filter(s => s.is_contracted && !s.is_tier_included && s.billing_frequency === 'monthly')
    .reduce((sum, s) => sum + resolveUnitPrice(s, tierGroup) * (s.quantity || 1), 0)

  const oneTimeFees = services
    .filter(s => s.is_contracted && !s.is_tier_included && s.billing_frequency === 'one_time')
    .reduce((sum, s) => sum + resolveUnitPrice(s, tierGroup) * (s.quantity || 1), 0)

  const annualAuditFees = services
    .filter(s => s.is_contracted && !s.is_tier_included && s.billing_frequency === 'annual')
    .reduce((sum, s) => sum + resolveUnitPrice(s, tierGroup) * (s.quantity || 1), 0)

  const grandMonthlyTotal = tierSubPrice + loBandFee + recurringAlacarte - partnerCredit

  // ── Form field handler ────────────────────────────────────────────────────
  function setField<K extends keyof ContractData>(key: K, val: ContractData[K]) {
    setForm(prev => ({ ...prev, [key]: val }))
    setDirty(true)
  }

  // ── Save contract ─────────────────────────────────────────────────────────
  async function saveContract() {
    setSaving(true)
    setError(null)
    try {
      const payload: Record<string, any> = { ...form }
      delete payload.services
      delete payload.lo_bands
      delete payload.tier_subscription_prices
      // Sync calculated fields
      payload.lo_band_fee = loBandFee
      payload.monthly_subscription = tierSubPrice
      payload.monthly_alacarte = recurringAlacarte
      const r = await fetch(`/api/clients/${clientId}/contract`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!r.ok) throw new Error(`Save failed: HTTP ${r.status}`)
      setDirty(false)
      await load()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // ── Toggle service ────────────────────────────────────────────────────────
  async function patchService(svc: ServiceRow, changes: Partial<ServiceRow>) {
    setSavingServiceId(svc.id)
    // Optimistic update
    setServices(prev => prev.map(s => s.id === svc.id ? { ...s, ...changes } : s))
    try {
      const r = await fetch(`/api/clients/${clientId}/services/${svc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      })
      if (!r.ok) {
        // Revert on failure
        setServices(prev => prev.map(s => s.id === svc.id ? svc : s))
      }
    } catch {
      setServices(prev => prev.map(s => s.id === svc.id ? svc : s))
    } finally {
      setSavingServiceId(null)
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: GRAY, fontSize: 14 }}>
        Loading contract data...
      </div>
    )
  }

  if (!data) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: RED, fontSize: 14 }}>
        {error || 'Failed to load contract data.'}
      </div>
    )
  }

  const svcContractedCount = services.filter(s => s.is_contracted).length
  const svcPerformingCount = services.filter(s => s.is_performing).length
  const svcGap = svcContractedCount - svcPerformingCount

  // Group services by category for the table
  const byCat: Record<string, ServiceRow[]> = {}
  services.forEach(s => {
    const cat = s.service_category || 'Other'
    if (!byCat[cat]) byCat[cat] = []
    byCat[cat].push(s)
  })
  const cats = CAT_ORDER.filter(c => byCat[c])

  return (
    <div className="pb-10">

      {/* ── Action bar (badges + refresh/save) ─────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 flex-wrap">
          {form.service_tier && (
            // Prefix with "Tier:" so the badge is self-explanatory. Some
            // clients have non-name values (e.g. a numeric "29" from older
            // data); without context the bare number is meaningless to the
            // user (F-022).
            <Badge label={`Tier: ${form.service_tier}`} color={BLUE} bg={`${BLUE}18`} />
          )}
          {form.is_legacy_contract && (
            <Badge label="Legacy Contract" color={ORANGE} bg={`${ORANGE}18`} />
          )}
          {(mismatch?.has_mismatch || data.tier_status?.includes('Mismatch')) && (
            <Badge
              label={`Tier Mismatch${mismatch?.reasons?.length ? ` (${mismatch.reasons.length})` : ''}`}
              color={ORANGE}
              bg={`${ORANGE}18`}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="text-xs text-[#F5A623]">Unsaved changes</span>}
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-md text-xs text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={saveContract}
            disabled={saving || !dirty}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold text-white transition-colors ${dirty ? 'bg-[#28A745] hover:bg-[#22923D] cursor-pointer' : 'bg-slate-400 cursor-not-allowed'}`}
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Contract'}
          </button>
        </div>
      </div>

      {mismatch?.has_mismatch && mismatch.reasons.length > 0 && (
        <div className="mb-4 px-4 py-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <div className="font-semibold mb-1">Tier mismatch detected — review the SOS</div>
          <ul className="list-disc ml-5 space-y-0.5">
            {mismatch.reasons.map((r, i) => (<li key={i}>{r}</li>))}
          </ul>
        </div>
      )}

      {error && (
        <div className="mb-4 px-4 py-3 rounded-md bg-red-50 border border-red-200 text-sm text-[#DC3545]">
          {error}
        </div>
      )}

      {/* ── Revenue Preview KPIs ───────────────────────────────────────────── */}
      {/* Headline MRR is what Stripe actually bills (F-019). The contract-
          spec MRR is shown alongside as a comparison; mismatches are
          surfaced as a warning so ops can reconcile. */}
      {(() => {
        // Stripe MRR is the headline; contract MRR is the comparison.
        // Until Stripe data loads (or if the call failed), fall back to the
        // contract-computed value with a small badge.
        const billedMonthly = stripeMonthlyMrr
        const contractMonthly = grandMonthlyTotal
        const hasStripe = billedMonthly !== null
        const hasMismatch =
          hasStripe && billedMonthly !== null && Math.abs(billedMonthly - contractMonthly) > 1
        return (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
              {[
                {
                  icon: DollarSign,
                  label: 'Grand MRR (Stripe)',
                  value: hasStripe ? fmt$(billedMonthly!) : (stripeMrrError ? '—' : 'Loading…'),
                  sub: hasStripe ? `ARR ${fmt$(billedMonthly! * 12)}` : (stripeMrrError ?? 'Fetching from billing'),
                  color: GREEN,
                },
                { icon: Shield, label: 'Contract MRR', value: fmt$(contractMonthly),
                  sub: `From SOS · ARR ${fmt$(contractMonthly * 12)}`, color: NAVY },
                { icon: Tag, label: 'Recurring À La Carte', value: fmt$(recurringAlacarte),
                  sub: `Annual audits ${fmt$(annualAuditFees)}`, color: BLUE },
                { icon: TrendingUp, label: 'Services', value: `${svcPerformingCount} / ${svcContractedCount}`,
                  sub: svcGap > 0 ? `${svcGap} gap` : 'Fully delivering',
                  color: svcGap > 0 ? ORANGE : GREEN },
              ].map(({ icon: Icon, label, value, sub, color }) => (
                <div key={label} className="bg-white rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Icon className="w-3.5 h-3.5" style={{ color }} />
                    <span className="text-xs text-slate-500">{label}</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 leading-none">{value}</div>
                  <div className="text-xs text-slate-500 mt-1">{sub}</div>
                </div>
              ))}
            </div>
            {hasMismatch && (
              <div className="mb-6 px-4 py-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-900">
                <strong>Stripe charges differ from the contract spec.</strong>{' '}
                Stripe bills {fmt$(billedMonthly!)}/mo but the SOS computes {fmt$(contractMonthly)}/mo.
                Reconcile before next billing cycle.
              </div>
            )}
          </>
        )
      })()}

      {/* ── Contract Terms ────────────────────────────────────────────────── */}
      <Card style={{ marginBottom: 16 }}>
        <CardTitle icon={Briefcase}>Contract Terms</CardTitle>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">

          <FieldGroup label="Service Tier">
            <Sel
              value={form.service_tier ?? ''}
              onChange={v => setField('service_tier', v as any)}
              options={TIERS.map(t => ({
                value: t,
                label: TIER_PRICES[t] ? `${t} — ${fmt$(TIER_PRICES[t])}/mo` : t,
              }))}
            />
          </FieldGroup>

          <FieldGroup label="Billing Type">
            <Sel
              value={form.billing_type ?? ''}
              onChange={v => setField('billing_type', v as any)}
              options={[
                { value: 'subscription',   label: 'Monthly Subscription' },
                { value: 'alacarte_only',  label: 'À La Carte Only' },
                { value: 'hybrid',         label: 'Hybrid' },
                { value: 'legacy',         label: 'Legacy / Ad Hoc' },
              ]}
            />
          </FieldGroup>

          <FieldGroup label="LO Band">
            <Sel
              value={form.lo_band ? String(form.lo_band) : ''}
              onChange={v => { setField('lo_band', v ? Number(v) as any : null as any) }}
              options={LO_BANDS.map(b => ({
                value: String(b.band),
                label: `${b.label} (+${fmt$(b.monthly_fee)}/mo)`,
              }))}
            />
          </FieldGroup>

          <FieldGroup label={`Monthly Subscription (${fmt$(tierSubPrice)} from tier)`}>
            <Inp value={tierSubPrice} onChange={() => {}} disabled type="number" />
          </FieldGroup>

          <FieldGroup label={`LO Band Fee (auto)`}>
            <Inp value={loBandFee} onChange={() => {}} disabled type="number" />
          </FieldGroup>

          <FieldGroup label="Partner Credit / Discount ($)">
            <Inp value={form.preferred_partner_credit ?? 0}
              onChange={v => setField('preferred_partner_credit', v)}
              type="number" placeholder="0" />
          </FieldGroup>

          <FieldGroup label="Contract Start">
            <Inp value={form.contract_start_date ?? ''} type="date"
              onChange={v => setField('contract_start_date', v)} />
          </FieldGroup>

          <FieldGroup label="Contract End">
            <Inp value={form.contract_end_date ?? ''} type="date"
              onChange={v => setField('contract_end_date', v)} />
          </FieldGroup>

          <FieldGroup label="Auto Renew">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 8 }}>
              <Toggle checked={!!form.auto_renew} onChange={v => setField('auto_renew', v as any)} />
              <span style={{ fontSize: 13, color: form.auto_renew ? GREEN : GRAY }}>
                {form.auto_renew ? 'Yes' : 'No'}
              </span>
            </div>
          </FieldGroup>

          <FieldGroup label="Discount %">
            <Inp value={form.discount_pct ?? 0} type="number"
              onChange={v => setField('discount_pct', v)} />
          </FieldGroup>

          <FieldGroup label="Discount Status">
            <Sel value={form.discount_status ?? ''}
              onChange={v => setField('discount_status', v as any)}
              options={[
                { value: 'none',    label: 'None' },
                { value: 'active',  label: 'Active' },
                { value: 'expired', label: 'Expired' },
              ]} />
          </FieldGroup>

          <FieldGroup label="Discount Expires">
            <Inp value={form.discount_expires ?? ''} type="date"
              onChange={v => setField('discount_expires', v)} />
          </FieldGroup>

          <FieldGroup label="Relationship Owner">
            <Inp value={form.relationship_owner ?? ''}
              onChange={v => setField('relationship_owner', v)} />
          </FieldGroup>

          <FieldGroup label="Billing Status">
            <Sel value={form.billing_status ?? 'active'}
              onChange={v => setField('billing_status', v as any)}
              options={[
                { value: 'active',    label: 'Active' },
                { value: 'paused',    label: 'Paused' },
                { value: 'past_due',  label: 'Past Due' },
                { value: 'cancelled', label: 'Cancelled' },
              ]} />
          </FieldGroup>

          <FieldGroup label="Stripe Customer ID">
            <Inp value={form.stripe_customer_id ?? ''}
              onChange={v => setField('stripe_customer_id', v)} placeholder="cus_..." />
          </FieldGroup>

          {/* SOS contract fields — captured by the onboarding Plan & Services
              step. Editable here so post-activation contract changes don't
              require re-running onboarding. */}
          <div style={{ gridColumn: '1 / -1', padding: '8px 12px', background: '#FFF7ED', border: `1px solid ${ORANGE}33`, borderRadius: 6, fontSize: 12, color: NAVY }}>
            <strong>Plan & Services (SOS) fields</strong> — set during onboarding. Edit here to backfill legacy clients or update an existing contract without re-running the wizard.
          </div>
          <FieldGroup label="Engagement Type">
            <Sel value={form.engagement_type ?? ''}
              onChange={v => setField('engagement_type', v as any)}
              options={[
                { value: '',               label: '—' },
                { value: 'full_service',   label: 'Full-Service Subscription' },
                { value: 'alacarte_only',  label: 'À La Carte Only' },
              ]} />
          </FieldGroup>

          <FieldGroup label="À La Carte Pricing Band">
            <Sel
              value={form.alacarte_band ?? ''}
              onChange={v => setField('alacarte_band', v as any)}
              options={[
                { value: '',                  label: '— (uses tier)' },
                { value: 'launch_grow',       label: 'Launch–Grow' },
                { value: 'scale',             label: 'Scale' },
                { value: 'thrive_enterprise', label: 'Thrive–Enterprise' },
              ]} />
          </FieldGroup>

          <FieldGroup label="Pipeline Mgmt Model">
            <Sel value={form.pipeline_mgmt_model ?? ''}
              onChange={v => setField('pipeline_mgmt_model', v as any)}
              options={[
                { value: '',           label: '—' },
                { value: 'lead_based', label: 'Lead-Based' },
                { value: 'self_gen',   label: 'Self-Gen' },
              ]} />
          </FieldGroup>

          <FieldGroup label="Pipeline Mgmt Level">
            <Sel
              value={form.pipeline_mgmt_level ? String(form.pipeline_mgmt_level) : ''}
              onChange={v => setField('pipeline_mgmt_level', (v ? Number(v) : null) as any)}
              options={[
                { value: '',  label: '—' },
                { value: '1', label: 'Level 1 (1–50 apps/mo)' },
                { value: '2', label: 'Level 2 (51–100)' },
                { value: '3', label: 'Level 3 (101–200)' },
                { value: '4', label: 'Level 4 (201+)' },
              ]} />
          </FieldGroup>

        </div>

        {/* Legacy contract toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0',
          borderTop: `1px solid ${BORDER}`, marginBottom: 12 }}>
          <Toggle checked={!!form.is_legacy_contract}
            onChange={v => setField('is_legacy_contract', v as any)} />
          <span style={{ fontSize: 13, color: '#111827', fontWeight: 500 }}>
            Legacy / Grandfathered Contract
          </span>
          <Info style={{ width: 13, height: 13, color: GRAY }} />
          <span style={{ fontSize: 12, color: GRAY }}>
            Enables ad hoc pricing notes; marks client as grandfathered
          </span>
        </div>

        <FieldGroup label="Internal Notes">
          <textarea
            value={form.internal_notes ?? ''}
            onChange={e => setField('internal_notes', e.target.value)}
            rows={3}
            style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${BORDER}`,
              borderRadius: 6, padding: '7px 10px', fontSize: 13, color: '#111827',
              fontFamily: 'Inter, sans-serif', resize: 'vertical', outline: 'none' }}
          />
        </FieldGroup>
      </Card>

      {/* ── Service Configuration ─────────────────────────────────────────── */}
      <Card style={{ marginBottom: 16 }}>
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#1B3A5C]" />
            <h3 className="text-base font-semibold text-[#1B3A5C]">Service Configuration</h3>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: GREEN }} />
              Contracted + Performing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: ORANGE }} />
              Gap (contracted, not performing)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: BLUE }} />
              Over-delivering
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: LIGHT }}>
                {['Service', 'Category', 'Contracted', 'Performing', 'Status',
                  'Catalog Price', 'Qty', 'Line Total'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11,
                    fontWeight: 600, color: GRAY, borderBottom: `1px solid ${BORDER}`,
                    whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cats.map(cat => (
                <React.Fragment key={cat}>
                  {/* Category header */}
                  <tr>
                    <td colSpan={8} style={{ padding: '10px 12px 4px', fontSize: 11,
                      fontWeight: 700, color: NAVY, textTransform: 'uppercase',
                      letterSpacing: '0.06em', background: `${NAVY}08`,
                      borderTop: `1px solid ${BORDER}` }}>
                      {cat}
                    </td>
                  </tr>
                  {(byCat[cat] ?? []).map(svc => {
                    const unitP = resolveUnitPrice(svc, tierGroup)
                    const lineT = unitP * (svc.quantity || 1)
                    const loading = savingServiceId === svc.id

                    const rowStatus = svc.is_contracted && svc.is_performing ? 'active'
                      : svc.is_contracted && !svc.is_performing ? 'gap'
                      : !svc.is_contracted && svc.is_performing ? 'over'
                      : 'none'

                    const rowBg = rowStatus === 'active' ? `${GREEN}08`
                      : rowStatus === 'gap' ? `${ORANGE}08`
                      : rowStatus === 'over' ? `${BLUE}08`
                      : 'transparent'

                    return (
                      <tr key={svc.id}
                        style={{ background: rowBg, borderBottom: `1px solid ${BORDER}`,
                          opacity: loading ? 0.6 : 1, transition: 'opacity 0.15s' }}>
                        {/* Service name + tier-included badge */}
                        <td style={{ padding: '8px 12px', fontWeight: 500, color: '#111827' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {svc.service_name}
                            {svc.is_tier_included && (
                              <span style={{ fontSize: 10, fontWeight: 600, color: GREEN,
                                background: `${GREEN}18`, borderRadius: 3, padding: '1px 5px' }}>
                                Included
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Category */}
                        <td style={{ padding: '8px 12px', color: GRAY }}>
                          {svc.service_category}
                        </td>

                        {/* Contracted toggle */}
                        <td style={{ padding: '8px 12px' }}>
                          <Toggle
                            checked={svc.is_contracted}
                            onChange={v => patchService(svc, { is_contracted: v })}
                            disabled={loading}
                          />
                        </td>

                        {/* Performing toggle */}
                        <td style={{ padding: '8px 12px' }}>
                          <Toggle
                            checked={svc.is_performing}
                            onChange={v => patchService(svc, { is_performing: v })}
                            disabled={loading}
                          />
                        </td>

                        {/* Status badge */}
                        <td style={{ padding: '8px 12px' }}>
                          {rowStatus === 'active' && (
                            <Badge label="Delivering" color={GREEN} bg={`${GREEN}18`} />
                          )}
                          {rowStatus === 'gap' && (
                            <Badge label="Gap" color={ORANGE} bg={`${ORANGE}18`} />
                          )}
                          {rowStatus === 'over' && (
                            <Badge label="Over-delivering" color={BLUE} bg={`${BLUE}18`} />
                          )}
                        </td>

                        {/* Catalog price */}
                        <td style={{ padding: '8px 12px', color: GRAY, whiteSpace: 'nowrap' }}>
                          {svc.is_tier_included
                            ? <span style={{ color: GREEN, fontWeight: 500 }}>Included</span>
                            : unitP > 0
                              ? <span>
                                  {fmt$(unitP)}
                                  <span style={{ fontSize: 10, color: GRAY, marginLeft: 3 }}>
                                    /{svc.catalog_billing_frequency || svc.billing_frequency}
                                  </span>
                                </span>
                              : <span style={{ color: GRAY }}>—</span>
                          }
                        </td>

                        {/* Qty (per-unit services only) */}
                        <td style={{ padding: '8px 12px' }}>
                          {['per_unit'].includes(svc.billing_frequency) ? (
                            <input
                              type="number"
                              value={svc.quantity}
                              min={1}
                              onChange={e => patchService(svc, { quantity: Number(e.target.value) })}
                              style={{ width: 52, border: `1px solid ${BORDER}`, borderRadius: 4,
                                padding: '3px 6px', fontSize: 12, textAlign: 'center' }}
                            />
                          ) : (
                            <span style={{ color: GRAY, fontSize: 12 }}>—</span>
                          )}
                        </td>

                        {/* Line total */}
                        <td style={{ padding: '8px 12px', fontWeight: 500, color: '#111827',
                          whiteSpace: 'nowrap' }}>
                          {svc.is_tier_included
                            ? <span style={{ color: GREEN }}>$0.00</span>
                            : svc.is_contracted
                              ? fmt$(lineT)
                              : <span style={{ color: GRAY }}>—</span>
                          }
                        </td>
                      </tr>
                    )
                  })}
                </React.Fragment>
              ))}
            </tbody>

            {/* Totals row */}
            <tfoot>
              <tr style={{ background: LIGHT, borderTop: `2px solid ${BORDER}` }}>
                <td colSpan={2} style={{ padding: '10px 12px', fontWeight: 700, fontSize: 13, color: NAVY }}>
                  Totals
                </td>
                <td style={{ padding: '10px 12px', fontWeight: 600, color: NAVY }}>
                  {svcContractedCount} contracted
                </td>
                <td style={{ padding: '10px 12px', fontWeight: 600, color: NAVY }}>
                  {svcPerformingCount} performing
                </td>
                <td style={{ padding: '10px 12px' }}>
                  {svcGap > 0
                    ? <Badge label={`${svcGap} gap`} color={ORANGE} bg={`${ORANGE}18`} />
                    : <Badge label="No gap" color={GREEN} bg={`${GREEN}18`} />
                  }
                </td>
                <td colSpan={2} />
                <td style={{ padding: '10px 12px', fontWeight: 700, color: NAVY }}>
                  {fmt$(recurringAlacarte)}/mo
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {/* ── Grand Total Summary ────────────────────────────────────────────── */}
      <Card>
        <CardTitle icon={DollarSign}>Revenue Summary</CardTitle>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Monthly breakdown */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: GRAY, marginBottom: 10,
              textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Monthly Recurring
            </div>
            {[
              { label: `Subscription (${form.service_tier || '—'})`, value: tierSubPrice },
              { label: `LO Band ${form.lo_band ? `(Band ${form.lo_band})` : ''}`, value: loBandFee },
              { label: 'À La Carte Services', value: recurringAlacarte },
              { label: 'Partner Credit', value: -partnerCredit, color: GREEN },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between',
                padding: '6px 0', borderBottom: `1px solid ${BORDER}`,
                fontSize: 13, color: '#374151' }}>
                <span>{label}</span>
                <span style={{ fontWeight: 600, color: color ?? '#111827' }}>
                  {value < 0 ? `(${fmt$(-value)})` : fmt$(value)}
                </span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between',
              padding: '10px 0', fontSize: 15, fontWeight: 700, color: NAVY }}>
              <span>Total MRR</span>
              <span>{fmt$(grandMonthlyTotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between',
              fontSize: 13, color: GRAY }}>
              <span>ARR</span>
              <span style={{ fontWeight: 600 }}>{fmt$(grandMonthlyTotal * 12)}</span>
            </div>
          </div>

          {/* One-time & annual fees */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: GRAY, marginBottom: 10,
              textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Non-Recurring Fees
            </div>
            {[
              { label: 'One-Time Services', value: oneTimeFees },
              { label: 'Annual Audits / Assessments', value: annualAuditFees },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between',
                padding: '6px 0', borderBottom: `1px solid ${BORDER}`,
                fontSize: 13, color: '#374151' }}>
                <span>{label}</span>
                <span style={{ fontWeight: 600 }}>{fmt$(value)}</span>
              </div>
            ))}
            <div style={{ padding: '10px 0', fontSize: 12, color: GRAY }}>
              One-time and annual fees are invoiced separately from MRR.
            </div>

            {/* Services gap warning */}
            {svcGap > 0 && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8,
                background: `${ORANGE}10`, border: `1px solid ${ORANGE}40`,
                borderRadius: 6, padding: '10px 12px', marginTop: 12 }}>
                <AlertTriangle style={{ width: 14, height: 14, color: ORANGE, flexShrink: 0, marginTop: 1 }} />
                <div style={{ fontSize: 12, color: '#92400E' }}>
                  <strong>{svcGap} contracted service{svcGap > 1 ? 's' : ''}</strong> not yet being delivered.
                  Review service toggles above and update Performing status when onboarded.
                </div>
              </div>
            )}
            {svcGap === 0 && svcContractedCount > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8,
                background: `${GREEN}10`, border: `1px solid ${GREEN}40`,
                borderRadius: 6, padding: '10px 12px', marginTop: 12 }}>
                <CheckCircle style={{ width: 14, height: 14, color: GREEN }} />
                <span style={{ fontSize: 12, color: '#065F46' }}>
                  All contracted services are being delivered.
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>

    </div>
  )
}
