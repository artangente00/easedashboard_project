import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const debug = req.nextUrl.searchParams.get('debug') === '1'

    // Upstream errors are captured here so debug=1 can surface the real cause
    let legacyError: string | null = null
    let stripeError: string | null = null

    // Fetch full client metadata + real Stripe MRR in parallel
    const [legacyData, stripeData] = await Promise.all([
      serverApi.get<any>('/revenue/clients').catch((err: any) => {
        const detail = err?.body?.detail || err?.message || String(err)
        legacyError = `${err?.status ?? ''} ${detail}`.trim()
        console.error('[api/revenue/clients] legacy endpoint failed:', legacyError)
        return null
      }),
      serverApi.get<any>('/billing/revenue/dashboard').catch((err: any) => {
        const detail = err?.body?.detail || err?.message || String(err)
        stripeError = `${err?.status ?? ''} ${detail}`.trim()
        console.error('[api/revenue/clients] billing dashboard failed:', stripeError)
        return null
      }),
    ])

    if (!stripeData?.clients?.length) {
      console.warn('[api/revenue/clients] no Stripe client data — MRR will fall back to legacy (may be $0)')
    }

    const items: any[] = Array.isArray(legacyData)
      ? legacyData
      : (legacyData?.items ?? [])

    // Build client_id → Stripe MRR lookup
    const stripeMrr: Record<string, number> = {}
    const stripeArr: Record<string, number> = {}
    let stripeMatched = 0
    let stripeUnmatched = 0
    if (stripeData?.clients) {
      for (const sc of stripeData.clients) {
        if (sc.client_id) {
          stripeMrr[sc.client_id] = sc.mrr ?? 0
          stripeArr[sc.client_id] = sc.arr ?? 0
          stripeMatched += 1
        } else {
          stripeUnmatched += 1
        }
      }
    }

    // Overlay real Stripe revenue onto legacy client rows
    const merged = items.map((row: any) => ({
      ...row,
      total_monthly_revenue: stripeMrr[row.id] ?? row.total_monthly_revenue ?? 0,
      annual_value: stripeArr[row.id] ?? row.annual_value ?? 0,
    }))

    if (debug) {
      return NextResponse.json({
        upstream: {
          legacy_is_array: Array.isArray(legacyData),
          legacy_len: items.length,
          legacy_sample_keys: items[0] ? Object.keys(items[0]) : null,
          legacy_nonzero_mrr: items.filter((r: any) => (r.total_monthly_revenue || 0) > 0).length,
          legacy_error: legacyError,
          stripe_present: !!stripeData,
          stripe_total_mrr: stripeData?.total_mrr,
          stripe_total_arr: stripeData?.total_arr,
          stripe_active_subscriptions: stripeData?.active_subscriptions,
          stripe_clients_count: stripeData?.clients?.length ?? null,
          stripe_matched: stripeMatched,
          stripe_unmatched: stripeUnmatched,
          stripe_first_client: stripeData?.clients?.[0] ?? null,
          stripe_error: stripeError,
        },
        merged_nonzero_mrr: merged.filter((r: any) => (r.total_monthly_revenue || 0) > 0).length,
        merged_sum_mrr: merged.reduce((s: number, r: any) => s + (r.total_monthly_revenue || 0), 0),
      })
    }

    return NextResponse.json(merged)
  } catch (err: any) {
    console.error('[api/revenue/clients] unexpected error:', err?.message || err)
    return NextResponse.json([])
  }
}
