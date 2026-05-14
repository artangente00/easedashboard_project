import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api-auth'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult

  try {
    const rules = await serverApi.get('/elite-ra/state-rules')
    return NextResponse.json(rules)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
