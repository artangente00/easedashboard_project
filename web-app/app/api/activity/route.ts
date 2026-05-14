export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const qs = new URL(request.url).searchParams.toString()
  try {
    const data = await serverApi.get<any>(`/activity${qs ? `?${qs}` : ''}`)
    return NextResponse.json(data)
  } catch (err: any) {
    // Without this catch, a 500 from FastAPI propagates as an exception,
    // Next.js returns 500 with an empty body, and the page hits
    // `Unexpected end of JSON input` in response.json(). The page rendered
    // a generic empty state instead of a usable error message — observed
    // live after PR #167 (the path bridge fix). Now: log, return a safe
    // empty paginated payload + the error so the UI can display it.
    console.error('Activity log proxy error:', err?.message || err, 'status:', err?.status)
    const status = err?.status || 502
    return NextResponse.json(
      {
        items: [],
        total: 0,
        page: 1,
        per_page: 50,
        total_pages: 0,
        client_names: [],
        error: err?.message || 'Failed to load activity log',
      },
      { status: status >= 500 ? 502 : status },
    )
  }
}
