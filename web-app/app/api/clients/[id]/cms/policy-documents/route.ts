export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    return NextResponse.json(await serverApi.get(`/clients/${clientId}/cms/policy-documents`))
  } catch (e: any) {
    const status = e.status || 500
    const detail = e.body?.detail ?? e.body?.error ?? e.body ?? e.message
    return NextResponse.json({ error: e.message, detail, status }, { status })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json().catch(() => ({}))
    return NextResponse.json(
      await serverApi.post(`/clients/${clientId}/cms/policy-documents`, body),
      { status: 201 }
    )
  } catch (e: any) {
    const status = e.status || 500
    const detail = e.body?.detail ?? e.body?.error ?? e.body ?? e.message
    return NextResponse.json({ error: e.message, detail, status }, { status })
  }
}
