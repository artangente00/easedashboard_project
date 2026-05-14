export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; branchId: string }> }) {
  try {
    const { id, branchId } = await params
    const body = await req.json()
    const data = await serverApi.patch(`/clients/${id}/profile-branches/${branchId}`, body)
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; branchId: string }> }) {
  try {
    const { id, branchId } = await params
    await serverApi.delete(`/clients/${id}/profile-branches/${branchId}`)
    return new NextResponse(null, { status: 204 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}
