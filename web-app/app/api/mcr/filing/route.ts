export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/mcr/filing
// Creates a manual filing
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      periodId,
      clientId,
      stateCode,
      licenseId,
      licenseType,
      filingType,
      status,
      dueDate,
      ownerUserId,
      notes
    } = body

    if (!periodId || !clientId || !stateCode || !licenseType || !dueDate) {
      return NextResponse.json(
        { error: 'Missing required fields: periodId, clientId, stateCode, licenseType, dueDate' },
        { status: 400 }
      )
    }

    const result = await serverApi.post('/mcr/filings', {
      periodId,
      clientId,
      stateCode,
      licenseId,
      licenseType,
      filingType,
      status,
      dueDate,
      ownerUserId,
      notes
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating filing:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create filing' },
      { status: error.status || 500 }
    )
  }
}
