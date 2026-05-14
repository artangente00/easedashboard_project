// Date utility functions for loan audits metrics

import { PeriodGranularity } from '@/types/loan-audits'

// Re-export for convenience
export type { PeriodGranularity }

/**
 * Get quarter number (1-4) from a date
 */
export function getQuarter(date: Date): number {
  return Math.floor(date.getMonth() / 3) + 1
}

/**
 * Get quarter start date
 */
export function getQuarterStart(date: Date): Date {
  const quarter = getQuarter(date)
  const year = date.getFullYear()
  const month = (quarter - 1) * 3
  return new Date(year, month, 1)
}

/**
 * Get quarter end date
 */
export function getQuarterEnd(date: Date): Date {
  const quarter = getQuarter(date)
  const year = date.getFullYear()
  const month = quarter * 3 // Next quarter's first month
  return new Date(year, month, 0) // Last day of current quarter
}

/**
 * Format quarter as string (e.g., "2025-Q1")
 */
export function formatQuarter(date: Date): string {
  const year = date.getFullYear()
  const quarter = getQuarter(date)
  return `${year}-Q${quarter}`
}

/**
 * Parse quarter string (e.g., "2025-Q1") to start and end dates
 */
export function parseQuarter(quarterStr: string): { start: Date; end: Date } {
  const [year, q] = quarterStr.split('-Q') as [string, string]
  const quarter = parseInt(q, 10)
  const startMonth = (quarter - 1) * 3
  const endMonth = quarter * 3
  
  return {
    start: new Date(parseInt(year, 10), startMonth, 1),
    end: new Date(parseInt(year, 10), endMonth, 0),
  }
}

/**
 * Get period label based on granularity
 */
export function formatPeriod(date: Date, granularity: PeriodGranularity): string {
  switch (granularity) {
    case 'quarterly':
      return formatQuarter(date)
    case 'monthly':
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    case 'weekly':
      const weekStart = getWeekStart(date)
      return `${weekStart.getFullYear()}-W${getWeekNumber(weekStart)}`
    case 'daily':
      return date.toISOString().split('T')[0]!
    default:
      return formatQuarter(date)
  }
}

/**
 * Get week start (Monday)
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Adjust when day is Sunday
  return new Date(d.setDate(diff))
}

/**
 * Get week number in year
 */
export function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

/**
 * Group dates by period
 */
export function groupByPeriod(
  dates: Date[],
  granularity: PeriodGranularity
): Map<string, Date[]> {
  const groups = new Map<string, Date[]>()
  
  dates.forEach(date => {
    const period = formatPeriod(date, granularity)
    if (!groups.has(period)) {
      groups.set(period, [])
    }
    groups.get(period)!.push(date)
  })
  
  return groups
}

/**
 * Get date range presets
 */
export interface DateRangePreset {
  label: string
  startDate: Date
  endDate: Date
}

export function getDateRangePresets(): DateRangePreset[] {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  
  // Last 30 days
  const last30Days = new Date(today)
  last30Days.setDate(last30Days.getDate() - 30)
  
  // This quarter
  const thisQuarterStart = getQuarterStart(today)
  const thisQuarterEnd = getQuarterEnd(today)
  
  // Last quarter
  const lastQuarterStart = new Date(thisQuarterStart)
  lastQuarterStart.setMonth(lastQuarterStart.getMonth() - 3)
  const lastQuarterEnd = new Date(thisQuarterStart)
  lastQuarterEnd.setDate(lastQuarterEnd.getDate() - 1)
  
  // Year to date
  const ytdStart = new Date(today.getFullYear(), 0, 1)
  
  return [
    {
      label: 'Last 30 Days',
      startDate: last30Days,
      endDate: today,
    },
    {
      label: 'This Quarter',
      startDate: thisQuarterStart,
      endDate: thisQuarterEnd,
    },
    {
      label: 'Last Quarter',
      startDate: lastQuarterStart,
      endDate: lastQuarterEnd,
    },
    {
      label: 'Year to Date',
      startDate: ytdStart,
      endDate: today,
    },
  ]
}

/**
 * Get all quarters in a date range
 */
export function getQuartersInRange(startDate: Date, endDate: Date): string[] {
  const quarters: string[] = []
  const current = new Date(startDate)
  
  while (current <= endDate) {
    const quarter = formatQuarter(current)
    if (!quarters.includes(quarter)) {
      quarters.push(quarter)
    }
    // Move to next quarter
    current.setMonth(current.getMonth() + 3)
  }
  
  return quarters.sort()
}

/**
 * Get period boundaries for a given period string
 */
export function getPeriodBoundaries(
  period: string,
  granularity: PeriodGranularity
): { start: Date; end: Date } {
  switch (granularity) {
    case 'quarterly':
      return parseQuarter(period)
    case 'monthly': {
      const [year, month] = period.split('-') as [string, string]
      const start = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1)
      const end = new Date(parseInt(year, 10), parseInt(month, 10), 0)
      return { start, end }
    }
    case 'weekly': {
      // Parse ISO week format: YYYY-Www
      const [year, week] = period.split('-W') as [string, string]
      const start = getWeekStartFromWeekNumber(parseInt(year, 10), parseInt(week, 10))
      const end = new Date(start)
      end.setDate(end.getDate() + 6)
      return { start, end }
    }
    case 'daily': {
      const date = new Date(period)
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      return { start, end }
    }
    default:
      return parseQuarter(period)
  }
}

/**
 * Get week start from week number
 */
function getWeekStartFromWeekNumber(year: number, week: number): Date {
  const simple = new Date(year, 0, 1 + (week - 1) * 7)
  const dow = simple.getDay()
  const ISOweekStart = simple
  if (dow <= 4) {
    ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1)
  } else {
    ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay())
  }
  return ISOweekStart
}

