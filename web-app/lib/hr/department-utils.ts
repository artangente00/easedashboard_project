import { STANDARD_DEPARTMENTS } from './departments'

/**
 * Normalize department names to standard format
 * Handles common variations and typos
 */
export function normalizeDepartmentName(dept: string | null | undefined): string | null {
  if (!dept) return null
  
  const normalized = dept.trim()
  if (!normalized) return null
  
  // Map common variations to standard names
  const variations: Record<string, string> = {
    'audit and risk': 'Audit & Risk',
    'audit & risk team': 'Audit & Risk',
    'audit and risk team': 'Audit & Risk',
    'client support and success': 'Client Success',
    'client support & success team': 'Client Success',
    'client support and success team': 'Client Success',
    'business development & sales': 'Business Development',
    'business development & sales team': 'Business Development',
    'business development and sales': 'Business Development',
    'business development and sales team': 'Business Development',
    'mcr/state filings': 'State Filings / MCR',
    'mcr state filings': 'State Filings / MCR',
    'mcr/state filings team': 'State Filings / MCR',
    'training': 'Training & Development',
    'training team': 'Training & Development',
    'hr': 'Human Resources',
    'human resources': 'Human Resources',
    'it': 'IT / Technology',
    'information technology': 'IT / Technology',
    'technology': 'IT / Technology',
    'licensing team': 'Licensing',
    'loan auditing team': 'Loan Auditing',
    'marketing review team': 'Marketing Review',
    'nmls auditing team': 'NMLS Auditing',
  }
  
  const lower = normalized.toLowerCase()
  if (variations[lower]) {
    return variations[lower]
  }
  
  // Check if it matches a standard department (case-insensitive)
  const match = STANDARD_DEPARTMENTS.find(
    (std) => std.toLowerCase() === lower
  )
  
  return match || normalized
}

/**
 * Check if a department name is a standard department
 */
export function isStandardDepartment(dept: string | null | undefined): boolean {
  if (!dept) return false
  return STANDARD_DEPARTMENTS.some(
    (std) => std.toLowerCase() === dept.toLowerCase()
  )
}


