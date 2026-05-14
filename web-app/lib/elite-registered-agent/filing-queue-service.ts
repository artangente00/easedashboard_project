import type {
  RegisteredAgentService,
  FilingQueueItem,
  CreateFilingQueueItemInput,
  UpdateFilingQueueItemInput,
  FilingType,
} from '@/lib/types/elite-registered-agent'
import { FilingQueueStatus } from '@/lib/types/elite-registered-agent'
import {
  getAnnualFilingRule,
  calculateNextAnnualFilingDueDate,
  calculateEarliestFilingDate,
  hasAnnualFiling,
  type RegisteredAgentData,
} from './annual-filing-rules'
import { resolveCompleteFee } from './fee-resolution-service'
import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null

/**
 * Scan all active RA services and create queue items for upcoming annual filings
 * This should be run periodically (e.g., daily or weekly)
 */
export async function scanAndCreateQueueItems(
  daysInAdvance: number = 90
): Promise<FilingQueueItem[]> {
  const today = new Date()
  const futureDate = new Date(today)
  futureDate.setDate(futureDate.getDate() + daysInAdvance)

  // Get all active RA services
  const activeRAServices = await prisma.registered_agent_services.findMany({
    where: {
      status: 'ACTIVE',
    },
    include: {
      clients: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  const createdItems: FilingQueueItem[] = []

  for (const raService of activeRAServices) {
    // Check if this jurisdiction/entity type requires annual filing
    if (!hasAnnualFiling(raService.jurisdiction, raService.entity_type)) {
      continue // Skip if no annual filing required
    }

    const rule = getAnnualFilingRule(raService.jurisdiction, raService.entity_type)
    if (!rule || !rule.hasAnnualFiling) {
      continue
    }

    // Fetch Registered Agent data for this client and jurisdiction
    let raData: RegisteredAgentData | undefined
    try {
      const registeredAgent = await prisma.registered_agents.findFirst({
        where: {
          client_id: raService.client_id,
          state: raService.jurisdiction,
        },
      })

      if (registeredAgent) {
        // Parse notes JSON if it exists
        let parsedData: any = {}
        try {
          if (registeredAgent.notes && registeredAgent.notes.trim().startsWith('{')) {
            parsedData = JSON.parse(registeredAgent.notes)
          }
        } catch (e) {
          // Ignore parse errors
        }

        raData = {
          formation_date: parsedData.formation_date || null,
          registration_date: parsedData.registration_date || null,
          fiscal_year_end_month: parsedData.fiscal_year_end_month || null,
          fiscal_year_end_day: parsedData.fiscal_year_end_day || null,
          biennial_cycle_type: parsedData.biennial_cycle_type || null,
        }
      }
    } catch (error) {
      console.warn(
        `Failed to fetch Registered Agent data for RA service ${raService.ra_service_id}:`,
        error
      )
      // Continue without RA data - will use defaults
    }

    // Calculate next due date with Registered Agent data
    const startedRaOn = new Date(raService.started_ra_on)
    const dueDate = calculateNextAnnualFilingDueDate(rule, startedRaOn, today, raData)

    if (!dueDate) {
      continue
    }

    // Only create queue items for filings due within the specified timeframe
    if (dueDate > futureDate) {
      continue
    }

    // Calculate earliest filing date with Registered Agent data
    const earliestFilingDate = calculateEarliestFilingDate(
      rule,
      dueDate,
      startedRaOn,
      today,
      raData
    ) || dueDate // Fallback to due date if calculation fails

  // Check if a queue item already exists for this RA service and due date
  const existingItem = await prisma.filing_queue.findFirst({
      where: {
        ra_service_id: raService.ra_service_id,
        due_date: dueDate,
        status: {
          in: ['PENDING', 'IN_PREPARATION'],
        },
      },
    })

    if (existingItem) {
      continue // Skip if already queued
    }

  // Create queue item
  const queueItem = await prisma.filing_queue.create({
      data: {
        ra_service_id: raService.ra_service_id,
        filing_type: (rule.filingType || 'PERIODIC_REPORT') as FilingType,
        jurisdiction: raService.jurisdiction,
        entity_name: raService.entity_name,
        entity_type: raService.entity_type,
        due_date: dueDate,
        earliest_filing_date: earliestFilingDate,
        status: 'PENDING',
      },
    })

    createdItems.push(queueItem as FilingQueueItem)
  }

  return createdItems
}

/**
 * Process queue items that are ready for filing (earliest_filing_date <= today)
 * Auto-creates filing_request records
 */
export async function processReadyQueueItems(): Promise<number> {
  const today = new Date()
  const startOfDay = new Date(today.setHours(0, 0, 0, 0))

  // Find queue items ready for processing
  const readyItems = await prisma.filing_queue.findMany({
    where: {
      status: 'PENDING',
      earliest_filing_date: {
        lte: startOfDay,
      },
    },
  })

  let processedCount = 0

  for (const queueItem of readyItems) {
    // Fetch RA service separately
    const raService = await prisma.registered_agent_services.findUnique({
      where: { ra_service_id: queueItem.ra_service_id },
      include: {
        clients: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    if (!raService) {
      console.error(`RA service ${queueItem.ra_service_id} not found for queue item ${queueItem.queue_item_id}`)
      continue
    }

    try {
      // Create filing request
      const filingRequest = await prisma.filing_requests.create({
        data: {
          client_id: raService.client_id,
          filing_type: queueItem.filing_type,
          jurisdiction: queueItem.jurisdiction,
          entity_name: queueItem.entity_name,
          entity_type: queueItem.entity_type,
          domestic_or_foreign: raService.domestic_or_foreign,
          expedite_level: 'STANDARD',
          delivery_method: 'ONLINE',
          status: 'DRAFT',
        },
      })

      // Try to resolve fees
      try {
        const feeResolution = await resolveCompleteFee(filingRequest as any)

        if (feeResolution) {
          await prisma.filing_requests.update({
            where: { filing_request_id: filingRequest.filing_request_id },
            data: {
              fee_scenario_key: feeResolution.resolvedFee.scenario_key,
              state_fee: feeResolution.resolvedFee.total_state_fee,
              elite_margin: feeResolution.eliteMargin,
              total_client_charge: feeResolution.totalClientCharge,
              status: 'PENDING_INTERNAL_APPROVAL',
            },
          })
        }
      } catch (feeError) {
        console.warn(
          `Fee resolution failed for filing request ${filingRequest.filing_request_id}:`,
          feeError
        )
        // Continue with DRAFT status if fee resolution fails
      }

      // Update queue item
      await prisma.filing_queue.update({
        where: { queue_item_id: queueItem.queue_item_id },
        data: {
          status: 'IN_PREPARATION',
          filing_request_id: filingRequest.filing_request_id,
        },
      })

      processedCount++
    } catch (error) {
      console.error(
        `Error processing queue item ${queueItem.queue_item_id}:`,
        error
      )
      // Continue with next item
    }
  }

  return processedCount
}

/**
 * Create a queue item manually
 */
export async function createQueueItem(
  input: CreateFilingQueueItemInput
): Promise<FilingQueueItem> {
  const queueItem = await prisma.filing_queue.create({
    data: {
      ra_service_id: input.ra_service_id,
      filing_type: input.filing_type,
      jurisdiction: input.jurisdiction,
      entity_name: input.entity_name,
      entity_type: input.entity_type,
      due_date: input.due_date,
      earliest_filing_date: input.earliest_filing_date,
      status: 'PENDING',
    },
  })

  return queueItem as FilingQueueItem
}

/**
 * Update a queue item
 */
export async function updateQueueItem(
  queueItemId: string,
  input: UpdateFilingQueueItemInput
): Promise<FilingQueueItem> {
  const queueItem = await prisma.filing_queue.update({
    where: { queue_item_id: queueItemId },
    data: {
      ...(input.status && { status: input.status }),
      ...(input.filing_request_id !== undefined && {
        filing_request_id: input.filing_request_id,
      }),
      updated_at: new Date(),
    },
  })

  return queueItem as FilingQueueItem
}

/**
 * Get queue items with optional filters
 */
export async function getQueueItems(filters?: {
  status?: FilingQueueStatus
  jurisdiction?: string
  dueDateFrom?: Date
  dueDateTo?: Date
  raServiceId?: string
}): Promise<FilingQueueItem[]> {
  const where: any = {}

  if (filters?.status) {
    where.status = filters.status
  }

  if (filters?.jurisdiction) {
    where.jurisdiction = filters.jurisdiction
  }

  if (filters?.raServiceId) {
    where.ra_service_id = filters.raServiceId
  }

  if (filters?.dueDateFrom || filters?.dueDateTo) {
    where.due_date = {}
    if (filters.dueDateFrom) {
      where.due_date.gte = filters.dueDateFrom
    }
    if (filters.dueDateTo) {
      where.due_date.lte = filters.dueDateTo
    }
  }

  // Get queue items with filters
  const queueItems = await prisma.filing_queue.findMany({
    where,
    orderBy: {
      due_date: 'asc',
    },
  })

  return queueItems as FilingQueueItem[]
}

/**
 * Update queue item status when filing request status changes
 */
export async function syncQueueItemWithFilingRequest(
  filingRequestId: string
): Promise<void> {
  const queueItem = await prisma.filing_queue.findFirst({
    where: {
      filing_request_id: filingRequestId,
    },
  })

  if (!queueItem) {
    return
  }

  // Fetch filing request separately
  const filingRequest = await prisma.filing_requests.findUnique({
    where: { filing_request_id: filingRequestId },
    select: { status: true },
  })

  if (!filingRequest) {
    return
  }

  const filingStatus = filingRequest.status

  // Map filing request status to queue item status
  let queueStatus: FilingQueueStatus = queueItem.status as FilingQueueStatus

  if (filingStatus === 'SUBMITTED_TO_STATE') {
    queueStatus = FilingQueueStatus.SUBMITTED
  } else if (filingStatus === 'ACCEPTED') {
    queueStatus = FilingQueueStatus.COMPLETED
  } else if (filingStatus === 'REJECTED') {
    // Keep as IN_PREPARATION or revert to PENDING
    queueStatus = FilingQueueStatus.IN_PREPARATION
  } else if (
    filingStatus === 'IN_PREPARATION' ||
    filingStatus === 'READY_FOR_FULFILLMENT'
  ) {
    queueStatus = FilingQueueStatus.IN_PREPARATION
  }

  if (queueStatus !== queueItem.status) {
    await prisma.filing_queue.update({
      where: { queue_item_id: queueItem.queue_item_id },
      data: {
        status: queueStatus,
      },
    })
  }
}

