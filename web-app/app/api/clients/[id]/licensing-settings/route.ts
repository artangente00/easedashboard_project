export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/licensing-settings
 *
 * Returns two booleans off the clients row that gate the licensing workflows:
 *   - handlesCompanyLicenseRenewals (clients.handles_company_license_renewals)
 *   - isEasePrimaryRA              (clients.handles_registered_agent)
 *
 * Backend returns snake_case; this proxy transforms to the shape the UI uses.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await serverApi.get(`/clients/${id}/licensing-settings`)
    return NextResponse.json({
      handlesCompanyLicenseRenewals: !!data.ease_handles_renewals,
      isEasePrimaryRA: !!data.ease_acts_as_ra,
    })
  } catch (e: any) {
    return jsonError(e, 'Failed to fetch licensing settings')
  }
}

/**
 * PUT /api/clients/[id]/licensing-settings
 *
 * Not implemented yet — no backend endpoint exists for mutating the licensing
 * flags. The two booleans are columns on `clients`; until a PATCH is wired up,
 * return 501 so the UI can show a clear "coming soon" instead of silently
 * pretending to save.
 */
export async function PUT() {
  return NextResponse.json(
    {
      error: 'Not implemented',
      detail:
        'Licensing settings mutation is not yet wired to the backend. ' +
        'Update the flags via the Clients admin for now.',
    },
    { status: 501 }
  )
}
