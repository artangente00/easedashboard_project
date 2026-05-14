export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  try {
    const params: Record<string, string> = {}
    for (const [key, value] of searchParams.entries()) {
      params[key] = value
    }
    const data = await serverApi.get<any>('/compliance-alerts', params)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = await serverApi.post<any>('/compliance-alerts', body)
    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    const status = error?.status || 500
    return NextResponse.json(
      { error: error?.message || 'Failed to create alert' },
      { status }
    )
  }
}
