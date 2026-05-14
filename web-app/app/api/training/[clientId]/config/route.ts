export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function GET(req: NextRequest, { params }: { params: { clientId: string } }) {
  const auth = await requireAuth(req)
  if (auth instanceof NextResponse) return auth
  try {
    const data = await serverApi.get<any>(`/training/${params.clientId}/config`)
    return NextResponse.json(data || {})
  } catch { return NextResponse.json({}) }
}

export async function PUT(req: NextRequest, { params }: { params: { clientId: string } }) {
  const auth = await requireAuth(req)
  if (auth instanceof NextResponse) return auth
  const body = await req.json()
  try {
    const data = await serverApi.put<any>(`/training/${params.clientId}/config`, body)
    return NextResponse.json(data || { ok: true })
  } catch { return NextResponse.json({ ok: false }, { status: 500 }) }
}
