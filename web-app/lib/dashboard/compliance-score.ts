/**
 * Compliance Health Score calculation logic
 * Calculates a unified compliance health score (0-100) based on multiple risk factors
 * Service-aware: Only evaluates metrics relevant to client's active services
 */

export interface ScoreBreakdown {
  category: string
  categoryLabel: string
  status: 'evaluated' | 'not_applicable' | 'no_issues'
  pointsDeducted: number
  maxDeduction: number
  currentValue: number
  requiredServices: string[]
  activeServices: string[]
  isApplicable: boolean
  description: string
  regulatoryBasis: string
}

export interface ComplianceHealthScore {
  score: number
  previousScore: number
  trend: 'up' | 'down' | 'stable'
  trendValue: number
  riskDrivers: Array<{
    message: string
    severity: 'high' | 'medium' | 'low'
    link?: string
    count?: number
  }>
  breakdown: ScoreBreakdown[]
  evaluatedCategories: number
  totalApplicableCategories: number
  methodology: string
}

export interface ComplianceMetrics {
  overdueTasks: number
  highPriorityFindings: number
  unresolvedComplaintsOver30Days: number
  expiredLicenses: number
  overdueStateFilings: number
  marketingReviewFailures: number
  trainingIncomplete: number
  sarOverdue: number
}

/**
 * Metric configuration mapping
 * Defines service requirements, scoring weights, and regulatory basis for each metric
 */
interface MetricConfig {
  key: keyof ComplianceMetrics
  label: string
  requiredServices: string[]
  pointsPerIssue: number
  maxDeduction: number
  severity: 'critical' | 'high' | 'medium' | 'low'
  description: string
  regulatoryBasis: string
}

const METRIC_CONFIG: Record<keyof ComplianceMetrics, MetricConfig> = {
  overdueTasks: {
    key: 'overdueTasks',
    label: 'Overdue Tasks',
    requiredServices: [], // Service-specific - evaluated if any service is active
    pointsPerIssue: 2,
    maxDeduction: 15,
    severity: 'medium',
    description: 'Tasks past their due date associated with active services',
    regulatoryBasis: 'Operational compliance and task management',
  },
  highPriorityFindings: {
    key: 'highPriorityFindings',
    label: 'High Priority Audit Findings',
    requiredServices: ['audit-hound'],
    pointsPerIssue: 5,
    maxDeduction: 20,
    severity: 'high',
    description: 'Open high or critical severity audit findings',
    regulatoryBasis: 'FDIC Examination Manual - Internal Controls and Audit Management',
  },
  unresolvedComplaintsOver30Days: {
    key: 'unresolvedComplaintsOver30Days',
    label: 'Unresolved Complaints (>30 days)',
    requiredServices: ['consumer-complaint-tracker'],
    pointsPerIssue: 3,
    maxDeduction: 15,
    severity: 'high',
    description: 'Consumer complaints unresolved for more than 30 days',
    regulatoryBasis: 'CFPB Consumer Complaint Handling Requirements',
  },
  expiredLicenses: {
    key: 'expiredLicenses',
    label: 'Expired Licenses',
    requiredServices: ['company-licensing', 'mlo-licensing'],
    pointsPerIssue: 4,
    maxDeduction: 12,
    severity: 'high',
    description: 'Company or MLO licenses that have expired',
    regulatoryBasis: 'State Licensing Requirements - Operational Compliance',
  },
  overdueStateFilings: {
    key: 'overdueStateFilings',
    label: 'Overdue State Filings',
    requiredServices: ['state-filings'],
    pointsPerIssue: 3,
    maxDeduction: 10,
    severity: 'high',
    description: 'State filing requirements that are past due',
    regulatoryBasis: 'State Regulatory Filing Deadlines',
  },
  marketingReviewFailures: {
    key: 'marketingReviewFailures',
    label: 'Marketing Review Failures',
    requiredServices: ['marketing-reviews'],
    pointsPerIssue: 2,
    maxDeduction: 8,
    severity: 'medium',
    description: 'Marketing materials that failed compliance review',
    regulatoryBasis: 'TILA/RESPA Marketing Compliance Requirements',
  },
  trainingIncomplete: {
    key: 'trainingIncomplete',
    label: 'Incomplete Training',
    requiredServices: ['mlo-training', 'lms-training', 'training-audit'],
    pointsPerIssue: 1,
    maxDeduction: 5,
    severity: 'medium',
    description: 'Incomplete training assignments in high-risk categories',
    regulatoryBasis: 'NMLS Training Requirements and Operational Best Practices',
  },
  sarOverdue: {
    key: 'sarOverdue',
    label: 'Overdue SAR Filings',
    requiredServices: ['suspicious-activity-tracker'],
    pointsPerIssue: 5,
    maxDeduction: 15,
    severity: 'critical',
    description: 'Suspicious Activity Reports past filing deadline',
    regulatoryBasis: 'BSA/AML Regulations - SAR Filing Requirements (31 CFR 1023.320)',
  },
}

/**
 * Calculate compliance health score from metrics
 * Service-aware: Only evaluates metrics for services the client has active
 */
export function calculateComplianceHealthScore(
  metrics: ComplianceMetrics,
  activeServices: string[] = [],
  previousScore?: number
): ComplianceHealthScore {
  const breakdown: ScoreBreakdown[] = []
  const riskDrivers: ComplianceHealthScore['riskDrivers'] = []
  let totalDeductions = 0
  let evaluatedCount = 0
  let applicableCount = 0

  // Process each metric category
  for (const [metricKey, config] of Object.entries(METRIC_CONFIG)) {
    const key = metricKey as keyof ComplianceMetrics
    const metricValue = metrics[key]

    // Determine if this metric is applicable based on active services
    // For overdueTasks (empty requiredServices), evaluate if any service is active
    // For others, check if any required service is active
    const isApplicable =
      config.requiredServices.length === 0
        ? activeServices.length > 0 // Tasks are applicable if any service is active
        : config.requiredServices.some((svc) => activeServices.includes(svc))

    if (!isApplicable) {
      breakdown.push({
        category: key,
        categoryLabel: config.label,
        status: 'not_applicable',
        pointsDeducted: 0,
        maxDeduction: config.maxDeduction,
        currentValue: metricValue,
        requiredServices: config.requiredServices,
        activeServices: activeServices.filter((svc) =>
          config.requiredServices.includes(svc)
        ),
        isApplicable: false,
        description: config.description,
        regulatoryBasis: config.regulatoryBasis,
      })
      continue
    }

    // Metric is applicable - evaluate it
    applicableCount++
    evaluatedCount++

    let deduction = 0
    let status: ScoreBreakdown['status'] = 'no_issues'

    if (metricValue > 0) {
      deduction = Math.min(metricValue * config.pointsPerIssue, config.maxDeduction)
      totalDeductions += deduction
      status = 'evaluated'

      // Add to risk drivers
      const severityMap: Record<string, 'high' | 'medium' | 'low'> = {
        critical: 'high',
        high: 'high',
        medium: 'medium',
        low: 'low',
      }

      let message = ''
      switch (key) {
        case 'overdueTasks':
          message = `${metricValue} overdue task${metricValue > 1 ? 's' : ''}`
          break
        case 'highPriorityFindings':
          message = `Open audit finding${metricValue > 1 ? 's' : ''} (High)`
          break
        case 'unresolvedComplaintsOver30Days':
          message = `${metricValue} unresolved complaint${metricValue > 1 ? 's' : ''} > 30 days`
          break
        case 'expiredLicenses':
          message = `${metricValue} expired license${metricValue > 1 ? 's' : ''}`
          break
        case 'overdueStateFilings':
          message = `${metricValue} overdue state filing${metricValue > 1 ? 's' : ''}`
          break
        case 'marketingReviewFailures':
          message = `${metricValue} marketing review failure${metricValue > 1 ? 's' : ''}`
          break
        case 'trainingIncomplete':
          message = `${metricValue} incomplete training assignment${metricValue > 1 ? 's' : ''} (high-risk categories)`
          break
        case 'sarOverdue':
          message = `${metricValue} overdue SAR${metricValue > 1 ? 's' : ''}`
          break
      }

      riskDrivers.push({
        message,
        severity:
          key === 'overdueTasks'
            ? metricValue > 5
              ? 'high'
              : metricValue > 2
                ? 'medium'
                : 'low'
            : key === 'expiredLicenses' || key === 'overdueStateFilings'
              ? metricValue > 2
                ? 'high'
                : 'medium'
              : severityMap[config.severity] || 'medium',
        count: metricValue,
      })
    }

    breakdown.push({
      category: key,
      categoryLabel: config.label,
      status,
      pointsDeducted: deduction,
      maxDeduction: config.maxDeduction,
      currentValue: metricValue,
      requiredServices: config.requiredServices,
      activeServices: activeServices.filter((svc) =>
        config.requiredServices.includes(svc)
      ),
      isApplicable: true,
      description: config.description,
      regulatoryBasis: config.regulatoryBasis,
    })
  }

  // Calculate final score
  const score = Math.max(0, Math.min(100, 100 - totalDeductions))

  // Calculate trend
  const prevScore = previousScore ?? score + 6 // Placeholder - would fetch from historical data
  const trendValue = score - prevScore
  const trend: 'up' | 'down' | 'stable' =
    trendValue > 0 ? 'up' : trendValue < 0 ? 'down' : 'stable'

  // Sort risk drivers by severity (high first)
  riskDrivers.sort((a, b) => {
    const severityOrder = { high: 3, medium: 2, low: 1 }
    return severityOrder[b.severity] - severityOrder[a.severity]
  })

  // Generate methodology explanation
  const activeServiceNames = activeServices.length > 0
    ? activeServices.join(', ')
    : 'none'
  const methodology = `Score calculated from ${evaluatedCount} of ${applicableCount} applicable categories based on active services: ${activeServiceNames || 'none'}. Each category is evaluated only if the client has the required service(s) active. Points are deducted based on regulatory importance and severity.`

  return {
    score,
    previousScore: prevScore,
    trend,
    trendValue: Math.abs(trendValue),
    riskDrivers: riskDrivers.slice(0, 5), // Top 5 risk drivers
    breakdown,
    evaluatedCategories: evaluatedCount,
    totalApplicableCategories: applicableCount,
    methodology,
  }
}



