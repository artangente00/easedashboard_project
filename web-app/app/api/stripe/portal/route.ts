export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/stripe/portal
 * Creates a Stripe Customer Portal session for a client.
 * Proxies to FastAPI: GET /billing/portal/{client_id}
 *
 * Body: { clientId: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { clientId } = body

    if (!clientId) {
      return NextResponse.json(
        { error: 'clientId is required' },
        { status: 400 }
      )
    }

    const result = await serverApi.get<{ url: string }>(
      `/billing/portal/${clientId}`
    )

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error creating portal session:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create portal session' },
      { status: error.status || 500 }
    )
  }
}
