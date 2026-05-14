export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await serverApi.get<any>(`/compliance-alerts/${id}`)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Alert not found' }, { status: 404 })
  }
}
