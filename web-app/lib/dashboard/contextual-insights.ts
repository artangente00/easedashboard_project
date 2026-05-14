/**
 * Contextual Intelligence Engine
 * Generates service-specific insights based on client data and active services
 */

export interface ContextualInsight {
  type: 'warning' | 'info' | 'success'
  message: string
  serviceId?: string
  actionLink?: string
  actionLabel?: string
  severity?: 'high' | 'medium' | 'low'
}

export interface InsightData {
  services: string[]
  metrics: {
    licensedStates: number
    auditFindings: number
    openComplaints: number
    sarVolume?: number
    sarVolumeChange?: number
    overdueStateFilings: number
    thirdPartyVendors?: number
    trainingIncomplete?: number
  }
  licenses: Array<{ state: string; status: string }>
  auditFindings: Array<{ severity: string }>
  complaints: Array<{ date_received?: string; date_resolved?: string }>
  sarReports?: Array<{ date_of_suspicious_activity?: string }>
  stateFilings?: Array<{ is_late?: boolean; state?: string }>
  vendors?: Array<{ name: string }>
}

/**
 * Generate contextual insights based on client data
 */
export function generateContextualInsights(
  clientId: string,
  data: InsightData
): ContextualInsight[] {
  const insights: ContextualInsight[] = []

  // Licensed states insight
  if (data.metrics.licensedStates > 0) {
    insights.push({
      type: 'info',
      message: `Operates in ${data.metrics.licensedStates} state${data.metrics.licensedStates > 1 ? 's' : ''}`,
      serviceId: 'company-licensing',
      actionLink: `/clients/${clientId}?tab=licensing`,
      actionLabel: 'View Licenses',
    })
  }

  // BSA Risk Assessment - Audit findings
  if (data.services.includes('bsa-risk') && data.metrics.auditFindings > 0) {
    insights.push({
      type: 'warning',
      message: `${data.metrics.auditFindings} open audit finding${data.metrics.auditFindings > 1 ? 's' : ''} require attention`,
      serviceId: 'audit-hound',
      actionLink: `/clients/${clientId}/services/audit-hound`,
      actionLabel: 'View Findings',
      severity: data.metrics.auditFindings > 3 ? 'high' : 'medium',
    })
  }

  // Consumer Complaint Tracker
  if (data.services.includes('consumer-complaint-tracker') && data.metrics.openComplaints > 0) {
    insights.push({
      type: 'warning',
      message: `${data.metrics.openComplaints} open consumer complaint${data.metrics.openComplaints > 1 ? 's' : ''}`,
      serviceId: 'consumer-complaint-tracker',
      actionLink: `/clients/${clientId}/services/consumer-complaint-tracker`,
      actionLabel: 'View Complaints',
      severity: data.metrics.openComplaints > 5 ? 'high' : 'medium',
    })
  }

  // Suspicious Activity Tracker
  if (data.services.includes('suspicious-activity-tracker')) {
    if (data.metrics.sarVolumeChange && data.metrics.sarVolumeChange > 0) {
      insights.push({
        type: 'warning',
        message: `SAR volume increased ${data.metrics.sarVolumeChange}% QoQ`,
        serviceId: 'suspicious-activity-tracker',
        actionLink: `/clients/${clientId}/services/suspicious-activity-tracker`,
        actionLabel: 'View SARs',
        severity: data.metrics.sarVolumeChange > 20 ? 'high' : 'medium',
      })
    } else {
      insights.push({
        type: 'info',
        message: 'SAR monitoring active',
        serviceId: 'suspicious-activity-tracker',
        actionLink: `/clients/${clientId}/services/suspicious-activity-tracker`,
        actionLabel: 'View Dashboard',
      })
    }
  }

  // State Filings - Overdue filings
  if (data.services.includes('state-filings') && data.metrics.overdueStateFilings > 0) {
    const states = data.stateFilings
      ?.filter(f => f.is_late)
      .map(f => f.state)
      .filter(Boolean)
      .slice(0, 3) || []

    const statesText = states.length > 0 ? ` in ${states.join(', ')}` : ''
    insights.push({
      type: 'warning',
      message: `${data.metrics.overdueStateFilings} overdue state filing${data.metrics.overdueStateFilings > 1 ? 's' : ''}${statesText}`,
      serviceId: 'state-filings',
      actionLink: `/clients/${clientId}/services/state-filings?filter=overdue`,
      actionLabel: 'View Filings',
      severity: data.metrics.overdueStateFilings > 2 ? 'high' : 'medium',
    })
  }

  // Vendor Management - Third-party vendors
  if (data.services.includes('vendor-management-tool') && data.metrics.thirdPartyVendors) {
    if (data.metrics.thirdPartyVendors > 0) {
      insights.push({
        type: 'info',
        message: `Uses ${data.metrics.thirdPartyVendors} third-party vendor${data.metrics.thirdPartyVendors > 1 ? 's' : ''}`,
        serviceId: 'vendor-management-tool',
        actionLink: `/clients/${clientId}/services/vendor-management-tool`,
        actionLabel: 'View Vendors',
      })
    }
  }

  // Training Compliance - High-risk categories
  if (
    (data.services.includes('mlo-training') ||
      data.services.includes('lms-training') ||
      data.services.includes('training-audit')) &&
    data.metrics.trainingIncomplete === 0
  ) {
    insights.push({
      type: 'success',
      message: 'All high-risk training categories complete',
      serviceId: data.services.includes('mlo-training') ? 'mlo-training' : 'lms-training',
      actionLink: `/clients/${clientId}/services/${
        data.services.includes('mlo-training') ? 'mlo-training' : 'lms-training'
      }`,
      actionLabel: 'View Training',
    })
  }

  // License status by state
  const activeLicenses = data.licenses.filter(l => l.status === 'Active')
  if (activeLicenses.length > 0) {
    const uniqueStates = new Set(activeLicenses.map(l => l.state))
    if (uniqueStates.size > 5) {
      insights.push({
        type: 'info',
        message: `Licensed in ${uniqueStates.size} states - multi-state compliance complexity`,
        serviceId: 'company-licensing',
        actionLink: `/clients/${clientId}?tab=licensing`,
        actionLabel: 'View Licenses',
      })
    }
  }

  // Sort insights by severity (high priority first)
  insights.sort((a, b) => {
    const typeOrder = { warning: 3, info: 2, success: 1 }
    const severityOrder = { high: 3, medium: 2, low: 1 }
    const typeDiff = typeOrder[b.type] - typeOrder[a.type]
    if (typeDiff !== 0) return typeDiff
    const severityA = a.severity || 'low'
    const severityB = b.severity || 'low'
    return severityOrder[severityB] - severityOrder[severityA]
  })

  return insights.slice(0, 8) // Top 8 insights
}



