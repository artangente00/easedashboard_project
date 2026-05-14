import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

// GET /api/clients/[id]/services — list all service-level rows for this client
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/service-levels`)
    return NextResponse.json(data || [])
  } catch (err: any) {
    console.error('GET /api/clients/[id]/services error:', err)
    return NextResponse.json([], { status: 200 })
  }
}
