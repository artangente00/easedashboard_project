import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export interface Quarter {
  start: Date
  end: Date
  label: string
}

/**
 * Get current quarter dates
 */
export function getCurrentQuarter(): Quarter {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() // 0-11
  
  let quarter: number
  if (month < 3) quarter = 1 // Q1: Jan-Mar
  else if (month < 6) quarter = 2 // Q2: Apr-Jun
  else if (month < 9) quarter = 3 // Q3: Jul-Sep
  else quarter = 4 // Q4: Oct-Dec
  
  const quarterStartMonth = (quarter - 1) * 3
  const start = new Date(year, quarterStartMonth, 1)
  const end = new Date(year, quarterStartMonth + 3, 0) // Last day of quarter
  
  return {
    start,
    end,
    label: `${year}-Q${quarter}`,
  }
}

/**
 * Get quarter for a specific date
 */
export function getQuarterForDate(date: Date): Quarter {
  const year = date.getFullYear()
  const month = date.getMonth()
  
  let quarter: number
  if (month < 3) quarter = 1
  else if (month < 6) quarter = 2
  else if (month < 9) quarter = 3
  else quarter = 4
  
  const quarterStartMonth = (quarter - 1) * 3
  const start = new Date(year, quarterStartMonth, 1)
  const end = new Date(year, quarterStartMonth + 3, 0)
  
  return {
    start,
    end,
    label: `${year}-Q${quarter}`,
  }
}

/**
 * Shuffle array randomly (Fisher-Yates algorithm)
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  return shuffled
}

/**
 * Create quarterly cycles for all eligible clients
 */
export async function createQuarterlyCyclesForClients() {
  const currentQuarter = getCurrentQuarter()
  
  // Get all active clients with loan-audits service and auto-create enabled
  const clients = await prisma.clients.findMany({
    where: {
      is_active: true,
      client_services: {
        some: { service_id: 'loan-audits' }
      },
      loan_audit_auto_create_cycles: true,
      loan_audit_selection_method: {
        not: null,
      },
    },
    include: {
      client_services: {
        where: { service_id: 'loan-audits' }
      },
    },
  })

  const results = {
    cyclesCreated: 0,
    auditsCreated: 0,
    errors: [] as string[],
  }

  for (const client of clients) {
    try {
      // Check if cycle already exists for this quarter
      const existingCycle = await prisma.loan_audit_cycles.findFirst({
        where: {
          client_id: client.id,
          cycle_period_start: currentQuarter.start,
          cycle_period_end: currentQuarter.end,
        },
      })

      if (existingCycle) {
        console.log(`Cycle already exists for ${client.name} - ${currentQuarter.label}`)
        continue
      }

      // Create cycle
      const cycle = await prisma.loan_audit_cycles.create({
        data: {
          client_id: client.id,
          cycle_period_start: currentQuarter.start,
          cycle_period_end: currentQuarter.end,
          cycle_label: currentQuarter.label,
          status: 'PLANNED',
        },
      })

      results.cyclesCreated++

      // Auto-select and create loan audits
      const auditCount = await autoSelectAndCreateLoanAudits(client, cycle, currentQuarter)
      results.auditsCreated += auditCount

    } catch (error: any) {
      const errorMsg = `Error processing ${client.name}: ${error.message}`
      console.error(errorMsg, error)
      results.errors.push(errorMsg)
    }
  }

  return results
}

/**
 * Auto-select and create loan audits based on client configuration
 */
export async function autoSelectAndCreateLoanAudits(
  client: any,
  cycle: any,
  quarter: Quarter
): Promise<number> {
  const method = client.loan_audit_selection_method
  
  if (!method) {
    console.log(`No selection method configured for client ${client.name}`)
    return 0
  }

  // Get closed loans for the quarter that haven't been audited
  const closedLoans = await prisma.closed_loans.findMany({
    where: {
      client_id: client.id,
      closing_date: {
        gte: quarter.start,
        lte: quarter.end,
      },
      audited: false,
    },
    orderBy: {
      closing_date: 'desc',
    },
  })

  if (closedLoans.length === 0) {
    console.log(`No closed loans found for ${client.name} in ${quarter.label}`)
    return 0
  }

  let loansToAudit: any[] = []

  if (method === 'FIXED_COUNT') {
    // Select fixed number (random selection)
    const count = client.loan_audit_fixed_count || 10
    const shuffled = shuffleArray(closedLoans)
    loansToAudit = shuffled.slice(0, Math.min(count, closedLoans.length))
  } else if (method === 'PERCENTAGE') {
    // Calculate percentage
    const percentage = client.loan_audit_percentage || 1.0
    const count = Math.ceil((closedLoans.length * Number(percentage)) / 100)
    const shuffled = shuffleArray(closedLoans)
    loansToAudit = shuffled.slice(0, Math.min(count, closedLoans.length))
  }

  if (loansToAudit.length === 0) {
    return 0
  }

  // Create loan audits in bulk
  const checklistConfig = {
    'Application & Early Disclosures': [
      'intent_to_proceed', 'initial_loan_application', 'e_consent', 'borrower_cert_authorization',
      'privacy_notice', 'anti_steering_disclosure', 'risk_based_pricing_notice',
      'notice_to_home_applicant', 'home_loan_toolkit', 'homeownership_counseling_notice',
    ],
    'TRID & TILA': ['trid_disclosures', 'trid_tolerances', 'right_to_cancel'],
    'Government & State': ['safe_act', 'lo_comp', 'us_patriot_act', 'state_disclosures', 'government_disclosures'],
    'Collateral & Closing': ['initial_escrow_statement', 'amortization_schedule', 'mortgage_insurance', 'security_instrument', 'note', 'final_loan_application'],
  }

  let createdCount = 0

  for (const loan of loansToAudit) {
    try {
      // Create audit
      const audit = await prisma.loan_audits.create({
        data: {
          cycle_id: cycle.id,
          loan_number: loan.loan_number,
          status: 'DRAFT',
          assigned_user_id: null, // Leave unassigned
          closing_date: loan.closing_date,
          application_date: loan.application_date || null,
          borrower_names: loan.borrower_names || null,
          occupancy: loan.occupancy || null,
          broker_name: loan.broker_name || null,
          broker_nmls_id: loan.broker_nmls_id || null,
          lender: loan.lender || null,
          property_address: loan.property_address || null,
        },
      })

      // Create checklist items
      const checklistItems = []
      for (const [category, checkpointIds] of Object.entries(checklistConfig)) {
        for (const checkpointId of checkpointIds) {
          checklistItems.push({
            audit_id: audit.id,
            checkpoint_id: checkpointId,
            category,
            status: 'WAITING' as const,
          })
        }
      }

      await prisma.loan_audit_checklist_items.createMany({
        data: checklistItems,
      })

      // Mark loan as audited and link to cycle/audit
      await prisma.closed_loans.update({
        where: { id: loan.id },
        data: {
          audited: true,
          audit_cycle_id: cycle.id,
          audit_id: audit.id,
        },
      })

      createdCount++
    } catch (error: any) {
      console.error(`Error creating audit for loan ${loan.loan_number}:`, error)
    }
  }

  // Update cycle total_loans_audited count
  await prisma.loan_audit_cycles.update({
    where: { id: cycle.id },
    data: {
      total_loans_audited: {
        increment: createdCount,
      },
    },
  })

  return createdCount
}

/**
 * Create cycle for a specific client (for onboarding mid-quarter)
 */
export async function createCycleForClient(clientId: string, quarter?: Quarter) {
  const targetQuarter = quarter || getCurrentQuarter()
  
  const client = await prisma.clients.findUnique({
    where: { id: clientId },
    include: {
      client_services: {
        where: { service_id: 'loan-audits' }
      },
    },
  })

  if (!client) {
    throw new Error('Client not found')
  }

  if (!client.client_services || client.client_services.length === 0) {
    throw new Error('Client does not have loan-audits service')
  }

  // Check if cycle already exists
  const existingCycle = await prisma.loan_audit_cycles.findFirst({
    where: {
      client_id: clientId,
      cycle_period_start: targetQuarter.start,
      cycle_period_end: targetQuarter.end,
    },
  })

  if (existingCycle) {
    return { cycle: existingCycle, auditsCreated: 0 }
  }

  // Create cycle
  const cycle = await prisma.loan_audit_cycles.create({
    data: {
      client_id: clientId,
      cycle_period_start: targetQuarter.start,
      cycle_period_end: targetQuarter.end,
      cycle_label: targetQuarter.label,
      status: 'PLANNED',
    },
  })

  // Auto-select and create loan audits if configuration exists
  let auditsCreated = 0
  if (client.loan_audit_auto_create_cycles && client.loan_audit_selection_method) {
    auditsCreated = await autoSelectAndCreateLoanAudits(client, cycle, targetQuarter)
  }

  return { cycle, auditsCreated }
}

