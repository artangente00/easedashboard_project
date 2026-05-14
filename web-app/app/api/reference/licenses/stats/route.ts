export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const forwarded = ['state', 'first_wave']
    for (const key of forwarded) {
      const val = searchParams.get(key)
      if (val !== null) params[key] = val
    }

    const result = await serverApi.get('/reference/licenses/stats', params)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching license stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch license stats', details: error.message },
      { status: 500 }
    )
  }
}
