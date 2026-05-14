export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { resolveCompleteFee } from '@/lib/elite-registered-agent/fee-resolution-service'
import { requireAuth } from '@/lib/api-auth'

/**
 * POST /api/dbas/create-filing-requests - Create filing requests for new DBA filings
 * Body: { clientId, dbaName, stateJurisdictions, entityName, entityType, domesticOrForeign, expediteLevel, deliveryMethod, notes }
 * Creates a filing request for each state selected
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId } = authResult

    const body = await request.json()
    const {
      clientId,
      dbaName,
      stateJurisdictions,
      entityName,
      entityType,
      domesticOrForeign,
      expediteLevel = 'STANDARD',
      deliveryMethod = 'ONLINE',
      notes,
    } = body

    if (!clientId || !dbaName || !stateJurisdictions || stateJurisdictions.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields: clientId, dbaName, stateJurisdictions' },
        { status: 400 }
      )
    }

    // Get client information
    const client = await serverApi.get<any>(`/clients/${clientId}`)

    if (!client) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    // Get or create branding record for client
    let branding: any
    try {
      branding = await serverApi.get<any>(`/client-branding/${clientId}`)
    } catch {
      branding = null
    }

    if (!branding) {
      branding = await serverApi.post('/client-branding', {
        client_id: clientId,
        legal_name: client.name,
      })
    }

    // Create filing requests for each state
    const filingRequests = []
    const createdDbas = []

    for (const state of stateJurisdictions) {
      // Create filing request for this state
      const filingRequestData = {
        client_id: clientId,
        filing_type: 'DBA_TRADE_NAME',
        jurisdiction: state,
        entity_name: entityName || client.name,
        entity_type: entityType || client.entity_type || null,
        domestic_or_foreign: domesticOrForeign || null,
        expedite_level: expediteLevel,
        delivery_method: deliveryMethod,
        additional_parameters: {
          dba_name: dbaName,
        },
        created_by: userId,
        status: 'DRAFT',
      }

      // Create filing request
      const filingRequest = await serverApi.post<any>('/filing-requests', filingRequestData)

      // Try to resolve fees
      try {
        const feeResolution = await resolveCompleteFee(filingRequest as any)

        if (feeResolution) {
          await serverApi.patch(`/filing-requests/${filingRequest.filing_request_id}`, {
            fee_scenario_key: feeResolution.resolvedFee.scenario_key,
            state_fee: feeResolution.resolvedFee.total_state_fee,
            elite_margin: feeResolution.eliteMargin,
            total_client_charge: feeResolution.totalClientCharge,
            status: 'PENDING_INTERNAL_APPROVAL',
          })
        }
      } catch (feeError) {
        console.warn(`Fee resolution failed for filing request ${filingRequest.filing_request_id}:`, feeError)
        // Continue with DRAFT status if fee resolution fails
      }

      filingRequests.push(filingRequest)

      // Create DBA record with pending status (linked to filing request)
      const dba = await serverApi.post<any>('/client-dbas', {
        branding_id: branding.id,
        client_id: clientId,
        dba_name: dbaName,
        state_jurisdictions: [state], // One state per DBA record for tracking
        is_primary: false,
        is_active: false, // Set to false until filing is completed
        notes: notes
          ? `${notes}\n\nFiling Request ID: ${filingRequest.filing_request_id}\nStatus: Pending Filing`
          : `Filing Request ID: ${filingRequest.filing_request_id}\nStatus: Pending Filing`,
      })

      createdDbas.push({
        id: dba.id,
        clientId: dba.client_id,
        entity: client.name || 'Unknown Client',
        dba: dba.dba_name,
        registrationName: dba.dba_name,
        jurisdiction: state,
        idNumber: dba.nmls_id || '-',
        effectiveDate: '-',
        expirationDate: '-',
        assignedTo: '-',
        isPrimary: dba.is_primary,
        isActive: dba.is_active,
        notes: dba.notes,
        filingRequestId: filingRequest.filing_request_id,
        filingStatus: filingRequest.status,
      })
    }

    return NextResponse.json({
      success: true,
      filingRequests: filingRequests.map(fr => ({
        id: fr.filing_request_id,
        status: fr.status,
        jurisdiction: fr.jurisdiction,
      })),
      dbas: createdDbas,
      message: `Created ${filingRequests.length} filing request(s) for DBA "${dbaName}"`,
    })
  } catch (error: any) {
    console.error('Error creating DBA filing requests:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create DBA filing requests' },
      { status: 500 }
    )
  }
}
