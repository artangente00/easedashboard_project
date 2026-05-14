export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const { clientId } = await params
    const data = await serverApi.get(`/nmls/imports/${clientId}`)
    return Response.json(data)
  } catch (err: any) {
    return Response.json(
      { error: err.message || 'Failed to fetch import history' },
      { status: err.status || 500 }
    )
  }
}
