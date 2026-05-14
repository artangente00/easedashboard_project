export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/onboarding/complete - Complete onboarding and activate client
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Call FastAPI to complete onboarding
    const result = await serverApi.post(`/clients/${id}/onboarding/complete`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error?.status === 400) {
      return NextResponse.json(
        {
          error: error.body?.detail || 'Cannot complete onboarding: not all required fields are filled',
          completionPercent: error.body?.completionPercent || error.body?.completion_percent,
        },
        { status: 400 }
      )
    }
    if (error?.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    console.error('Error completing onboarding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to complete onboarding' },
      { status: 500 }
    )
  }
}
