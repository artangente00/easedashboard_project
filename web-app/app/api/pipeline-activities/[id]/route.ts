export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/pipeline-activities/[id] - Get a single pipeline activity
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const activity = await serverApi.get(`/pipeline-activities/${params.id}`)

    if (!activity) {
      return NextResponse.json(
        { error: 'Pipeline activity not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(activity)
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Pipeline activity not found' },
        { status: 404 }
      )
    }
    console.error('Error fetching pipeline activity:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch pipeline activity' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/pipeline-activities/[id] - Update a pipeline activity
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const {
      loanNumber,
      closedLoan,
      nonClosed,
      updatedFees,
      completedBy,
      completedAt,
      notes,
    } = body

    // Validate at least one core service is selected
    if (closedLoan !== undefined && nonClosed !== undefined && updatedFees !== undefined) {
      if (!closedLoan && !nonClosed && !updatedFees) {
        return NextResponse.json(
          { error: 'At least one core service must be selected' },
          { status: 400 }
        )
      }
    }

    // Enforce mutual exclusivity
    if (closedLoan && nonClosed) {
      return NextResponse.json(
        { error: 'Closed Loan and Non-Closed / Withdrawn cannot both be selected' },
        { status: 400 }
      )
    }

    // Build update data
    const updateData: any = {}
    if (loanNumber !== undefined) updateData.loanNumber = loanNumber
    if (closedLoan !== undefined) updateData.closedLoan = closedLoan
    if (nonClosed !== undefined) updateData.nonClosed = nonClosed
    if (updatedFees !== undefined) updateData.updatedFees = updatedFees
    if (completedBy !== undefined) updateData.completedBy = completedBy
    if (completedAt !== undefined) updateData.completedAt = completedAt
    if (notes !== undefined) updateData.notes = notes || null

    const activity = await serverApi.patch(`/pipeline-activities/${params.id}`, updateData)

    return NextResponse.json(activity)
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Pipeline activity not found' },
        { status: 404 }
      )
    }
    console.error('Error updating pipeline activity:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update pipeline activity' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/pipeline-activities/[id] - Delete a pipeline activity
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await serverApi.delete(`/pipeline-activities/${params.id}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Pipeline activity not found' },
        { status: 404 }
      )
    }
    console.error('Error deleting pipeline activity:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete pipeline activity' },
      { status: 500 }
    )
  }
}
