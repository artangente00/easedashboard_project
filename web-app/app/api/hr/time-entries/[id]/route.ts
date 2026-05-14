export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

const path = (id: string) => `/time-entries/${id}`

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const qs = new URL(request.url).searchParams.toString()
    return NextResponse.json(await serverApi.get(path(id) + (qs ? `?${qs}` : '')))
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch time entry', details: error.message }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    return NextResponse.json(await serverApi.patch(path(id), await request.json().catch(() => ({}))))
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update time entry', details: error.message }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    return NextResponse.json(await serverApi.put(path(id), await request.json().catch(() => ({}))))
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update time entry', details: error.message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    return NextResponse.json(await serverApi.delete(path(id)))
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete time entry', details: error.message }, { status: 500 })
  }
}
