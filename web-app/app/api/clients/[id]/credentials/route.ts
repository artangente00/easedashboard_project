export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/credentials - Get all credentials for a client
 * Default returns metadata only (password=null). Passes through `?reveal=true`
 * to the backend for plaintext + audit log entry (F-023).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const reveal = request.nextUrl.searchParams.get('reveal') === 'true'

    const credentials = await serverApi.get(
      `/clients/${id}/credentials`,
      reveal ? { reveal: 'true' } : undefined,
    )

    return NextResponse.json(credentials)
  } catch (error: any) {
    console.error('Error fetching credentials:', error)
    // If endpoint doesn't exist yet, return empty array instead of error
    if (error.status === 404) {
      return NextResponse.json([])
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch credentials' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/credentials - Create a new credential
 * Password is encrypted by the FastAPI backend before storing
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // Validate required fields
    if (!body.service) {
      return NextResponse.json(
        { error: 'Service name is required' },
        { status: 400 }
      )
    }

    if (!body.password) {
      return NextResponse.json(
        { error: 'Password is required' },
        { status: 400 }
      )
    }

    const credential = await serverApi.post(`/clients/${id}/credentials`, body)

    return NextResponse.json(credential, { status: 201 })
  } catch (error: any) {
    console.error('Error creating credential:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create credential' },
      { status: error.status || 500 }
    )
  }
}
