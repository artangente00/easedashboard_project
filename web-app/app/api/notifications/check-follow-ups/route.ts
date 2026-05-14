export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST() {
  const data = await serverApi.post('/notifications/check-follow-ups', {})
  return NextResponse.json(data)
}
