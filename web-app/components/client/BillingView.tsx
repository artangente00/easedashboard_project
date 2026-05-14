'use client'

import { useState, useEffect } from 'react'
import { CreditCard, FileText, ExternalLink, Loader2, AlertCircle, CheckCircle2, Download, Eye, Clock, Tag, Shield } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useAuth } from '@/context/AuthContext'
import ChangeTierModal from '@/app/billing/components/ChangeTierModal'
import CancelSubscriptionModal from '@/app/billing/components/CancelSubscriptionModal'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'

interface BillingViewProps {
  clientId: string
}

interface BillingSummary {
  stripe_customer_id: string | null
  tier: string | null
  subscription_status: string | null
  mrr: number
  next_billing_date: string | null
  balance: number
}

interface SubscriptionItem {
  price_id: string
  product_name: string
  amount: number
  quantity: number
}

interface SubscriptionDiscount {
  coupon_name: string
  percent_off: number | null
  amount_off: number | null
}

interface SubscriptionDetail {
  id: string
  status: string
  tier_name: string
  amount: number
  interval: string
  period_start: string | null
  period_end: string | null
  cancel_at_period_end: boolean
  billing_cycle_anchor?: number
  items: SubscriptionItem[]
  discount: SubscriptionDiscount | null
}

interface StripeInvoice {
  id: string
  number: string | null
  status: string
  amount_due: number
  amount_paid: number
  currency: string
  created: string
  due_date: string | null
  hosted_invoice_url: string | null
  invoice_pdf: string | null
  description: string | null
  billing_reason?: string | null
  subscription_id?: string | null
}

interface FilingServiceOrder {
  id: string
  filing_type: string
  jurisdiction_code: string
  jurisdiction_name?: string
  total_amount: number
  status: string
  created_at: string
  stripe_invoice_id?: string
  stripe_invoice_url?: string
}

const FILING_STATUS_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  pending_invoice: { label: 'Pending', bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400' },
  invoice_sent:    { label: 'Sent',    bg: 'bg-blue-100 dark:bg-blue-900/20',   text: 'text-blue-700 dark:text-blue-400' },
  paid:            { label: 'Paid',    bg: 'bg-green-100 dark:bg-green-900/20',  text: 'text-green-700 dark:text-green-400' },
  overdue:         { label: 'Overdue', bg: 'bg-red-100 dark:bg-red-900/20',     text: 'text-red-700 dark:text-red-400' },
  ready_to_file:   { label: 'Paid',    bg: 'bg-green-100 dark:bg-green-900/20',  text: 'text-green-700 dark:text-green-400' },
  completed:       { label: 'Paid',    bg: 'bg-green-100 dark:bg-green-900/20',  text: 'text-green-700 dark:text-green-400' },
}

import { SERVICE_ORDER_FILING_TYPE_LABELS } from '@/lib/constants/filing-types'

const FILING_TYPE_LABELS = SERVICE_ORDER_FILING_TYPE_LABELS

const TIER_LABELS: Record<string, string> = {
  launch: 'Launch', grow: 'Grow', scale: 'Scale',
  thrive: 'Thrive', enterprise: 'Enterprise', enterprise_plus: 'Enterprise Plus',
  Launch: 'Launch', Grow: 'Grow', Scale: 'Scale',
  Thrive: 'Thrive', Enterprise: 'Enterprise',
  LAUNCH: 'Launch', GROW: 'Grow', SCALE: 'Scale',
  THRIVE: 'Thrive', ENTERPRISE: 'Enterprise', ENTERPRISE_PLUS: 'Enterprise Plus',
}

const STATUS_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  active:    { label: 'Active',    bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400' },
  current:   { label: 'Active',    bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400' },
  trialing:  { label: 'Trialing',  bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400' },
  past_due:  { label: 'Past Due',  bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400' },
  cancelled: { label: 'Cancelled', bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400' },
  canceled:  { label: 'Cancelled', bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400' },
}

const INVOICE_STATUS: Record<string, { label: string; bg: string; text: string }> = {
  paid:           { label: 'Paid',          bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400' },
  open:           { label: 'Open',          bg: 'bg-amber-100 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-400' },
  draft:          { label: 'Draft',         bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-600 dark:text-gray-400' },
  void:           { label: 'Void',          bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-500 dark:text-gray-500' },
  uncollectible:  { label: 'Uncollectible', bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400' },
}

export default function BillingView({ clientId }: BillingViewProps) {
  const { user } = useAuth()
  const [summary, setSummary] = useState<BillingSummary | null>(null)
  const [subscriptions, setSubscriptions] = useState<SubscriptionDetail[]>([])
  const [invoices, setInvoices] = useState<StripeInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [subsLoading, setSubsLoading] = useState(true)
  const [invoicesLoading, setInvoicesLoading] = useState(true)
  const [portalLoading, setPortalLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [changeTierOpen, setChangeTierOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [filingOrders, setFilingOrders] = useState<FilingServiceOrder[]>([])
  const [filingOrdersLoading, setFilingOrdersLoading] = useState(true)
  const isEaseTeam = user?.isEaseTeam

  useEffect(() => {
    fetchSummary()
    fetchSubscriptions()
    fetchInvoices()
    fetchFilingOrders()
  }, [clientId])

  const fetchSummary = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await api.get<BillingSummary>(`/billing/summary/${clientId}`)
      setSummary(data)
    } catch (err: any) {
      console.warn('[BillingView] Summary fetch failed:', err)
      setError(err.message || 'Failed to load billing information')
    } finally {
      setLoading(false)
    }
  }

  const fetchSubscriptions = async () => {
    try {
      setSubsLoading(true)
      const data = await api.get<SubscriptionDetail[]>(`/billing/subscriptions/${clientId}`)
      setSubscriptions(Array.isArray(data) ? data : [])
    } catch (err) {
      console.warn('[BillingView] Subscription fetch failed:', err)
      setSubscriptions([])
    } finally {
      setSubsLoading(false)
    }
  }

  const fetchInvoices = async () => {
    try {
      setInvoicesLoading(true)
      const data = await api.get<StripeInvoice[]>(`/billing/invoices/${clientId}`)
      setInvoices(Array.isArray(data) ? data.slice(0, 10) : [])
    } catch (err) {
      console.warn('[BillingView] Invoice fetch failed:', err)
      setInvoices([])
    } finally {
      setInvoicesLoading(false)
    }
  }

  const fetchFilingOrders = async () => {
    try {
      setFilingOrdersLoading(true)
      const res = await fetch(`/api/service-orders?client_id=${clientId}&per_page=50`)
      if (res.ok) {
        const data = await res.json()
        const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []
        setFilingOrders(items)
      }
    } catch (err) {
      console.warn('[BillingView] Filing orders fetch failed:', err)
    } finally {
      setFilingOrdersLoading(false)
    }
  }

  const handleUpdatePaymentMethod = async () => {
    try {
      setPortalLoading(true)
      setError(null)
      const res = await api.get<{ url: string }>(`/billing/portal/${clientId}/payment-method`)
      window.open(res.url, '_blank')
    } catch (err: any) {
      setError(err.message || 'Failed to open payment portal')
    } finally {
      setPortalLoading(false)
    }
  }

  const formatCurrency = (cents: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  const formatShortDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

  const isOverdue = (invoice: StripeInvoice) =>
    invoice.status === 'open' && invoice.due_date && new Date(invoice.due_date) < new Date()

  if (loading) {
    return (
      <div className="w-full">
        <ClientTabHeader
          title="Billing & Subscription"
          subtitle="View your subscription, invoices, and manage payment information"
        />
        <div style={{ padding: 24 }}>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        </div>
      </div>
    )
  }

  if (error && !summary) {
    return (
      <div className="w-full">
        <ClientTabHeader
          title="Billing & Subscription"
          subtitle="View your subscription, invoices, and manage payment information"
        />
        <div style={{ padding: 24 }}>
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error Loading Billing</h3>
                <p className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const activeSub = subscriptions.find(s => ['active', 'trialing', 'past_due'].includes(s.status))
  // Prefer live Stripe data for tier name, fall back to local DB summary
  const tierName = activeSub
    ? (TIER_LABELS[activeSub.tier_name] || activeSub.tier_name)
    : summary?.tier
    ? (TIER_LABELS[summary.tier] || summary.tier)
    : null
  const statusKey = activeSub
    ? activeSub.status
    : (summary?.subscription_status || '').toLowerCase()
  const statusBadge = STATUS_BADGES[statusKey] ?? { label: 'Active', bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400' }
  const hasBilling = summary?.stripe_customer_id
  const overdueCount = invoices.filter(isOverdue).length

  // Compute next billing date: prefer period_end, fall back to billing_cycle_anchor
  const nextBillingDate = activeSub?.period_end
    ? activeSub.period_end
    : activeSub?.billing_cycle_anchor
    ? (() => {
        const anchor = new Date(activeSub.billing_cycle_anchor * 1000)
        const day = anchor.getUTCDate()
        const now = new Date()
        let next = new Date(now.getFullYear(), now.getMonth(), day)
        if (next <= now) next.setMonth(next.getMonth() + 1)
        return next.toISOString()
      })()
    : null

  // Invoice-derived fallback: show plan card when no subscription but invoices exist
  const latestPaidInvoice = invoices.find(inv => inv.status === 'paid')
  const hasInvoicesButNoSub = !tierName && !activeSub && !subsLoading && !invoicesLoading && invoices.length > 0

  // Most recent recurring-cycle invoice — the true monthly billed amount.
  // Stripe sets billing_reason='subscription_cycle' for regular monthly billings;
  // one-off InvoiceItem charges use 'manual' and should not drive the headline.
  const latestCycleInvoice = invoices.find(
    inv => inv.status === 'paid' && inv.billing_reason === 'subscription_cycle'
  )
  const headlineMonthlyCents = latestCycleInvoice
    ? latestCycleInvoice.amount_paid
    : activeSub
    ? activeSub.amount
    : summary?.mrr
    ? summary.mrr
    : latestPaidInvoice
    ? latestPaidInvoice.amount_paid
    : 0

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Billing & Subscription"
        subtitle="View your subscription, invoices, and manage payment information"
        actions={
          hasBilling ? (
            <button
              onClick={handleUpdatePaymentMethod}
              disabled={portalLoading}
              style={{ ...clientPrimaryButtonStyle, opacity: portalLoading ? 0.5 : 1, cursor: portalLoading ? 'not-allowed' : 'pointer' }}
            >
              {portalLoading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Opening...</>
              ) : (
                <><CreditCard className="w-4 h-4 mr-2" />Update Payment Method</>
              )}
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 24 }} className="space-y-6">

      {error && (
        <div className="bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 mr-3" />
            <p className="text-sm text-yellow-800 dark:text-yellow-200">{error}</p>
          </div>
        </div>
      )}

      {/* Subscription Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        {(tierName || activeSub || hasInvoicesButNoSub) ? (
          <>
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Current Plan</h3>
                {isEaseTeam && activeSub && (
                  <button
                    onClick={() => setChangeTierOpen(true)}
                    className="px-3 py-1 text-xs font-medium rounded-md transition-colors hover:opacity-90 text-white"
                    style={{ backgroundColor: '#035F9E' }}
                  >
                    Change Plan
                  </button>
                )}
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}
                style={{ borderRadius: '6px' }}
              >
                {statusBadge.label}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Monthly Amount — prefer the most recent recurring-cycle invoice
                  (what the customer actually pays each month) over the sum of
                  subscription line items, which can include non-recurring bundles. */}
              <div>
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">
                  Monthly Amount
                </label>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {formatCurrency(headlineMonthlyCents)}
                  <span className="text-sm font-normal text-gray-600 dark:text-gray-400 ml-1">
                    /{activeSub?.interval === 'year' ? 'yr' : 'mo'}
                  </span>
                </p>
                {latestCycleInvoice && activeSub && activeSub.amount !== latestCycleInvoice.amount_paid && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Plan items total {formatCurrency(activeSub.amount)}; billed monthly reflects recurring charges only.
                  </p>
                )}
              </div>

              {/* Next Billing — prefer live Stripe period_end */}
              <div>
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1 block">
                  Next Billing Date
                </label>
                <p className="text-sm text-gray-900 dark:text-white">
                  {nextBillingDate
                    ? formatDate(nextBillingDate)
                    : summary?.next_billing_date
                    ? formatDate(summary.next_billing_date)
                    : 'N/A'}
                </p>
              </div>
            </div>

            {/* Subscription Line Items */}
            {!subsLoading && activeSub && activeSub.items.length > 0 && (
              <>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-2">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3 block">
                    Subscription Items
                  </label>
                  <div className="space-y-2">
                    {activeSub.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-750 rounded-md"
                      >
                        <span className="text-sm text-gray-700 dark:text-gray-300">{item.product_name}</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {formatCurrency(item.amount)}/{activeSub.interval === 'year' ? 'yr' : 'mo'}
                        </span>
                      </div>
                    ))}
                    {activeSub.items.length > 1 && (
                      <div className="flex items-center justify-between py-2 px-3 border-t border-gray-200 dark:border-gray-700">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(activeSub.amount)}/{activeSub.interval === 'year' ? 'yr' : 'mo'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Discount */}
                {activeSub.discount && (
                  <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-md">
                    <Tag className="w-4 h-4 text-green-600 dark:text-green-400" />
                    <span className="text-sm text-green-700 dark:text-green-300">
                      {activeSub.discount.percent_off
                        ? `${activeSub.discount.percent_off}% off`
                        : activeSub.discount.amount_off
                        ? `${formatCurrency(activeSub.discount.amount_off)} off`
                        : 'Discount applied'}
                      {' — '}
                      {activeSub.discount.coupon_name}
                    </span>
                  </div>
                )}

                {/* Billing Period */}
                {activeSub.period_start && activeSub.period_end && (
                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                  Current billing period: {formatShortDate(activeSub.period_start)} — {formatShortDate(activeSub.period_end)}
                </p>
                )}

                {isEaseTeam && !activeSub.cancel_at_period_end && activeSub.status !== 'canceled' && (
                  <button
                    onClick={() => setCancelOpen(true)}
                    className="mt-4 text-xs text-red-500 hover:text-red-700 transition-colors"
                  >
                    Cancel Subscription
                  </button>
                )}
              </>
            )}

            {subsLoading && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-2">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                  <span className="text-sm text-gray-500">Loading subscription details...</span>
                </div>
              </div>
            )}
          </>
        ) : subsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">Loading subscription...</span>
          </div>
        ) : (
          <div className="text-center py-8">
            <CreditCard className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Active Subscription</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              No active subscription is set up yet. Please contact your account manager for assistance.
            </p>
          </div>
        )}
      </div>

      {/* Invoices & Receipts */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Invoices & Receipts</h3>
            {overdueCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400 rounded-full">
                {overdueCount} overdue
              </span>
            )}
          </div>
        </div>

        {invoicesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">Loading invoices...</span>
          </div>
        ) : invoices.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No invoices yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Invoice #</th>
                  <th className="pb-3 pr-4">Description</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {invoices.map((invoice) => {
                  const overdue = isOverdue(invoice)
                  const invStatus = INVOICE_STATUS[invoice.status] ?? { label: 'Draft', bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-600 dark:text-gray-400' }
                  const isOpen = invoice.status === 'open'

                  return (
                    <tr
                      key={invoice.id}
                      className={`${
                        overdue
                          ? 'border-l-4 border-l-red-500 bg-red-50/50 dark:bg-red-900/5'
                          : ''
                      }`}
                    >
                      <td className="py-3 pr-4 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {formatShortDate(invoice.created)}
                      </td>
                      <td className="py-3 pr-4 text-sm font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {invoice.number || '—'}
                      </td>
                      <td className="py-3 pr-4 text-sm text-gray-700 dark:text-gray-300 truncate max-w-[200px]">
                        {invoice.description || 'Subscription invoice'}
                      </td>
                      <td className="py-3 pr-4 text-sm font-medium text-gray-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(invoice.amount_due)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md ${invStatus.bg} ${invStatus.text}`}>
                          {overdue ? (
                            <><Clock className="w-3 h-3 mr-1" />Overdue</>
                          ) : (
                            invStatus.label
                          )}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {invoice.hosted_invoice_url && (
                            <a
                              href={invoice.hosted_invoice_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded ${
                                isOpen
                                  ? 'text-white border border-transparent hover:opacity-90'
                                  : 'text-blue-600 hover:text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                              }`}
                              style={isOpen ? { backgroundColor: '#035F9E' } : undefined}
                            >
                              {isOpen ? (
                                <><CreditCard className="w-3 h-3 mr-1" />Pay Now</>
                              ) : (
                                <><Eye className="w-3 h-3 mr-1" />View</>
                              )}
                            </a>
                          )}
                          {invoice.invoice_pdf && (
                            <a
                              href={invoice.invoice_pdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-700 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                              <Download className="w-3 h-3 mr-1" />PDF
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Filing Service Invoices */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Filing Service Invoices</h3>
          <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
            Elite RA
          </span>
        </div>

        {filingOrdersLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">Loading filing invoices...</span>
          </div>
        ) : filingOrders.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No filing service invoices</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                  <th className="pb-3 pr-4">Invoice #</th>
                  <th className="pb-3 pr-4">Filing Type</th>
                  <th className="pb-3 pr-4">Jurisdiction</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filingOrders.map((order) => {
                  const badge = FILING_STATUS_BADGES[order.status] || { label: order.status, bg: 'bg-gray-100', text: 'text-gray-600' }
                  return (
                    <tr key={order.id}>
                      <td className="py-3 pr-4 text-sm font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {order.stripe_invoice_id
                          ? order.stripe_invoice_id.replace('in_', '').slice(0, 12)
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {FILING_TYPE_LABELS[order.filing_type] || order.filing_type}
                      </td>
                      <td className="py-3 pr-4 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {order.jurisdiction_name || order.jurisdiction_code}
                      </td>
                      <td className="py-3 pr-4 text-sm font-medium text-gray-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(order.total_amount || 0)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md ${badge.bg} ${badge.text}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {formatShortDate(order.created_at)}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {order.stripe_invoice_url && (
                          <a
                            href={order.stripe_invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20"
                          >
                            <ExternalLink className="w-3 h-3 mr-1" />View in Stripe
                          </a>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-start">
          <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-3" />
          <div>
            <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200">Secure Payments</h4>
            <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
              All payment processing is handled securely through Stripe. Click &quot;Update Payment Method&quot; to
              change your card, or use &quot;Pay Now&quot; on any open invoice to make a payment.
            </p>
          </div>
        </div>
      </div>

      {/* Modals */}
      {activeSub && (
        <>
          <ChangeTierModal
            isOpen={changeTierOpen}
            onClose={() => setChangeTierOpen(false)}
            onChanged={() => {
              fetchSummary()
              fetchSubscriptions()
            }}
            clientId={clientId}
            clientName="This Client"
            currentTier={activeSub.tier_name}
          />
          <CancelSubscriptionModal
            isOpen={cancelOpen}
            onClose={() => setCancelOpen(false)}
            onCancelled={() => {
              fetchSummary()
              fetchSubscriptions()
            }}
            clientId={clientId}
            clientName="This Client"
            currentTier={activeSub.tier_name}
          />
        </>
      )}
      </div>
    </div>
  )
}
