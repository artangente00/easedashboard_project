export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/people/[personId] - Update a person
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  try {
    const { id, personId } = await params
    const body = await request.json()

    const person = await serverApi.patch(`/clients/${id}/people/${personId}`, body)

    return NextResponse.json(person)
  } catch (error: any) {
    console.error('Error updating person:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update person' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/people/[personId] - Delete a person
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  try {
    const { id, personId } = await params

    await serverApi.delete(`/clients/${id}/people/${personId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting person:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete person' },
      { status: error.status || 500 }
    )
  }
}
