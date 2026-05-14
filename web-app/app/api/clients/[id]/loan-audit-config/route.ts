export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * Loan audit config — backend pending.
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Loan audit config backend is pending.' },
    { status: 501 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Loan audit config backend is pending.' },
    { status: 501 }
  )
}
