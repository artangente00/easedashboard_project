import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
export const dynamic = 'force-dynamic'

/**
 * POST /api/revenue/backfill-tiers
 * One-time backfill: populate clients.tier from Stripe subscription data.
 */
export async function POST(req: NextRequest) {
  try {
    const data = await serverApi.post<any>('/revenue/backfill-tiers', {})
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Backfill error:', error)
    return NextResponse.json(
      { error: error.message || 'Backfill failed' },
      { status: error.status || 500 }
    )
  }
}
