export interface TicketCategoryOption {
  value: string
  label: string
  inboxKey: string
  slaHours: number
}

export const TICKET_CATEGORIES: TicketCategoryOption[] = [
  { value: 'general',          label: 'General Support',        inboxKey: 'support',    slaHours: 24 },
  { value: 'licensing',        label: 'Licensing',              inboxKey: 'licensing',  slaHours: 24 },
  { value: 'filings',          label: 'Filings',                inboxKey: 'filings',    slaHours: 24 },
  { value: 'examinations',     label: 'Regulatory Examination', inboxKey: 'exams',      slaHours: 4  },
  { value: 'complaints',       label: 'Consumer Complaint',     inboxKey: 'complaints', slaHours: 4  },
  { value: 'training',         label: 'Training',               inboxKey: 'training',   slaHours: 48 },
  { value: 'loan_audits',      label: 'Loan Audit',             inboxKey: 'auditdesk',  slaHours: 24 },
  { value: 'billing',          label: 'Billing',                inboxKey: 'billing',    slaHours: 48 },
  { value: 'marketing_review', label: 'Marketing Review',       inboxKey: 'marketing',  slaHours: 48 },
  { value: 'onboarding',       label: 'Onboarding',             inboxKey: 'onboarding', slaHours: 24 },
]

export const TICKET_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  TICKET_CATEGORIES.map(c => [c.value, c.label])
)
