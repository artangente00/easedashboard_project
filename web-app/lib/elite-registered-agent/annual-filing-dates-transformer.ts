/**
 * Transformer for Annual Filing Dates JSON
 * Converts user's JSON format to AnnualFilingRule format
 */

import type { AnnualFilingRule } from '@/lib/types/elite-registered-agent'
import { FilingType } from '@/lib/types/elite-registered-agent'
import {
  parseFixedMonthDay,
  parseDaysBefore,
  parseMonthsAfter,
  isAnniversaryBased,
  isFiscalYearBased,
  parseBiennialLogic,
  normalizeEntityType,
  appliesToAllEntities,
} from './date-parser'

/**
 * Raw JSON format from user
 */
export interface RawAnnualFilingDate {
  jurisdiction: string
  jurisdiction_code: string
  state_report: string
  applies_to_entities: string[]
  when_filing_opens: string
  date_due: string
  frequency: string
  additional_notes: string
}

/**
 * Transform raw JSON data to AnnualFilingRule format
 */
export function transformToAnnualFilingRules(
  rawData: RawAnnualFilingDate[]
): AnnualFilingRule[] {
  const rules: AnnualFilingRule[] = []

  for (const raw of rawData) {
    // Skip entries with N/A for everything
    if (
      raw.state_report === 'N/A' &&
      raw.date_due === 'N/A' &&
      raw.frequency === 'N/A'
    ) {
      continue
    }

    // Determine if annual filing is required
    const hasAnnualFiling = raw.state_report !== 'N/A' && raw.date_due !== 'N/A'

    // Map frequency
    const frequency = raw.frequency?.toLowerCase()
    const isBiennial = frequency === 'biennial'

    // Parse due date rule
    const dueDateRule = parseDueDateRule(raw.date_due, raw.frequency, raw.additional_notes)

    // Parse earliest filing date rule
    const earliestFilingRule = parseEarliestFilingRule(raw.when_filing_opens, raw.date_due)

    // Determine filing type (default to PERIODIC_REPORT)
    const filingType: FilingType = FilingType.PERIODIC_REPORT

    // Handle entity types
    if (appliesToAllEntities(raw.applies_to_entities)) {
      // Check notes for exclusions (e.g., "**Not necessary for LLC's")
      const notes = (raw.additional_notes || '').toLowerCase()
      const excludeLLC = notes.includes("not necessary for llc") || notes.includes("no annual report for llc")
      const excludeCorp = notes.includes("not necessary for corp") || notes.includes("no annual report for corp")
      
      // Create rules for common entity types, excluding those mentioned in notes
      if (!excludeLLC) {
        rules.push({
          jurisdiction: raw.jurisdiction_code || raw.jurisdiction,
          entityType: 'LLC',
          hasAnnualFiling,
          filingType,
          reportName: raw.state_report !== 'N/A' ? raw.state_report : undefined,
          ...dueDateRule,
          ...earliestFilingRule,
          notes: raw.additional_notes !== 'N/A' ? raw.additional_notes : undefined,
        })
      }
      if (!excludeCorp) {
        rules.push({
          jurisdiction: raw.jurisdiction_code || raw.jurisdiction,
          entityType: 'Corporation',
          hasAnnualFiling,
          filingType,
          reportName: raw.state_report !== 'N/A' ? raw.state_report : undefined,
          ...dueDateRule,
          ...earliestFilingRule,
          notes: raw.additional_notes !== 'N/A' ? raw.additional_notes : undefined,
        })
      }
    } else {
      // Create separate rules for each entity type
      for (const entityTypeStr of raw.applies_to_entities) {
        const entityType = normalizeEntityType(entityTypeStr)
        
        // Skip if entity type is empty or "Unknown"
        if (!entityType || entityType.toLowerCase() === 'unknown') {
          continue
        }
        
        rules.push({
          jurisdiction: raw.jurisdiction_code || raw.jurisdiction,
          entityType,
          hasAnnualFiling,
          filingType,
          reportName: raw.state_report !== 'N/A' ? raw.state_report : undefined,
          ...dueDateRule,
          ...earliestFilingRule,
          notes: raw.additional_notes !== 'N/A' ? raw.additional_notes : undefined,
        })
      }
    }
  }

  return rules
}

/**
 * Parse due date rule from date_due string
 */
function parseDueDateRule(
  dateDue: string,
  frequency: string,
  notes: string
): {
  dueDateRuleType?: AnnualFilingRule['dueDateRuleType']
  dueDateRuleConfig?: AnnualFilingRule['dueDateRuleConfig']
} {
  if (!dateDue || dateDue === 'N/A' || dateDue === 'Unknown') {
    return {}
  }

  // Check for fixed month/day (e.g., "2-Jan", "15-Apr", "30-Jun")
  const fixedDate = parseFixedMonthDay(dateDue)
  if (fixedDate) {
    const biennialLogic = parseBiennialLogic(notes || dateDue)
    // Also check if frequency indicates biennial
    const isBiennial = frequency?.toLowerCase() === 'biennial'
    
    if (biennialLogic || isBiennial) {
      return {
        dueDateRuleType: 'special',
        dueDateRuleConfig: {
          month: fixedDate.month,
          day: fixedDate.day,
          ...(biennialLogic && { evenOddLogic: biennialLogic }),
        },
      }
    }
    
    return {
      dueDateRuleType: 'fixed_month_day',
      dueDateRuleConfig: {
        month: fixedDate.month,
        day: fixedDate.day,
      },
    }
  }

  // Check for anniversary-based
  if (isAnniversaryBased(dateDue)) {
    // Try to extract offset from notes or dateDue
    const offsetMonths = parseMonthsAfter(dateDue) || 0
    return {
      dueDateRuleType: 'anniversary',
      dueDateRuleConfig: {
        offsetMonths: Math.floor(offsetMonths),
        offsetDays: Math.round((offsetMonths % 1) * 30), // Convert fractional months to days
      },
    }
  }

  // Check for fiscal year end
  if (isFiscalYearBased(dateDue)) {
    const monthsAfter = parseMonthsAfter(dateDue) || 0
    return {
      dueDateRuleType: 'fiscal_year_end',
      dueDateRuleConfig: {
        monthsAfterFiscalYearEnd: Math.round(monthsAfter * 10) / 10, // Round to 1 decimal
      },
    }
  }

  // Check for biennial with even/odd logic in notes
  const biennialLogic = parseBiennialLogic(notes || '')
  if (biennialLogic && frequency?.toLowerCase() === 'biennial') {
    // Try to extract month/day from dateDue or notes
    const fixedFromNotes = parseFixedMonthDay(notes || '')
    if (fixedFromNotes) {
      return {
        dueDateRuleType: 'special',
        dueDateRuleConfig: {
          month: fixedFromNotes.month,
          day: fixedFromNotes.day,
          evenOddLogic: biennialLogic,
        },
      }
    }
  }

  // Default to anniversary if we can't parse
  return {
    dueDateRuleType: 'anniversary',
    dueDateRuleConfig: {
      offsetMonths: 0,
      offsetDays: 0,
    },
  }
}

/**
 * Parse earliest filing date rule from when_filing_opens string
 */
function parseEarliestFilingRule(
  whenFilingOpens: string,
  dateDue: string
): {
  earliestFilingDateRuleType?: AnnualFilingRule['earliestFilingDateRuleType']
  earliestFilingDateRuleConfig?: AnnualFilingRule['earliestFilingDateRuleConfig']
} {
  if (!whenFilingOpens || whenFilingOpens === 'N/A' || whenFilingOpens === 'Unknown') {
    return {}
  }

  // Check for fixed date
  const fixedDate = parseFixedMonthDay(whenFilingOpens)
  if (fixedDate) {
    return {
      earliestFilingDateRuleType: 'fixed_month_day',
      earliestFilingDateRuleConfig: {
        month: fixedDate.month,
        day: fixedDate.day,
      },
    }
  }

  // Check for days before due
  const daysBefore = parseDaysBefore(whenFilingOpens)
  if (daysBefore !== null) {
    return {
      earliestFilingDateRuleType: 'days_before_due',
      earliestFilingDateRuleConfig: {
        daysBefore,
      },
    }
  }

  // Check for months before (convert to days)
  const monthsBefore = parseMonthsAfter(whenFilingOpens.replace('after', 'before'))
  if (monthsBefore !== null) {
    return {
      earliestFilingDateRuleType: 'days_before_due',
      earliestFilingDateRuleConfig: {
        daysBefore: Math.round(monthsBefore * 30),
      },
    }
  }

  // Default: no earliest filing date rule
  return {}
}

