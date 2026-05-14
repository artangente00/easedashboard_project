'use client'

import { useState, useEffect, useMemo } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'

interface StripeInvoice {
  id: string
  status: string
  amount_due: number
  amount_paid: number
  created: string
  description: string | null
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function AnnualBillingSummaryTab() {
  const [invoices, setInvoices] = useState<(StripeInvoice & { clientName: string })[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const { clients } = useClients()
  const isEaseTeam = user?.isEaseTeam
  const currentYear = new Date().getFullYear()

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      setError(null)

      if (isEaseTeam && clients.length > 0) {
        const all: (StripeInvoice & { clientName: string })[] = []
        const clientList = clients.filter((c: any) => c.status === 'Active')

        for (let i = 0; i < clientList.length; i += 10) {
          const batch = clientList.slice(i, i + 10)
          const promises = batch.map(async (c: any) => {
            try {
              const invs = await api.get<StripeInvoice[]>(`/billing/invoices/${c.id}`, { limit: 100 })
              return (invs || []).map(inv => ({ ...inv, clientName: c.name || c.company_name }))
            } catch {
              return []
            }
          })
          const batchResults = await Promise.all(promises)
          for (const batch of batchResults) all.push(...batch)
        }
        setInvoices(all)
      } else if (user?.clientId) {
        const invs = await api.get<StripeInvoice[]>(`/billing/invoices/${user.clientId}`, { limit: 100 })
        setInvoices((invs || []).map(inv => ({ ...inv, clientName: 'My Organization' })))
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (clients.length > 0 || user?.clientId) {
      fetchInvoices()
    }
  }, [clients.length, user?.clientId])

  // Filter to current year + paid/open only
  const yearInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const date = new Date(inv.created)
      return date.getFullYear() === currentYear && (inv.status === 'paid' || inv.status === 'open')
    })
  }, [invoices, currentYear])

  // Monthly aggregation
  const monthlySpend = useMemo(() => {
    const months = new Array(12).fill(0)
    for (const inv of yearInvoices) {
      const month = new Date(inv.created).getMonth()
      months[month] += inv.amount_paid > 0 ? inv.amount_paid : inv.amount_due
    }
    return months
  }, [yearInvoices])

  const totalYtd = monthlySpend.reduce((a, b) => a + b, 0)
  const currentMonth = new Date().getMonth()
  const avgMonthly = currentMonth > 0 ? totalYtd / (currentMonth + 1) : totalYtd
  const projectedAnnual = avgMonthly * 12
  const maxMonthly = Math.max(...monthlySpend, 1)

  // Categorize: subscription vs prepaid vs other (based on description heuristics)
  const categories = useMemo(() => {
    let subscription = 0, prepaid = 0, hourly = 0
    for (const inv of yearInvoices) {
      const amt = inv.amount_paid > 0 ? inv.amount_paid : inv.amount_due
      const desc = (inv.description || '').toLowerCase()
      if (desc.includes('hourly') || desc.includes('consulting')) {
        hourly += amt
      } else if (desc.includes('prepaid') || desc.includes('license') || desc.includes('filing') || desc.includes('order')) {
        prepaid += amt
      } else {
        subscription += amt
      }
    }
    const total = subscription + prepaid + hourly || 1
    return {
      subscription: { amount: subscription, pct: Math.round((subscription / total) * 100) },
      prepaid: { amount: prepaid, pct: Math.round((prepaid / total) * 100) },
      hourly: { amount: hourly, pct: Math.round((hourly / total) * 100) },
    }
  }, [yearInvoices])

  const formatCurrency = (cents: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600">Aggregating invoice data...</span>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Annual Billing Summary</h2>
        <p className="text-gray-600">
          {currentYear} year-to-date billing from Stripe ({yearInvoices.length} invoices)
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Total YTD</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{formatCurrency(totalYtd)}</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Average Monthly</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{formatCurrency(avgMonthly)}</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Projected Annual</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{formatCurrency(projectedAnnual)}</div>
        </div>
      </div>

      {/* Bar Chart — Monthly spend */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Spend — {currentYear}</h3>
        <div className="flex items-end gap-2" style={{ height: '200px' }}>
          {monthlySpend.map((amount, idx) => {
            const heightPct = maxMonthly > 0 ? (amount / maxMonthly) * 100 : 0
            const isFuture = idx > currentMonth
            return (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full">
                <div className="w-full flex flex-col items-center justify-end" style={{ height: '170px' }}>
                  {amount > 0 && (
                    <span className="text-xs text-gray-500 mb-1">
                      {formatCurrency(amount)}
                    </span>
                  )}
                  <div
                    className="w-full rounded-t-sm transition-all"
                    style={{
                      height: `${Math.max(heightPct, amount > 0 ? 4 : 0)}%`,
                      backgroundColor: isFuture ? '#e5e7eb' : '#035F9E',
                      opacity: isFuture ? 0.3 : 1,
                      minWidth: '20px',
                      maxWidth: '60px',
                    }}
                  />
                </div>
                <span className="text-xs text-gray-500 mt-2">{MONTHS[idx]}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Tier Breakdown */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Spend Breakdown</h3>
        <div className="space-y-4">
          {[
            { label: 'Subscription', ...categories.subscription, color: '#035F9E' },
            { label: 'Prepaid / One-off', ...categories.prepaid, color: '#16A34A' },
            { label: 'Hourly / Consulting', ...categories.hourly, color: '#F59E0B' },
          ].map((cat) => (
            <div key={cat.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">{cat.label}</span>
                <span className="text-sm text-gray-600">
                  {formatCurrency(cat.amount)} ({cat.pct}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
