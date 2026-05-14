import { NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

/**
 * GET /api/onboarding/catalog — tier cards, à la carte rate card, LO bands,
 * pipeline levels. Thin proxy to FastAPI; the wizard fetches this once on
 * Step 1 mount to render the SOS builder.
 */
export async function GET() {
  try {
    const data = await serverApi.get<any>('/onboarding/catalog')
    return NextResponse.json(data)
  } catch (err: any) {
    console.error('GET /api/onboarding/catalog error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to load onboarding catalog' },
      { status: 500 },
    )
  }
}
