export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const data = await serverApi.post('/tasks/bulk', body)
    return NextResponse.json(data)
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}
