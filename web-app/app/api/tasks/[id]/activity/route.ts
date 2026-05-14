export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const data = await serverApi.get(`/tasks/${id}/activity`)
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ items: [], total: 0, error: e.message }, { status: 200 })
  }
}
