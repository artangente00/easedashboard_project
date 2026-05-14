export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

const defaultClients = [
  { name: 'ABC Mortgage Company', nmls_id: '12345', audit_status: 'Complete', risk_score: 7.2, is_active: true },
  { name: 'XYZ Financial Services', nmls_id: '67890', audit_status: 'In Progress', risk_score: 5.8, is_active: true },
  { name: 'Premier Lending Group', nmls_id: '11111', audit_status: 'Pending', risk_score: 6.5, is_active: true },
  { name: 'Elite Mortgage Solutions', nmls_id: '22222', audit_status: 'Overdue', risk_score: 4.2, is_active: true },
  { name: 'First National Bank', nmls_id: '33333', audit_status: 'Complete', risk_score: 8.1, is_active: true },
]

// POST /api/clients/add-missing - Add missing default clients
export async function POST(request: NextRequest) {
  try {
    // Get all existing clients
    const existingClients = await serverApi.get<any[]>('/clients')

    const existingNames = new Set((existingClients || []).map((c: any) => c.name))

    // Find clients that don't exist
    const clientsToAdd = defaultClients.filter(
      client => !existingNames.has(client.name)
    )

    if (clientsToAdd.length === 0) {
      return NextResponse.json({
        message: 'All default clients already exist',
        added: 0,
        existing: existingClients?.length || 0
      })
    }

    // Insert missing clients one by one via the API
    const addedClients: any[] = []
    for (const client of clientsToAdd) {
      try {
        const created = await serverApi.post<any>('/clients', client)
        addedClients.push(created)
      } catch (insertErr: any) {
        console.warn(`Could not add client "${client.name}":`, insertErr?.message)
      }
    }

    return NextResponse.json({
      message: `Successfully added ${addedClients.length} missing client(s)`,
      added: addedClients.length,
      existing: existingClients?.length || 0,
      clients: addedClients
    })
  } catch (err: any) {
    console.error('Error in POST /api/clients/add-missing:', err)
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
