export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/billing/subscriptions/[clientId]
// Proxies to FastAPI /api/v1/billing/subscriptions/{client_id} which returns
// the active Stripe subscriptions for this client. ContractTab uses the
// returned monthly amounts to compute the "Grand MRR (Stripe)" headline (F-019).
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await params

  try {
    const subs = await serverApi.get(`/billing/subscriptions/${clientId}`)
    return NextResponse.json(subs ?? [])
  } catch (err: any) {
    console.error('Error in GET /api/billing/subscriptions/[clientId]:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to fetch subscriptions', backend_status: err?.status, backend_body: err?.body ?? null },
      { status: err?.status || 500 }
    )
  }
}
