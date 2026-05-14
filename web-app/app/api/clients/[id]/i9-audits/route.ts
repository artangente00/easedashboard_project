export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/i9-audits — list audits for client. Backend list
 * endpoint lives in backend/app/api/v1/endpoints/client_tier4.py.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await serverApi.get<any>(`/clients/${id}/i9-audits`)
    return NextResponse.json(data?.items ?? (Array.isArray(data) ? data : []))
  } catch (e: any) { return jsonError(e, 'Failed to fetch I-9 audits') }
}

export async function POST() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Create I-9 audit is pending backend.' },
    { status: 501 }
  )
}
