export const dynamic = 'force-dynamic'
import { serverApi } from '@/lib/api-client'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const data = await serverApi.get('/training/activity')
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
