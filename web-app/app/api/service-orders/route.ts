export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = await serverApi.post('/service-orders', body)
    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating service order:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to create service order' },
      { status: error?.status || 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}
    for (const [key, val] of searchParams.entries()) {
      params[key] = val
    }
    const data = await serverApi.get('/service-orders', params)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error listing service orders:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to list service orders' },
      { status: error?.status || 500 }
    )
  }
}
