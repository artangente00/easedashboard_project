import type { ComponentStatus, LicenseOrderOverallStatus } from '@/lib/types'
// Utility functions for Company License Orders

export type ComponentKey =
  | 'mortgage_license'
  | 'nmls_acn'
  | 'sos_name_change'
  | 'non_del_activity'
  | 'qualified_individual'
  | 'foreign_entity'
  | 'surety_bond'

export const COMPONENT_KEYS: ComponentKey[] = [
  'mortgage_license',
  'nmls_acn',
  'sos_name_change',
  'non_del_activity',
  'qualified_individual',
  'foreign_entity',
  'surety_bond'
]

export interface ComponentStatusMap {
  mortgage_license?: ComponentStatus | null
  nmls_acn?: ComponentStatus | null
  sos_name_change?: ComponentStatus | null
  non_del_activity?: ComponentStatus | null
  qualified_individual?: ComponentStatus | null
  foreign_entity?: ComponentStatus | null
  surety_bond?: ComponentStatus | null
}

// Status label mapping
export const COMPONENT_STATUS_LABELS: Record<ComponentStatus, string> = {
  Not_Submitted: 'Not Submitted',
  App_in_Progress: 'App in Progress',
  State_Conditions_Pending: 'State Conditions Pending',
  Submitted: 'Submitted',
  Approved: 'Approved',
  Outstanding_Items: 'Outstanding Items',
  Approved_Inactive: 'Approved-Inactive',
  Not_Ordered: 'Not Ordered',
  Ordered: 'Ordered',
  Not_Required: 'Not Required',
  Received: 'Received',
  Pending: 'Pending',
  Reapply_for_Lender: 'Reapply for Lender',
  No_Action_Same_License: 'No Action/Same License',
  Broker_and_Lender_Required: 'Broker & Lender Required',
  Action_Needed: 'Action Needed'
}

// Map frontend status (with spaces) to Prisma enum (with underscores)
export function frontendToDbStatus(status: string): ComponentStatus | null {
  const mapping: Record<string, ComponentStatus> = {
    'Not Submitted': 'Not_Submitted',
    'App in Progress': 'App_in_Progress',
    'State Conditions Pending': 'State_Conditions_Pending',
    'Submitted': 'Submitted',
    'Approved': 'Approved',
    'Outstanding Items': 'Outstanding_Items',
    'Approved-Inactive': 'Approved_Inactive',
    'Not Ordered': 'Not_Ordered',
    'Ordered': 'Ordered',
    'Not Required': 'Not_Required',
    'Received': 'Received',
    'Pending': 'Pending',
    'Reapply for Lender': 'Reapply_for_Lender',
    'No Action/Same License': 'No_Action_Same_License',
    'Broker & Lender Required': 'Broker_and_Lender_Required',
    'Action Needed': 'Action_Needed'
  }
  return mapping[status] || null
}

// Map Prisma enum (with underscores) to frontend status (with spaces)
export function dbToFrontendStatus(status: ComponentStatus | null | undefined): string {
  if (!status) return 'Not Submitted'
  return COMPONENT_STATUS_LABELS[status] || status
}

// Map overall status from DB to frontend
export function dbToFrontendOverallStatus(status: LicenseOrderOverallStatus): string {
  const mapping: Record<LicenseOrderOverallStatus, string> = {
    Not_Started: 'Not Started',
    In_Progress: 'In Progress',
    Deficiency: 'Deficiency',
    Submitted: 'Submitted',
    Approved: 'Approved',
    Closed: 'Closed'
  }
  return mapping[status] || status
}

// Map frontend overall status to DB
export function frontendToDbOverallStatus(status: string): LicenseOrderOverallStatus | null {
  const mapping: Record<string, LicenseOrderOverallStatus> = {
    'Not Started': 'Not_Started',
    'In Progress': 'In_Progress',
    'Deficiency': 'Deficiency',
    'Submitted': 'Submitted',
    'Approved': 'Approved',
    'Closed': 'Closed'
  }
  return mapping[status] || null
}

/**
 * Compute overall status from component statuses
 * Priority: Mortgage License status is the primary driver of overall status
 */
export function computeOverallStatus(order: ComponentStatusMap): LicenseOrderOverallStatus {
  const s = (key: ComponentKey) => order[key]

  // Prioritize Mortgage License status - it's the primary component
  const mortgageLicenseStatus = order.mortgage_license

  // If Mortgage License is explicitly set, use it as the primary driver
  if (mortgageLicenseStatus) {
    // Map Mortgage License status directly to overall status
    if (mortgageLicenseStatus === 'Outstanding_Items' ||
        mortgageLicenseStatus === 'State_Conditions_Pending' ||
        mortgageLicenseStatus === 'Action_Needed') {
      return 'Deficiency'
    }
    
    if (mortgageLicenseStatus === 'App_in_Progress' ||
        mortgageLicenseStatus === 'Pending' ||
        mortgageLicenseStatus === 'Ordered' ||
        mortgageLicenseStatus === 'Reapply_for_Lender' ||
        mortgageLicenseStatus === 'Broker_and_Lender_Required' ||
        mortgageLicenseStatus === 'No_Action_Same_License') {
      return 'In_Progress'
    }
    
    if (mortgageLicenseStatus === 'Submitted') {
      return 'Submitted'
    }
    
    if (mortgageLicenseStatus === 'Approved' || mortgageLicenseStatus === 'Approved_Inactive') {
      // Only set to Approved if Mortgage License is Approved
      // Check other components to ensure they're also in good state
      const otherStatuses = COMPONENT_KEYS
        .filter(k => k !== 'mortgage_license')
        .map(k => s(k))
        .filter((v): v is ComponentStatus => !!v)
      
      // If other components have deficiency states, still show Deficiency
      if (otherStatuses.some(st =>
        st === 'Outstanding_Items' ||
        st === 'State_Conditions_Pending' ||
        st === 'Action_Needed'
      )) {
        return 'Deficiency'
      }
      
      return 'Approved'
    }
    
    // If Mortgage License is Not Submitted, Not Ordered, or Not Required, check other components
    if (mortgageLicenseStatus === 'Not_Submitted' || 
        mortgageLicenseStatus === 'Not_Ordered' ||
        mortgageLicenseStatus === 'Not_Required') {
      // Check other components for status
      const otherStatuses = COMPONENT_KEYS
        .filter(k => k !== 'mortgage_license')
        .map(k => s(k))
        .filter((v): v is ComponentStatus => !!v)
      
      if (otherStatuses.length === 0) {
        return 'Not_Started'
      }
      
      // Any deficiency states in other components?
      if (otherStatuses.some(st =>
        st === 'Outstanding_Items' ||
        st === 'State_Conditions_Pending' ||
        st === 'Action_Needed'
      )) {
        return 'Deficiency'
      }
      
      // Any in-progress states?
      if (otherStatuses.some(st =>
        st === 'App_in_Progress' ||
        st === 'Pending' ||
        st === 'Ordered' ||
        st === 'Reapply_for_Lender' ||
        st === 'Broker_and_Lender_Required' ||
        st === 'No_Action_Same_License'
      )) {
        return 'In_Progress'
      }
      
      // Any submitted?
      if (otherStatuses.some(st => st === 'Submitted')) {
        return 'Submitted'
      }
      
      // If Mortgage License is Not Submitted, overall should be Not Started or In Progress
      if (mortgageLicenseStatus === 'Not_Submitted') {
        return 'Not_Started'
      }
    }
  }

  // Fallback: if no Mortgage License status, check all components
  const statuses = COMPONENT_KEYS
    .map(k => s(k))
    .filter((v): v is ComponentStatus => !!v)

  if (statuses.length === 0) {
    return 'Not_Started'
  }

  // Any deficiency-ish states?
  if (statuses.some(st =>
    st === 'Outstanding_Items' ||
    st === 'State_Conditions_Pending' ||
    st === 'Action_Needed'
  )) {
    return 'Deficiency'
  }

  // Any in-progress states?
  if (statuses.some(st =>
    st === 'App_in_Progress' ||
    st === 'Pending' ||
    st === 'Ordered' ||
    st === 'Reapply_for_Lender' ||
    st === 'Broker_and_Lender_Required' ||
    st === 'No_Action_Same_License'
  )) {
    return 'In_Progress'
  }

  // Any submitted but not fully approved?
  if (statuses.some(st => st === 'Submitted')) {
    return 'Submitted'
  }

  // All relevant components at Approved / Approved-Inactive / Received / Not Required?
  const relevant = statuses.filter(st => st !== 'Not_Submitted' && st !== 'Not_Ordered')
  if (
    relevant.length > 0 &&
    relevant.every(st =>
      st === 'Approved' ||
      st === 'Approved_Inactive' ||
      st === 'Received' ||
      st === 'Not_Required'
    )
  ) {
    return 'Approved'
  }

  return 'Not_Started'
}

/**
 * Compute completion percentage from component statuses
 */
export function computeCompletionPct(order: ComponentStatusMap): number {
  const values = COMPONENT_KEYS.map(k => order[k]).filter(Boolean) as ComponentStatus[]
  if (values.length === 0) return 0

  let completed = 0
  let total = 0

  values.forEach(st => {
    // treat these as "no work yet"
    if (st === 'Not_Submitted' || st === 'Not_Ordered') {
      total += 1
      return
    }

    // treat all other states as some level of completion
    total += 1

    if (
      st === 'Approved' ||
      st === 'Approved_Inactive' ||
      st === 'Received' ||
      st === 'Not_Required'
    ) {
      completed += 1
    } else if (
      st === 'Submitted' ||
      st === 'Pending' ||
      st === 'App_in_Progress' ||
      st === 'Ordered' ||
      st === 'No_Action_Same_License' ||
      st === 'Reapply_for_Lender' ||
      st === 'Broker_and_Lender_Required'
    ) {
      completed += 0.5 // partial credit
    }
  })

  if (total === 0) return 0
  return Math.round((completed / total) * 100)
}

