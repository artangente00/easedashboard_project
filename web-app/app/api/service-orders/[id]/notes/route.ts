export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const queryParams: Record<string, string> = {}
    for (const [key, val] of searchParams.entries()) {
      queryParams[key] = val
    }
    const data = await serverApi.get(`/service-orders/${params.id}/notes`, queryParams)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching notes:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch notes' },
      { status: error?.status || 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const data = await serverApi.post(`/service-orders/${params.id}/notes`, body)
    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating note:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to create note' },
      { status: error?.status || 500 }
    )
  }
}
