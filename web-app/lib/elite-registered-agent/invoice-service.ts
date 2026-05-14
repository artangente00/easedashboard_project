// Invoice Service for Elite Registered Agent
// Handles invoice generation, payment workflow, and status transitions

import {
  Invoice,
  InvoiceStatus,
  BillingItem,
  CreateInvoiceInput,
  FilingRequest,
  RegisteredAgentService,
  FilingType,
  ExpediteLevel,
  DeliveryMethod,
} from '@/lib/types/elite-registered-agent'
import { FilingRequestStatus, BillingItemType } from '@/lib/types/elite-registered-agent'
import { advanceNextBillingDate } from './ra-billing-service'
import { resolveCompleteFee } from './fee-resolution-service'

// ============================================
// INVOICE NUMBER GENERATION
// ============================================

/**
 * Generate a human-readable invoice number
 * Format: INV-YYYY-MMDD-XXXX (e.g., INV-2024-0125-0001)
 * 
 * @param clientId - Optional client ID for uniqueness
 * @param existingInvoiceCount - Optional count of existing invoices for sequence number
 * @returns Invoice number string
 */
export function generateInvoiceNumber(
  clientId?: string,
  existingInvoiceCount?: number
): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const sequence = existingInvoiceCount
    ? String(existingInvoiceCount + 1).padStart(4, '0')
    : '0001'
  
  return `INV-${year}-${month}${day}-${sequence}`
}

/**
 * Calculate invoice totals from billing items
 * 
 * @param billingItems - Array of billing items
 * @param taxRate - Optional tax rate (default 0)
 * @returns Object with subtotal, tax, and total
 */
export function calculateInvoiceTotals(
  billingItems: BillingItem[],
  taxRate: number = 0
): {
  subtotal: number
  tax: number
  total: number
} {
  const subtotal = billingItems.reduce(
    (sum, item) => sum + Number(item.total_amount),
    0
  )
  
  const tax = Math.round(subtotal * taxRate * 100) / 100
  const total = Math.round((subtotal + tax) * 100) / 100
  
  return { subtotal, tax, total }
}

/**
 * Create invoice data from billing items
 * 
 * @param input - Input data for creating invoice
 * @param billingItems - The billing items to include
 * @param existingInvoiceCount - Optional count for invoice number generation
 * @returns Invoice data ready to save
 */
export function createInvoiceData(
  input: CreateInvoiceInput,
  billingItems: BillingItem[],
  existingInvoiceCount?: number
): Omit<Invoice, 'invoice_id' | 'created_at' | 'updated_at'> {
  // Validate that all billing items belong to the same client
  const allSameClient = billingItems.every(
    item => item.client_id === input.client_id
  )
  
  if (!allSameClient) {
    throw new Error('All billing items must belong to the same client')
  }
  
  // Calculate totals if not provided
  const totals = input.subtotal !== undefined
    ? {
        subtotal: input.subtotal,
        tax: input.tax || 0,
        total: input.total || input.subtotal + (input.tax || 0),
      }
    : calculateInvoiceTotals(billingItems, input.tax)
  
  const invoiceNumber = generateInvoiceNumber(input.client_id, existingInvoiceCount)
  
  return {
    client_id: input.client_id,
    invoice_number: invoiceNumber,
    billing_item_ids: input.billing_item_ids,
    subtotal: totals.subtotal,
    tax: totals.tax,
    total: totals.total,
    status: 'DRAFT' as InvoiceStatus,
    issue_date: new Date(),
    due_date: input.due_date,
    paid_date: null,
    notes: input.notes || null,
  }
}

// ============================================
// PAYMENT WORKFLOW
// ============================================

/**
 * Mark invoice as paid and update related entities
 * This is the main function to call when an invoice is paid
 * 
 * @param invoice - The invoice to mark as paid
 * @param billingItems - The billing items linked to the invoice
 * @param filingRequests - Optional filing requests linked to billing items
 * @returns Updated invoice status and related entity updates
 */
export async function markInvoiceAsPaid(
  invoice: Invoice,
  billingItems: BillingItem[],
  filingRequests?: FilingRequest[]
): Promise<{
  invoiceStatus: InvoiceStatus
  filingRequestUpdates: Array<{
    filing_request_id: string
    status: FilingRequestStatus
  }>
  raServiceUpdates: Array<{
    ra_service_id: string
    next_billing_date: Date
  }>
}> {
  const filingRequestUpdates: Array<{
    filing_request_id: string
    status: FilingRequestStatus
  }> = []
  
  const raServiceUpdates: Array<{
    ra_service_id: string
    next_billing_date: Date
  }> = []
  
  // Process each billing item
  for (const item of billingItems) {
    // If linked to a filing request, mark it as READY_FOR_FULFILLMENT
    if (item.filing_request_id) {
      const filingRequest = filingRequests?.find(
        fr => fr.filing_request_id === item.filing_request_id
      )
      
      if (filingRequest && filingRequest.status === 'AWAITING_CLIENT_PAYMENT') {
        filingRequestUpdates.push({
          filing_request_id: item.filing_request_id,
          status: FilingRequestStatus.READY_FOR_FULFILLMENT,
        })
      }
    }
    
    // If linked to an RA service, advance next_billing_date
    if (item.type === BillingItemType.RA_ANNUAL && item.ra_service_id) {
      // Note: In a real implementation, you'd fetch the RA service here
      // For now, we'll return the update that needs to be applied
      // The caller should handle fetching and updating the RA service
      raServiceUpdates.push({
        ra_service_id: item.ra_service_id,
        next_billing_date: new Date(), // Placeholder - actual date should be calculated
      })
    }
  }
  
  return {
    invoiceStatus: 'PAID' as InvoiceStatus,
    filingRequestUpdates,
    raServiceUpdates,
  }
}

/**
 * Create billing items from a filing request
 * 
 * @param filingRequest - The filing request
 * @returns Billing item data ready to save
 */
export function createBillingItemFromFilingRequest(
  filingRequest: FilingRequest
): Omit<BillingItem, 'billing_item_id' | 'created_at' | 'updated_at'> {
  if (!filingRequest.state_fee || !filingRequest.elite_margin || !filingRequest.total_client_charge) {
    throw new Error('Filing request must have fees calculated before creating billing item')
  }
  
  return {
    client_id: filingRequest.client_id,
    filing_request_id: filingRequest.filing_request_id,
    ra_service_id: null,
    invoice_id: null,
    description: `Filing: ${filingRequest.filing_type} - ${filingRequest.jurisdiction}`,
    type: BillingItemType.FILING,
    provider_cost: null,
    state_fee: Number(filingRequest.state_fee),
    elite_margin: Number(filingRequest.elite_margin),
    total_amount: Number(filingRequest.total_client_charge),
  }
}

/**
 * Create billing item for RA annual service
 * If the RA service has a filing_type, calculates actual filing fees using fee resolution
 * Otherwise, uses the default RA annual service fee
 * 
 * @param raService - The RA service
 * @returns Billing item data ready to save
 */
export async function createBillingItemFromRAService(
  raService: RegisteredAgentService
): Promise<Omit<BillingItem, 'billing_item_id' | 'created_at' | 'updated_at'>> {
  // If RA service has a filing type, calculate actual filing fees
  if (raService.filing_type && raService.expedite_level && raService.delivery_method) {
    try {
      // Create a FilingRequest-like object for fee resolution with all required fields
      const filingRequestForFee: Partial<FilingRequest> = {
        filing_request_id: '', // Not used for fee resolution, but required by type
        client_id: raService.client_id,
        filing_type: raService.filing_type,
        jurisdiction: raService.jurisdiction,
        entity_type: raService.entity_type || null,
        entity_name: raService.entity_name || null,
        domestic_or_foreign: raService.domestic_or_foreign || null,
        expedite_level: raService.expedite_level as ExpediteLevel,
        delivery_method: raService.delivery_method as DeliveryMethod,
        status: FilingRequestStatus.DRAFT, // Required by type but not used for fee resolution
        created_at: new Date(),
        updated_at: new Date(),
      }
      
      console.log(
        `🔍 Attempting fee resolution for RA service ${raService.ra_service_id}: ` +
        `Filing Type: ${raService.filing_type}, Jurisdiction: ${raService.jurisdiction}, ` +
        `Entity Type: ${raService.entity_type}, Expedite: ${raService.expedite_level}, Delivery: ${raService.delivery_method}`
      )
      
      // Resolve fees
      const feeResolution = await resolveCompleteFee(filingRequestForFee as FilingRequest)
      
      if (feeResolution) {
        // Use calculated fees
        const stateFee = feeResolution.resolvedFee.total_state_fee
        const eliteMargin = feeResolution.eliteMargin
        const totalAmount = feeResolution.totalClientCharge
        
        console.log(
          `✅ Fee calculated for RA service ${raService.ra_service_id}: ` +
          `State Fee: $${stateFee}, Elite Margin: $${eliteMargin}, Total: $${totalAmount}`
        )
        
        return {
          client_id: raService.client_id,
          filing_request_id: null,
          ra_service_id: raService.ra_service_id,
          invoice_id: null,
          description: `RA Annual Service: ${raService.entity_name} - ${raService.jurisdiction}${raService.dba_name ? ` (DBA: ${raService.dba_name})` : ''}`,
          type: BillingItemType.RA_ANNUAL,
          provider_cost: Number(raService.provider_cost),
          state_fee: stateFee,
          elite_margin: eliteMargin,
          total_amount: totalAmount,
        }
      } else {
        console.error(
          `❌ Fee resolution returned null for RA service ${raService.ra_service_id}. ` +
          `Filing Type: ${raService.filing_type}, Jurisdiction: ${raService.jurisdiction}, ` +
          `Entity Type: ${raService.entity_type}, Expedite: ${raService.expedite_level}, Delivery: ${raService.delivery_method}. ` +
          `This indicates missing fee data. Falling back to default fee $${raService.client_annual_fee}. ` +
          `Please check fee data availability for this filing type/jurisdiction combination.`
        )
        // Fall through to default pricing - but log as error so it's visible
      }
    } catch (feeError: any) {
      console.error(
        `❌ Fee resolution error for RA service ${raService.ra_service_id}:`,
        feeError?.message || feeError,
        `\nStack: ${feeError?.stack || 'N/A'}`
      )
      // Fall through to default pricing
    }
  }
  
  // Default: Use stored RA annual service fee (for services without filing type)
  console.log(
    `ℹ️ Using default fee for RA service ${raService.ra_service_id} ` +
    `(no filing type or missing expedite/delivery method). Default: $${raService.client_annual_fee}`
  )
  return {
    client_id: raService.client_id,
    filing_request_id: null,
    ra_service_id: raService.ra_service_id,
    invoice_id: null,
    description: `RA Annual Service: ${raService.entity_name} - ${raService.jurisdiction}${raService.dba_name ? ` (DBA: ${raService.dba_name})` : ''}`,
    type: BillingItemType.RA_ANNUAL,
    provider_cost: Number(raService.provider_cost),
    state_fee: null,
    elite_margin: Number(raService.elite_margin),
    total_amount: Number(raService.client_annual_fee),
  }
}

/**
 * Calculate due date for invoice
 * Default: 30 days from issue date
 * 
 * @param issueDate - The invoice issue date
 * @param daysUntilDue - Number of days until due (default 30)
 * @returns The due date
 */
export function calculateInvoiceDueDate(
  issueDate: Date = new Date(),
  daysUntilDue: number = 30
): Date {
  const dueDate = new Date(issueDate)
  dueDate.setDate(dueDate.getDate() + daysUntilDue)
  return dueDate
}

