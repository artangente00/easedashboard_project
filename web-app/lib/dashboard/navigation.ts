/**
 * Navigation utilities for dashboard interactive elements
 * Provides centralized navigation logic for all dashboard interactions
 */

/**
 * Generate link to a service page
 */
export function getServiceLink(
  clientId: string,
  serviceId: string,
  params?: Record<string, string>
): string {
  const basePath = `/clients/${clientId}/services/${serviceId}`
  if (!params || Object.keys(params).length === 0) {
    return basePath
  }
  const queryString = new URLSearchParams(params).toString()
  return `${basePath}?${queryString}`
}

/**
 * Generate link to a client tab
 */
export function getTabLink(
  clientId: string,
  tabId: string,
  params?: Record<string, string>
): string {
  const basePath = `/clients/${clientId}`
  const allParams: Record<string, string> = { tab: tabId, ...params }
  const queryString = new URLSearchParams(allParams).toString()
  return `${basePath}?${queryString}`
}

/**
 * Generate link for a specific metric type
 */
export function getMetricLink(
  clientId: string,
  metricType: string,
  id?: string,
  additionalParams?: Record<string, string>
): string {
  const serviceMap: Record<string, { type: 'service' | 'tab'; id: string }> = {
    task: { type: 'tab', id: 'tasks' },
    ticket: { type: 'tab', id: 'tickets' },
    complaint: { type: 'service', id: 'consumer-complaint-tracker' },
    'audit-finding': { type: 'service', id: 'audit-hound' },
    license: { type: 'tab', id: 'licensing' },
    examination: { type: 'service', id: 'examinations' },
    'state-filing': { type: 'service', id: 'state-filings' },
    sar: { type: 'service', id: 'suspicious-activity-tracker' },
    vendor: { type: 'service', id: 'vendor-management-tool' },
    project: { type: 'tab', id: 'projects' },
  }

  const mapping = serviceMap[metricType]
  if (!mapping) {
    return `/clients/${clientId}`
  }

  const params: Record<string, string> = { ...additionalParams }
  if (id) {
    // Add ID parameter based on metric type
    if (metricType === 'task') params.taskId = id
    else if (metricType === 'ticket') params.ticketId = id
    else if (metricType === 'complaint') params.complaintId = id
    else if (metricType === 'audit-finding') params.findingId = id
    else if (metricType === 'license') params.licenseId = id
    else if (metricType === 'examination') params.examId = id
    else if (metricType === 'state-filing') params.filingId = id
    else if (metricType === 'sar') params.reportId = id
    else if (metricType === 'vendor') params.vendorId = id
    else if (metricType === 'project') params.projectId = id
  }

  if (mapping.type === 'service') {
    return getServiceLink(clientId, mapping.id, params)
  } else {
    return getTabLink(clientId, mapping.id, params)
  }
}

/**
 * Check if a service is active
 */
export function isServiceActive(serviceId: string, activeServices: string[]): boolean {
  return activeServices.includes(serviceId)
}

/**
 * Check if any of the provided services are active
 */
export function isAnyServiceActive(serviceIds: string[], activeServices: string[]): boolean {
  return serviceIds.some(id => activeServices.includes(id))
}

/**
 * Get navigation link for a deadline item
 */
export function getDeadlineLink(
  clientId: string,
  deadlineType: string,
  id?: string,
  highlight?: boolean
): string {
  const params: Record<string, string> = {}
  if (id) {
    if (deadlineType === 'state-filing') params.filingId = id
    else if (deadlineType === 'license') params.licenseId = id
    else if (deadlineType === 'examination') params.examId = id
    else if (deadlineType === 'sar') params.reportId = id
    else if (deadlineType === 'mcr') params.filingId = id
  }
  if (highlight) params.highlight = 'true'

  const serviceMap: Record<string, string> = {
    'state-filing': 'state-filings',
    license: 'licensing',
    examination: 'examinations',
    sar: 'suspicious-activity-tracker',
    mcr: 'mortgage-call-report',
  }

  const serviceId = serviceMap[deadlineType]
  if (serviceId) {
    if (deadlineType === 'license') {
      return getTabLink(clientId, 'licensing', params)
    }
    return getServiceLink(clientId, serviceId, params)
  }

  return `/clients/${clientId}`
}



