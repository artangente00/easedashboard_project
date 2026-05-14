'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Check } from 'lucide-react'

interface OnboardingStepPlanProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

type Tier = {
  key: string
  label: string
  blurb: string
  monthly_cents: number
  included_services: string[]
}

type AlaCarteItem = {
  service_name: string
  service_category: string | null
  billing_frequency: string
  price_launch_grow: number | null
  price_scale: number | null
  price_thrive_ent: number | null
  price_flat: number | null
  notes: string | null
}

type LoBand = {
  band: number
  label: string
  lo_min: number
  lo_max: number
  monthly_fee: number
}

type Catalog = {
  tiers: Tier[]
  alacarte_bands: { key: string; label: string }[]
  alacarte: AlaCarteItem[]
  lo_bands: LoBand[]
  pipeline_models: { key: string; label: string }[]
  pipeline_levels: { level: number; label: string }[]
}

type SelectedAddOn = {
  serviceName: string
  qty: number
}

type PlanForm = {
  engagementType: '' | 'full_service' | 'alacarte_only' | 'legacy'
  tier: string
  alacarteBand: string
  addOns: SelectedAddOn[]
  loBand: number
  pipelineMgmt: { model: string; level: number }
  preferredPartnerCredit: boolean
  legacyNotes: string
}

const EMPTY_FORM: PlanForm = {
  engagementType: '',
  tier: '',
  alacarteBand: '',
  addOns: [],
  loBand: 0,
  pipelineMgmt: { model: '', level: 0 },
  preferredPartnerCredit: false,
  legacyNotes: '',
}

function fmtMoney(n: number): string {
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

function bandForTier(tierKey: string): 'launch_grow' | 'scale' | 'thrive_enterprise' {
  if (tierKey === 'launch' || tierKey === 'grow') return 'launch_grow'
  if (tierKey === 'scale') return 'scale'
  return 'thrive_enterprise'
}

function priceForBand(item: AlaCarteItem, band: string): number | null {
  const raw = (band === 'launch_grow'
    ? item.price_launch_grow
    : band === 'scale'
    ? item.price_scale
    : item.price_thrive_ent) ?? item.price_flat
  return raw == null ? null : Number(raw)
}

export default function OnboardingStepPlan({
  data,
  onChange,
}: OnboardingStepPlanProps) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<PlanForm>(() => ({
    ...EMPTY_FORM,
    ...(data || {}),
    pipelineMgmt: { ...EMPTY_FORM.pipelineMgmt, ...(data?.pipelineMgmt || {}) },
    addOns: Array.isArray(data?.addOns) ? data.addOns : [],
  }))

  useEffect(() => {
    fetch('/api/onboarding/catalog')
      .then(async (r) => {
        if (!r.ok) throw new Error(`catalog fetch failed: ${r.status}`)
        const c = await r.json()
        if (!c || !Array.isArray(c.tiers)) {
          throw new Error('catalog shape invalid')
        }
        setCatalog(c)
        setLoading(false)
      })
      .catch((err) => {
        console.error('catalog fetch failed', err)
        setLoading(false)
      })
  }, [])

  // Single setter that updates local state and notifies the wizard. Avoids
  // the useEffect-on-form pattern that triggers render-loop warnings under
  // StrictMode (setState during render of a parent).
  const update = useCallback(
    (patch: Partial<PlanForm> | ((prev: PlanForm) => PlanForm)) => {
      setForm((prev) => {
        const next =
          typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
        onChange(next)
        return next
      })
    },
    [onChange],
  )

  // Effective billing band: full-service uses tier-derived band; à la carte
  // uses the explicit band picker.
  const activeBand = useMemo(() => {
    if (form.engagementType === 'full_service' && form.tier) {
      return bandForTier(form.tier)
    }
    if (form.engagementType === 'alacarte_only' && form.alacarteBand) {
      return form.alacarteBand
    }
    return 'launch_grow'
  }, [form.engagementType, form.tier, form.alacarteBand])

  const selectedTier = useMemo(
    () => catalog?.tiers.find((t) => t.key === form.tier) ?? null,
    [catalog, form.tier],
  )

  const tierIncludedSet = useMemo(
    () => new Set(selectedTier?.included_services ?? []),
    [selectedTier],
  )

  // Totals
  const totals = useMemo(() => {
    if (!catalog) return { monthly: 0, oneTime: 0, loFee: 0, total: 0 }
    const tierMonthly =
      form.engagementType === 'full_service' && selectedTier
        ? selectedTier.monthly_cents / 100
        : 0
    let monthly = 0
    let oneTime = 0
    for (const sel of form.addOns) {
      const cat = catalog.alacarte.find((a) => a.service_name === sel.serviceName)
      if (!cat) continue
      const unit = priceForBand(cat, activeBand) ?? 0
      const line = unit * (sel.qty || 1)
      if (cat.billing_frequency === 'monthly') monthly += line
      else oneTime += line
    }
    const loFee =
      catalog.lo_bands.find((b) => b.band === form.loBand)?.monthly_fee ?? 0
    return {
      monthly: tierMonthly + monthly + Number(loFee),
      oneTime,
      loFee: Number(loFee),
      total: tierMonthly + monthly + Number(loFee) + oneTime,
    }
  }, [catalog, form, selectedTier, activeBand])

  function toggleAddOn(serviceName: string, qtyDefault = 1) {
    update((f) => {
      const exists = f.addOns.find((a) => a.serviceName === serviceName)
      const next = exists
        ? f.addOns.filter((a) => a.serviceName !== serviceName)
        : [...f.addOns, { serviceName, qty: qtyDefault }]
      return { ...f, addOns: next }
    })
  }

  function setAddOnQty(serviceName: string, qty: number) {
    update((f) => ({
      ...f,
      addOns: f.addOns.map((a) =>
        a.serviceName === serviceName ? { ...a, qty: Math.max(1, qty) } : a,
      ),
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#035F9E]" />
      </div>
    )
  }

  if (!catalog) {
    return (
      <div className="text-center py-16 text-red-600">
        Failed to load pricing catalog. Please refresh and try again.
      </div>
    )
  }

  const groupedAddOns = catalog.alacarte.reduce<Record<string, AlaCarteItem[]>>(
    (acc, item) => {
      const k = item.service_category || 'Other'
      if (!acc[k]) acc[k] = []
      acc[k]!.push(item)
      return acc
    },
    {},
  )

  // Compute section numbers based on what's actually visible. The static
  // "1, 2, 3, 4, 5" rendered as "1, 4, 5" before any engagement type was
  // picked because sections 2/3 are conditional on full_service. Now numbers
  // shift up automatically when earlier sections are hidden.
  const visibleSections: string[] = ['engagement']
  if (form.engagementType === 'full_service') visibleSections.push('tier')
  if (
    form.engagementType === 'full_service' ||
    (form.engagementType === 'alacarte_only' && form.alacarteBand)
  ) {
    visibleSections.push('addOns')
  }
  if (form.engagementType !== 'legacy') {
    visibleSections.push('loBand')
    visibleSections.push('pipeline')
  }
  const numFor = (key: string) => visibleSections.indexOf(key) + 1

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Plan &amp; Services
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Build this client&apos;s Statement of Services. Matches the MSA Exhibit 1 SOS —
          engagement type, tier, à la carte, LO band, pipeline management.
        </p>
      </div>

      {/* ── Engagement Type ─────────────────────────────────────────── */}
      <section>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          {numFor('engagement')}. Engagement Type
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { key: 'full_service', label: 'Full-Service Compliance Partnership', sub: 'New client picks a tier' },
            { key: 'alacarte_only', label: 'À La Carte Services Only', sub: 'Pay-per-service pricing band' },
            { key: 'legacy', label: 'Legacy / Grandfathered Contract', sub: 'Existing client; capture services as notes' },
          ].map((opt) => (
            <label
              key={opt.key}
              className={`flex flex-col items-start gap-1 p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                form.engagementType === opt.key
                  ? 'border-[#035F9E] bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="engagementType"
                  checked={form.engagementType === opt.key}
                  onChange={() =>
                    update((f) => ({
                      ...f,
                      engagementType: opt.key as PlanForm['engagementType'],
                      // Clear branches that don't apply when switching.
                      tier: opt.key === 'full_service' ? f.tier : '',
                      alacarteBand: opt.key === 'alacarte_only' ? f.alacarteBand : '',
                      legacyNotes: opt.key === 'legacy' ? f.legacyNotes : '',
                      addOns: opt.key === 'legacy' ? [] : f.addOns,
                      loBand: opt.key === 'legacy' ? 0 : f.loBand,
                      pipelineMgmt: opt.key === 'legacy' ? { model: '', level: 0 } : f.pipelineMgmt,
                      preferredPartnerCredit: opt.key === 'legacy' ? false : f.preferredPartnerCredit,
                    }))
                  }
                  className="w-4 h-4"
                />
                <span className="font-medium">{opt.label}</span>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-7">{opt.sub}</span>
            </label>
          ))}
        </div>

        {form.engagementType === 'legacy' && (
          <div className="mt-4 p-4 border border-amber-200 bg-amber-50 dark:bg-amber-900/10 rounded-lg space-y-3">
            <div>
              <h5 className="text-sm font-semibold text-amber-900 dark:text-amber-200">Legacy / Grandfathered Client</h5>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-1">
                For existing clients on a non-standard contract. Tier, à la carte band, LO band, and pipeline mgmt are skipped. You can fill in the actual services from the Contract &amp; Subscription tab after onboarding.
              </p>
            </div>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">What services are they getting? <span className="text-gray-400">(captured to internal notes)</span></span>
              <textarea
                value={form.legacyNotes}
                onChange={(e) => update({ legacyNotes: e.target.value })}
                rows={4}
                className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm"
                placeholder={'e.g. Quarterly compliance review, FHA renewal, MLO licensing for 12 LOs, pipeline management'}
              />
            </label>
          </div>
        )}

        {form.engagementType === 'alacarte_only' && (
          <div className="mt-4">
            <label className="block text-sm font-medium mb-2">
              À la carte pricing band <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              {catalog.alacarte_bands.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => update({ alacarteBand: b.key })}
                  className={`px-4 py-2 rounded-lg border-2 text-sm ${
                    form.alacarteBand === b.key
                      ? 'border-[#035F9E] bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ── Subscription Tier ───────────────────────────────────────── */}
      {form.engagementType === 'full_service' && (
        <section>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            {numFor('tier')}. Subscription Plan <span className="text-red-500">*</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalog.tiers.map((t) => {
              const selected = form.tier === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => update({ tier: t.key })}
                  className={`text-left p-4 border-2 rounded-lg transition-colors ${
                    selected
                      ? 'border-[#035F9E] bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {t.label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                    {t.blurb}
                  </p>
                  <div className="text-xs text-gray-500">
                    {t.included_services.length} included services
                  </div>
                </button>
              )
            })}
          </div>
          {selectedTier && selectedTier.included_services.length > 0 && (
            <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900 rounded text-xs text-gray-600 dark:text-gray-400">
              <span className="font-medium text-gray-900 dark:text-white">
                Included:
              </span>{' '}
              {selectedTier.included_services.join(' · ')}
            </div>
          )}
        </section>
      )}

      {/* ── À La Carte Add-Ons ──────────────────────────────────────── */}
      {(form.engagementType === 'full_service' ||
        (form.engagementType === 'alacarte_only' && form.alacarteBand)) && (
        <section>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            {numFor('addOns')}. À La Carte Add-Ons
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Services already included in the selected tier are marked.
          </p>
          <div className="space-y-4">
            {Object.entries(groupedAddOns).map(([category, items]) => (
              <div key={category}>
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">
                  {category}
                </div>
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                  {items.map((item) => {
                    const selected = form.addOns.find(
                      (a) => a.serviceName === item.service_name,
                    )
                    const included = tierIncludedSet.has(item.service_name)
                    const isPerUnit = item.billing_frequency === 'per_unit'
                    return (
                      <div
                        key={item.service_name}
                        className={`flex items-center gap-3 px-3 py-2 ${
                          included ? 'opacity-50' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={included}
                          checked={!!selected}
                          onChange={() =>
                            toggleAddOn(item.service_name, isPerUnit ? 1 : 1)
                          }
                          className="w-4 h-4"
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {item.service_name}
                            {included && (
                              <span className="ml-2 inline-flex items-center gap-1 text-xs text-green-600">
                                <Check className="w-3 h-3" />
                                Included in tier
                              </span>
                            )}
                          </div>
                        </div>
                        {selected && isPerUnit && (
                          <input
                            type="number"
                            min={1}
                            value={selected.qty}
                            onChange={(e) =>
                              setAddOnQty(
                                item.service_name,
                                parseInt(e.target.value) || 1,
                              )
                            }
                            className="w-16 h-8 px-2 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700"
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── LO Band ─────────────────────────────────────────────────── */}
      {form.engagementType !== 'legacy' && (
      <section>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          {numFor('loBand')}. Loan Originator Band
        </h4>
        <select
          value={form.loBand}
          onChange={(e) => update({ loBand: parseInt(e.target.value) || 0 })}
          className="w-full md:w-96 h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
        >
          {catalog.lo_bands.map((b) => (
            <option key={b.band} value={b.band}>
              {b.label}
            </option>
          ))}
        </select>
      </section>
      )}

      {/* ── Pipeline Management ─────────────────────────────────────── */}
      {form.engagementType !== 'legacy' && (
      <section>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          {numFor('pipeline')}. Pipeline Management (optional)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <select
            value={form.pipelineMgmt.model}
            onChange={(e) =>
              update((f) => ({
                ...f,
                pipelineMgmt: { ...f.pipelineMgmt, model: e.target.value },
              }))
            }
            className="h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700"
          >
            <option value="">Business model…</option>
            {catalog.pipeline_models.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            value={form.pipelineMgmt.level || 0}
            onChange={(e) =>
              update((f) => ({
                ...f,
                pipelineMgmt: {
                  ...f.pipelineMgmt,
                  level: parseInt(e.target.value) || 0,
                },
              }))
            }
            disabled={!form.pipelineMgmt.model}
            className="h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 disabled:opacity-50"
          >
            <option value={0}>Volume level…</option>
            {catalog.pipeline_levels.map((l) => (
              <option key={l.level} value={l.level}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </section>
      )}

      {/* ── Preferred Partner Credit ────────────────────────────────── */}
      {form.engagementType !== 'legacy' && (
      <section>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={form.preferredPartnerCredit}
            onChange={(e) => update({ preferredPartnerCredit: e.target.checked })}
            className="w-4 h-4"
          />
          <span className="text-sm">
            Apply Preferred Partner Credit (12-month welcome credit)
          </span>
        </label>
      </section>
      )}

    </div>
  )
}
