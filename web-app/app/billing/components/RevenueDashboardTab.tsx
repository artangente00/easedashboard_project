'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { api } from '@/lib/api-client'

interface RevenueData {
  mrr: number
  arr: number
  overdue_amount: number
  overdue_count: number
  active_subscriptions: number
  tier_breakdown: { tier: string; count: number; mrr: number }[]
  status_breakdown: { status: string; count: number }[]
}

const TIER_LABELS: Record<string, string> = {
  launch: 'Launch',
  grow: 'Grow',
  scale: 'Scale',
  thrive: 'Thrive',
  enterprise: 'Enterprise',
  enterprise_plus: 'Enterprise Plus',
}

const STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  current:   { bg: 'bg-green-500', text: 'text-green-700', label: 'Active' },
  past_due:  { bg: 'bg-amber-500', text: 'text-amber-700', label: 'Past Due' },
  cancelled: { bg: 'bg-red-500', text: 'text-red-700', label: 'Cancelled' },
  other:     { bg: 'bg-gray-400', text: 'text-gray-600', label: 'Other' },
}

export default function RevenueDashboardTab() {
  const [data, setData] = useState<RevenueData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchRevenue()
  }, [])

  const fetchRevenue = async () => {
    try {
      setLoading(true)
      const result = await api.get<RevenueData>('/billing/revenue/dashboard')
      setData(result)
    } catch (err: any) {
      setError(err.message || 'Failed to load revenue data')
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (cents: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(cents / 100)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-sm text-red-700">{error}</p>
      </div>
    )
  }

  if (!data) return null

  const totalClients = data.status_breakdown.reduce((sum, s) => sum + s.count, 0)

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Monthly Recurring Revenue</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{formatCurrency(data.mrr)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>per month</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Annual Run Rate</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{formatCurrency(data.arr)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>projected annually</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Overdue</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{formatCurrency(data.overdue_amount)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{data.overdue_count} client{data.overdue_count !== 1 ? 's' : ''} past due</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Active Subscriptions</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>{data.active_subscriptions}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>of {totalClients} total clients</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tier Breakdown */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Tier</h3>
          {data.tier_breakdown.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">No active subscriptions</p>
          ) : (
            <div className="space-y-3">
              {data.tier_breakdown.map((tier) => {
                const pct = data.mrr > 0 ? (tier.mrr / data.mrr) * 100 : 0
                return (
                  <div key={tier.tier}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">
                          {TIER_LABELS[tier.tier] || tier.tier}
                        </span>
                        <span className="text-xs text-gray-500">
                          {tier.count} client{tier.count !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-gray-900">
                        {formatCurrency(tier.mrr)}/mo
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${Math.max(pct, 2)}%`,
                          backgroundColor: '#035F9E',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Payment Status */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Status</h3>
          {data.status_breakdown.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">No billing data</p>
          ) : (
            <>
              {/* Visual bar */}
              <div className="flex rounded-full overflow-hidden h-4 mb-6">
                {data.status_breakdown.map((status) => {
                  const pct = totalClients > 0 ? (status.count / totalClients) * 100 : 0
                  const color = STATUS_COLORS[status.status] ?? STATUS_COLORS['other'] ?? { bg: '', label: '', text: '' }
                  return (
                    <div
                      key={status.status}
                      className={`${color.bg} transition-all`}
                      style={{ width: `${Math.max(pct, 3)}%` }}
                      title={`${color.label}: ${status.count}`}
                    />
                  )
                })}
              </div>

              {/* Legend */}
              <div className="space-y-3">
                {data.status_breakdown.map((status) => {
                  const color = STATUS_COLORS[status.status] ?? STATUS_COLORS['other'] ?? { bg: '', label: '', text: '' }
                  const pct = totalClients > 0 ? ((status.count / totalClients) * 100).toFixed(0) : '0'
                  return (
                    <div key={status.status} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${color.bg}`} />
                        <span className="text-sm text-gray-700">{color.label}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-900">{status.count}</span>
                        <span className="text-xs text-gray-500 w-10 text-right">{pct}%</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
