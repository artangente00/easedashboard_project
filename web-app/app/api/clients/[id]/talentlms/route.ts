export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'

/**
 * TalentLMS training records — TalentLMS integration is pending a backend rewrite. The legacy
 * Prisma-cached version is disabled. Returns 501 with a clear message so the
 * UI shows the status instead of the old null-stub crash.
 *
 * Backend plan: FastAPI /training/{client_id}/* endpoints already exist —
 * wire this proxy to them. Tracked as a follow-up.
 */

export async function GET() {
  return NextResponse.json(
    { error: 'Not implemented', detail: 'TalentLMS training records is pending — backend rewrite in progress.' },
    { status: 501 }
  )
}

