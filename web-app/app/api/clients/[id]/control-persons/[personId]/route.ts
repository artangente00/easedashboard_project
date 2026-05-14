import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  const { id, personId } = await params
  try {
    const body = await req.json()
    const data = await serverApi.patch(`/clients/${id}/control-persons/${personId}`, body)
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.status ?? 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  const { id, personId } = await params
  try {
    await serverApi.delete(`/clients/${id}/control-persons/${personId}`)
    return new NextResponse(null, { status: 204 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.status ?? 500 })
  }
}
