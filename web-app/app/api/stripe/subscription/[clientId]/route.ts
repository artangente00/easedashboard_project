export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/stripe/subscription/[clientId]
 * Gets subscription information for a client.
 * Proxies to FastAPI: GET /billing/subscriptions/{client_id}
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const { clientId } = await params

    const subscriptions = await serverApi.get<any[]>(
      `/billing/subscriptions/${clientId}`
    )

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({
        hasSubscription: false,
        message: 'No active subscription found.',
      })
    }

    return NextResponse.json({
      hasSubscription: true,
      subscriptions,
    })
  } catch (error: any) {
    console.error('Error fetching subscription:', error)
    if (error.status === 404) {
      return NextResponse.json({
        hasSubscription: false,
        message: 'Client not found or no Stripe customer.',
      })
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch subscription' },
      { status: error.status || 500 }
    )
  }
}
