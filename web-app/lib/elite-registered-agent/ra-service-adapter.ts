import type {
  RegisteredAgentService,
  RAAnnualService,
  PeriodicReportRule,
  BillingAnchorStrategy,
} from '@/lib/types/elite-registered-agent'
import { getNextPeriodicReportDueDate, getNextRABillingDate } from './ra-service-helpers'
import { getPeriodicReportRule } from './mock-data'

/**
 * Adapter function to convert RegisteredAgentService (database model) to RAAnnualService (UI model)
 */
export function adaptRAServiceToUI(
  dbService: RegisteredAgentService & {
    clients?: { id: string; name: string | null } | null
    billing_items?: Array<{ created_at: Date }> | null
  }
): RAAnnualService {
  // Map status
  let status: 'Active' | 'Inactive' | 'Cancelled'
  switch (dbService.status) {
    case 'ACTIVE':
      status = 'Active'
      break
    case 'CANCELLED':
      status = 'Cancelled'
      break
    case 'PENDING':
    case 'SUSPENDED':
    default:
      status = 'Inactive'
      break
  }

  // Get periodic report rule for this jurisdiction/entity type
  const rule = getPeriodicReportRule(dbService.jurisdiction, dbService.entity_type)
  
  // Calculate next periodic report due date
  const today = new Date()
  const startedRaOn = new Date(dbService.started_ra_on)
  const nextPeriodicReportDueDate = rule
    ? getNextPeriodicReportDueDate(rule, startedRaOn, today)
    : null

  // Determine billing anchor strategy
  const billingAnchorStrategy: BillingAnchorStrategy =
    rule?.hasPeriodicReport ? 'linked_to_periodic_report' : 'independent'

  // Get last billed date from most recent billing item
  const lastBilledDate =
    dbService.billing_items && dbService.billing_items.length > 0
      ? new Date(dbService.billing_items[0]!.created_at).toISOString()
      : null

  // Map to UI model
  return {
    id: dbService.ra_service_id,
    clientId: dbService.client_id,
    entityId: null, // Not stored in database currently
    entityName: dbService.entity_name,
    jurisdiction: dbService.jurisdiction,
    entityType: dbService.entity_type,
    status,
    annualFee: Number(dbService.client_annual_fee),
    hardCost: Number(dbService.provider_cost),
    currency: 'USD',
    billingFrequency: 'annual',
    billingAnchorStrategy,
    nextPeriodicReportDueDate: nextPeriodicReportDueDate?.toISOString() || null,
    nextRABillingDate: new Date(dbService.next_billing_date).toISOString(),
    lastBilledDate,
    createdAt: new Date(dbService.created_at).toISOString(),
    updatedAt: new Date(dbService.updated_at).toISOString(),
  }
}

/**
 * Adapt an array of RegisteredAgentService records to RAAnnualService array
 */
export function adaptRAServicesToUI(
  dbServices: Array<
    RegisteredAgentService & {
      clients?: { id: string; name: string | null } | null
      billing_items?: Array<{ created_at: Date }> | null
    }
  >
): RAAnnualService[] {
  return dbServices.map(adaptRAServiceToUI)
}



