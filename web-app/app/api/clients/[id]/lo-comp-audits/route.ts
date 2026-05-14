export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * LO-Comp audits — backend endpoint not built. 501 instead of prisma crash.
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'LO-Comp audits backend is pending.' },
    { status: 501 }
  )
}

export async function POST() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'LO-Comp audits backend is pending.' },
    { status: 501 }
  )
}
