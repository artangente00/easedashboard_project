export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/branding
 *
 * Backend returns {legal_name, nmls_id, website, logo_url, dbas: [...]}.
 * UI uses camelCase with a slightly different shape — transform here.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const emptyBranding = {
    id: '',
    legalName: null,
    primaryDba: null,
    primaryWebsite: null,
    primaryLogoUrl: null,
    dbas: [] as any[],
  }
  try {
    const { id } = await params
    const data = await serverApi.get(`/clients/${id}/branding`)
    return NextResponse.json({
      id,
      legalName: data?.legal_name ?? null,
      nmlsId: data?.nmls_id ?? null,
      primaryDba: null, // separate from the DBAs list — future feature
      primaryWebsite: data?.website ?? null,
      primaryLogoUrl: data?.logo_url ?? null,
      dbas: Array.isArray(data?.dbas)
        ? data.dbas.map((dba: any) => ({
            id: dba.id,
            dbaName: dba.dba_name,
            state: dba.state,
            status: dba.status,
            filingDate: dba.filing_date,
            expirationDate: dba.expiration_date,
          }))
        : [],
    })
  } catch (e: any) {
    // Clients without branding data (e.g., legacy rows) should still render
    // the UI without a 500. Only return jsonError for truly unexpected paths.
    if (e?.status === 404) {
      return NextResponse.json(emptyBranding, { status: 200 })
    }
    return jsonError(e, 'Failed to fetch branding')
  }
}

/**
 * PUT /api/clients/[id]/branding
 *
 * Branding mutation requires a dedicated backend endpoint (client_branding /
 * client_dbas tables aren't currently exposed for writes via serverApi). Not
 * implemented — return 501 with a clear message.
 */
export async function PUT() {
  return NextResponse.json(
    {
      error: 'Not implemented',
      detail:
        'Branding mutation is not yet wired to the backend. Backend PATCH '
        + '/clients/{id}/branding + client_dbas CRUD are pending.',
    },
    { status: 501 }
  )
}
