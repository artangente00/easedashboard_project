/**
 * Date Parser for Annual Filing Dates
 * Parses various date formats from the annual filing dates JSON
 */

/**
 * Parse a date string in format "DD-MMM" (e.g., "2-Jan", "15-Apr", "30-Jun")
 * Returns { month: number, day: number } or null if invalid
 */
export function parseFixedMonthDay(dateStr: string): { month: number; day: number } | null {
  if (!dateStr || dateStr === 'N/A' || dateStr === 'Unknown') {
    return null
  }

  // Match patterns like "2-Jan", "15-Apr", "30-Jun"
  const match = dateStr.match(/^(\d{1,2})-([A-Za-z]{3})$/i)
  if (!match) {
    return null
  }

  const day = parseInt(match[1] ?? '', 10)
  const monthStr = match[2]!.toLowerCase()

  const monthMap: Record<string, number> = {
    jan: 1,
    feb: 2,
    mar: 3,
    apr: 4,
    may: 5,
    jun: 6,
    jul: 7,
    aug: 8,
    sep: 9,
    oct: 10,
    nov: 11,
    dec: 12,
  }

  const month = monthMap[monthStr]
  if (!month || day < 1 || day > 31) {
    return null
  }

  return { month, day }
}

/**
 * Parse a relative date string like "30 days prior", "3 months prior"
 * Returns number of days or null
 */
export function parseDaysBefore(daysStr: string): number | null {
  if (!daysStr || daysStr === 'N/A' || daysStr === 'Unknown') {
    return null
  }

  // Match patterns like "30 days prior", "3 months prior", "60 days before"
  const daysMatch = daysStr.match(/(\d+)\s*days?\s*(prior|before)/i)
  if (daysMatch) {
    return parseInt(daysMatch[1] ?? '', 10)
  }

  // Match patterns like "3 months prior" - convert to days (approximate)
  const monthsMatch = daysStr.match(/(\d+)\s*months?\s*(prior|before)/i)
  if (monthsMatch) {
    const months = parseInt(monthsMatch[1] ?? '', 10)
    return months * 30 // Approximate
  }

  return null
}

/**
 * Parse months offset from a string like "2.5 months after fiscal year end"
 * Returns number of months or null
 */
export function parseMonthsAfter(text: string): number | null {
  if (!text || text === 'N/A' || text === 'Unknown') {
    return null
  }

  // Match patterns like "2.5 months after", "3 months after", "2 1/2 months after"
  const match = text.match(/(\d+(?:\.\d+)?|\d+\s*\/\s*\d+)\s*months?\s*after/i)
  if (!match) {
    return null
  }

  const value = match[1]!
  if (value.includes('/')) {
    // Handle fractions like "2 1/2" or "1/2"
    const parts = value.split(/\s*\/\s*/)
    if (parts.length === 2) {
      const num = parseFloat(parts[0] ?? '') / parseFloat(parts[1] ?? '')
      return num
    }
  }

  return parseFloat(value)
}

/**
 * Detect if a date_due string indicates anniversary-based calculation
 */
export function isAnniversaryBased(dateStr: string): boolean {
  if (!dateStr || dateStr === 'N/A' || dateStr === 'Unknown') {
    return false
  }

  const lower = dateStr.toLowerCase()
  return (
    lower.includes('anniversary') ||
    lower.includes('annually by the last day of the anniversary month') ||
    lower.includes('annually by the end of the month of initial registration') ||
    lower.includes('annually by the end of the month in which') ||
    lower.includes('by the registration anniversary date') ||
    lower.includes('anniversary date of') ||
    lower.includes('anniversary of initial formation') ||
    lower.includes('anniversary of original filing') ||
    lower.includes('anniversary month')
  )
}

/**
 * Detect if a date_due string indicates fiscal year end calculation
 */
export function isFiscalYearBased(dateStr: string): boolean {
  if (!dateStr || dateStr === 'N/A' || dateStr === 'Unknown') {
    return false
  }

  const lower = dateStr.toLowerCase()
  return (
    lower.includes('fiscal year') ||
    lower.includes('fiscal year end') ||
    lower.includes('months after fiscal year end') ||
    lower.includes('following the close of the corporation') ||
    lower.includes('following the close of the entity')
  )
}

/**
 * Parse biennial logic from text
 * Returns 'even', 'odd', or null
 */
export function parseBiennialLogic(text: string): 'even' | 'odd' | null {
  if (!text || text === 'N/A' || text === 'Unknown') {
    return null
  }

  const lower = text.toLowerCase()
  if (lower.includes('even') && (lower.includes('year') || lower.includes('numbered'))) {
    return 'even'
  }
  if (lower.includes('odd') && (lower.includes('year') || lower.includes('numbered'))) {
    return 'odd'
  }

  return null
}

/**
 * Parse quarter-based logic
 * Returns quarter number (1-4) or null
 */
export function parseQuarter(text: string): number | null {
  if (!text || text === 'N/A' || text === 'Unknown') {
    return null
  }

  const lower = text.toLowerCase()
  if (lower.includes('first quarter') || lower.includes('q1')) return 1
  if (lower.includes('second quarter') || lower.includes('q2')) return 2
  if (lower.includes('third quarter') || lower.includes('q3')) return 3
  if (lower.includes('fourth quarter') || lower.includes('q4')) return 4

  return null
}

/**
 * Normalize entity type from JSON to standard format
 */
export function normalizeEntityType(entityType: string): string {
  const lower = entityType.toLowerCase()
  
  if (lower.includes('llc') || lower === 'llcs') {
    return 'LLC'
  }
  if (lower.includes('corporation') || lower.includes('corp')) {
    if (lower.includes('domestic')) {
      return 'Domestic Corporation'
    }
    if (lower.includes('foreign')) {
      return 'Foreign Corporation'
    }
    return 'Corporation'
  }
  
  return entityType
}

/**
 * Check if entity type applies to all entities
 */
export function appliesToAllEntities(appliesTo: string[]): boolean {
  return (
    appliesTo.length === 0 ||
    appliesTo.includes('Unknown') ||
    appliesTo.some((e) => e.toLowerCase() === 'unknown')
  )
}



