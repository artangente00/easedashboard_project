// Utility functions for MLO Licensing Orders

/**
 * Compute completion percentage from checklist
 */
export function computeCompletionPctFromChecklist(completed: number, total: number): number {
  if (total === 0) return 0
  return Math.round((completed / total) * 100)
}

// Map database status to frontend status
export function dbToFrontendMloStatus(status: string): string {
  const mapping: Record<string, string> = {
    'New': 'New',
    'In_Progress': 'In Progress',
    'Awaiting_LO': 'Awaiting LO',
    'Awaiting_State': 'Awaiting State',
    'Deficiency': 'Deficiency',
    'Approved': 'Approved',
    'Closed': 'Closed'
  }
  return mapping[status] || status
}

// Map frontend status to database status
export function frontendToDbMloStatus(status: string): string {
  const mapping: Record<string, string> = {
    'New': 'New',
    'In Progress': 'In_Progress',
    'Awaiting LO': 'Awaiting_LO',
    'Awaiting State': 'Awaiting_State',
    'Deficiency': 'Deficiency',
    'Approved': 'Approved',
    'Closed': 'Closed'
  }
  return mapping[status] || status
}





