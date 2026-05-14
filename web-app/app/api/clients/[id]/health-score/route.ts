export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/health-score/${id}`)
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to load health score' }, { status: 500 })
  }
}
