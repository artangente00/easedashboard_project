import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

// PATCH /api/clients/[id]/services/[serviceId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; serviceId: string }> }
) {
  const { id, serviceId } = await params
  const body = await req.json()
  try {
    const data = await serverApi.patch<any>(`/clients/${id}/service-levels/${serviceId}`, body)
    return NextResponse.json(data || { ok: true })
  } catch (err: any) {
    console.error('PATCH /api/clients/[id]/services/[serviceId] error:', err)
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 })
  }
}
