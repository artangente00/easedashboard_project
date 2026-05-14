export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'

// Clerk webhooks disabled - using Cognito auth
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { message: 'Clerk webhooks disabled - using Cognito auth' },
    { status: 200 }
  )
}
