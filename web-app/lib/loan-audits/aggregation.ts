import type { LoanAuditFindingSeverity } from '@/lib/types'
/**
 * Quarterly Loan Audit Aggregation Logic
 * Provides functions to aggregate loan audits within a cycle for quarterly reporting
 */

export interface AggregatedMetrics {
  totalLoans: number
  completedLoans: number
  inProgressLoans: number
  draftLoans: number
  passCount: number
  passWithFindingsCount: number
  failCount: number
  passRate: number
  averageFindingsPerLoan: number
}

export interface FindingsBreakdown {
  total: number
  bySeverity: {
    low: number
    moderate: number
    high: number
    critical: number
  }
  byCategory: Record<string, number>
}

export interface PatternAnalysis {
  recurringFindings: Array<{
    checkpointId: string
    frequency: number
    affectedLoans: string[]
    severity: string
  }>
  loanOfficerTrends: Array<{
    loName: string
    loNmls: string
    findingCount: number
    highSeverityCount: number
    commonIssues: string[]
  }>
  brokerTrends: Array<{
    brokerName: string
    brokerNmls: string
    loanCount: number
    passRate: number
    commonIssues: string[]
  }>
}

export interface LoanAuditData {
  id: string
  loan_number: string
  status: string
  overall_result: string | null
  broker_name: string | null
  broker_nmls_id: string | null
  checklist_items: Array<{
    checkpoint_id: string
    status: string
  }>
  findings: Array<{
    severity: LoanAuditFindingSeverity
    related_checkpoint_ids: string[]
  }>
}

/**
 * Aggregate metrics from loan audits in a cycle
 */
export function aggregateMetrics(audits: LoanAuditData[]): AggregatedMetrics {
  const totalLoans = audits.length
  const completedLoans = audits.filter(a => a.status === 'COMPLETE').length
  const inProgressLoans = audits.filter(a => 
    a.status === 'IN_PROGRESS' || a.status === 'READY_FOR_REVIEW' || a.status === 'UNDER_REVIEW'
  ).length
  const draftLoans = audits.filter(a => a.status === 'DRAFT').length

  const passCount = audits.filter(a => a.overall_result === 'PASS').length
  const passWithFindingsCount = audits.filter(a => a.overall_result === 'PASS_WITH_FINDINGS').length
  const failCount = audits.filter(a => a.overall_result === 'FAIL').length

  const passRate = totalLoans > 0 
    ? ((passCount + passWithFindingsCount) / totalLoans) * 100 
    : 0

  const totalFindings = audits.reduce((sum, a) => sum + a.findings.length, 0)
  const averageFindingsPerLoan = totalLoans > 0 ? totalFindings / totalLoans : 0

  return {
    totalLoans,
    completedLoans,
    inProgressLoans,
    draftLoans,
    passCount,
    passWithFindingsCount,
    failCount,
    passRate: Math.round(passRate * 100) / 100,
    averageFindingsPerLoan: Math.round(averageFindingsPerLoan * 100) / 100,
  }
}

/**
 * Aggregate findings breakdown
 */
export function aggregateFindings(audits: LoanAuditData[]): FindingsBreakdown {
  const allFindings = audits.flatMap(a => a.findings)
  
  const bySeverity = {
    low: allFindings.filter(f => f.severity === 'LOW').length,
    moderate: allFindings.filter(f => f.severity === 'MODERATE').length,
    high: allFindings.filter(f => f.severity === 'HIGH').length,
    critical: allFindings.filter(f => f.severity === 'CRITICAL').length,
  }

  // Group by category (checkpoint category)
  const byCategory: Record<string, number> = {}
  allFindings.forEach(finding => {
    finding.related_checkpoint_ids.forEach(checkpointId => {
      byCategory[checkpointId] = (byCategory[checkpointId] || 0) + 1
    })
  })

  return {
    total: allFindings.length,
    bySeverity,
    byCategory,
  }
}

/**
 * Detect patterns across loans
 */
export function detectPatterns(audits: LoanAuditData[]): PatternAnalysis {
  // Recurring findings - checkpoints that fail across multiple loans
  const checkpointFailures: Record<string, { count: number; affectedLoans: string[] }> = {}
  
  audits.forEach(audit => {
    audit.checklist_items.forEach(item => {
      if (item.status === 'FAIL') {
        if (!checkpointFailures[item.checkpoint_id]) {
          checkpointFailures[item.checkpoint_id] = { count: 0, affectedLoans: [] }
        }
        checkpointFailures[item.checkpoint_id]!.count++
        if (!checkpointFailures[item.checkpoint_id]!.affectedLoans.includes(audit.loan_number)) {
          checkpointFailures[item.checkpoint_id]!.affectedLoans.push(audit.loan_number)
        }
      }
    })
  })

  const recurringFindings = Object.entries(checkpointFailures)
    .filter(([_, data]) => data.count > 1)
    .map(([checkpointId, data]) => ({
      checkpointId,
      frequency: data.count,
      affectedLoans: data.affectedLoans,
      severity: 'MODERATE', // Can be enhanced based on finding severity
    }))
    .sort((a, b) => b.frequency - a.frequency)

  // Loan Officer trends (if broker_name contains LO info or separate LO field exists)
  // This is a placeholder - would need actual LO data structure
  const loanOfficerTrends: PatternAnalysis['loanOfficerTrends'] = []

  // Broker trends
  const brokerData: Record<string, {
    brokerName: string
    brokerNmls: string
    loans: LoanAuditData[]
  }> = {}

  audits.forEach(audit => {
    if (audit.broker_name) {
      const key = audit.broker_nmls_id || audit.broker_name
      if (!brokerData[key]) {
        brokerData[key] = {
          brokerName: audit.broker_name,
          brokerNmls: audit.broker_nmls_id || '',
          loans: [],
        }
      }
      brokerData[key].loans.push(audit)
    }
  })

  const brokerTrends = Object.values(brokerData)
    .filter(broker => broker.loans.length > 1)
    .map(broker => {
      const passCount = broker.loans.filter(l => 
        l.overall_result === 'PASS' || l.overall_result === 'PASS_WITH_FINDINGS'
      ).length
      const passRate = (passCount / broker.loans.length) * 100
      
      // Get common issues
      const checkpointFailures: Record<string, number> = {}
      broker.loans.forEach(loan => {
        loan.checklist_items.forEach(item => {
          if (item.status === 'FAIL') {
            checkpointFailures[item.checkpoint_id] = (checkpointFailures[item.checkpoint_id] || 0) + 1
          }
        })
      })
      
      const commonIssues = Object.entries(checkpointFailures)
        .filter(([_, count]) => count > 1)
        .map(([checkpointId]) => checkpointId)

      return {
        brokerName: broker.brokerName,
        brokerNmls: broker.brokerNmls,
        loanCount: broker.loans.length,
        passRate: Math.round(passRate * 100) / 100,
        commonIssues,
      }
    })
    .sort((a, b) => b.loanCount - a.loanCount)

  return {
    recurringFindings,
    loanOfficerTrends,
    brokerTrends,
  }
}

/**
 * Compare current cycle with prior cycle
 */
export function compareWithPriorCycle(
  currentCycle: AggregatedMetrics,
  priorCycle: AggregatedMetrics | null
): {
  passRateChange: number
  findingsChange: number
  trend: 'improving' | 'stable' | 'declining'
} {
  if (!priorCycle) {
    return {
      passRateChange: 0,
      findingsChange: 0,
      trend: 'stable',
    }
  }

  const passRateChange = currentCycle.passRate - priorCycle.passRate
  const findingsChange = currentCycle.averageFindingsPerLoan - priorCycle.averageFindingsPerLoan

  let trend: 'improving' | 'stable' | 'declining' = 'stable'
  if (passRateChange > 5 && findingsChange < -0.5) {
    trend = 'improving'
  } else if (passRateChange < -5 || findingsChange > 0.5) {
    trend = 'declining'
  }

  return {
    passRateChange: Math.round(passRateChange * 100) / 100,
    findingsChange: Math.round(findingsChange * 100) / 100,
    trend,
  }
}

