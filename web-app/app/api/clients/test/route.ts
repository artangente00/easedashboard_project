export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/clients/test - Test database connectivity via FastAPI backend
export async function GET(request: NextRequest) {
  try {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE || 'https://easecompliance.ai/api/v1'

    const config = {
      apiBase: !!apiBase,
      apiBasePreview: apiBase ? apiBase.substring(0, 30) + '...' : 'Not set',
    }

    // Try a simple query via the FastAPI backend
    const data = await serverApi.get<any[]>('/clients', {
      page_size: 5,
      sort_by: 'name',
      sort_order: 'asc',
    })

    return NextResponse.json({
      config,
      queryResult: {
        data: data || [],
        count: Array.isArray(data) ? data.length : 0,
        error: null,
      },
      success: Array.isArray(data),
    })
  } catch (err: any) {
    return NextResponse.json({
      error: err.message,
      stack: err.stack,
    }, { status: 500 })
  }
}
