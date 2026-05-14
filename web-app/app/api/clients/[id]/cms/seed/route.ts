export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    return NextResponse.json(await serverApi.post(`/clients/${clientId}/cms/seed`, {}))
  } catch (e: any) {
    const status = e.status || 500
    const detail = e.body?.detail ?? e.body?.error ?? e.body ?? e.message
    return NextResponse.json({ error: e.message, detail, status }, { status })
  }
}
