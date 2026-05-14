export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { generateEmployeeId } from '@/lib/hr-helpers'

/**
 * GET /api/hr/employees/generate-id - Generate next available employee ID
 */
export async function GET(request: NextRequest) {

  try {
    const employee_id = await generateEmployeeId()
    return NextResponse.json({ employee_id })
  } catch (error: any) {
    console.error('Error generating employee ID:', error)
    return NextResponse.json(
      { error: 'Failed to generate employee ID', details: error.message },
      { status: 500 }
    )
  }
}
