export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireEaseTeam } from '@/lib/api-auth'

export async function GET(req: NextRequest) {
  const authResult = await requireEaseTeam(req)
  if (authResult instanceof NextResponse) return authResult

  try {
    const data = await serverApi.get('/admin/team-members')
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.status ?? 500 })
  }
}
