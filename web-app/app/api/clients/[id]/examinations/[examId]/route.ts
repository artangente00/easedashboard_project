export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/examinations/[examId]
 * Get a single examination by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; examId: string }> }
) {
  try {
    const { id: clientId, examId } = await params

    const examination = await serverApi.get(`/clients/${clientId}/examinations/${examId}`)

    if (!examination) {
      return NextResponse.json(
        { error: 'Examination not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(examination)
  } catch (error: any) {
    console.error('Error fetching examination:', error)
    return NextResponse.json(
      { error: 'Failed to fetch examination', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/examinations/[examId]
 * Update an examination
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; examId: string }> }
) {
  try {
    const { id: clientId, examId } = await params
    const body = await request.json()

    const {
      name,
      states,
      regulator,
      examType,
      status,
      risk,
      startDate,
      targetEndDate,
      nextDeadline,
      nextDeadlineDescription,
      easeOwnerId,
      easeOwnerName,
      clientContactName,
      clientContactEmail,
      clientContactPhone,
      notes,
      findingsCount,
      documentRequestsCount,
      documentUploadsCount
    } = body

    // TODO: Replace with appropriate FastAPI endpoint - using PUT for full update
    const examination = await serverApi.patch(`/clients/${clientId}/examinations/${examId}`, {
      name,
      states: states || [],
      regulator,
      exam_type: examType,
      status,
      risk,
      start_date: startDate || null,
      target_end_date: targetEndDate || null,
      next_deadline: nextDeadline || null,
      next_deadline_description: nextDeadlineDescription,
      ease_owner_id: easeOwnerId || null,
      ease_owner_name: easeOwnerName || null,
      client_contact_name: clientContactName || null,
      client_contact_email: clientContactEmail || null,
      client_contact_phone: clientContactPhone || null,
      notes: notes || null,
      findings_count: findingsCount,
      document_requests_count: documentRequestsCount,
      document_uploads_count: documentUploadsCount,
    })

    return NextResponse.json(examination)
  } catch (error: any) {
    console.error('Error updating examination:', error)
    return NextResponse.json(
      { error: 'Failed to update examination', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/examinations/[examId]
 * Delete an examination
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; examId: string }> }
) {
  try {
    const { id: clientId, examId } = await params

    await serverApi.delete(`/clients/${clientId}/examinations/${examId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting examination:', error)
    return NextResponse.json(
      { error: 'Failed to delete examination', details: error.message },
      { status: 500 }
    )
  }
}
