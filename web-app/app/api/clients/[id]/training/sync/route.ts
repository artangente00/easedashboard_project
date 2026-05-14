export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const data = await serverApi.post(`/training/${params.id}/sync`, {})
  return NextResponse.json(data)
}
