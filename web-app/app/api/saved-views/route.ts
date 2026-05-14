export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(req: NextRequest) {
  try {
    const qs = new URL(req.url).searchParams.toString()
    const data = await serverApi.get(`/saved-views${qs ? `?${qs}` : ''}`)
    return NextResponse.json(data)
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const data = await serverApi.post('/saved-views', body)
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}
