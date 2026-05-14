export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/company-licensing/bootstrap-from-licenses/:clientId
// Auto-creates orders from existing licenses in Client Profile
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId

    const result = await serverApi.post(`/company-licensing/bootstrap-from-licenses/${clientId}`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error bootstrapping orders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to bootstrap orders' },
      { status: 500 }
    )
  }
}
