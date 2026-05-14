export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const data = await serverApi.get(`/training/${params.id}/config`)
  return NextResponse.json(data)
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json()
  const data = await serverApi.put(`/training/${params.id}/config`, body)
  return NextResponse.json(data)
}
