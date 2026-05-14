import type {
  PeriodicReportRule,
  RAAnnualService,
  ComplianceEvent,
  BillingAnchorStrategy,
  PeriodicReportFrequency,
} from '@/lib/types/elite-registered-agent'

/**
 * Calculate the next periodic report due date based on the rule and formation date.
 * Returns null if hasPeriodicReport is false.
 */
export function getNextPeriodicReportDueDate(
  rule: PeriodicReportRule,
  formationDate: Date,
  today: Date
): Date | null {
  if (!rule.hasPeriodicReport) {
    return null
  }

  if (!rule.dueDateRuleType || !rule.dueDateRuleConfig) {
    // Default to anniversary if no rule specified
    return getNextAnniversaryDate(formationDate, today)
  }

  switch (rule.dueDateRuleType) {
    case 'fixed_month_day': {
      const month = rule.dueDateRuleConfig.month ?? formationDate.getMonth() + 1
      const day = rule.dueDateRuleConfig.day ?? formationDate.getDate()
      return getNextFixedMonthDay(month, day, today)
    }

    case 'anniversary': {
      const offsetMonths = rule.dueDateRuleConfig.offsetMonths ?? 0
      const offsetDays = rule.dueDateRuleConfig.offsetDays ?? 0
      return getNextAnniversaryDate(formationDate, today, offsetMonths, offsetDays)
    }

    case 'fiscal_year_end': {
      const monthsAfter = rule.dueDateRuleConfig.monthsAfterFiscalYearEnd ?? 0
      // Simplified: assume fiscal year end is Dec 31 for now
      const fiscalYearEnd = new Date(today.getFullYear(), 11, 31)
      if (fiscalYearEnd < today) {
        fiscalYearEnd.setFullYear(today.getFullYear() + 1)
      }
      const dueDate = new Date(fiscalYearEnd)
      dueDate.setMonth(dueDate.getMonth() + monthsAfter)
      return dueDate
    }

    case 'special': {
      // Handle biennial odd/even year logic
      if (rule.frequency === 'biennial' && rule.dueDateRuleConfig.evenOddLogic) {
        const month = rule.dueDateRuleConfig.month ?? formationDate.getMonth() + 1
        const day = rule.dueDateRuleConfig.day ?? formationDate.getDate()
        return getNextBiennialDate(month, day, today, rule.dueDateRuleConfig.evenOddLogic)
      }
      // Fallback to fixed month/day
      const month = rule.dueDateRuleConfig.month ?? formationDate.getMonth() + 1
      const day = rule.dueDateRuleConfig.day ?? formationDate.getDate()
      return getNextFixedMonthDay(month, day, today)
    }

    default:
      return getNextAnniversaryDate(formationDate, today)
  }
}

/**
 * Calculate the next RA billing date based on the billing anchor strategy.
 */
export function getNextRABillingDate(options: {
  billingAnchorStrategy: BillingAnchorStrategy
  periodicReportDueDate: Date | null
  raStartDate: Date // when RA service started (or formation date)
  today: Date
  frequency: PeriodicReportFrequency | undefined // from rule, but RA is still annual
}): Date {
  const { billingAnchorStrategy, periodicReportDueDate, raStartDate, today, frequency } = options

  if (billingAnchorStrategy === 'linked_to_periodic_report' && periodicReportDueDate) {
    // RA billing date uses the same month/day as the periodic report due date
    if (frequency === 'biennial') {
      // In biennial states, RA is still annual
      // In report years: RA billing date matches the report date
      // In off years: same month/day but no report
      const reportYear = periodicReportDueDate.getFullYear()
      const reportMonth = periodicReportDueDate.getMonth()
      const reportDay = periodicReportDueDate.getDate()

      // Check if this year is a report year
      const isReportYear = reportYear % 2 === 0 // Simplified: assume even years are report years
      // For now, use the periodic report date if it's in the future, otherwise next year same date
      if (periodicReportDueDate >= today) {
        return periodicReportDueDate
      } else {
        // Next year same month/day
        const nextBilling = new Date(reportYear + 1, reportMonth, reportDay)
        return nextBilling
      }
    } else {
      // Annual: RA billing date matches the periodic report date
      if (periodicReportDueDate >= today) {
        return periodicReportDueDate
      } else {
        // Next year same month/day
        const nextBilling = new Date(periodicReportDueDate)
        nextBilling.setFullYear(nextBilling.getFullYear() + 1)
        return nextBilling
      }
    }
  } else {
    // Independent: anchor to entity's formation/registration anniversary
    return getNextAnniversaryDate(raStartDate, today)
  }
}

/**
 * Generate compliance events for an RA service for the next 12-24 months.
 */
export function generateComplianceEventsForRAService(
  raService: RAAnnualService,
  rule: PeriodicReportRule | null,
  today: Date
): ComplianceEvent[] {
  const events: ComplianceEvent[] = []
  const raServiceId = raService.id
  const clientId = raService.clientId
  const entityId = raService.entityId

  // Generate RA annual fee events for the next 24 months
  const startDate = new Date(raService.nextRABillingDate)
  const endDate = new Date(today)
  endDate.setMonth(endDate.getMonth() + 24)

  let currentRADate = new Date(startDate)
  let eventIndex = 0

  while (currentRADate <= endDate) {
    const raEvent: ComplianceEvent = {
      id: `ra-fee-${raServiceId}-${eventIndex}`,
      clientId,
      entityId,
      raServiceId,
      eventType: 'RA_ANNUAL_FEE',
      title: `RA Annual Fee – ${raService.jurisdiction}`,
      dueDate: currentRADate.toISOString(),
      status: currentRADate < today ? 'Filed' : 'Upcoming',
      createdFrom: 'rule_engine',
    }

    // Check if there's a periodic report due in the same year
    if (rule?.hasPeriodicReport && rule.frequency) {
      const formationDate = new Date(raService.createdAt) // Simplified: use createdAt as formation date
      const periodicReportDue = getNextPeriodicReportDueDate(rule, formationDate, currentRADate)

      if (periodicReportDue) {
        const reportYear = periodicReportDue.getFullYear()
        const raYear = currentRADate.getFullYear()

        // For annual reports: link if same year
        if (rule.frequency === 'annual' && reportYear === raYear) {
          const reportEvent: ComplianceEvent = {
            id: `periodic-report-${raServiceId}-${eventIndex}`,
            clientId,
            entityId,
            raServiceId,
            eventType: 'PERIODIC_REPORT',
            title: `${rule.reportName || 'Periodic Report'} – ${raService.jurisdiction} (${raService.entityType})`,
            dueDate: periodicReportDue.toISOString(),
            status: periodicReportDue < today ? 'Filed' : 'Upcoming',
            linkedEventId: raEvent.id,
            createdFrom: 'rule_engine',
          }
          raEvent.linkedEventId = reportEvent.id
          events.push(reportEvent)
        }

        // For biennial reports: link if same year and it's a report year
        if (rule.frequency === 'biennial' && reportYear === raYear) {
          const reportEvent: ComplianceEvent = {
            id: `periodic-report-${raServiceId}-${eventIndex}`,
            clientId,
            entityId,
            raServiceId,
            eventType: 'PERIODIC_REPORT',
            title: `${rule.reportName || 'Biennial Report'} – ${raService.jurisdiction} (${raService.entityType})`,
            dueDate: periodicReportDue.toISOString(),
            status: periodicReportDue < today ? 'Filed' : 'Upcoming',
            linkedEventId: raEvent.id,
            createdFrom: 'rule_engine',
          }
          raEvent.linkedEventId = reportEvent.id
          events.push(reportEvent)
        }
      }
    }

    events.push(raEvent)

    // Move to next year
    currentRADate = new Date(currentRADate)
    currentRADate.setFullYear(currentRADate.getFullYear() + 1)
    eventIndex++
  }

  // Sort by due date
  events.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())

  return events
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
  const targetYear = evenOddLogic === 'even' ? (isEvenYear ? currentYear : currentYear + 1) : (isEvenYear ? currentYear + 1 : currentYear)

  let nextDate = new Date(targetYear, month - 1, day)

  if (nextDate < today) {
    // Move to next biennial cycle
    nextDate.setFullYear(targetYear + 2)
  }

  return nextDate
}





