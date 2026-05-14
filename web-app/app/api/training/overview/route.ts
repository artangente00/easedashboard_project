export const dynamic = 'force-dynamic'
import { serverApi } from '@/lib/api-client'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const qs = request.nextUrl.searchParams.toString()
    const data = await serverApi.get(`/training/overview${qs ? `?${qs}` : ''}`)
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
