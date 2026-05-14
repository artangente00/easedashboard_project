export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/credentials/[credentialId] - Update a credential
 * Password is encrypted by the FastAPI backend before storing if provided
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; credentialId: string }> }
) {
  try {
    const { id, credentialId } = await params
    const body = await request.json()

    const credential = await serverApi.patch(`/clients/${id}/credentials/${credentialId}`, body)

    return NextResponse.json(credential)
  } catch (error: any) {
    console.error('Error updating credential:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update credential' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/credentials/[credentialId] - Delete a credential
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; credentialId: string }> }
) {
  try {
    const { id, credentialId } = await params

    await serverApi.delete(`/clients/${id}/credentials/${credentialId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting credential:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete credential' },
      { status: error.status || 500 }
    )
  }
}
