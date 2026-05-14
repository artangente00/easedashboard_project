import { STATE_FILING_REQUIREMENTS, StateFilingRequirement } from './state-filings-config'

/**
 * Calculate due date for a state filing requirement for any year
 * @param year - The year (e.g., 2024, 2025, 2030)
 * @param month - Month (1-12, where 1 = January, 12 = December)
 * @param day - Day of month (1-31)
 * @returns Date object for the due date
 * 
 * @example
 * getStateFilingDueDate(2024, 3, 1) // Returns Date for 2024-03-01
 * getStateFilingDueDate(2025, 3, 15) // Returns Date for 2025-03-15
 * getStateFilingDueDate(2030, 4, 1) // Returns Date for 2030-04-01
 */
export function getStateFilingDueDate(year: number, month: number, day: number): Date {
  // month is 1-indexed in config (3 = March), but Date constructor uses 0-indexed (2 = March)
  return new Date(year, month - 1, day)
}

/**
 * Determine if a filing is late
 * A filing is late if:
 * - The due date has passed (dueDate < today)
 * - AND the status is not 'accepted' or 'not_required'
 * 
 * @param dueDate - The due date for the filing
 * @param status - Current status of the filing
 * @returns true if the filing is late, false otherwise
 */
export function computeIsLate(dueDate: Date, status: string): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0) // Reset time to midnight for comparison
  
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)
  
  // Filing is late if due date has passed AND status is not accepted/not_required
  if (due < today) {
    return status !== 'accepted' && status !== 'not_required'
  }
  
  return false
}

/**
 * Match client licenses to filing requirements
 * Returns an array of requirements that match the client's licenses
 * 
 * @param clientLicenses - Array of license objects with license_name field
 * @returns Array of matching requirements with license information
 */
export function matchLicensesToRequirements(
  clientLicenses: Array<{ license_name: string; id?: string; state?: string }>
): Array<{
  requirement: StateFilingRequirement
  licenseName: string
  licenseOrderId?: string
  state?: string
}> {
  const matches: Array<{
    requirement: StateFilingRequirement
    licenseName: string
    licenseOrderId?: string
    state?: string
  }> = []

  for (const license of clientLicenses) {
    // Find all requirements that match this license name (exact match, case-sensitive)
    const matchingRequirements = STATE_FILING_REQUIREMENTS.filter(
      req => req.licenseName === license.license_name
    )

    for (const requirement of matchingRequirements) {
      matches.push({
        requirement,
        licenseName: license.license_name,
        licenseOrderId: license.id,
        state: license.state
      })
    }
  }

  return matches
}

/**
 * Generate filing records for a period based on client licenses
 * This function creates filing records for all licenses that match the requirements
 * 
 * @param clientId - The client ID
 * @param year - The year for the filings
 * @param periodId - The period ID to associate filings with
 * @param clientLicenses - Array of client's company licenses
 * @returns Array of filing data objects ready to be inserted
 */
export function generateFilingsForPeriod(
  clientId: string,
  year: number,
  periodId: string,
  clientLicenses: Array<{ license_name: string; id?: string; state?: string }>
): Array<{
  period_id: string
  client_id: string
  license_name: string
  license_order_id: string | null
  report_name: string
  report_due_date: Date
  status: string
  is_late: boolean
}> {
  const matches = matchLicensesToRequirements(clientLicenses)
  const filings: Array<{
    period_id: string
    client_id: string
    license_name: string
    license_order_id: string | null
    report_name: string
    report_due_date: Date
    status: string
    is_late: boolean
  }> = []

  for (const match of matches) {
    const { requirement, licenseName, licenseOrderId } = match
    
    // Calculate due date for this year
    const dueDate = getStateFilingDueDate(year, requirement.dueDateMonth, requirement.dueDateDay)
    
    // Determine if late (will be false for future dates, but we calculate it anyway)
    const isLate = computeIsLate(dueDate, 'not_started')
    
    filings.push({
      period_id: periodId,
      client_id: clientId,
      license_name: licenseName,
      license_order_id: licenseOrderId || null,
      report_name: requirement.reportName,
      report_due_date: dueDate,
      status: 'not_started',
      is_late: isLate
    })
  }

  return filings
}

/**
 * Get period dates for a given year
 * @param year - The year
 * @returns Object with period_start (Jan 1) and period_end (Dec 31)
 */
export function getPeriodDates(year: number): { periodStart: Date; periodEnd: Date } {
  return {
    periodStart: new Date(year, 0, 1), // January 1
    periodEnd: new Date(year, 11, 31) // December 31
  }
}



