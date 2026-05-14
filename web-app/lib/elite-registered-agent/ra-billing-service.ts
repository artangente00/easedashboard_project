// RA Billing Service for Elite Registered Agent
// Handles Registered Agent Annual Service billing and next_billing_date calculations

import {
  RegisteredAgentService,
  RABillingAnchorType,
  CreateRAServiceInput,
  RAServiceStatus,
} from '@/lib/types/elite-registered-agent'
import { serverApi } from '@/lib/api-client'

// ============================================
// CONSTANTS
// ============================================

export const RA_PROVIDER_COST = 45.00
export const RA_ELITE_MARGIN = 80.00
export const RA_CLIENT_ANNUAL_FEE = 125.00

// ============================================
// NEXT BILLING DATE CALCULATION
// ============================================

/**
 * Calculate next billing date based on billing anchor type
 *
 * @param startedRaOn - Date when Elite became RA for the entity
 * @param billingAnchorType - Type of billing anchor (ANNIVERSARY, FIXED_MONTH_DAY, ANNUAL_REPORT)
 * @param billingAnchorValue - Optional value (e.g., "01-15" for fixed month/day)
 * @param currentDate - Optional current date for testing (defaults to today)
 * @returns The next billing date
 */
export function calculateNextBillingDate(
  startedRaOn: Date,
  billingAnchorType: RABillingAnchorType,
  billingAnchorValue?: string | null,
  currentDate: Date = new Date()
): Date {
  const startedDate = new Date(startedRaOn)
  const today = new Date(currentDate)

  switch (billingAnchorType) {
    case RABillingAnchorType.ANNIVERSARY: {
      // Use the anniversary of started_ra_on
      const nextBilling = new Date(startedDate)
      nextBilling.setFullYear(today.getFullYear())

      // If the anniversary has already passed this year, move to next year
      if (nextBilling < today) {
        nextBilling.setFullYear(today.getFullYear() + 1)
      }

      return nextBilling
    }

    case RABillingAnchorType.FIXED_MONTH_DAY: {
      // Use a fixed month and day (e.g., "01-15" for January 15)
      if (!billingAnchorValue) {
        // Fallback to anniversary if no value provided
        return calculateNextBillingDate(
          startedRaOn,
          RABillingAnchorType.ANNIVERSARY,
          null,
          currentDate
        )
      }

      const [monthStr, dayStr] = billingAnchorValue.split('-')
      const month = parseInt(monthStr ?? '', 10) - 1 // JavaScript months are 0-indexed
      const day = parseInt(dayStr ?? '', 10)

      const nextBilling = new Date(today.getFullYear(), month, day)

      // If the date has already passed this year, move to next year
      if (nextBilling < today) {
        nextBilling.setFullYear(today.getFullYear() + 1)
      }

      return nextBilling
    }

    case RABillingAnchorType.ANNUAL_REPORT: {
      // TODO: This would need to integrate with annual report due dates
      // For now, fallback to anniversary
      return calculateNextBillingDate(
        startedRaOn,
        RABillingAnchorType.ANNIVERSARY,
        null,
        currentDate
      )
    }

    default: {
      // Default to anniversary
      return calculateNextBillingDate(
        startedRaOn,
        RABillingAnchorType.ANNIVERSARY,
        null,
        currentDate
      )
    }
  }
}

/**
 * Advance next billing date by one year
 * Called after an RA service term is billed and paid
 *
 * @param currentNextBillingDate - The current next_billing_date
 * @returns The new next_billing_date (one year later)
 */
export function advanceNextBillingDate(
  currentNextBillingDate: Date
): Date {
  const nextDate = new Date(currentNextBillingDate)
  nextDate.setFullYear(nextDate.getFullYear() + 1)
  return nextDate
}

/**
 * Create a new RA service with calculated next billing date
 *
 * @param input - Input data for creating RA service
 * @returns RA service data with calculated next_billing_date
 */
export function createRAServiceData(
  input: CreateRAServiceInput
): Omit<RegisteredAgentService, 'ra_service_id' | 'created_at' | 'updated_at'> {
  const billingAnchorType = input.billing_anchor_type || RABillingAnchorType.ANNIVERSARY

  const nextBillingDate = calculateNextBillingDate(
    input.started_ra_on,
    billingAnchorType,
    input.billing_anchor_value
  )

  return {
    client_id: input.client_id,
    entity_name: input.entity_name,
    entity_type: input.entity_type,
    jurisdiction: input.jurisdiction,
    domestic_or_foreign: input.domestic_or_foreign,
    provider_cost: RA_PROVIDER_COST,
    elite_margin: RA_ELITE_MARGIN,
    client_annual_fee: RA_CLIENT_ANNUAL_FEE,
    billing_cycle: 'ANNUAL',
    started_ra_on: input.started_ra_on,
    billing_anchor_type: billingAnchorType,
    billing_anchor_value: input.billing_anchor_value || null,
    next_billing_date: nextBillingDate,
    status: RAServiceStatus.PENDING,
    filing_type: input.filing_type,
    dba_name: input.dba_name || null,
    expedite_level: input.expedite_level,
    delivery_method: input.delivery_method,
    notes: input.notes || null,
    task_id: input.task_id || null,
  }
}

/**
 * Get RA services that are due for billing
 *
 * @param services - Array of RA services
 * @param currentDate - Optional current date for testing
 * @returns Services that should be billed (next_billing_date <= current date)
 */
export function getRAServicesDueForBilling(
  services: RegisteredAgentService[],
  currentDate: Date = new Date()
): RegisteredAgentService[] {
  return services.filter(
    service =>
      service.status === 'ACTIVE' &&
      new Date(service.next_billing_date) <= currentDate
  )
}

/**
 * Check if an RA service is due for billing
 *
 * @param service - The RA service
 * @param currentDate - Optional current date for testing
 * @returns True if the service is due for billing
 */
export function isRAServiceDueForBilling(
  service: RegisteredAgentService,
  currentDate: Date = new Date()
): boolean {
  return (
    service.status === 'ACTIVE' &&
    new Date(service.next_billing_date) <= currentDate
  )
}

// ============================================
// BILLING PROCESSING (NO ANNUAL FILING)
// ============================================

/**
 * Process billing for RA services that are due and don't require annual filing
 * Creates billing items and advances next_billing_date
 *
 * @param raServiceId - The RA service ID to process
 * @returns Created billing item ID and updated next_billing_date
 */
export async function processRABillingForNoFiling(
  raServiceId: string
): Promise<{
  billingItemId: string
  nextBillingDate: Date
}> {
  const { hasAnnualFiling } = await import('./annual-filing-rules')

  // Get RA service
  const raService = await serverApi.get(`/elite-ra/ra-services/${raServiceId}`)

  if (!raService) {
    throw new Error(`RA service ${raServiceId} not found`)
  }

  if (raService.status !== 'ACTIVE') {
    throw new Error(`RA service ${raServiceId} is not active`)
  }

  // Check if annual filing is required
  if (hasAnnualFiling(raService.jurisdiction, raService.entity_type)) {
    throw new Error(
      `RA service ${raServiceId} requires annual filing - use processRABillingWithFiling instead`
    )
  }

  // Check if due for billing
  const today = new Date()
  const nextBillingDate = new Date(raService.next_billing_date)
  if (nextBillingDate > today) {
    throw new Error(`RA service ${raServiceId} is not yet due for billing`)
  }

  // Create billing item
  const billingItem = await serverApi.post('/elite-ra/billing-items', {
    client_id: raService.client_id,
    ra_service_id: raService.ra_service_id,
    description: `RA Annual Service: ${raService.entity_name} - ${raService.jurisdiction}`,
    type: 'RA_ANNUAL',
    provider_cost: raService.provider_cost,
    state_fee: null,
    elite_margin: raService.elite_margin,
    total_amount: raService.client_annual_fee,
  })

  // Advance next_billing_date by one year
  const newNextBillingDate = advanceNextBillingDate(nextBillingDate)

  // Update RA service next_billing_date
  await serverApi.patch(`/elite-ra/ra-services/${raServiceId}`, {
    next_billing_date: newNextBillingDate.toISOString(),
  })

  return {
    billingItemId: billingItem.billing_item_id,
    nextBillingDate: newNextBillingDate,
  }
}

/**
 * Process billing for all RA services due for billing (no annual filing)
 * This should be run periodically (e.g., daily)
 *
 * @param currentDate - Optional current date for testing
 * @returns Array of processed services
 */
export async function processAllRABillingForNoFiling(
  currentDate: Date = new Date()
): Promise<Array<{
  raServiceId: string
  billingItemId: string
  nextBillingDate: Date
}>> {
  const { hasAnnualFiling } = await import('./annual-filing-rules')

  // Get all active RA services due for billing
  const dueServices = await serverApi.get('/elite-ra/ra-services', {
    status: 'ACTIVE',
    next_billing_date_lte: currentDate.toISOString(),
  })

  const servicesList = Array.isArray(dueServices) ? dueServices : (dueServices.data || dueServices.items || [])

  const processed: Array<{
    raServiceId: string
    billingItemId: string
    nextBillingDate: Date
  }> = []

  for (const service of servicesList) {
    // Skip if annual filing is required
    if (hasAnnualFiling(service.jurisdiction, service.entity_type)) {
      continue
    }

    try {
      const result = await processRABillingForNoFiling(service.ra_service_id)
      processed.push({
        raServiceId: service.ra_service_id,
        ...result,
      })
    } catch (error) {
      console.error(
        `Error processing RA billing for service ${service.ra_service_id}:`,
        error
      )
      // Continue with next service
    }
  }

  return processed
}

// ============================================
// BILLING PROCESSING (WITH ANNUAL FILING)
// ============================================

/**
 * Process billing for RA service when annual filing is prepared/submitted
 * Creates billing items for both filing fee and RA annual fee
 * Advances next_billing_date to next year's filing due date
 *
 * @param filingRequestId - The filing request ID
 * @param raServiceId - The RA service ID
 * @returns Created billing item IDs and updated next_billing_date
 */
export async function processRABillingWithFiling(
  filingRequestId: string,
  raServiceId: string
): Promise<{
  filingBillingItemId: string
  raBillingItemId: string
  nextBillingDate: Date
}> {
  const {
    getAnnualFilingRule,
    calculateNextAnnualFilingDueDate,
  } = await import('./annual-filing-rules')

  // Get filing request
  const filingRequest = await serverApi.get(`/elite-ra/filing-requests/${filingRequestId}`)

  if (!filingRequest) {
    throw new Error(`Filing request ${filingRequestId} not found`)
  }

  // Get RA service
  const raService = await serverApi.get(`/elite-ra/ra-services/${raServiceId}`)

  if (!raService) {
    throw new Error(`RA service ${raServiceId} not found`)
  }

  if (raService.status !== 'ACTIVE') {
    throw new Error(`RA service ${raServiceId} is not active`)
  }

  // Verify the filing request is linked to this RA service
  if (filingRequest.client_id !== raService.client_id) {
    throw new Error(
      `Filing request ${filingRequestId} does not belong to the same client as RA service ${raServiceId}`
    )
  }

  // Check if billing items already exist for this filing request and RA service
  const existingBillingItems = await serverApi.get('/elite-ra/billing-items', {
    filing_request_id: filingRequestId,
    ra_service_id: raServiceId,
  })

  const existingItems = Array.isArray(existingBillingItems)
    ? existingBillingItems
    : (existingBillingItems.data || existingBillingItems.items || [])

  const existingFilingItem = existingItems.find((item: any) => item.type === 'FILING')
  const existingRAItem = existingItems.find(
    (item: any) => item.type === 'RA_ANNUAL' && item.ra_service_id === raServiceId
  )

  // Create filing billing item if it doesn't exist
  let filingBillingItemId: string
  if (existingFilingItem) {
    filingBillingItemId = existingFilingItem.billing_item_id
  } else {
    if (
      !filingRequest.state_fee ||
      !filingRequest.elite_margin ||
      !filingRequest.total_client_charge
    ) {
      throw new Error(
        `Filing request ${filingRequestId} must have fees calculated before creating billing item`
      )
    }

    const filingItem = await serverApi.post('/elite-ra/billing-items', {
      client_id: filingRequest.client_id,
      filing_request_id: filingRequest.filing_request_id,
      ra_service_id: raService.ra_service_id,
      description: `Filing: ${filingRequest.filing_type} - ${filingRequest.jurisdiction}`,
      type: 'FILING',
      provider_cost: null,
      state_fee: filingRequest.state_fee,
      elite_margin: filingRequest.elite_margin,
      total_amount: filingRequest.total_client_charge,
    })
    filingBillingItemId = filingItem.billing_item_id
  }

  // Create RA annual billing item if it doesn't exist
  let raBillingItemId: string
  if (existingRAItem) {
    raBillingItemId = existingRAItem.billing_item_id
  } else {
    const raItem = await serverApi.post('/elite-ra/billing-items', {
      client_id: raService.client_id,
      filing_request_id: filingRequest.filing_request_id,
      ra_service_id: raService.ra_service_id,
      description: `RA Annual Service: ${raService.entity_name} - ${raService.jurisdiction}`,
      type: 'RA_ANNUAL',
      provider_cost: raService.provider_cost,
      state_fee: null,
      elite_margin: raService.elite_margin,
      total_amount: raService.client_annual_fee,
    })
    raBillingItemId = raItem.billing_item_id
  }

  // Calculate next billing date based on next year's filing due date
  const rule = getAnnualFilingRule(raService.jurisdiction, raService.entity_type)
  const today = new Date()
  const startedRaOn = new Date(raService.started_ra_on)

  let newNextBillingDate: Date
  if (rule && rule.hasAnnualFiling) {
    // Calculate next year's filing due date
    const currentDueDate = calculateNextAnnualFilingDueDate(rule, startedRaOn, today)
    if (currentDueDate) {
      // Move to next year
      newNextBillingDate = new Date(currentDueDate)
      newNextBillingDate.setFullYear(newNextBillingDate.getFullYear() + 1)
    } else {
      // Fallback to advancing current next_billing_date by one year
      newNextBillingDate = advanceNextBillingDate(
        new Date(raService.next_billing_date)
      )
    }
  } else {
    // Fallback to advancing current next_billing_date by one year
    newNextBillingDate = advanceNextBillingDate(
      new Date(raService.next_billing_date)
    )
  }

  // Update RA service next_billing_date
  await serverApi.patch(`/elite-ra/ra-services/${raServiceId}`, {
    next_billing_date: newNextBillingDate.toISOString(),
  })

  return {
    filingBillingItemId,
    raBillingItemId,
    nextBillingDate: newNextBillingDate,
  }
}

/**
 * Hook to be called when a filing request status changes to IN_PREPARATION or SUBMITTED_TO_STATE
 * This will create billing items for both filing fee and RA annual fee
 *
 * @param filingRequestId - The filing request ID
 */
export async function handleFilingRequestStatusChange(
  filingRequestId: string
): Promise<void> {
  // Get filing request
  const filingRequest = await serverApi.get(`/elite-ra/filing-requests/${filingRequestId}`)

  if (!filingRequest) {
    return
  }

  // Only process if status is IN_PREPARATION or SUBMITTED_TO_STATE
  if (
    filingRequest.status !== 'IN_PREPARATION' &&
    filingRequest.status !== 'SUBMITTED_TO_STATE'
  ) {
    return
  }

  // Check if this filing request is linked to an RA service via queue
  const queueItems = await serverApi.get('/elite-ra/filing-queue', {
    filing_request_id: filingRequestId,
  })

  const queueList = Array.isArray(queueItems) ? queueItems : (queueItems.data || queueItems.items || [])
  const queueItem = queueList[0]

  if (!queueItem) {
    // Not linked to RA service, skip RA billing
    return
  }

  // Check if annual filing is required for this jurisdiction/entity type
  const { hasAnnualFiling } = await import('./annual-filing-rules')
  const raService = await serverApi.get(`/elite-ra/ra-services/${queueItem.ra_service_id}`)

  if (!raService) {
    return
  }

  if (!hasAnnualFiling(raService.jurisdiction, raService.entity_type)) {
    // No annual filing required, skip
    return
  }

  // Process billing
  try {
    await processRABillingWithFiling(filingRequestId, queueItem.ra_service_id)
  } catch (error) {
    console.error(
      `Error processing RA billing with filing for request ${filingRequestId}:`,
      error
    )
    // Don't throw - allow filing request status to update
  }
}
