// License-to-Report Mapping Configuration
// All requirements are ANNUAL - due dates are calculated dynamically for any year

export interface StateFilingRequirement {
  licenseName: string
  reportName: string
  dueDateMonth: number // 1-12 (January = 1, December = 12)
  dueDateDay: number // 1-31
  frequency: 'annual'
}

export const STATE_FILING_REQUIREMENTS: StateFilingRequirement[] = [
  {
    licenseName: 'Washington Consumer Loan Company License',
    reportName: 'AAR & CAR Report',
    dueDateMonth: 3, // March
    dueDateDay: 1, // 1st
    frequency: 'annual'
  },
  {
    licenseName: 'West Virginia Mortgage Broker License',
    reportName: 'Mortgage Report',
    dueDateMonth: 3, // March
    dueDateDay: 15, // 15th
    frequency: 'annual'
  },
  {
    licenseName: 'California - DFPI Financing Law License',
    reportName: 'CFL Annual Mortgage Report',
    dueDateMonth: 3,
    dueDateDay: 15,
    frequency: 'annual'
  },
  {
    licenseName: 'California - DRE Real Estate Corporation License Mortgage Loan Originator (MLO) License Endorsement',
    reportName: 'Business Activity Report',
    dueDateMonth: 3,
    dueDateDay: 31,
    frequency: 'annual'
  },
  {
    licenseName: 'Rhode Island Lender License',
    reportName: 'Mortgage Report',
    dueDateMonth: 3,
    dueDateDay: 31,
    frequency: 'annual'
  },
  {
    licenseName: 'South Carolina-DCA Mortgage Broker License',
    reportName: 'Mortgage Log',
    dueDateMonth: 3,
    dueDateDay: 31,
    frequency: 'annual'
  },
  {
    licenseName: 'California - DFPI Financing Law License',
    reportName: 'Holden Report',
    dueDateMonth: 3,
    dueDateDay: 31,
    frequency: 'annual'
  },
  {
    licenseName: 'District of Columbia Mortgage Dual Authority License',
    reportName: 'Annual Mortgage Report',
    dueDateMonth: 4,
    dueDateDay: 1,
    frequency: 'annual'
  },
  {
    licenseName: 'Delaware Lender License',
    reportName: 'Assets Report',
    dueDateMonth: 4,
    dueDateDay: 1,
    frequency: 'annual'
  }
]

/**
 * Get a filing requirement by license name (exact match, case-sensitive)
 */
export function getFilingRequirementByLicenseName(licenseName: string): StateFilingRequirement | undefined {
  return STATE_FILING_REQUIREMENTS.find(req => req.licenseName === licenseName)
}

/**
 * Get all filing requirements for a given license name
 * Note: Some licenses (like California - DFPI Financing Law License) have multiple reports
 */
export function getFilingRequirementsByLicenseName(licenseName: string): StateFilingRequirement[] {
  return STATE_FILING_REQUIREMENTS.filter(req => req.licenseName === licenseName)
}



