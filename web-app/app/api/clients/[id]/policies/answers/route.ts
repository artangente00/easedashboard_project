export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/policies/answers — load existing answers so the UI
 * can hydrate the form. Previously only POST was defined, causing a 405 on
 * the initial load.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/policies/answers`)
    const answers = data?.items ?? data?.answers ?? (Array.isArray(data) ? data : [])
    return NextResponse.json({ answers })
  } catch (e: any) {
    // Backend currently only exposes POST for answers — treat 404/405 as
    // "no answers yet" so the UI renders an empty form instead of erroring.
    if (e?.status === 404 || e?.status === 405) {
      return NextResponse.json({ answers: [] })
    }
    return jsonError(e, 'Failed to load policy answers')
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const body = await req.json()
    const data = await serverApi.post<any>(`/clients/${id}/policies/answers`, body)
    return NextResponse.json(data)
  } catch (e: any) {
    return jsonError(e, 'Failed to save answers')
  }
}
