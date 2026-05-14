export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/client-compliance-alerts/[id]/diagnostics
 * Get detailed diagnostics for an alert including recipient status
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const diagnostics = await serverApi.get(`/client-compliance-alerts/${id}/diagnostics`)

    // Augment with local environment info
    const hasResendKey = !!process.env.RESEND_API_KEY
    const fromEmail = process.env.RESEND_FROM_EMAIL

    return NextResponse.json({
      ...diagnostics,
      environment: {
        hasResendKey,
        fromEmail,
        resendKeyPrefix: hasResendKey ? process.env.RESEND_API_KEY?.substring(0, 10) + '...' : 'NOT SET',
      },
    })
  } catch (error: any) {
    console.error('Error in diagnostics API:', error)
    return NextResponse.json(
      {
        error: 'Failed to get diagnostics',
        details: error.message
      },
      { status: 500 }
    )
  }
}



