import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    // Fetch real Stripe MRR from billing endpoint + client counts from legacy summary
    const [stripe, legacy] = await Promise.all([
      serverApi.get<any>('/billing/revenue/dashboard').catch((err: any) => {
        console.error('[revenue/summary] billing endpoint failed:', err?.message || err);
        return null;
      }),
      serverApi.get<any>('/revenue/summary').catch((err: any) => {
        console.error('[revenue/summary] legacy endpoint failed:', err?.message || err);
        return null;
      }),
    ])

    if (!stripe && !legacy) return NextResponse.json({})

    // Stripe has accurate MRR/ARR; legacy has accurate total/active client counts
    return NextResponse.json({
      total_clients: legacy?.total_clients ?? stripe?.active_subscriptions ?? 0,
      active_clients: legacy?.active_clients ?? stripe?.active_subscriptions ?? 0,
      mrr: stripe?.total_mrr ?? legacy?.mrr ?? 0,
      arr: stripe?.total_arr ?? legacy?.arr ?? 0,
      arr_goal: stripe?.arr_goal ?? legacy?.arr_goal ?? 1750000,
      arr_progress_pct: stripe?.arr_progress_pct ?? legacy?.arr_progress_pct ?? 0,
    })
  } catch {
    return NextResponse.json({})
  }
}
