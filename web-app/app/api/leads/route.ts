export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const qs = new URL(request.url).searchParams.toString()
  const data = await serverApi.get(`/leads${qs ? `?${qs}` : ''}`)
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const data = await serverApi.post('/leads', await request.json())
  return NextResponse.json(data, { status: 201 })
}
