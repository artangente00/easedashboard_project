export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const data = await serverApi.get(`/training/${params.id}/summary`)
  return NextResponse.json(data)
}
