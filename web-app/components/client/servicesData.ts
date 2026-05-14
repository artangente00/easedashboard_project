// Shared services data and utilities

export interface Service {
  id: string
  name: string
  description?: string
}

export const allServicesList: Service[] = [
  // Previous Audits and Assessments (operational) - using IDs that match routing
  { id: 'bsa-risk', name: 'BSA Risk Assessment', description: 'Bank Secrecy Act risk assessment and compliance tracking' },
  { id: 'bond-audit', name: 'Bond Audit', description: 'Comprehensive bond audit and compliance review' },
  { id: 'branch-team-mapping', name: 'Branch & Team Mapping Module', description: 'Map and manage branch locations and team structures' },
  { id: 'it-security-risk', name: 'IT Security Risk Assessment', description: 'Information technology security risk evaluation and assessment' },
  { id: 'training-audit', name: 'Training Audit', description: 'Training audit and compliance review' },
  
  // New Services
  { id: 'compliance-huddle', name: 'Compliance Huddle' },
  { id: 'policies-procedures', name: 'Policies and Procedures' },
  { id: 'company-licensing', name: 'Company Licensing Orders' },
  { id: 'mlo-licensing', name: 'MLO Licensing' },
  { id: 'mlo-training', name: 'MLO Training' },
  { id: 'lms-training', name: 'LMS Training', description: 'Learning Management System training and compliance tracking' },
  { id: 'mlo-compensation-audit', name: 'MLO Compensation Audit', description: 'Mortgage Loan Originator compensation audit and compliance review' },
  { id: 'mortgage-call-report', name: 'Mortgage Call Report' },
  { id: 'state-filings', name: 'State Filings' },
  { id: 'loan-audits', name: 'Loan Audits' },
  { id: 'examinations', name: 'Examinations' },
  { id: 'compliance-committee', name: 'Compliance Committee' },
  { id: 'i9-audit', name: 'I9 Audit', description: 'I-9 Employment Eligibility Verification audit and compliance review' },
  { id: 'marketing-reviews', name: 'Marketing Reviews' },
  { id: 'pipeline-management', name: 'Pipeline Management' },
  { id: 'bsa-aml-ofac-audit', name: 'BSA/AML & OFAC Audit' },
  { id: 'glba-it-security', name: 'GLBA / IT Security Assessment' },
  { id: 'compliance-blueprint', name: 'Compliance Blueprint Assessment' },
  { id: 'registered-agent', name: 'Registered Agent Services' },
  { id: 'additional-services', name: 'Additional Services' },
  { id: 'suspicious-activity-tracker', name: 'Suspicious Activity Tracker', description: 'Track and manage suspicious activity reports and monitoring' },
  { id: 'consumer-complaint-tracker', name: 'Consumer Complaint Tracker', description: 'Track and manage consumer complaints and resolutions' },
  { id: 'vendor-management-tool', name: 'Vendor Management Tool', description: 'Manage and track vendor relationships, contracts, and compliance' },
  { id: 'audit-hound', name: 'Audit Hound', description: 'Comprehensive audit tracking and management service' },
]

// Validate service IDs exist in allServicesList
export function validateServiceIds(ids: string[]): { valid: boolean; invalidIds: string[] } {
  const validIds = new Set(allServicesList.map(s => s.id))
  const invalidIds = ids.filter(id => !validIds.has(id))
  return {
    valid: invalidIds.length === 0,
    invalidIds
  }
}

// Get selected services for a client from API.
export async function getSelectedServices(clientId: string): Promise<string[]> {
  if (typeof window === 'undefined') {
    // SSR — services load client-side.
    return []
  }

  try {
    const timestamp = Date.now()
    const response = await fetch(`/api/clients/${clientId}/services?t=${timestamp}`)
    if (response.ok) {
      const data = await response.json()
      const serviceIds: string[] = data.serviceIds || []
      const validation = validateServiceIds(serviceIds)
      if (!validation.valid) {
        console.warn(
          `Filtering out invalid service IDs for client ${clientId}:`,
          validation.invalidIds,
        )
        const validIds = new Set(allServicesList.map((s) => s.id))
        return serviceIds.filter((id) => validIds.has(id))
      }
      return serviceIds
    }
  } catch (e) {
    console.error('Error loading selected services:', e)
  }

  return []
}

// Save selected services for a client with retry + exponential backoff.
export async function saveSelectedServices(
  clientId: string,
  serviceIds: string[],
  retries = 3,
): Promise<void> {
  if (typeof window === 'undefined') return

  const validation = validateServiceIds(serviceIds)
  if (!validation.valid) {
    throw new Error(`Invalid service IDs: ${validation.invalidIds.join(', ')}`)
  }

  let lastError: Error | null = null
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(`/api/clients/${clientId}/services`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceIds }),
      })
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.error || `Failed to save services: ${response.statusText}`,
        )
      }
      return
    } catch (e: any) {
      lastError = e instanceof Error ? e : new Error(String(e))
      console.error(
        `Error saving selected services (attempt ${attempt + 1}/${retries}):`,
        lastError,
      )
      if (attempt < retries - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, Math.pow(2, attempt) * 1000),
        )
      }
    }
  }
  throw lastError || new Error('Failed to save services after all retries')
}

// Check if a service is operational (has a dedicated page)
export function isOperationalService(serviceId: string): boolean {
  return ['bsa-risk', 'bond-audit', 'branch-team-mapping', 'it-security-risk'].includes(serviceId)
}

