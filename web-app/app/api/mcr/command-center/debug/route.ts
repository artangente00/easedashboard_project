export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mcr/command-center/debug
// Diagnostic endpoint to check MCR service setup
export async function GET(request: NextRequest) {
  try {
    const result = await serverApi.get('/mcr/command-center/debug')

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error in debug endpoint:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch debug data',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: error.status || 500 }
    )
  }
}
