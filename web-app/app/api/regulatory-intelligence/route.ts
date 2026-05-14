export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import type {
  RegulatoryIntelligenceFilters,
  CreateRegulatoryIntelligenceInput,
} from '@/lib/regulatory-intelligence/types'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/regulatory-intelligence
 * List regulatory intelligence records with filters
 */
export async function GET(request: NextRequest) {
  try {
  
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isEaseUser = authResult.isEaseTeam

    // Get query parameters
    const searchParams = request.nextUrl.searchParams

    // Build query params for FastAPI
    const params: Record<string, string> = {}
    if (searchParams.get('state')) params.state = searchParams.get('state')!
    if (searchParams.get('enforcement_type')) params.enforcement_type = searchParams.get('enforcement_type')!
    if (searchParams.get('violation_category')) params.violation_category = searchParams.get('violation_category')!
    if (searchParams.get('tag')) params.tag = searchParams.get('tag')!
    if (searchParams.get('search')) params.search = searchParams.get('search')!
    if (searchParams.get('date_from')) params.date_from = searchParams.get('date_from')!
    if (searchParams.get('date_to')) params.date_to = searchParams.get('date_to')!
    if (searchParams.get('is_client_safe')) params.is_client_safe = searchParams.get('is_client_safe')!

    // Clients can only see client-safe records
    if (!isEaseUser) {
      params.is_client_safe = 'true'
    }

    // Fetch records from FastAPI
    const records = await serverApi.get('/regulatory-intelligence', params)

    // For clients, exclude internal_notes
    const sanitizedRecords = records.map((record: any) => {
      const { internal_notes, ...rest } = record
      if (!isEaseUser) {
        return rest
      }
      return record
    })

    return NextResponse.json(sanitizedRecords)
  } catch (error: any) {
    console.error('Error fetching regulatory intelligence:', error)
    return NextResponse.json(
      { error: 'Failed to fetch regulatory intelligence', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/regulatory-intelligence
 * Create a new regulatory intelligence record (EASE only)
 */
export async function POST(request: NextRequest) {
  try {
  
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isEaseUser = authResult.isEaseTeam

    if (!isEaseUser) {
      return NextResponse.json(
        { error: 'Forbidden: Only EASE users can create records' },
        { status: 403 }
      )
    }

    const body: CreateRegulatoryIntelligenceInput = await request.json()

    // Validate required fields
    if (!body.state || !body.regulator_name || !body.title || !body.summary || !body.date_issued) {
      return NextResponse.json(
        { error: 'Missing required fields: state, regulator_name, title, summary, date_issued' },
        { status: 400 }
      )
    }

    // Create record via FastAPI
    const record = await serverApi.post('/regulatory-intelligence', {
      state: body.state,
      regulator_name: body.regulator_name,
      enforcement_type: body.enforcement_type,
      violation_category: body.violation_category || null,
      title: body.title,
      respondent_name: body.respondent_name || null,
      case_number: body.case_number || null,
      date_issued: body.date_issued,
      source_url: body.source_url || null,
      statute_citation: body.statute_citation || null,
      statute_subsections: body.statute_subsections || [],
      federal_citation: body.federal_citation || null,
      summary: body.summary,
      allegations: body.allegations || null,
      specific_example: body.specific_example || null,
      outcome_terms: body.outcome_terms || null,
      penalty_amount: body.penalty_amount ? parseFloat(body.penalty_amount.toString()) : null,
      license_action: body.license_action || null,
      is_client_safe: body.is_client_safe ?? false,
      internal_notes: body.internal_notes || null,
      created_by: authResult.userId,
      tags: body.tags || [],
    })

    return NextResponse.json(record, { status: 201 })
  } catch (error: any) {
    console.error('Error creating regulatory intelligence:', error)
    return NextResponse.json(
      { error: 'Failed to create regulatory intelligence', details: error.message },
      { status: 500 }
    )
  }
}
