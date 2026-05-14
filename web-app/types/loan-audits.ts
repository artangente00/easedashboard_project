// Type definitions for Enhanced Loan Audits Metrics

export interface TeamPerformanceMetric {
  memberId: string
  memberName: string
  memberEmail: string
  currentLoad: number
  completedThisMonth: number
  averageTimePerAudit: number // hours
  onTimeCompletionRate: number // percentage
  averageFindingsPerAudit: number
  revisionsRequired: number
  completionRate: number // percentage
  totalCompleted: number
  totalAssigned: number
}

export interface ClientPerformanceMetric {
  clientId: string
  clientName: string
  auditsThisQuarter: number
  auditsLastQuarter: number
  averageFindings: number
  passRate: number // percentage
  complianceScore: number
  onTimeCompletionRate: number // percentage
  totalAudits: number
  totalFindings: number
  passCount: number
  passWithFindingsCount: number
  failCount: number
}

export interface TimeAnalytic {
  period: string // "2025-Q1", "2025-01", etc.
  periodStart: string // ISO date
  periodEnd: string // ISO date
  auditsCreated: number
  auditsCompleted: number
  averageDuration: number // days
  velocity: number // audits per week
  timeInStatus: Record<string, number> // hours spent in each status
}

export interface FindingsAnalytic {
  totalFindings: number
  bySeverity: {
    LOW: number
    MODERATE: number
    HIGH: number
    CRITICAL: number
  }
  byCategory: Record<string, number> // checkpoint category -> count
  averagePerAudit: number
  resolutionTime: number // average days (if applicable)
  topPatterns: Array<{
    checkpointId: string
    checkpointName: string
    failureCount: number
    affectedAudits: number
  }>
}

export interface WorkflowMetric {
  statusDistribution: Record<string, number>
  averageTimeInStatus: Record<string, number> // hours
  bottleneckStatuses: string[] // statuses with longest average time
  overdueAudits: number
  agingBreakdown: {
    '0-7 days': number
    '8-14 days': number
    '15-30 days': number
    '30+ days': number
  }
}

export interface EnhancedMetrics {
  teamPerformance: TeamPerformanceMetric[]
  timeAnalytics: TimeAnalytic[]
  clientPerformance: ClientPerformanceMetric[]
  findingsAnalytics: FindingsAnalytic
  workflowMetrics: WorkflowMetric
  summary: {
    totalAudits: number
    inProgress: number
    readyForReview: number
    approved: number
    overdue: number
    averageCompletionTime: number // days
    totalFindings: number
    passRate: number // percentage
  }
}

export type PeriodGranularity = 'daily' | 'weekly' | 'monthly' | 'quarterly'

export interface MetricsFilters {
  startDate?: string
  endDate?: string
  period?: PeriodGranularity
  clientId?: string
  assignedTo?: string
  status?: string
}



