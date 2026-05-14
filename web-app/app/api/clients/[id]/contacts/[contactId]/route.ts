export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/contacts/[contactId] - Update a contact
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  try {
    const { id, contactId } = await params
    const body = await request.json()

    const contact = await serverApi.patch(`/clients/${id}/contacts/${contactId}`, body)

    return NextResponse.json(contact)
  } catch (error: any) {
    console.error('Error updating contact:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update contact' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/contacts/[contactId] - Delete a contact
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  try {
    const { id, contactId } = await params

    await serverApi.delete(`/clients/${id}/contacts/${contactId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting contact:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete contact' },
      { status: error.status || 500 }
    )
  }
}
