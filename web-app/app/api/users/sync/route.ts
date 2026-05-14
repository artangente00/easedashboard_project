export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/users/sync - Previously synced users from Clerk to database.
 * No longer needed with Cognito auth.
 */
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { message: 'Sync not needed with Cognito auth' },
    { status: 200 }
  )
}
