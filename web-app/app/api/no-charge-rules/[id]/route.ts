export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const data = await serverApi.put(`/no-charge-rules/${id}`, body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error updating no-charge rule:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to update no-charge rule' },
      { status: error?.status || 500 }
    )
  }
}
