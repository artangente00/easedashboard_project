export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/registered-agents/[agentId] - Update a registered agent
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; agentId: string }> }
) {
  try {
    const { id, agentId } = await params
    const body = await request.json()

    // Store structured data in notes as JSON for now (until schema migration)
    const structuredData = {
      notes: body.notes || '',
      entity_type: body.entity_type,
      domestic_or_foreign: body.domestic_or_foreign,
      sos_entity_id: body.sos_entity_id,
      entity_status: body.entity_status,
      formation_date: body.formation_date,
      registration_date: body.registration_date,
      registration_effective_date: body.registration_effective_date,
      fiscal_year_end_month: body.fiscal_year_end_month,
      fiscal_year_end_day: body.fiscal_year_end_day,
      initial_report_filed_date: body.initial_report_filed_date,
      last_annual_report_filed_date: body.last_annual_report_filed_date,
      last_tax_report_filed_date: body.last_tax_report_filed_date,
      biennial_cycle_type: body.biennial_cycle_type,
      report_cycle_choice: body.report_cycle_choice,
      tax_year_type: body.tax_year_type,
    }

    // Build update data object
    const updateData: any = {
      notes: JSON.stringify(structuredData),
    }

    if (body.provider !== undefined) updateData.provider = body.provider

    // Update registered agent via FastAPI
    const agent = await serverApi.patch(`/clients/${id}/registered-agents/${agentId}`, updateData)

    // Transform to match frontend interface
    const transformedAgent = {
      id: agent.id,
      state: agent.state,
      provider: agent.provider,
      notes: structuredData.notes,
      entity_type: structuredData.entity_type,
      domestic_or_foreign: structuredData.domestic_or_foreign,
      sos_entity_id: structuredData.sos_entity_id,
      entity_status: structuredData.entity_status,
      formation_date: structuredData.formation_date,
      registration_date: structuredData.registration_date,
      registration_effective_date: structuredData.registration_effective_date,
      fiscal_year_end_month: structuredData.fiscal_year_end_month,
      fiscal_year_end_day: structuredData.fiscal_year_end_day,
      initial_report_filed_date: structuredData.initial_report_filed_date,
      last_annual_report_filed_date: structuredData.last_annual_report_filed_date,
      last_tax_report_filed_date: structuredData.last_tax_report_filed_date,
      biennial_cycle_type: structuredData.biennial_cycle_type,
      report_cycle_choice: structuredData.report_cycle_choice,
      tax_year_type: structuredData.tax_year_type,
    }

    return NextResponse.json(transformedAgent)
  } catch (error: any) {
    if (error?.status === 404) {
      return NextResponse.json(
        { error: 'Registered agent not found' },
        { status: 404 }
      )
    }
    console.error('Error updating registered agent:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update registered agent' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/registered-agents/[agentId] — soft-delete a row.
 * Returns 204 on success, 404 if not found (or belongs to another client).
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; agentId: string }> }
) {
  try {
    const { id, agentId } = await params
    await serverApi.delete(`/clients/${id}/registered-agents/${agentId}`)
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    if (error?.status === 404) {
      return NextResponse.json({ error: 'Registered agent not found' }, { status: 404 })
    }
    console.error('Error deleting registered agent:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete registered agent' },
      { status: 500 }
    )
  }
}
