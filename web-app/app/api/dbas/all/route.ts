export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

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
 * GET /api/dbas/all - Get all DBAs across all clients
 * Query params: entity, dba, jurisdiction
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const entityFilter = searchParams.get('entity')
    const dbaFilter = searchParams.get('dba')
    const jurisdictionFilter = searchParams.get('jurisdiction')

    // Fetch all DBAs with client information from FastAPI
    const params: Record<string, string> = {}
    if (entityFilter) params.entity = entityFilter
    if (dbaFilter) params.dba = dbaFilter
    if (jurisdictionFilter) params.jurisdiction = jurisdictionFilter

    const dbasRaw = await serverApi.get<any[]>('/client-dbas', params)

    // Fetch all users to map IDs to names
    const allUsers = await serverApi.get<any[]>('/users', { fields: 'id,first_name,last_name,username,email' })

    // Create a map of user ID to user name
    const userMap = new Map<string, string>()
    allUsers.forEach((user: any) => {
      const userName = user.first_name && user.last_name
        ? `${user.first_name} ${user.last_name}`
        : user.username || user.email || 'Unknown User'
      userMap.set(user.id, userName)
    })

    // Transform to match frontend interface - create separate row for each state/jurisdiction
    // Following Harbor workflow: one line item per DBA per state
    const transformedDbas: any[] = []

    dbasRaw.forEach((dba: any) => {
      const states = dba.state_jurisdictions && dba.state_jurisdictions.length > 0
        ? dba.state_jurisdictions
        : ['-'] // If no states, show one row with '-'

      const assignedToId = extractAssignedToFromNotes(dba.notes)
      const assignedToName = assignedToId && userMap.has(assignedToId)
        ? userMap.get(assignedToId)!
        : assignedToId || '-'

      states.forEach((state: string) => {
        transformedDbas.push({
          id: `${dba.id}-${state}`, // Unique ID per state
          dbaId: dba.id, // Original DBA ID for reference
          clientId: dba.client_id,
          entity: dba.clients?.name || 'Unknown Client',
          dba: dba.dba_name,
          registrationName: dba.dba_name,
          jurisdiction: state,
          idNumber: dba.nmls_id || '-',
          clientNmlsId: dba.clients?.nmls_id || '-',
          effectiveDate: dba.effective_date ? new Date(dba.effective_date).toLocaleDateString() : '-',
          expirationDate: dba.expiration_date ? new Date(dba.expiration_date).toLocaleDateString() : '-',
          assignedTo: assignedToName,
          isPrimary: dba.is_primary,
          isActive: dba.is_active,
          notes: cleanNotesFromAssignedTo(dba.notes),
        })
      })
    })

    return NextResponse.json(transformedDbas)
  } catch (error: any) {
    console.error('Error fetching all DBAs:', error)

    // If endpoint not found or error, return empty array
    if (error.status === 404 || error.message?.includes('does not exist')) {
      return NextResponse.json([])
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch DBAs' },
      { status: 500 }
    )
  }
}
