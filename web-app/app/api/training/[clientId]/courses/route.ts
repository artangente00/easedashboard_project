export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function GET(req: NextRequest, { params }: { params: { clientId: string } }) {
  const auth = await requireAuth(req)
  if (auth instanceof NextResponse) return auth
  try {
    const data = await serverApi.get<any>('/training/' + params.clientId + '/courses')
    return NextResponse.json(Array.isArray(data) ? data : (data || {}))
  } catch {
    return NextResponse.json([], { status: 200 })
  }
}
