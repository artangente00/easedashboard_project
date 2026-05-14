import type { AnnualFilingRule } from '@/lib/types/elite-registered-agent'
import rawAnnualFilingDatesData from '@/data/annual-filing-dates-raw.json'
import { transformToAnnualFilingRules } from './annual-filing-dates-transformer'

/**
 * Annual Filing Rules Service
 * Loads and queries annual filing rules from JSON data
 */

let cachedRules: AnnualFilingRule[] | null = null

/**
 * Load annual filing rules from JSON file
 * Transforms raw JSON format to AnnualFilingRule format
 */
export function loadAnnualFilingRules(): AnnualFilingRule[] {
  if (cachedRules) {
    return cachedRules
  }

  try {
    // Transform raw JSON data to AnnualFilingRule format
    const rules = transformToAnnualFilingRules(rawAnnualFilingDatesData as any)
    cachedRules = rules
    return rules
  } catch (error) {
    console.error('Error loading annual filing rules:', error)
    return []
  }
}

/**
 * Get annual filing rule for a specific jurisdiction and entity type
 * Handles entity type matching with fallbacks (e.g., "Corporation" matches "Domestic Corporation")
 */
export function getAnnualFilingRule(
  jurisdiction: string,
  entityType: string
): AnnualFilingRule | null {
  const rules = loadAnnualFilingRules()
  const jurisdictionLower = jurisdiction.toLowerCase()
  const entityTypeLower = entityType.toLowerCase()
  
  // First try exact match
  let rule = rules.find(
    (r) =>
      r.jurisdiction.toLowerCase() === jurisdictionLower &&
      r.entityType.toLowerCase() === entityTypeLower
  )
  
  if (rule) {
    return rule
  }
  
  // Try matching with entity type normalization
  // "Corporation" should match "Domestic Corporation" or "Foreign Corporation"
  if (entityTypeLower.includes('corporation')) {
    rule = rules.find(
      (r) =>
        r.jurisdiction.toLowerCase() === jurisdictionLower &&
        (r.entityType.toLowerCase().includes('corporation') ||
          r.entityType.toLowerCase() === 'corporation')
    )
  }
  
  // "LLC" should match "LLCs" or "LLC"
  if (entityTypeLower.includes('llc')) {
    rule = rules.find(
      (r) =>
        r.jurisdiction.toLowerCase() === jurisdictionLower &&
        r.entityType.toLowerCase().includes('llc')
    )
  }
  
  return rule || null
}

/**
 * Check if a jurisdiction/entity type combination requires annual filing
 */
export function hasAnnualFiling(jurisdiction: string, entityType: string): boolean {
  const rule = getAnnualFilingRule(jurisdiction, entityType)
  return rule?.hasAnnualFiling ?? false
}

/**
 * Registered Agent data interface for due date calculations
 * Used to provide entity-specific data for accurate due date calculations
 */
export interface RegisteredAgentData {
  formation_date?: Date | string | null // Date entity was formed
  registration_date?: Date | string | null // Date entity registered in state
  fiscal_year_end_month?: number | null // Month of fiscal year end (1-12)
  fiscal_year_end_day?: number | null // Day of fiscal year end (1-31)
  biennial_cycle_type?: string | null // 'even' | 'odd' | null - for biennial states
}

/**
 * Calculate the next annual filing due date based on the rule and RA start date
 * Now accepts Registered Agent data for more accurate calculations
 */
export function calculateNextAnnualFilingDueDate(
  rule: AnnualFilingRule,
  startedRaOn: Date,
  today: Date = new Date(),
  raData?: RegisteredAgentData
): Date | null {
  if (!rule.hasAnnualFiling || !rule.dueDateRuleType || !rule.dueDateRuleConfig) {
    return null
  }

  switch (rule.dueDateRuleType) {
    case 'fixed_month_day': {
      const month = rule.dueDateRuleConfig.month ?? startedRaOn.getMonth() + 1
      const day = rule.dueDateRuleConfig.day ?? startedRaOn.getDate()
      return getNextFixedMonthDay(month, day, today)
    }

    case 'anniversary': {
      const offsetMonths = rule.dueDateRuleConfig.offsetMonths ?? 0
      const offsetDays = rule.dueDateRuleConfig.offsetDays ?? 0
      
      // Use formation_date or registration_date if available, otherwise use startedRaOn
      let anniversaryDate = startedRaOn
      if (raData?.formation_date) {
        anniversaryDate = new Date(raData.formation_date)
      } else if (raData?.registration_date) {
        anniversaryDate = new Date(raData.registration_date)
      }
      
      return getNextAnniversaryDate(anniversaryDate, today, offsetMonths, offsetDays)
    }

    case 'fiscal_year_end': {
      const monthsAfter = rule.dueDateRuleConfig.monthsAfterFiscalYearEnd ?? 0
      
      // Use fiscal_year_end from RA data if available
      let fiscalYearEnd: Date
      if (raData?.fiscal_year_end_month && raData?.fiscal_year_end_day) {
        fiscalYearEnd = new Date(today.getFullYear(), raData.fiscal_year_end_month - 1, raData.fiscal_year_end_day)
      } else {
        // Default to Dec 31
        fiscalYearEnd = new Date(today.getFullYear(), 11, 31)
      }
      
      if (fiscalYearEnd < today) {
        fiscalYearEnd.setFullYear(today.getFullYear() + 1)
      }
      const dueDate = new Date(fiscalYearEnd)
      dueDate.setMonth(dueDate.getMonth() + monthsAfter)
      return dueDate
    }

    case 'special': {
      // Handle biennial odd/even year logic
      if (rule.dueDateRuleConfig.evenOddLogic) {
        const month = rule.dueDateRuleConfig.month ?? startedRaOn.getMonth() + 1
        const day = rule.dueDateRuleConfig.day ?? startedRaOn.getDate()
        
        // Use biennial_cycle_type from RA data if available, otherwise use evenOddLogic from rule
        let evenOddLogic = rule.dueDateRuleConfig.evenOddLogic
        if (raData?.biennial_cycle_type) {
          evenOddLogic = raData.biennial_cycle_type.toLowerCase() as 'even' | 'odd'
        }
        
        return getNextBiennialDate(
          month,
          day,
          today,
          evenOddLogic
        )
      }
      // Fallback to fixed month/day
      const month = rule.dueDateRuleConfig.month ?? startedRaOn.getMonth() + 1
      const day = rule.dueDateRuleConfig.day ?? startedRaOn.getDate()
      return getNextFixedMonthDay(month, day, today)
    }

    default:
      return null
  }
}

/**
 * Calculate the earliest date an annual filing can be submitted
 * Now accepts Registered Agent data for more accurate calculations
 */
export function calculateEarliestFilingDate(
  rule: AnnualFilingRule,
  dueDate: Date,
  startedRaOn: Date,
  today: Date = new Date(),
  raData?: RegisteredAgentData
): Date | null {
  if (!rule.hasAnnualFiling || !rule.earliestFilingDateRuleType) {
    return null
  }

  switch (rule.earliestFilingDateRuleType) {
    case 'days_before_due': {
      const daysBefore = rule.earliestFilingDateRuleConfig?.daysBefore ?? 0
      const earliestDate = new Date(dueDate)
      earliestDate.setDate(earliestDate.getDate() - daysBefore)
      return earliestDate
    }

    case 'fixed_month_day': {
      const month = rule.earliestFilingDateRuleConfig?.month
      const day = rule.earliestFilingDateRuleConfig?.day
      if (month && day) {
        return getNextFixedMonthDay(month, day, today)
      }
      return null
    }

    case 'anniversary': {
      const offsetMonths = rule.earliestFilingDateRuleConfig?.offsetMonths ?? 0
      const offsetDays = rule.earliestFilingDateRuleConfig?.offsetDays ?? 0
      
      // Use formation_date or registration_date if available
      let anniversaryDate = startedRaOn
      if (raData?.formation_date) {
        anniversaryDate = new Date(raData.formation_date)
      } else if (raData?.registration_date) {
        anniversaryDate = new Date(raData.registration_date)
      }
      
      return getNextAnniversaryDate(anniversaryDate, today, offsetMonths, offsetDays)
    }

    default:
      return null
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getNextFixedMonthDay(month: number, day: number, today: Date): Date {
  const currentYear = today.getFullYear()
  const nextDate = new Date(currentYear, month - 1, day)

  if (nextDate < today) {
    nextDate.setFullYear(currentYear + 1)
  }

  return nextDate
}

function getNextAnniversaryDate(
  formationDate: Date,
  today: Date,
  offsetMonths: number = 0,
  offsetDays: number = 0
): Date {
  const formationMonth = formationDate.getMonth()
  const formationDay = formationDate.getDate()
  const currentYear = today.getFullYear()

  let nextDate = new Date(currentYear, formationMonth, formationDay)

  // Apply offsets
  if (offsetMonths !== 0) {
    nextDate.setMonth(nextDate.getMonth() + offsetMonths)
  }
  if (offsetDays !== 0) {
    nextDate.setDate(nextDate.getDate() + offsetDays)
  }

  if (nextDate < today) {
    nextDate.setFullYear(currentYear + 1)
    // Reapply offsets after year change
    if (offsetMonths !== 0) {
      nextDate.setMonth(nextDate.getMonth() + offsetMonths)
    }
    if (offsetDays !== 0) {
      nextDate.setDate(nextDate.getDate() + offsetDays)
    }
  }

  return nextDate
}

function getNextBiennialDate(
  month: number,
  day: number,
  today: Date,
  evenOddLogic: 'even' | 'odd'
): Date {
  const currentYear = today.getFullYear()
  const isEvenYear = currentYear % 2 === 0
  const targetYear =
    evenOddLogic === 'even'
      ? isEvenYear
        ? currentYear
        : currentYear + 1
      : isEvenYear
        ? currentYear + 1
        : currentYear

  let nextDate = new Date(targetYear, month - 1, day)

  if (nextDate < today) {
    // Move to next biennial cycle
    nextDate.setFullYear(targetYear + 2)
  }

  return nextDate
}

