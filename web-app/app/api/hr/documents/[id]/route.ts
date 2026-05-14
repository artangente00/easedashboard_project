export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/hr/documents/[id] - Get document by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  try {
    const { id } = await params

    const document = await serverApi.get(`/hr-documents/${id}`)

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    return NextResponse.json(document)
  } catch (error: any) {
    console.error('Error fetching document:', error)
    return NextResponse.json(
      { error: 'Failed to fetch document', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/hr/documents/[id] - Update document
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const { id } = await params
    const body = await request.json()

    const updateData: any = {}
    if (body.title !== undefined) updateData.title = body.title
    if (body.description !== undefined) updateData.description = body.description || null
    if (body.requires_signature !== undefined) updateData.requires_signature = body.requires_signature
    if (body.agreement_start_date !== undefined) updateData.agreement_start_date = body.agreement_start_date || null
    if (body.agreement_end_date !== undefined) updateData.agreement_end_date = body.agreement_end_date || null
    if (body.agreement_status !== undefined) updateData.agreement_status = body.agreement_status
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    const document = await serverApi.put(`/hr-documents/${id}`, updateData)

    return NextResponse.json(document)
  } catch (error: any) {
    console.error('Error updating document:', error)
    return NextResponse.json(
      { error: 'Failed to update document', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/hr/documents/[id] - Delete document (soft delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const { id } = await params

    const document = await serverApi.patch(`/hr-documents/${id}`, {
      is_active: false,
    })

    return NextResponse.json({ message: 'Document deleted successfully', document })
  } catch (error: any) {
    console.error('Error deleting document:', error)
    return NextResponse.json(
      { error: 'Failed to delete document', details: error.message },
      { status: 500 }
    )
  }
}
