import type {
  RAAnnualService,
  PeriodicReportRule,
} from '@/lib/types/elite-registered-agent'
import { getNextPeriodicReportDueDate, getNextRABillingDate } from './ra-service-helpers'

/**
 * Mock Periodic Report Rules
 * These define the periodic report requirements for each jurisdiction + entity type combination
 */
export const mockPeriodicReportRules: PeriodicReportRule[] = [
  // California - LLC
  {
    jurisdiction: 'California',
    entityType: 'LLC',
    hasPeriodicReport: true,
    reportName: 'Statement of Information (LLCs)',
    frequency: 'biennial',
    dueDateRuleType: 'fixed_month_day',
    dueDateRuleConfig: {
      month: 5, // May
      day: 15,
      evenOddLogic: 'even', // Even years (2024, 2026, etc.)
    },
    notes: 'Biennial Statement of Information due May 15 in even-numbered years',
  },
  // California - Corporation
  {
    jurisdiction: 'California',
    entityType: 'Corporation',
    hasPeriodicReport: true,
    reportName: 'Statement of Information',
    frequency: 'annual',
    dueDateRuleType: 'anniversary',
    dueDateRuleConfig: {
      offsetMonths: 0,
      offsetDays: 0,
    },
    notes: 'Annual Statement of Information due on formation anniversary',
  },
  // Delaware - LLC
  {
    jurisdiction: 'Delaware',
    entityType: 'LLC',
    hasPeriodicReport: true,
    reportName: 'Annual Report',
    frequency: 'annual',
    dueDateRuleType: 'fixed_month_day',
    dueDateRuleConfig: {
      month: 6, // June
      day: 1,
    },
    notes: 'Annual Report due June 1',
  },
  // Delaware - Corporation
  {
    jurisdiction: 'Delaware',
    entityType: 'Corporation',
    hasPeriodicReport: true,
    reportName: 'Annual Report',
    frequency: 'annual',
    dueDateRuleType: 'fixed_month_day',
    dueDateRuleConfig: {
      month: 3, // March
      day: 1,
    },
    notes: 'Annual Report due March 1',
  },
  // Texas - LLC
  {
    jurisdiction: 'Texas',
    entityType: 'LLC',
    hasPeriodicReport: true,
    reportName: 'Public Information Report',
    frequency: 'annual',
    dueDateRuleType: 'anniversary',
    dueDateRuleConfig: {
      offsetMonths: 0,
      offsetDays: 0,
    },
    notes: 'Annual Public Information Report due on formation anniversary',
  },
  // Nevada - LLC (no periodic report for LLCs)
  {
    jurisdiction: 'Nevada',
    entityType: 'LLC',
    hasPeriodicReport: false,
    notes: 'No periodic report required for LLCs in Nevada',
  },
  // Nevada - Corporation
  {
    jurisdiction: 'Nevada',
    entityType: 'Corporation',
    hasPeriodicReport: true,
    reportName: 'Annual List',
    frequency: 'annual',
    dueDateRuleType: 'fixed_month_day',
    dueDateRuleConfig: {
      month: 3, // March
      day: 31,
    },
    notes: 'Annual List due March 31',
  },
]

/**
 * Get a periodic report rule for a given jurisdiction and entity type
 */
export function getPeriodicReportRule(
  jurisdiction: string,
  entityType: string
): PeriodicReportRule | null {
  return (
    mockPeriodicReportRules.find(
      (rule) => rule.jurisdiction === jurisdiction && rule.entityType === entityType
    ) || null
  )
}

/**
 * Generate mock RA Annual Service records
 */
export function generateMockRAServices(): RAAnnualService[] {
  const today = new Date()
  const services: RAAnnualService[] = []

  // Service 1: California LLC (biennial report state)
  const caLLCFormation = new Date('2020-03-15')
  const caLLCRule = getPeriodicReportRule('California', 'LLC')
  const caLLCPeriodicReportDue = caLLCRule
    ? getNextPeriodicReportDueDate(caLLCRule, caLLCFormation, today)
    : null
  const caLLCRABillingDate = getNextRABillingDate({
    billingAnchorStrategy: caLLCRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    periodicReportDueDate: caLLCPeriodicReportDue,
    raStartDate: caLLCFormation,
    today,
    frequency: caLLCRule?.frequency,
  })

  services.push({
    id: 'ra-001',
    clientId: 'client-001',
    entityId: 'entity-001',
    entityName: 'ABC Holdings, LLC',
    jurisdiction: 'California',
    entityType: 'LLC',
    status: 'Active',
    annualFee: 125.0,
    hardCost: 45.0,
    currency: 'USD',
    billingFrequency: 'annual',
    billingAnchorStrategy: caLLCRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    nextPeriodicReportDueDate: caLLCPeriodicReportDue?.toISOString() || null,
    nextRABillingDate: caLLCRABillingDate.toISOString(),
    lastBilledDate: new Date('2024-05-15').toISOString(),
    createdAt: caLLCFormation.toISOString(),
    updatedAt: today.toISOString(),
  })

  // Service 2: Delaware Corporation (annual report state)
  const deCorpFormation = new Date('2019-06-10')
  const deCorpRule = getPeriodicReportRule('Delaware', 'Corporation')
  const deCorpPeriodicReportDue = deCorpRule
    ? getNextPeriodicReportDueDate(deCorpRule, deCorpFormation, today)
    : null
  const deCorpRABillingDate = getNextRABillingDate({
    billingAnchorStrategy: deCorpRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    periodicReportDueDate: deCorpPeriodicReportDue,
    raStartDate: deCorpFormation,
    today,
    frequency: deCorpRule?.frequency,
  })

  services.push({
    id: 'ra-002',
    clientId: 'client-001',
    entityId: 'entity-002',
    entityName: 'ABC Holdings, LLC',
    jurisdiction: 'Delaware',
    entityType: 'Corporation',
    status: 'Active',
    annualFee: 125.0,
    hardCost: 45.0,
    currency: 'USD',
    billingFrequency: 'annual',
    billingAnchorStrategy: deCorpRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    nextPeriodicReportDueDate: deCorpPeriodicReportDue?.toISOString() || null,
    nextRABillingDate: deCorpRABillingDate.toISOString(),
    lastBilledDate: new Date('2024-03-01').toISOString(),
    createdAt: deCorpFormation.toISOString(),
    updatedAt: today.toISOString(),
  })

  // Service 3: Texas LLC (annual report, anniversary-based)
  const txLLCFormation = new Date('2021-09-20')
  const txLLCRule = getPeriodicReportRule('Texas', 'LLC')
  const txLLCPeriodicReportDue = txLLCRule
    ? getNextPeriodicReportDueDate(txLLCRule, txLLCFormation, today)
    : null
  const txLLCRABillingDate = getNextRABillingDate({
    billingAnchorStrategy: txLLCRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    periodicReportDueDate: txLLCPeriodicReportDue,
    raStartDate: txLLCFormation,
    today,
    frequency: txLLCRule?.frequency,
  })

  services.push({
    id: 'ra-003',
    clientId: 'client-002',
    entityId: 'entity-003',
    entityName: 'XYZ Ventures, LLC',
    jurisdiction: 'Texas',
    entityType: 'LLC',
    status: 'Active',
    annualFee: 125.0,
    hardCost: 45.0,
    currency: 'USD',
    billingFrequency: 'annual',
    billingAnchorStrategy: txLLCRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    nextPeriodicReportDueDate: txLLCPeriodicReportDue?.toISOString() || null,
    nextRABillingDate: txLLCRABillingDate.toISOString(),
    lastBilledDate: new Date('2024-09-20').toISOString(),
    createdAt: txLLCFormation.toISOString(),
    updatedAt: today.toISOString(),
  })

  // Service 4: Nevada LLC (no periodic report)
  const nvLLCFormation = new Date('2022-01-15')
  const nvLLCRule = getPeriodicReportRule('Nevada', 'LLC')
  const nvLLCRABillingDate = getNextRABillingDate({
    billingAnchorStrategy: 'independent',
    periodicReportDueDate: null,
    raStartDate: nvLLCFormation,
    today,
    frequency: undefined,
  })

  services.push({
    id: 'ra-004',
    clientId: 'client-003',
    entityId: 'entity-004',
    entityName: 'Nevada Holdings, LLC',
    jurisdiction: 'Nevada',
    entityType: 'LLC',
    status: 'Active',
    annualFee: 125.0,
    hardCost: 45.0,
    currency: 'USD',
    billingFrequency: 'annual',
    billingAnchorStrategy: 'independent',
    nextPeriodicReportDueDate: null,
    nextRABillingDate: nvLLCRABillingDate.toISOString(),
    lastBilledDate: new Date('2024-01-15').toISOString(),
    createdAt: nvLLCFormation.toISOString(),
    updatedAt: today.toISOString(),
  })

  // Service 5: California Corporation (annual report)
  const caCorpFormation = new Date('2020-08-01')
  const caCorpRule = getPeriodicReportRule('California', 'Corporation')
  const caCorpPeriodicReportDue = caCorpRule
    ? getNextPeriodicReportDueDate(caCorpRule, caCorpFormation, today)
    : null
  const caCorpRABillingDate = getNextRABillingDate({
    billingAnchorStrategy: caCorpRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    periodicReportDueDate: caCorpPeriodicReportDue,
    raStartDate: caCorpFormation,
    today,
    frequency: caCorpRule?.frequency,
  })

  services.push({
    id: 'ra-005',
    clientId: 'client-001',
    entityId: 'entity-005',
    entityName: 'ABC Holdings, LLC',
    jurisdiction: 'California',
    entityType: 'Corporation',
    status: 'Active',
    annualFee: 125.0,
    hardCost: 45.0,
    currency: 'USD',
    billingFrequency: 'annual',
    billingAnchorStrategy: caCorpRule?.hasPeriodicReport
      ? 'linked_to_periodic_report'
      : 'independent',
    nextPeriodicReportDueDate: caCorpPeriodicReportDue?.toISOString() || null,
    nextRABillingDate: caCorpRABillingDate.toISOString(),
    lastBilledDate: new Date('2024-08-01').toISOString(),
    createdAt: caCorpFormation.toISOString(),
    updatedAt: today.toISOString(),
  })

  return services
}





