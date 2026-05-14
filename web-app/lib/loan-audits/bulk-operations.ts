/**
 * Bulk Operations Helpers for Loan Audits
 */

export interface LoanData {
  loanNumber: string
  applicationDate?: string
  closingDate?: string
  borrowerNames?: string
  occupancy?: string
  brokerName?: string
  brokerNmlsId?: string
  lender?: string
  propertyAddress?: string
  dueDate?: string
  loanOfficerId?: string
  assignedUserId?: string
}

/**
 * Parse CSV content into loan data array
 * Expected CSV format: loan_number,application_date,closing_date,borrower_names,occupancy,broker_name,broker_nmls_id,lender,property_address,due_date
 */
export function parseCSVToLoans(csvContent: string): LoanData[] {
  const lines = csvContent.trim().split('\n')
  if (lines.length < 2) {
    throw new Error('CSV must have at least a header row and one data row')
  }

  const headers = lines[0]!.split(',').map(h => h.trim().toLowerCase())
  const loans: LoanData[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i]!.split(',').map(v => v.trim())
    if (values.length !== headers.length) {
      throw new Error(`Row ${i + 1} has ${values.length} columns, expected ${headers.length}`)
    }

    const loan: LoanData = {
      loanNumber: '',
    }

    headers.forEach((header, index) => {
      const value = values[index]
      if (!value) return

      switch (header) {
        case 'loan_number':
        case 'loan number':
          loan.loanNumber = value
          break
        case 'application_date':
        case 'application date':
          loan.applicationDate = value
          break
        case 'closing_date':
        case 'closing date':
          loan.closingDate = value
          break
        case 'borrower_names':
        case 'borrower names':
          loan.borrowerNames = value
          break
        case 'occupancy':
          loan.occupancy = value
          break
        case 'broker_name':
        case 'broker name':
          loan.brokerName = value
          break
        case 'broker_nmls_id':
        case 'broker nmls id':
          loan.brokerNmlsId = value
          break
        case 'lender':
          loan.lender = value
          break
        case 'property_address':
        case 'property address':
          loan.propertyAddress = value
          break
        case 'due_date':
        case 'due date':
          loan.dueDate = value
          break
      }
    })

    if (!loan.loanNumber) {
      throw new Error(`Row ${i + 1} is missing required loan_number`)
    }

    loans.push(loan)
  }

  return loans
}

/**
 * Round-robin assignment algorithm
 * Distributes audits evenly across team members
 */
export function distributeRoundRobin<T>(
  items: T[],
  assignees: string[]
): Map<string, T[]> {
  if (assignees.length === 0) {
    throw new Error('At least one assignee is required for round-robin distribution')
  }

  const distribution = new Map<string, T[]>()
  assignees.forEach(assignee => distribution.set(assignee, []))

  items.forEach((item, index) => {
    const assigneeIndex = index % assignees.length
    const assignee = assignees[assigneeIndex]!
    distribution.get(assignee)!.push(item)
  })

  return distribution
}

/**
 * Validate loan data
 */
export function validateLoanData(loan: LoanData): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!loan.loanNumber || loan.loanNumber.trim() === '') {
    errors.push('Loan number is required')
  }

  // Validate dates if provided
  if (loan.applicationDate) {
    const date = new Date(loan.applicationDate)
    if (isNaN(date.getTime())) {
      errors.push('Invalid application date format')
    }
  }

  if (loan.closingDate) {
    const date = new Date(loan.closingDate)
    if (isNaN(date.getTime())) {
      errors.push('Invalid closing date format')
    }
  }

  if (loan.dueDate) {
    const date = new Date(loan.dueDate)
    if (isNaN(date.getTime())) {
      errors.push('Invalid due date format')
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate bulk loan data
 */
export function validateBulkLoanData(loans: LoanData[]): {
  valid: boolean
  errors: Array<{ index: number; loanNumber: string; errors: string[] }>
} {
  const allErrors: Array<{ index: number; loanNumber: string; errors: string[] }> = []

  loans.forEach((loan, index) => {
    const validation = validateLoanData(loan)
    if (!validation.valid) {
      allErrors.push({
        index: index + 1, // 1-indexed for user display
        loanNumber: loan.loanNumber || `Row ${index + 1}`,
        errors: validation.errors,
      })
    }
  })

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
  }
}


