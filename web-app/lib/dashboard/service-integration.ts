/**
 * Service integration utilities for dashboard
 * Handles service-aware widget display and data fetching optimization
 */

/**
 * Widget-to-Service mapping
 */
const WIDGET_SERVICE_MAP: Record<string, string[]> = {
  'training-compliance': ['mlo-training', 'lms-training', 'training-audit'],
  'sar-tracking': ['suspicious-activity-tracker'],
  'vendor-risk': ['vendor-management-tool'],
  'state-filings': ['state-filings'],
  'mcr-deadlines': ['mortgage-call-report'],
  'examination-readiness': ['examinations'],
  'consumer-complaints': ['consumer-complaint-tracker'],
  'license-renewal': ['company-licensing', 'mlo-licensing'],
  'audit-findings': ['audit-hound'],
  'marketing-reviews': ['marketing-reviews'],
}

/**
 * Get active widget IDs based on active services
 */
export function getActiveServiceWidgets(activeServices: string[]): string[] {
  const activeWidgets: string[] = []

  for (const [widgetId, requiredServices] of Object.entries(WIDGET_SERVICE_MAP)) {
    if (requiredServices.some(serviceId => activeServices.includes(serviceId))) {
      activeWidgets.push(widgetId)
    }
  }

  return activeWidgets
}

/**
 * Check if a widget should be displayed
 */
export function shouldShowWidget(widgetId: string, activeServices: string[]): boolean {
  const requiredServices = WIDGET_SERVICE_MAP[widgetId]
  if (!requiredServices) {
    // Widget doesn't require specific services, show by default
    return true
  }
  return requiredServices.some(serviceId => activeServices.includes(serviceId))
}

/**
 * Get API endpoints needed based on active services
 */
export function getServiceDataRequirements(
  clientId: string,
  activeServices: string[]
): Array<{ endpoint: string; serviceId?: string }> {
  const requirements: Array<{ endpoint: string; serviceId?: string }> = [
    // Always fetch these
    { endpoint: `/api/tasks/stats?clientId=${clientId}&allTasks=true` },
    { endpoint: `/api/tasks?clientId=${clientId}&tab=all-open` },
    { endpoint: `/api/tickets?clientId=${clientId}&status=open,new,in_progress` },
    { endpoint: `/api/clients/${clientId}/licenses` },
  ]

  // Conditional endpoints based on active services
  if (activeServices.includes('consumer-complaint-tracker')) {
    requirements.push({
      endpoint: `/api/clients/${clientId}/consumer-complaints?status=open,under_review`,
      serviceId: 'consumer-complaint-tracker',
    })
  }

  if (activeServices.includes('audit-hound')) {
    requirements.push({
      endpoint: `/api/clients/${clientId}/audit-hound/findings?status=open`,
      serviceId: 'audit-hound',
    })
  }

  if (activeServices.includes('examinations')) {
    requirements.push({
      endpoint: `/api/clients/${clientId}/examinations`,
      serviceId: 'examinations',
    })
  }

  if (activeServices.includes('suspicious-activity-tracker')) {
    requirements.push({
      endpoint: `/api/clients/${clientId}/suspicious-activity`,
      serviceId: 'suspicious-activity-tracker',
    })
  }

  if (activeServices.includes('vendor-management-tool')) {
    requirements.push({
      endpoint: `/api/clients/${clientId}/vendors`,
      serviceId: 'vendor-management-tool',
    })
  }

  if (activeServices.includes('state-filings')) {
    const currentYear = new Date().getFullYear()
    requirements.push({
      endpoint: `/api/state-filings/${clientId}/${currentYear}`,
      serviceId: 'state-filings',
    })
  }

  if (activeServices.includes('mortgage-call-report')) {
    const currentYear = new Date().getFullYear()
    const currentQuarter = Math.floor((new Date().getMonth() + 3) / 3)
    const quarterLabel = `Q${currentQuarter}` as 'Q1' | 'Q2' | 'Q3' | 'Q4'
    requirements.push({
      endpoint: `/api/mcr/${clientId}/${currentYear}/${quarterLabel}`,
      serviceId: 'mortgage-call-report',
    })
  }

  if (
    activeServices.includes('mlo-training') ||
    activeServices.includes('lms-training') ||
    activeServices.includes('training-audit')
  ) {
    if (activeServices.includes('lms-training')) {
      requirements.push({
        endpoint: `/api/clients/${clientId}/talentlms/metrics`,
        serviceId: 'lms-training',
      })
    }
    if (activeServices.includes('training-audit')) {
      requirements.push({
        endpoint: `/api/clients/${clientId}/training-audits`,
        serviceId: 'training-audit',
      })
    }
  }

  if (activeServices.includes('company-licensing') || activeServices.includes('mlo-licensing')) {
    if (activeServices.includes('company-licensing')) {
      requirements.push({
        endpoint: `/api/company-licensing/${clientId}`,
        serviceId: 'company-licensing',
      })
    }
    if (activeServices.includes('mlo-licensing')) {
      requirements.push({
        endpoint: `/api/mlo-licensing/${clientId}`,
        serviceId: 'mlo-licensing',
      })
    }
  }

  return requirements
}

/**
 * Filter metrics to only include data from active services
 */
export function filterMetricsByService<T extends { serviceId?: string }>(
  metrics: T[],
  activeServices: string[]
): T[] {
  return metrics.filter(metric => {
    if (!metric.serviceId) return true // Include metrics without service association
    return activeServices.includes(metric.serviceId)
  })
}



