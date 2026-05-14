export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(_req: NextRequest) {
  try {
    const data = await serverApi.get<{ scores: any[]; total: number }>('/health-score/')
    const scoreMap: Record<string, any> = {}
    if (data?.scores) {
      for (const s of data.scores) {
        if (s.client_id) {
          scoreMap[s.client_id] = s
        }
      }
    }
    return NextResponse.json(scoreMap)
  } catch {
    return NextResponse.json({})
  }
}
