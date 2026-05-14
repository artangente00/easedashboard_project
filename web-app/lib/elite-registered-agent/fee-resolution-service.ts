// Fee Resolution Service for Elite Registered Agent
// Reads from JSON files to resolve state filing fees based on FilingRequest parameters

import {
  FilingRequest,
  FilingType,
  ResolvedFee,
  ExpediteLevel,
  DeliveryMethod,
  DomesticOrForeign,
} from '@/lib/types/elite-registered-agent'
import fs from 'fs'
import path from 'path'

// ============================================
// JSON FILE STRUCTURE (Expected)
// ============================================
// The JSON files should be organized by filing_type and jurisdiction
// Example structure:
// {
//   "jurisdiction": "CA",
//   "filing_type": "CERTIFICATE_OF_AUTHORITY",
//   "scenarios": [
//     {
//       "key": "ca-llc-foreign-standard-online",
//       "entity_type": "LLC",
//       "domestic_or_foreign": "FOREIGN",
//       "expedite_level": "STANDARD",
//       "delivery_method": "ONLINE",
//       "base_fee": 100.00,
//       "additional_fees": [
//         { "description": "Processing fee", "amount": 25.00 }
//       ],
//       "total_state_fee": 125.00,
//       "quote_required": false,
//       "county_level": false,
//       "publication_required": false,
//       "notes": "Standard filing fee"
//     }
//   ]
// }

interface FeeScenario {
  key: string
  entity_type?: string | null
  domestic_or_foreign?: DomesticOrForeign | null
  expedite_level: ExpediteLevel
  delivery_method: DeliveryMethod
  base_fee: number
  additional_fees?: Array<{
    description: string
    amount: number
  }>
  total_state_fee: number
  quote_required?: boolean
  county_level?: boolean
  publication_required?: boolean
  notes?: string
  metadata?: Record<string, any>
}

interface FilingFeeData {
  jurisdiction: string
  filing_type: FilingType
  scenarios: FeeScenario[]
}

// Cache for loaded JSON data
const feeDataCache = new Map<string, FilingFeeData>()

/**
 * Load fee data from JSON file
 * Expected path: /public/data/filing-fees/{filingType}/{jurisdiction}.json
 * 
 * @param filingType - The type of filing
 * @param jurisdiction - The state/jurisdiction code
 * @returns The fee data for the filing type and jurisdiction
 */
async function loadFeeData(
  filingType: FilingType,
  jurisdiction: string
): Promise<FilingFeeData | null> {
  const cacheKey = `${filingType}-${jurisdiction}`
  
  // Check cache first
  if (feeDataCache.has(cacheKey)) {
    return feeDataCache.get(cacheKey)!
  }
  
  try {
    // Normalize jurisdiction to uppercase
    const normalizedJurisdiction = jurisdiction.toUpperCase()
    
    // Normalize filing type to lowercase with hyphens for file names
    const filingTypePath = filingType.toLowerCase().replace(/_/g, '-')
    
    // Determine if we're in a server-side context (Node.js) or client-side (browser)
    const isServerSide = typeof window === 'undefined'
    
    let data: FilingFeeData | null = null
    
    if (isServerSide) {
      // Server-side: Use fs to read from filesystem
      try {
        const filePath = path.join(
          process.cwd(),
          'public',
          'data',
          'filing-fees',
          filingTypePath,
          `${normalizedJurisdiction}.json`
        )
        
        if (!fs.existsSync(filePath)) {
          console.warn(
            `Fee data file not found: ${filePath}`
          )
          return null
        }
        
        const fileContent = fs.readFileSync(filePath, 'utf8')
        data = JSON.parse(fileContent) as FilingFeeData
      } catch (fileError) {
        console.error(`Error reading fee data file for ${filingType} in ${jurisdiction}:`, fileError)
        return null
      }
    } else {
      // Client-side: Use fetch for public files
      try {
        const response = await fetch(
          `/data/filing-fees/${filingTypePath}/${normalizedJurisdiction}.json`
        )
        
        if (!response.ok) {
          console.warn(
            `Fee data not found for ${filingType} in ${jurisdiction}. ` +
            `Expected path: /data/filing-fees/${filingTypePath}/${normalizedJurisdiction}.json`
          )
          return null
        }
        
        data = await response.json() as FilingFeeData
      } catch (fetchError) {
        console.error(`Error fetching fee data for ${filingType} in ${jurisdiction}:`, fetchError)
        return null
      }
    }
    
    // Validate structure
    if (!data || !data.scenarios || !Array.isArray(data.scenarios)) {
      console.error(`Invalid fee data structure for ${filingType} in ${jurisdiction}`)
      return null
    }
    
    // Cache the data
    feeDataCache.set(cacheKey, data)
    
    return data
  } catch (error) {
    console.error(`Error loading fee data for ${filingType} in ${jurisdiction}:`, error)
    return null
  }
}

/**
 * Match a FilingRequest to the best fee scenario
 * 
 * @param request - The filing request
 * @param scenarios - Available fee scenarios
 * @returns The matched scenario or null
 */
function matchScenario(
  request: FilingRequest,
  scenarios: FeeScenario[]
): FeeScenario | null {
  // Score each scenario based on how well it matches
  const scoredScenarios = scenarios.map(scenario => {
    let score = 0
    
    // Exact matches get higher scores
    if (scenario.expedite_level === request.expedite_level) score += 10
    if (scenario.delivery_method === request.delivery_method) score += 10
    
    // Entity type match
    if (scenario.entity_type && request.entity_type) {
      if (scenario.entity_type === request.entity_type) score += 5
    } else if (!scenario.entity_type && !request.entity_type) {
      score += 5 // Both null/undefined is also a match
    }
    
    // Domestic/Foreign match
    if (scenario.domestic_or_foreign && request.domestic_or_foreign) {
      if (scenario.domestic_or_foreign === request.domestic_or_foreign) score += 5
    } else if (!scenario.domestic_or_foreign && !request.domestic_or_foreign) {
      score += 5 // Both null/undefined is also a match
    }
    
    return { scenario, score }
  })
  
  // Sort by score (highest first)
  scoredScenarios.sort((a, b) => b.score - a.score)
  
  // Return the best match (must have at least expedite_level and delivery_method match)
  const bestMatch = scoredScenarios[0]
  if (bestMatch && bestMatch.score >= 20) {
    return bestMatch.scenario
  }
  
  return null
}

/**
 * Resolve fees for a FilingRequest
 * 
 * @param request - The filing request
 * @returns Resolved fee information or null if no match found
 */
export async function resolveFilingFee(
  request: FilingRequest
): Promise<ResolvedFee | null> {
  // Load fee data for this filing type and jurisdiction
  const feeData = await loadFeeData(request.filing_type, request.jurisdiction)
  
  if (!feeData) {
    console.warn(
      `No fee data available for ${request.filing_type} in ${request.jurisdiction}`
    )
    return null
  }
  
  // Match the request to a scenario
  const matchedScenario = matchScenario(request, feeData.scenarios)
  
  if (!matchedScenario) {
    console.warn(
      `No matching fee scenario found for ${request.filing_type} in ${request.jurisdiction} ` +
      `with expedite=${request.expedite_level}, delivery=${request.delivery_method}`
    )
    return null
  }
  
  // Build resolved fee object
  const resolvedFee: ResolvedFee = {
    base_fee: matchedScenario.base_fee,
    additional_fees: matchedScenario.additional_fees || [],
    total_state_fee: matchedScenario.total_state_fee,
    quote_required: matchedScenario.quote_required || false,
    county_level: matchedScenario.county_level || false,
    publication_required: matchedScenario.publication_required || false,
    scenario_key: matchedScenario.key,
    metadata: matchedScenario.metadata,
  }
  
  return resolvedFee
}

/**
 * Calculate Elite margin for a filing
 * For now, this is a placeholder. Later, this can be:
 * - A fixed percentage
 * - A configurable margin per filing type
 * - A tiered margin based on client tier
 * 
 * @param filingType - The type of filing
 * @param stateFee - The state fee amount
 * @returns The Elite margin amount
 */
export function calculateEliteMargin(
  filingType: FilingType,
  stateFee: number
): number {
  // Placeholder: Simple percentage-based margin
  // TODO: Make this configurable per filing type
  const marginPercentage = 0.25 // 25% margin
  
  return Math.round(stateFee * marginPercentage * 100) / 100
}

/**
 * Calculate total client charge
 * 
 * @param stateFee - The state fee
 * @param eliteMargin - The Elite margin
 * @param additionalFees - Any additional fees (publication, county, etc.)
 * @returns Total amount to charge the client
 */
export function calculateTotalClientCharge(
  stateFee: number,
  eliteMargin: number,
  additionalFees: number = 0
): number {
  return Math.round((stateFee + eliteMargin + additionalFees) * 100) / 100
}

/**
 * Resolve fees and calculate all charges for a FilingRequest
 * This is the main function to use when creating a filing request
 * 
 * @param request - The filing request
 * @returns Complete fee breakdown or null if resolution fails
 */
export async function resolveCompleteFee(
  request: FilingRequest
): Promise<{
  resolvedFee: ResolvedFee
  eliteMargin: number
  totalClientCharge: number
} | null> {
  const resolvedFee = await resolveFilingFee(request)
  
  if (!resolvedFee) {
    return null
  }
  
  const eliteMargin = calculateEliteMargin(request.filing_type, resolvedFee.total_state_fee)
  
  // Calculate additional fees from resolved fee
  const additionalFees = resolvedFee.additional_fees.reduce(
    (sum, fee) => sum + fee.amount,
    0
  )
  
  const totalClientCharge = calculateTotalClientCharge(
    resolvedFee.total_state_fee,
    eliteMargin,
    additionalFees
  )
  
  return {
    resolvedFee,
    eliteMargin,
    totalClientCharge,
  }
}



