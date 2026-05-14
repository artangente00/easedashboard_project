export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  try {
    const { id: clientId, docId } = await params
    const body = await request.json().catch(() => ({}))
    return NextResponse.json(
      await serverApi.patch(`/clients/${clientId}/cms/policy-documents/${docId}`, body)
    )
  } catch (e: any) {
    const status = e.status || 500
    const detail = e.body?.detail ?? e.body?.error ?? e.body ?? e.message
    return NextResponse.json({ error: e.message, detail, status }, { status })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  try {
    const { id: clientId, docId } = await params
    await serverApi.delete(`/clients/${clientId}/cms/policy-documents/${docId}`)
    return new NextResponse(null, { status: 204 })
  } catch (e: any) {
    const status = e.status || 500
    const detail = e.body?.detail ?? e.body?.error ?? e.body ?? e.message
    return NextResponse.json({ error: e.message, detail, status }, { status })
  }
}
