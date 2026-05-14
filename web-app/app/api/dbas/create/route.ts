export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createUserActivityLog } from '@/lib/user-activity'
import { requireAuth } from '@/lib/api-auth'
import { BillingItemType, FilingType, FilingRequestStatus, ExpediteLevel, DeliveryMethod } from '@/lib/types/elite-registered-agent'
import { safeTaskUpdate } from '@/lib/task-updates'

/**
 * POST /api/dbas/create - Create a new DBA
 * Body: { clientId, dbaName, stateJurisdictions, registrationNumber, effectiveDate, expirationDate, notes, expediteLevel, deliveryMethod, stateFees }
 */
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const userId = authResult.userId

    const body = await request.json()
    const {
      clientId,
      dbaName,
      stateJurisdictions,
      registrationNumber,
      effectiveDate,
      expirationDate,
      task_id,
      notes,
      expediteLevel,
      deliveryMethod,
      stateFees,
    } = body

    if (!clientId || !dbaName || !stateJurisdictions || stateJurisdictions.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields: clientId, dbaName, stateJurisdictions' },
        { status: 400 }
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
        legal_name: '', // Will be updated later if needed
      })
    }

    // Handle task_id - store it in notes with a special format
    let finalNotes = notes || ''
    if (task_id) {
      const taskIdMarker = `[TASK_ID:${task_id}]`
      finalNotes = finalNotes ? `${taskIdMarker} ${finalNotes}`.trim() : taskIdMarker
    }

    // Create DBA record via FastAPI
    const insertedDba = await serverApi.post<any>('/client-dbas', {
      branding_id: branding.id,
      client_id: clientId,
      dba_name: dbaName,
      nmls_id: registrationNumber || null,
      state_jurisdictions: stateJurisdictions,
      is_primary: false,
      is_active: true,
      notes: finalNotes || null,
      effective_date: effectiveDate ? new Date(effectiveDate).toISOString().split('T')[0] : null,
      expiration_date: expirationDate ? new Date(expirationDate).toISOString().split('T')[0] : null,
    })

    // Fetch client info for response
    const client = await serverApi.get<any>(`/clients/${clientId}`)

    const dba = {
      id: insertedDba.id,
      client_id: insertedDba.client_id,
      dba_name: insertedDba.dba_name,
      state_jurisdictions: insertedDba.state_jurisdictions,
      nmls_id: insertedDba.nmls_id,
      effective_date: insertedDba.effective_date,
      expiration_date: insertedDba.expiration_date,
      is_primary: insertedDba.is_primary,
      is_active: insertedDba.is_active,
      notes: insertedDba.notes,
      clients: client ? { id: client.id, name: client.name } : null,
    }

    // Create filing requests and billing items for each state (matching RA service workflow)
    const createdFilingRequests: any[] = []
    const createdBillingItems: any[] = []

    if (stateFees && Array.isArray(stateFees) && stateFees.length > 0) {
      try {
        const entityName = body.entityName || null
        const entityType = body.entityType || null
        const domesticOrForeign = body.domesticOrForeign || null

        for (const stateFee of stateFees) {
          const stateCode = stateFee.stateCode
          const stateName = stateFee.stateName || stateCode || 'Unknown State'

          let filingRequestNotes = `DBA / Trade Name: ${dbaName}`
          if (task_id) {
            const taskIdMarker = `[TASK_ID:${task_id}]`
            filingRequestNotes = `${taskIdMarker} ${filingRequestNotes}`.trim()
          }

          const filingRequest = await serverApi.post<any>('/filing-requests', {
            client_id: clientId,
            filing_type: FilingType.DBA_TRADE_NAME,
            jurisdiction: stateCode,
            entity_name: entityName,
            entity_type: entityType,
            domestic_or_foreign: domesticOrForeign,
            expedite_level: (expediteLevel as ExpediteLevel) || ExpediteLevel.STANDARD,
            delivery_method: (deliveryMethod as DeliveryMethod) || DeliveryMethod.ONLINE,
            status: FilingRequestStatus.DRAFT,
            state_fee: stateFee.stateFee || null,
            elite_margin: stateFee.eliteMargin || null,
            total_client_charge: stateFee.totalClientCharge || null,
            notes: filingRequestNotes,
          })

          createdFilingRequests.push(filingRequest)

          // Create billing item linked to filing request
          const description = `DBA / Trade Name: ${dbaName} - ${stateName}`

          const billingItem = await serverApi.post<any>('/billing-items', {
            client_id: clientId,
            filing_request_id: filingRequest.filing_request_id,
            ra_service_id: null,
            invoice_id: null,
            description: description,
            type: BillingItemType.FILING,
            provider_cost: null,
            state_fee: stateFee.stateFee || 0,
            elite_margin: stateFee.eliteMargin || 0,
            total_amount: stateFee.totalClientCharge || 0,
          })

          createdBillingItems.push(billingItem)
        }

        console.log(
          `Created ${createdFilingRequests.length} filing request(s) and ${createdBillingItems.length} billing item(s) for DBA "${dbaName}": ` +
          createdBillingItems.map(item => `$${item.total_amount}`).join(', ')
        )

        // If task_id is provided, sync task status
        if (task_id) {
          try {
            console.log(`[POST /api/dbas/create] DBA "${dbaName}" is linked to task ${task_id}, syncing task status`)

            // Get the task to check if it's a Compliance Operations task
            // TODO: Replace with appropriate FastAPI endpoint
            const task = await serverApi.get<any>(`/tasks/${task_id}`)

            if (task && task.isInternal && task.internalTaskType === 'COMPLIANCE_OPERATIONS') {
              console.log(`[POST /api/dbas/create] Task ${task_id} is a Compliance Operations task, updating status`)

              const taskStatus = 'READY_FOR_BILLING'

              if (task.status !== taskStatus) {
                await serverApi.patch(`/tasks/${task.id}`, { status: taskStatus })
                console.log(`[POST /api/dbas/create] Successfully updated task ${task.id} status from "${task.status}" to "${taskStatus}"`)
              } else {
                console.log(`[POST /api/dbas/create] Task ${task.id} status is already "${taskStatus}", no update needed`)
              }
            } else {
              console.log(`[POST /api/dbas/create] Task ${task_id} is not a Compliance Operations task, skipping status sync`)
            }
          } catch (taskSyncError: any) {
            console.error(`[POST /api/dbas/create] Error syncing task status:`, taskSyncError)
            // Don't fail DBA creation if task sync fails
          }
        }
      } catch (billingError: any) {
        // Log error but don't fail DBA creation
        console.error(
          `Error creating filing requests/billing items for DBA "${dbaName}":`,
          billingError?.message || billingError,
          `\nStack: ${billingError?.stack || 'N/A'}`
        )
      }
    } else {
      console.warn(
        `No fee information provided for DBA "${dbaName}". Filing requests and billing items will not be created automatically.`
      )
    }

    // Log activity
    try {
          if (userId) {
        await createUserActivityLog(request, {
          cognitoSub: userId,
          actionType: 'ACTION',
          action: 'dba_created',
          description: `Created DBA "${dba.dba_name}" for ${dba.clients?.name || 'client'}`,
          metadata: {
            entityId: dba.id,
            clientId: dba.client_id,
            clientName: dba.clients?.name || null,
            dbaName: dba.dba_name,
            stateJurisdictions: dba.state_jurisdictions,
            registrationNumber: dba.nmls_id,
          },
        })
      }
    } catch (logError) {
      console.error('Error logging DBA creation:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      dba: {
        id: dba.id,
        clientId: dba.client_id,
        entity: dba.clients?.name || 'Unknown Client',
        dba: dba.dba_name,
        registrationName: dba.dba_name,
        jurisdiction: dba.state_jurisdictions.join(', '),
        idNumber: dba.nmls_id || '-',
        effectiveDate: (dba as any).effective_date ? new Date((dba as any).effective_date).toLocaleDateString() : '-',
        expirationDate: (dba as any).expiration_date ? new Date((dba as any).expiration_date).toLocaleDateString() : '-',
        task_id: task_id || null,
        isPrimary: dba.is_primary,
        isActive: dba.is_active,
        notes: dba.notes,
      },
    })
  } catch (error: any) {
    console.error('Error creating DBA:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create DBA' },
      { status: 500 }
    )
  }
}
