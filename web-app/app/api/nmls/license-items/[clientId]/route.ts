export const dynamic = 'force-dynamic'

import { NextRequest } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const { clientId } = await params
    const searchParams = request.nextUrl.searchParams
    const queryParams: Record<string, string> = {}
    searchParams.forEach((value, key) => {
      queryParams[key] = value
    })
    const data = await serverApi.get(`/nmls/license-items/${clientId}`, queryParams)
    return Response.json(data)
  } catch (err: any) {
    return Response.json(
      { error: err.message || 'Failed to fetch license items' },
      { status: err.status || 500 }
    )
  }
}
