export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * Client team assignments — backend endpoint pending.
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Team assignments backend is pending.' },
    { status: 501 }
  )
}

export async function POST() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Team assignments backend is pending.' },
    { status: 501 }
  )
}
