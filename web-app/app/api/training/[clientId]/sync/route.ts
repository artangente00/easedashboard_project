export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function POST(req: NextRequest, { params }: { params: { clientId: string } }) {
  const auth = await requireAuth(req)
  if (auth instanceof NextResponse) return auth
  try {
    const data = await serverApi.post<any>(`/training/${params.clientId}/sync`, {})
    return NextResponse.json(data || { ok: true })
  } catch { return NextResponse.json({ ok: true }) }
}
