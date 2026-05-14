export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/onboarding - Create a new client in onboarding status
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, legalName, entityType, stateOfFormation, nmlsId } = body

    if (!name || !legalName) {
      return NextResponse.json(
        { error: 'Missing required fields: name and legalName are required' },
        { status: 400 }
      )
    }

    // Create client in Onboarding status via FastAPI.
    // Field names must match `ClientCreate` (backend/app/schemas/client.py):
    // `company_name` is required; `nmls_number` is the canonical column.
    // entityType / stateOfFormation are NOT on ClientCreate — they're saved
    // via the subsequent PUT /clients/{id}/onboarding step="overview" call
    // which writes to the wider clients/onboarding tables.
    const client = await serverApi.post('/clients', {
      company_name: legalName || name,
      nmls_number: nmlsId || null,
      status: 'Onboarding',
    })

    console.log('Created onboarding client:', client.id, client.name)

    return NextResponse.json({ client })
  } catch (error: any) {
    // Surface the FastAPI response body so wizard 500s are debuggable
    // without CloudWatch access (see PR #173's debug_errors pattern for
    // activity-logs). ApiError has .body populated with the parsed JSON
    // or text from the backend.
    console.error('Error creating onboarding client:', {
      message: error?.message,
      status: error?.status,
      body: error?.body,
    })
    return NextResponse.json(
      {
        error: error?.message || 'Failed to create client',
        backend_status: error?.status,
        backend_body: error?.body ?? null,
      },
      { status: error?.status || 500 }
    )
  }
}
