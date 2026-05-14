/**
 * PTO Calendar Helper Functions
 * Utilities for conflict detection, coverage calculation, and capacity planning
 */

export interface PTORequest {
  id: string
  employee_id: string
  employee: {
    id: string
    first_name: string
    last_name: string
    employee_id: string
    department: string | null
    position: string | null
  }
  request_type: 'PTO' | 'SICK' | 'UNPAID' | 'HOLIDAY'
  start_date: string
  end_date: string
  total_days: number
  status: string
  reason?: string | null
  submitted_at?: string | null
  approved_at?: string | null
  denied_at?: string | null
  denial_reason?: string | null
}

export interface Conflict {
  employee_id: string
  date: string
  overlapping_requests: string[]
}

export interface CoverageData {
  by_date: Record<string, {
    total_out: number
    by_department: Record<string, number>
  }>
}

/**
 * Detect conflicts (overlapping requests for same employee)
 */
export function detectConflicts(requests: PTORequest[]): Conflict[] {
  const conflicts: Conflict[] = []
  const requestsByEmployee = new Map<string, PTORequest[]>()

  // Group requests by employee
  requests.forEach(req => {
    if (!requestsByEmployee.has(req.employee_id)) {
      requestsByEmployee.set(req.employee_id, [])
    }
    requestsByEmployee.get(req.employee_id)!.push(req)
  })

  // Check for overlaps within each employee's requests
  requestsByEmployee.forEach((employeeRequests, employeeId) => {
    for (let i = 0; i < employeeRequests.length; i++) {
      for (let j = i + 1; j < employeeRequests.length; j++) {
        const req1 = employeeRequests[i]!
        const req2 = employeeRequests[j]!

        // Only check active requests
        if (
          ['SUBMITTED', 'PENDING_APPROVAL', 'APPROVED'].includes(req1.status) &&
          ['SUBMITTED', 'PENDING_APPROVAL', 'APPROVED'].includes(req2.status)
        ) {
          const req1Start = new Date(req1.start_date)
          const req1End = new Date(req1.end_date)
          const req2Start = new Date(req2.start_date)
          const req2End = new Date(req2.end_date)

          // Check if dates overlap
          if (req1Start <= req2End && req1End >= req2Start) {
            const overlapStart = req1Start > req2Start ? req1Start : req2Start
            const overlapEnd = req1End < req2End ? req1End : req2End

            // Add conflict for each overlapping date
            let currentDate = new Date(overlapStart)
            while (currentDate <= overlapEnd) {
              const dateStr = currentDate.toISOString().split('T')[0]!
              const existingConflict = conflicts.find(
                c => c.employee_id === employeeId && c.date === dateStr
              )

              if (existingConflict) {
                if (!existingConflict.overlapping_requests.includes(req1.id)) {
                  existingConflict.overlapping_requests.push(req1.id)
                }
                if (!existingConflict.overlapping_requests.includes(req2.id)) {
                  existingConflict.overlapping_requests.push(req2.id)
                }
              } else {
                conflicts.push({
                  employee_id: employeeId,
                  date: dateStr,
                  overlapping_requests: [req1.id, req2.id],
                })
              }

              currentDate.setDate(currentDate.getDate() + 1)
            }
          }
        }
      }
    }
  })

  return conflicts
}

/**
 * Check if a request has conflicts
 */
export function hasConflict(requestId: string, conflicts: Conflict[]): boolean {
  return conflicts.some(c => c.overlapping_requests.includes(requestId))
}

/**
 * Get conflicts for a specific request
 */
export function getRequestConflicts(requestId: string, conflicts: Conflict[]): Conflict[] {
  return conflicts.filter(c => c.overlapping_requests.includes(requestId))
}

/**
 * Calculate coverage metrics for a date range
 */
export function calculateCoverage(
  requests: PTORequest[],
  startDate: Date,
  endDate: Date
): CoverageData {
  const coverage: CoverageData = { by_date: {} }

  // Get all dates in range
  const datesInRange: string[] = []
  let currentDate = new Date(startDate)
  while (currentDate <= endDate) {
    datesInRange.push(currentDate.toISOString().split('T')[0]!)
    currentDate.setDate(currentDate.getDate() + 1)
  }

  // Calculate coverage for each date
  datesInRange.forEach(dateStr => {
    const date = new Date(dateStr)
    const outOnDate = requests.filter(req => {
      const reqStart = new Date(req.start_date)
      const reqEnd = new Date(req.end_date)
      return (
        date >= reqStart &&
        date <= reqEnd &&
        ['SUBMITTED', 'PENDING_APPROVAL', 'APPROVED'].includes(req.status)
      )
    })

    const byDepartment: Record<string, number> = {}
    outOnDate.forEach(req => {
      const dept = req.employee.department || 'Unassigned'
      byDepartment[dept] = (byDepartment[dept] || 0) + 1
    })

    coverage.by_date[dateStr] = {
      total_out: outOnDate.length,
      by_department: byDepartment,
    }
  })

  return coverage
}

/**
 * Get department coverage for a specific date
 */
export function getDepartmentCoverage(
  requests: PTORequest[],
  date: Date
): Record<string, number> {
  const outOnDate = requests.filter(req => {
    const reqStart = new Date(req.start_date)
    const reqEnd = new Date(req.end_date)
    return (
      date >= reqStart &&
      date <= reqEnd &&
      ['SUBMITTED', 'PENDING_APPROVAL', 'APPROVED'].includes(req.status)
    )
  })

  const byDepartment: Record<string, number> = {}
  outOnDate.forEach(req => {
    const dept = req.employee.department || 'Unassigned'
    byDepartment[dept] = (byDepartment[dept] || 0) + 1
  })

  return byDepartment
}

/**
 * Get capacity metrics for a specific date
 */
export function getCapacityMetrics(
  requests: PTORequest[],
  totalEmployees: number,
  date: Date
): { available: number; out: number; percentage: number } {
  const outOnDate = requests.filter(req => {
    const reqStart = new Date(req.start_date)
    const reqEnd = new Date(req.end_date)
    return (
      date >= reqStart &&
      date <= reqEnd &&
      ['SUBMITTED', 'PENDING_APPROVAL', 'APPROVED'].includes(req.status)
    )
  })

  const out = outOnDate.length
  const available = totalEmployees - out
  const percentage = totalEmployees > 0 ? Math.round((available / totalEmployees) * 100) : 100

  return { available, out, percentage }
}

/**
 * Get color for request type
 */
export function getRequestTypeColor(requestType: string): string {
  switch (requestType) {
    case 'PTO':
      return '#3b82f6' // Blue
    case 'SICK':
      return '#10b981' // Green
    case 'UNPAID':
      return '#f59e0b' // Orange
    case 'HOLIDAY':
      return '#8b5cf6' // Purple
    default:
      return '#6b7280' // Gray
  }
}

/**
 * Get status indicator style
 */
export function getStatusStyle(status: string): {
  borderStyle: 'solid' | 'dashed'
  opacity: number
  icon?: string
} {
  switch (status) {
    case 'APPROVED':
      return { borderStyle: 'solid', opacity: 1, icon: 'check' }
    case 'SUBMITTED':
    case 'PENDING_APPROVAL':
      return { borderStyle: 'dashed', opacity: 0.8, icon: 'clock' }
    case 'DENIED':
      return { borderStyle: 'solid', opacity: 0.5, icon: 'x' }
    case 'CANCELLED':
      return { borderStyle: 'solid', opacity: 0.3, icon: 'x' }
    default:
      return { borderStyle: 'solid', opacity: 1 }
  }
}

/**
 * Get all dates between start and end (inclusive)
 */
export function getDatesInRange(startDate: Date, endDate: Date): Date[] {
  const dates: Date[] = []
  let current = new Date(startDate)
  while (current <= endDate) {
    dates.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return dates
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Format date range for display
 */
export function formatDateRange(startDate: Date | string, endDate: Date | string): string {
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate
  
  if (start.getTime() === end.getTime()) {
    return formatDate(start)
  }
  
  return `${formatDate(start)} - ${formatDate(end)}`
}

