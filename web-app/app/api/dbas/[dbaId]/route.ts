export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createUserActivityLog } from '@/lib/user-activity'
import { requireAuth } from '@/lib/api-auth'

// Helper function to extract assignedTo from notes
function extractAssignedToFromNotes(notes: string | null): string | null {
  if (!notes) return null
  const match = notes.match(/\[ASSIGNED_TO:([^\]]+)\]/)
  return match ? (match[1] ?? null) : null
}

// Helper function to remove assignedTo marker from notes
function cleanNotesFromAssignedTo(notes: string | null): string | null {
  if (!notes) return null
  const cleaned = notes.replace(/\[ASSIGNED_TO:[^\]]+\]\s*/g, '').trim()
  return cleaned || null
}

/**
 * PATCH /api/dbas/[dbaId] - Update a DBA
 * Body: { dbaName, stateJurisdictions, registrationNumber, effectiveDate, expirationDate, assignedTo, notes }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ dbaId: string }> }
) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const userId = authResult.userId

    const { dbaId } = await params
    const body = await request.json()
    const {
      dbaName,
      stateJurisdictions,
      registrationNumber,
      effectiveDate,
      expirationDate,
      assignedTo,
      notes,
    } = body

    // Get existing DBA
    const existingDba = await serverApi.get<any>(`/client-dbas/${dbaId}`)

    if (!existingDba) {
      return NextResponse.json(
        { error: 'DBA not found' },
        { status: 404 }
      )
    }

    // Handle assignedTo - store it in notes with a special format
    let finalNotes = notes || existingDba.notes || ''
    if (assignedTo !== undefined) {
      const assignedToMarker = assignedTo ? `[ASSIGNED_TO:${assignedTo}]` : ''
      if (notes) {
        finalNotes = notes.replace(/\[ASSIGNED_TO:[^\]]+\]\s*/g, '')
        finalNotes = assignedToMarker ? `${assignedToMarker} ${finalNotes}`.trim() : finalNotes
      } else {
        finalNotes = assignedToMarker
      }
    }

    // Update DBA via FastAPI
    const updatedDba = await serverApi.patch<any>(`/client-dbas/${dbaId}`, {
      dba_name: dbaName || null,
      nmls_id: registrationNumber || null,
      state_jurisdictions: stateJurisdictions || [],
      effective_date: effectiveDate ? new Date(effectiveDate).toISOString().split('T')[0] : null,
      expiration_date: expirationDate ? new Date(expirationDate).toISOString().split('T')[0] : null,
      notes: finalNotes || null,
    })

    // Fetch client info for response
    const client = await serverApi.get<any>(`/clients/${updatedDba.client_id}`)

    // Log activity
    try {
          if (userId) {
        await createUserActivityLog(request, {
          cognitoSub: userId,
          actionType: 'ACTION',
          action: 'dba_updated',
          description: `Updated DBA "${updatedDba.dba_name}" for ${client?.name || 'client'}`,
          metadata: {
            entityId: updatedDba.id,
            clientId: updatedDba.client_id,
            clientName: client?.name || null,
            dbaName: updatedDba.dba_name,
            stateJurisdictions: updatedDba.state_jurisdictions,
            registrationNumber: updatedDba.nmls_id,
          },
        })
      }
    } catch (logError) {
      console.error('Error logging DBA update:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      dba: {
        id: updatedDba.id,
        clientId: updatedDba.client_id,
        entity: client?.name || 'Unknown Client',
        dba: updatedDba.dba_name,
        registrationName: updatedDba.dba_name,
        jurisdiction: updatedDba.state_jurisdictions?.join(', ') || '-',
        idNumber: updatedDba.nmls_id || '-',
        clientNmlsId: client?.nmls_id || '-',
        effectiveDate: updatedDba.effective_date ? new Date(updatedDba.effective_date).toLocaleDateString() : '-',
        expirationDate: updatedDba.expiration_date ? new Date(updatedDba.expiration_date).toLocaleDateString() : '-',
        assignedTo: extractAssignedToFromNotes(updatedDba.notes) || '-',
        isPrimary: updatedDba.is_primary,
        isActive: updatedDba.is_active,
        notes: cleanNotesFromAssignedTo(updatedDba.notes),
      },
    })
  } catch (error: any) {
    console.error('Error updating DBA:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update DBA' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/dbas/[dbaId] - Delete a DBA
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ dbaId: string }> }
) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const userId = authResult.userId

    const { dbaId } = await params

    // Check if DBA exists and get info for logging
    let dbaInfo: any
    try {
      dbaInfo = await serverApi.get<any>(`/client-dbas/${dbaId}`)
    } catch {
      return NextResponse.json(
        { error: 'DBA not found' },
        { status: 404 }
      )
    }

    // Delete the DBA
    await serverApi.delete(`/client-dbas/${dbaId}`)

    // Log activity
    try {
          if (userId && dbaInfo) {
        await createUserActivityLog(request, {
          cognitoSub: userId,
          actionType: 'ACTION',
          action: 'dba_deleted',
          description: `Deleted DBA "${dbaInfo.dba_name}" for ${dbaInfo.clients?.name || 'client'}`,
          metadata: {
            entityId: dbaId,
            clientId: dbaInfo.client_id,
            clientName: dbaInfo.clients?.name || null,
            dbaName: dbaInfo.dba_name,
            stateJurisdictions: dbaInfo.state_jurisdictions,
            registrationNumber: dbaInfo.nmls_id,
          },
        })
      }
    } catch (logError) {
      console.error('Error logging DBA deletion:', logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      message: 'DBA deleted successfully',
    })
  } catch (error: any) {
    console.error('Error deleting DBA:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete DBA' },
      { status: 500 }
    )
  }
}
