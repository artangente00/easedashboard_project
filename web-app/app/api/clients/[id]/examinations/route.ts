export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/examinations
 * Get all examinations for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    const examinations = await serverApi.get(`/clients/${clientId}/examinations`)

    return NextResponse.json(examinations)
  } catch (error: any) {
    console.error('Error fetching examinations:', error)
    return NextResponse.json(
      { error: 'Failed to fetch examinations', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/examinations
 * Create a new examination
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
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
      notes
    } = body

    const examination = await serverApi.post(`/clients/${clientId}/examinations`, {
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
    })

    return NextResponse.json(examination, { status: 201 })
  } catch (error: any) {
    return jsonError(error, 'Failed to create examination')
  }
}
