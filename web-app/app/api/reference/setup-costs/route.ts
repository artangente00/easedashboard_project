export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const forwarded = ['state', 'skip', 'limit']
    for (const key of forwarded) {
      const val = searchParams.get(key)
      if (val !== null) params[key] = val
    }

    const result = await serverApi.get('/reference/setup-costs', params)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching setup costs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch setup costs', details: error.message },
      { status: 500 }
    )
  }
}
