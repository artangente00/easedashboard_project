export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _req: NextRequest,
  { params }: { params: { clientId: string } }
) {
  try {
    const { clientId } = await params
    const data = await serverApi.get(`/health-score/${clientId}`)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ score: 0, grade: 'F', dimensions: {} })
  }
}
