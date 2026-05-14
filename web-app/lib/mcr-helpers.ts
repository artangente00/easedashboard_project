// MCR Helper Functions

export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4'

export interface QuarterDates {
  periodStart: Date
  periodEnd: Date
  dueDate: Date
}

/**
 * Get quarter dates for a given year and quarter
 * Q1: Jan 1 - Mar 31, Due: May 15 (45 days after Mar 31)
 * Q2: Apr 1 - Jun 30, Due: Aug 14 (45 days after Jun 30)
 * Q3: Jul 1 - Sep 30, Due: Nov 14 (45 days after Sep 30)
 * Q4: Oct 1 - Dec 31, Due: Feb 14 (45 days after Dec 31)
 */
export function getQuarterDates(year: number, quarter: Quarter): QuarterDates {
  let periodStart: Date
  let periodEnd: Date
  
  switch (quarter) {
    case 'Q1':
      periodStart = new Date(year, 0, 1) // Jan 1
      periodEnd = new Date(year, 2, 31) // Mar 31
      break
    case 'Q2':
      periodStart = new Date(year, 3, 1) // Apr 1
      periodEnd = new Date(year, 5, 30) // Jun 30
      break
    case 'Q3':
      periodStart = new Date(year, 6, 1) // Jul 1
      periodEnd = new Date(year, 8, 30) // Sep 30
      break
    case 'Q4':
      periodStart = new Date(year, 9, 1) // Oct 1
      periodEnd = new Date(year, 11, 31) // Dec 31
      break
  }
  
  // Due date is 45 days after period end
  const dueDate = new Date(periodEnd)
  dueDate.setDate(dueDate.getDate() + 45)
  
  return {
    periodStart,
    periodEnd,
    dueDate
  }
}

/**
 * Compute isLate flag for a filing
 * isLate = (today > dueDate && status != "accepted" && status != "not_required")
 */
export function computeIsLate(
  dueDate: Date,
  status: string,
  filedDate?: Date | null
): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)
  
  // If accepted or not required, never late
  if (status === 'accepted' || status === 'not_required') {
    return false
  }
  
  // If today is past due date, it's late
  return today > due
}

/**
 * Validate status change
 */
export function validateStatusChange(
  newStatus: string,
  currentStatus: string,
  dueDate: Date,
  filedDate?: Date | null,
  confirmationNumber?: string | null
): { valid: boolean; error?: string } {
  // If changing to filed_pending_acceptance, require filedDate
  if (newStatus === 'filed_pending_acceptance' && !filedDate) {
    return {
      valid: false,
      error: 'Filed date is required when status is "Filed – Pending Acceptance"'
    }
  }
  
  // If changing to accepted, suggest confirmationNumber (but don't require)
  if (newStatus === 'accepted' && !confirmationNumber) {
    // Warning but not blocking
    return { valid: true }
  }
  
  // If changing to not_required, isLate should be false
  if (newStatus === 'not_required') {
    return { valid: true }
  }
  
  return { valid: true }
}

/**
 * Get all quarters for a year
 */
export function getAllQuarters(): Quarter[] {
  return ['Q1', 'Q2', 'Q3', 'Q4']
}

/**
 * Get current quarter based on today's date
 * Returns quarter string: 'Q1', 'Q2', 'Q3', or 'Q4'
 */
export function getCurrentQuarter(): Quarter {
  const now = new Date()
  const month = now.getMonth() // 0-11 (Jan = 0, Dec = 11)
  
  if (month < 3) return 'Q1' // Jan-Mar
  if (month < 6) return 'Q2' // Apr-Jun
  if (month < 9) return 'Q3' // Jul-Sep
  return 'Q4' // Oct-Dec
}

/**
 * Check if a quarter has ended
 */
export function hasQuarterEnded(periodEnd: Date): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const end = new Date(periodEnd)
  end.setHours(0, 0, 0, 0)
  return today > end
}

/**
 * Should reset status to not_started for a new quarter
 * Only reset if status is still 'not_started' or if quarter just ended
 */
export function shouldResetStatus(
  periodEnd: Date,
  currentStatus: string,
  createdAt: Date
): boolean {
  // If quarter has ended and filing hasn't progressed, reset
  if (hasQuarterEnded(periodEnd)) {
    // Only reset if still in initial states
    const resetStates = ['not_started', 'not_required']
    return resetStates.includes(currentStatus)
  }
  return false
}





