export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(req: NextRequest) {
  try {
    const qs = new URL(req.url).searchParams.toString()
    const data = await serverApi.get(`/project-templates${qs ? `?${qs}` : ''}`)
    return NextResponse.json(data)
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}
