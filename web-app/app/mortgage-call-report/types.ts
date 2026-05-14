export type FilingStatus = 
  | 'not_required'
  | 'not_started'
  | 'in_progress_data'
  | 'internal_sanity_check'
  | 'awaiting_client_confirmation'
  | 'ready_to_file'
  | 'filed_pending_acceptance'
  | 'accepted'
  | 'rejected_needs_correction'

export interface MCRFilingSummary {
  stateCode: string
  status: FilingStatus
  dueDate: string
  isLate: boolean
  filedDate?: string | null
}

export interface ClientMCRStatus {
  clientId: string
  clientName: string
  clientLogo?: string | null
  currentPeriod: {
    year: number
    quarter: string
    dueDate: string
  }
  filings: MCRFilingSummary[]
  summary: {
    totalStates: number
    accepted: number
    inProgress: number
    notStarted: number
    late: number
    completionPercent: number
  }
  overallStatus: 'complete' | 'in_progress' | 'late' | 'not_started'
  statesNeedingAttention: string[]
  earliestDueDate: string
}

export interface MCRCommandCenterData {
  clients: ClientMCRStatus[]
  metrics: {
    totalClients: number
    clientsWithLateFilings: number
    clientsIncomplete: number
    overallCompletionRate: number
  }
  currentPeriod: {
    year: number
    quarter: string
  }
}




