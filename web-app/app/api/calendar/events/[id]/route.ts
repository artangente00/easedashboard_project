export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/** PATCH /api/calendar/events/:id — update a calendar event */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const data = await serverApi.patch<any>(`/calendar/events/${params.id}`, body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error updating calendar event:', error)
    return NextResponse.json({ error: error.message || 'Failed to update' }, { status: 500 })
  }
}

/** DELETE /api/calendar/events/:id — soft-delete a calendar event */
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const data = await serverApi.delete<any>(`/calendar/events/${params.id}`)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error deleting calendar event:', error)
    return NextResponse.json({ error: error.message || 'Failed to delete' }, { status: 500 })
  }
}
