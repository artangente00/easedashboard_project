export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET() {
  try {
    const data = await serverApi.get<any>('/compliance-alerts/stats')
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({
      total_alerts: 0,
      sent_successfully: 0,
      avg_open_rate: 0,
      failed_count: 0,
    })
  }
}
