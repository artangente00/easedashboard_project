export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { ALA_CARTE_SERVICES, type AlaCarteServiceKey } from '@/lib/config/alaCarteServices'

// GET /api/clients/[id] - Get a single client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const client = await serverApi.get(`/clients/${id}`)

    if (!client) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(client)
  } catch (err: any) {
    console.error('Error in GET /api/clients/[id]:', err)
    if (err.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/clients/[id] - Update a client
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const body = await request.json()
    const { alaCarteSelections, ...clientUpdates } = body

    // Prepare client update data (exclude alaCarteSelections)
    // Map camelCase fields to snake_case database fields
    const updateData: any = {}
    const fieldMap: Record<string, string> = {
      name: 'name',
      nmlsId: 'nmls_id',
      logo: 'logo',
      isActive: 'is_active',
      auditStatus: 'audit_status',
      riskScore: 'risk_score',
      companyType: 'company_type',
      entityType: 'entity_type',
      stateOfFormation: 'state_of_formation',
      address: 'address',
      city: 'city',
      state: 'state',
      zipCode: 'zip_code',
      phone: 'phone',
      email: 'email',
      website: 'website',
      los: 'los',
      accessProvidedToLos: 'access_provided_to_los',
      nmlsAccessProvided: 'nmls_access_provided',
      establishedDate: 'established_date',
      engagementStart: 'engagement_start',
      tier: 'tier',
      workload: 'workload',
      primaryEaseOwnerId: 'primary_ease_owner_id',
      feeStructureType: 'fee_structure_type',
      feeStructureNotes: 'fee_structure_notes',
      numberOfEmployees: 'number_of_employees',
      primaryContact: 'primary_contact',
      primaryContactEmail: 'primary_contact_email',
      primaryContactPhone: 'primary_contact_phone',
      licenseNumbers: 'license_numbers',
      statesLicensed: 'states_licensed',
      services: 'services',
      notes: 'notes',
      talentlmsBranchId: 'talentlms_branch_id',
    }

    Object.keys(clientUpdates).forEach((key) => {
      if (clientUpdates[key] !== undefined) {
        const dbKey = fieldMap[key] || key
        updateData[dbKey] = clientUpdates[key] === '' ? null : clientUpdates[key]
      }
    })

    // Update client record via FastAPI
    const client = await serverApi.patch(`/clients/${id}`, updateData)

    // Handle A La Carte selections if provided
    if (alaCarteSelections !== undefined) {
      try {
        await serverApi.put(`/clients/${id}/ala-carte-services`, {
          selections: alaCarteSelections,
        })
      } catch (alaCarteErr: any) {
        console.error('Error updating ala carte services:', alaCarteErr)
        // Don't fail the request if ala carte update fails
      }
    }

    // Fetch updated client
    const updatedClient = await serverApi.get(`/clients/${id}`)

    return NextResponse.json(updatedClient)
  } catch (err: any) {
    console.error('Error in PUT /api/clients/[id]:', err)
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/clients/[id] - Delete a client
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get client info before deletion
    let client: any
    try {
      client = await serverApi.get(`/clients/${id}`)
    } catch (err: any) {
      if (err.status === 404) {
        return NextResponse.json(
          { error: 'Client not found' },
          { status: 404 }
        )
      }
      throw err
    }

    if (!client) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    await serverApi.delete(`/clients/${id}`)

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error in DELETE /api/clients/[id]:', err)
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
