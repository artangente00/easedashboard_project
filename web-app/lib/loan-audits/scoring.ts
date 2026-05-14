import type { LoanAuditFindingSeverity, LoanAuditOverallResult } from '@/lib/types'
/**
 * Loan Audit Scoring and Compliance Calculation
 */

export interface ScoringResult {
  overallResult: LoanAuditOverallResult
  complianceScore: number
  riskScore: number
  totalCheckpoints: number
  failedCount: number
  highSeverityCount: number
}

/**
 * Calculate overall result based on findings severity
 */
export function calculateOverallResult(
  findings: Array<{ severity: LoanAuditFindingSeverity }>,
  checklistItems: Array<{ status: string }>
): LoanAuditOverallResult {
  // Count failures
  const failedCheckpoints = checklistItems.filter(item => item.status === 'FAIL').length
  const criticalFindings = findings.filter(f => f.severity === 'CRITICAL').length
  const highFindings = findings.filter(f => f.severity === 'HIGH').length

  // Any critical finding = Fail
  if (criticalFindings > 0) {
    return 'FAIL'
  }

  // Any high severity finding = Fail
  if (highFindings > 0) {
    return 'FAIL'
  }

  // Any failed checkpoints with findings = Pass with Findings
  if (failedCheckpoints > 0 && findings.length > 0) {
    return 'PASS_WITH_FINDINGS'
  }

  // No failures = Pass
  if (failedCheckpoints === 0 && findings.length === 0) {
    return 'PASS'
  }

  // Default to Pass with Findings if there are any findings
  return findings.length > 0 ? 'PASS_WITH_FINDINGS' : 'PASS'
}

/**
 * Calculate compliance score (0-100)
 */
export function calculateComplianceScore(
  checklistItems: Array<{ status: string }>,
  findings: Array<{ severity: LoanAuditFindingSeverity }>
): number {
  if (checklistItems.length === 0) return 0

  const totalItems = checklistItems.length
  const passedItems = checklistItems.filter(item => item.status === 'PASS').length
  const failedItems = checklistItems.filter(item => item.status === 'FAIL').length
  const naItems = checklistItems.filter(item => item.status === 'N_A').length

  // Base score from passed items
  const baseScore = (passedItems / totalItems) * 100

  // Deduct for failures (weighted by severity of findings)
  const criticalFindings = findings.filter(f => f.severity === 'CRITICAL').length
  const highFindings = findings.filter(f => f.severity === 'HIGH').length
  const moderateFindings = findings.filter(f => f.severity === 'MODERATE').length
  const lowFindings = findings.filter(f => f.severity === 'LOW').length

  // Deduction weights
  const criticalDeduction = criticalFindings * 20 // 20 points per critical
  const highDeduction = highFindings * 10 // 10 points per high
  const moderateDeduction = moderateFindings * 5 // 5 points per moderate
  const lowDeduction = lowFindings * 2 // 2 points per low

  const totalDeduction = criticalDeduction + highDeduction + moderateDeduction + lowDeduction
  const finalScore = Math.max(0, baseScore - totalDeduction)

  return Math.round(finalScore)
}

/**
 * Calculate risk score (0-100, higher = more risk)
 */
export function calculateRiskScore(
  findings: Array<{ severity: LoanAuditFindingSeverity }>,
  checklistItems: Array<{ status: string }>
): number {
  const failedCheckpoints = checklistItems.filter(item => item.status === 'FAIL').length
  const totalCheckpoints = checklistItems.length

  // Base risk from failed checkpoints
  const checkpointRisk = totalCheckpoints > 0 
    ? (failedCheckpoints / totalCheckpoints) * 50 
    : 0

  // Risk from findings severity
  const criticalFindings = findings.filter(f => f.severity === 'CRITICAL').length
  const highFindings = findings.filter(f => f.severity === 'HIGH').length
  const moderateFindings = findings.filter(f => f.severity === 'MODERATE').length
  const lowFindings = findings.filter(f => f.severity === 'LOW').length

  const findingRisk = 
    (criticalFindings * 30) +
    (highFindings * 20) +
    (moderateFindings * 10) +
    (lowFindings * 5)

  const totalRisk = Math.min(100, checkpointRisk + findingRisk)
  return Math.round(totalRisk)
}

/**
 * Calculate all scores for an audit
 */
export function calculateAllScores(
  checklistItems: Array<{ status: string }>,
  findings: Array<{ severity: LoanAuditFindingSeverity }>
): ScoringResult {
  const overallResult = calculateOverallResult(findings, checklistItems)
  const complianceScore = calculateComplianceScore(checklistItems, findings)
  const riskScore = calculateRiskScore(findings, checklistItems)
  const totalCheckpoints = checklistItems.length
  const failedCount = checklistItems.filter(item => item.status === 'FAIL').length
  const highSeverityCount = findings.filter(f => 
    f.severity === 'HIGH' || f.severity === 'CRITICAL'
  ).length

  return {
    overallResult,
    complianceScore,
    riskScore,
    totalCheckpoints,
    failedCount,
    highSeverityCount,
  }
}

