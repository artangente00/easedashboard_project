export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * Client logo — backend upload endpoint pending.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Client logo upload backend is pending.' },
    { status: 501 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Client logo delete backend is pending.' },
    { status: 501 }
  )
}
