export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(req: NextRequest) {
  const qs = new URL(req.url).searchParams
  const clientId = qs.get('client_id')
  if (!clientId) return NextResponse.json([])
  try {
    const data = await serverApi.get(`/tasks?client_id=${clientId}&is_client_visible=true`)
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}
