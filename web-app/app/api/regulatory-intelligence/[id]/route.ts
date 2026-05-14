export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import type { UpdateRegulatoryIntelligenceInput } from '@/lib/regulatory-intelligence/types'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/regulatory-intelligence/[id]
 * Get a single regulatory intelligence record
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  
    const { id } = await params
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isEaseUser = authResult.isEaseTeam

    // Fetch record from FastAPI
    const record = await serverApi.get(`/regulatory-intelligence/${id}`)

    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }

    // Check access: clients can only see client-safe records
    if (!isEaseUser && !record.is_client_safe) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }

    // Remove internal_notes for clients
    const { internal_notes, ...rest } = record
    const sanitizedRecord = isEaseUser ? record : rest

    return NextResponse.json(sanitizedRecord)
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }
    console.error('Error fetching regulatory intelligence record:', error)
    return NextResponse.json(
      { error: 'Failed to fetch record', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/regulatory-intelligence/[id]
 * Update a regulatory intelligence record (EASE only)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  
    const { id } = await params
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isEaseUser = authResult.isEaseTeam

    if (!isEaseUser) {
      return NextResponse.json(
        { error: 'Forbidden: Only EASE users can update records' },
        { status: 403 }
      )
    }

    const body: UpdateRegulatoryIntelligenceInput = await request.json()

    // Build update data
    const updateData: any = {
      updated_by: authResult.userId,
    }

    if (body.state !== undefined) updateData.state = body.state
    if (body.regulator_name !== undefined) updateData.regulator_name = body.regulator_name
    if (body.enforcement_type !== undefined) updateData.enforcement_type = body.enforcement_type
    if (body.violation_category !== undefined) updateData.violation_category = body.violation_category
    if (body.title !== undefined) updateData.title = body.title
    if (body.respondent_name !== undefined) updateData.respondent_name = body.respondent_name
    if (body.case_number !== undefined) updateData.case_number = body.case_number
    if (body.date_issued !== undefined) updateData.date_issued = body.date_issued
    if (body.source_url !== undefined) updateData.source_url = body.source_url
    if (body.statute_citation !== undefined) updateData.statute_citation = body.statute_citation
    if (body.statute_subsections !== undefined) updateData.statute_subsections = body.statute_subsections
    if (body.federal_citation !== undefined) updateData.federal_citation = body.federal_citation
    if (body.summary !== undefined) updateData.summary = body.summary
    if (body.allegations !== undefined) updateData.allegations = body.allegations
    if (body.specific_example !== undefined) updateData.specific_example = body.specific_example
    if (body.outcome_terms !== undefined) updateData.outcome_terms = body.outcome_terms
    if (body.penalty_amount !== undefined)
      updateData.penalty_amount = body.penalty_amount ? parseFloat(body.penalty_amount.toString()) : null
    if (body.license_action !== undefined) updateData.license_action = body.license_action
    if (body.is_client_safe !== undefined) updateData.is_client_safe = body.is_client_safe
    if (body.internal_notes !== undefined) updateData.internal_notes = body.internal_notes
    if (body.tags !== undefined) updateData.tags = body.tags

    // Update record via FastAPI
    const updated = await serverApi.patch(`/regulatory-intelligence/${id}`, updateData)

    return NextResponse.json(updated)
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }
    console.error('Error updating regulatory intelligence:', error)
    return NextResponse.json(
      { error: 'Failed to update record', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/regulatory-intelligence/[id]
 * Delete a regulatory intelligence record (EASE only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  
    const { id } = await params
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isEaseUser = authResult.isEaseTeam

    if (!isEaseUser) {
      return NextResponse.json(
        { error: 'Forbidden: Only EASE users can delete records' },
        { status: 403 }
      )
    }

    // Delete record via FastAPI (cascade will handle tags and documents)
    await serverApi.delete(`/regulatory-intelligence/${id}`)

    return NextResponse.json({ success: true, message: 'Record deleted successfully' })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }
    console.error('Error deleting regulatory intelligence:', error)
    return NextResponse.json(
      { error: 'Failed to delete record', details: error.message },
      { status: 500 }
    )
  }
}
