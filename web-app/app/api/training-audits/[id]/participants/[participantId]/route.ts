export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * Training audit participant detail — backend endpoint pending. Returns 501 so the UI shows a clear
 * error instead of crashing on the legacy `const prisma: any = null` stub.
 *
 * When the FastAPI backend is built, wire this file to serverApi per the
 * pattern in /clients/[id]/licensing-settings/route.ts.
 */

export async function GET() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Training audit participant detail backend is pending.' },
    { status: 501 }
  )
}

export async function PATCH() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Training audit participant detail backend is pending.' },
    { status: 501 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'Training audit participant detail backend is pending.' },
    { status: 501 }
  )
}

