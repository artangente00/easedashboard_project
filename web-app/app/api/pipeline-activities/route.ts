export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/pipeline-activities - List pipeline activities with optional filtering
 * Query params:
 *   - loanNumber: filter by loan number
 *   - coreService: filter by core service (closedLoan, nonClosed, updatedFees)
 *   - completedBy: filter by user
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const loanNumber = searchParams.get('loanNumber') || undefined
    const coreService = searchParams.get('coreService') || undefined
    const completedBy = searchParams.get('completedBy') || undefined

    // Build query params for FastAPI
    const params: Record<string, string> = {}
    if (loanNumber) params.loanNumber = loanNumber
    if (coreService && coreService !== 'All') params.coreService = coreService
    if (completedBy && completedBy !== 'All') params.completedBy = completedBy

    const activities = await serverApi.get('/pipeline-activities', params)

    return NextResponse.json(activities)
  } catch (error: any) {
    console.error('Error fetching pipeline activities:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch pipeline activities' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/pipeline-activities - Create a new pipeline activity
 */
export async function POST(request: NextRequest) {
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

    // Validate required fields
    if (!loanNumber) {
      return NextResponse.json(
        { error: 'Loan number is required' },
        { status: 400 }
      )
    }

    if (!completedBy) {
      return NextResponse.json(
        { error: 'Completed by is required' },
        { status: 400 }
      )
    }

    // Validate at least one core service is selected
    if (!closedLoan && !nonClosed && !updatedFees) {
      return NextResponse.json(
        { error: 'At least one core service must be selected' },
        { status: 400 }
      )
    }

    // Enforce mutual exclusivity: closedLoan and nonClosed cannot both be true
    if (closedLoan && nonClosed) {
      return NextResponse.json(
        { error: 'Closed Loan and Non-Closed / Withdrawn cannot both be selected' },
        { status: 400 }
      )
    }

    // Create activity via FastAPI
    const activity = await serverApi.post('/pipeline-activities', {
      loanNumber,
      closedLoan: closedLoan || false,
      nonClosed: nonClosed || false,
      updatedFees: updatedFees || false,
      completedBy,
      completedAt: completedAt || new Date().toISOString(),
      notes: notes || null,
    })

    return NextResponse.json(activity, { status: 201 })
  } catch (error: any) {
    console.error('Error creating pipeline activity:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create pipeline activity' },
      { status: 500 }
    )
  }
}
