import { NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

/**
 * GET /api/clients/[id]/tier-mismatch — detect SOS-vs-reality drift.
 * Thin proxy to the FastAPI tier-mismatch endpoint (Ship H7). The Contract
 * sub-tab fetches this on mount to render an inline warning when the tier
 * doesn't match contracted/performing services.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/tier-mismatch`)
    return NextResponse.json(data)
  } catch (err: any) {
    console.error('GET /api/clients/[id]/tier-mismatch error:', err)
    return NextResponse.json(
      { has_mismatch: false, reasons: [], severity: 'ok' },
      { status: 200 },
    )
  }
}
