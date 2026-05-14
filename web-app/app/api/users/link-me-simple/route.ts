export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

// Legacy Clerk route - no longer needed with Cognito
export async function POST(request: NextRequest) {
  return NextResponse.json({ error: 'not_implemented' }, { status: 503 })
}
