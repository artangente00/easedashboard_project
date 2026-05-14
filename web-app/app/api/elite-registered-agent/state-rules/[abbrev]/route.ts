import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api-auth'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ abbrev: string }> }
) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult

  const { abbrev } = await params
  try {
    const rule = await serverApi.get(`/elite-ra/state-rules/${abbrev.toUpperCase()}`)
    if (!rule) {
      return NextResponse.json({ error: 'State not found' }, { status: 404 })
    }
    return NextResponse.json(rule)
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json({ error: 'State not found' }, { status: 404 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
