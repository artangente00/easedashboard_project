export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * Per-note update/delete — backend only has list + create; per-note mutations
 * pending.
 */
export async function PATCH() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Note edit backend is pending.' },
    { status: 501 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Note delete backend is pending.' },
    { status: 501 }
  )
}
