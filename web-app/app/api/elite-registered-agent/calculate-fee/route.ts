export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { resolveCompleteFee } from '@/lib/elite-registered-agent/fee-resolution-service'
import type { FilingRequest } from '@/lib/types/elite-registered-agent'
import { FilingRequestStatus } from '@/lib/types/elite-registered-agent'
import { serverApi } from '@/lib/api-client'
import { calculateEliteMargin, calculateTotalClientCharge } from '@/lib/elite-registered-agent/fee-resolution-service'

// POST /api/elite-registered-agent/calculate-fee
// Calculate fees for a filing request without creating it
// First checks service_fees table via FastAPI, then falls back to JSON-based fee resolution
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!body.filing_type || !body.jurisdiction || !body.expedite_level || !body.delivery_method) {
      return NextResponse.json(
        { error: 'filing_type, jurisdiction, expedite_level, and delivery_method are required' },
        { status: 400 }
      )
    }

    const filingType = body.filing_type
    const jurisdiction = body.jurisdiction
    const entityType = body.entity_type || null
    const domesticOrForeign = body.domestic_or_foreign || null
    const expediteLevel = body.expedite_level || null
    const deliveryMethod = body.delivery_method || null

    console.log(`[calculate-fee] Fee lookup request:`, {
      filing_type: filingType,
      jurisdiction,
      entity_type: entityType,
      domestic_or_foreign: domesticOrForeign,
      expedite_level: expediteLevel,
      delivery_method: deliveryMethod,
    })

    // First, try to get fee from service_fees via FastAPI
    try {
      const params: Record<string, string> = {
        service_id: filingType,
        state_code: jurisdiction,
      }
      if (entityType) params.entity_type = entityType
      if (domesticOrForeign) params.domestic_or_foreign = domesticOrForeign
      if (expediteLevel) params.expedite_level = expediteLevel
      if (deliveryMethod) params.delivery_method = deliveryMethod

      const serviceFeeResult = await serverApi.get<any>('/service-fees/lookup', params)

      if (serviceFeeResult && serviceFeeResult.fee) {
        const stateFee = Number(serviceFeeResult.fee)
        const eliteMargin = calculateEliteMargin(filingType, stateFee)
        const totalClientCharge = calculateTotalClientCharge(stateFee, eliteMargin, 0)

        console.log(`[calculate-fee] Returning fee from service_fees:`, {
          stateFee,
          eliteMargin,
          totalClientCharge,
          source: 'service_fees_table',
        })

        return NextResponse.json({
          stateFee,
          eliteMargin,
          totalClientCharge,
          feeBreakdown: {
            baseFee: stateFee,
            additionalFees: [],
            totalStateFee: stateFee,
          },
          source: 'service_fees_table',
        })
      } else {
        console.log(`[calculate-fee] No fee found via FastAPI, falling back to JSON-based resolution`)
      }
    } catch (dbError: any) {
      // If service_fees endpoint fails, fall back to JSON-based resolution
      console.error(`[calculate-fee] Error querying service_fees:`, dbError.message)
      console.log(`[calculate-fee] Falling back to JSON-based fee resolution`)
    }

    // Fall back to JSON-based fee resolution
    const filingRequestForFee: Partial<FilingRequest> = {
      filing_request_id: '', // Not used for fee resolution
      client_id: body.client_id || '',
      filing_type: filingType,
      jurisdiction: jurisdiction,
      entity_type: entityType,
      entity_name: body.entity_name || null,
      domestic_or_foreign: domesticOrForeign,
      expedite_level: body.expedite_level,
      delivery_method: body.delivery_method,
      status: FilingRequestStatus.DRAFT, // Not used for fee resolution
      created_at: new Date(),
      updated_at: new Date(),
    }

    // Resolve fees from JSON files
    console.log(`[calculate-fee] Resolving fees from JSON files...`)
    const feeResolution = await resolveCompleteFee(filingRequestForFee as FilingRequest)

    if (!feeResolution) {
      console.error(`[calculate-fee] JSON-based fee resolution failed - no fee data available`)
      return NextResponse.json(
        { error: 'Fee resolution failed - no fee data available for this combination' },
        { status: 404 }
      )
    }

    console.log(`[calculate-fee] Returning fee from JSON files:`, {
      stateFee: feeResolution.resolvedFee.total_state_fee,
      eliteMargin: feeResolution.eliteMargin,
      totalClientCharge: feeResolution.totalClientCharge,
      source: 'json_files',
    })

    return NextResponse.json({
      stateFee: feeResolution.resolvedFee.total_state_fee,
      eliteMargin: feeResolution.eliteMargin,
      totalClientCharge: feeResolution.totalClientCharge,
      feeBreakdown: {
        baseFee: feeResolution.resolvedFee.base_fee,
        additionalFees: feeResolution.resolvedFee.additional_fees,
        totalStateFee: feeResolution.resolvedFee.total_state_fee,
      },
      source: 'json_files',
    })
  } catch (error: any) {
    console.error('Error calculating fee:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to calculate fee' },
      { status: 500 }
    )
  }
}
