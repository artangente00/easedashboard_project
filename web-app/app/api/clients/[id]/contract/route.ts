import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

// GET /api/clients/[id]/contract — returns contract fields + services array
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/contract-detail`)
    return NextResponse.json(data || {})
  } catch (err: any) {
    // Fall back to existing simple contract endpoint if new one not deployed yet
    try {
      const data = await serverApi.get<any>(`/clients/${id}/contract`)
      return NextResponse.json(data || {})
    } catch {
      return NextResponse.json({}, { status: 200 })
    }
  }
}

// PUT /api/clients/[id]/contract — upsert contract fields
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json()
  try {
    const data = await serverApi.put<any>(`/clients/${id}/contract-detail`, body)
    return NextResponse.json(data || { ok: true })
  } catch (err: any) {
    console.error('PUT /api/clients/[id]/contract error:', err)
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 })
  }
}
