export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * I-9 issue corrections list/create — backend endpoint pending. Returns 501 so the UI shows a clear
 * error instead of crashing on the legacy `const prisma: any = null` stub.
 *
 * When the FastAPI backend is built, wire this file to serverApi per the
 * pattern in /clients/[id]/licensing-settings/route.ts.
 */

export async function GET() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'I-9 issue corrections list/create backend is pending.' },
    { status: 501 }
  )
}

export async function POST() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'I-9 issue corrections list/create backend is pending.' },
    { status: 501 }
  )
}

