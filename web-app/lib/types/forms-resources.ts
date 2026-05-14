// Types for Forms & Resources Library

export enum FormsResourceCategory {
  COMPANY_GOVERNANCE = 'COMPANY_GOVERNANCE',
  LICENSING_NMLS = 'LICENSING_NMLS',
  POLICIES_PROCEDURES = 'POLICIES_PROCEDURES',
  LOAN_OPERATIONS_DISCLOSURES = 'LOAN_OPERATIONS_DISCLOSURES',
  COMPLIANCE_AUDIT_TOOLS = 'COMPLIANCE_AUDIT_TOOLS',
  MARKETING_ADVERTISING = 'MARKETING_ADVERTISING',
  BSA_AML_FRAUD = 'BSA_AML_FRAUD',
  COMPLAINTS_ESCALATIONS = 'COMPLAINTS_ESCALATIONS',
  HR_TRAINING_LO_COMP = 'HR_TRAINING_LO_COMP',
  IT_SECURITY_VENDOR_MGMT = 'IT_SECURITY_VENDOR_MGMT',
  STATE_SPECIFIC = 'STATE_SPECIFIC',
  TOOLS_CALCULATORS_JOB_AIDS = 'TOOLS_CALCULATORS_JOB_AIDS',
}

export enum FormsResourceStatus {
  DRAFT = 'DRAFT',
  IN_REVIEW = 'IN_REVIEW',
  APPROVED = 'APPROVED',
  ARCHIVED = 'ARCHIVED',
}

export interface FormsResourceDocument {
  id: string
  client_id: string
  title: string
  description?: string | null
  category: FormsResourceCategory
  topic_tags?: string[] | null
  state_tags?: string[] | null
  audience_tags?: string[] | null
  doc_type_tags?: string[] | null
  service_line_tags?: string[] | null
  internal_document_tags?: string[] | null
  status_tag: FormsResourceStatus
  is_internal?: boolean
  owner?: string | null
  effective_date?: string | null
  next_review_date?: string | null
  file_url: string
  original_file_name?: string | null
  created_at: string
  updated_at: string
  // Company-wide mode fields
  client_name?: string
  client_nmls_id?: string | null
  client_count?: number // Number of clients this document is available to (for company-wide documents)
}

export interface CreateFormsResourceInput {
  title: string
  description?: string
  category: FormsResourceCategory
  topic_tags?: string[]
  state_tags?: string[]
  audience_tags?: string[]
  doc_type_tags?: string[]
  service_line_tags?: string[]
  internal_document_tags?: string[]
  status_tag?: FormsResourceStatus
  owner?: string
  effective_date?: string
  next_review_date?: string
  file_url: string
  original_file_name?: string
}

export interface UpdateFormsResourceInput extends Partial<CreateFormsResourceInput> {
  id: string
}

// Category display labels
export const CATEGORY_LABELS: Record<FormsResourceCategory, string> = {
  [FormsResourceCategory.COMPANY_GOVERNANCE]: 'Company Governance',
  [FormsResourceCategory.LICENSING_NMLS]: 'Licensing & NMLS',
  [FormsResourceCategory.POLICIES_PROCEDURES]: 'Policies & Procedures',
  [FormsResourceCategory.LOAN_OPERATIONS_DISCLOSURES]: 'Loan Operations & Disclosures',
  [FormsResourceCategory.COMPLIANCE_AUDIT_TOOLS]: 'Compliance & Audit Tools',
  [FormsResourceCategory.MARKETING_ADVERTISING]: 'Marketing & Advertising',
  [FormsResourceCategory.BSA_AML_FRAUD]: 'BSA/AML & Fraud',
  [FormsResourceCategory.COMPLAINTS_ESCALATIONS]: 'Complaints & Escalations',
  [FormsResourceCategory.HR_TRAINING_LO_COMP]: 'HR, Training & LO Comp',
  [FormsResourceCategory.IT_SECURITY_VENDOR_MGMT]: 'IT Security & Vendor Mgmt',
  [FormsResourceCategory.STATE_SPECIFIC]: 'State Specific',
  [FormsResourceCategory.TOOLS_CALCULATORS_JOB_AIDS]: 'Tools, Calculators & Job Aids',
}

// Status display labels
export const STATUS_LABELS: Record<FormsResourceStatus, string> = {
  [FormsResourceStatus.DRAFT]: 'Draft',
  [FormsResourceStatus.IN_REVIEW]: 'In Review',
  [FormsResourceStatus.APPROVED]: 'Approved',
  [FormsResourceStatus.ARCHIVED]: 'Archived',
}

// Predefined tag options
export const TOPIC_TAGS = [
  'AML/BSA',
  'Fair Lending / ECOA',
  'RESPA / MSA',
  'TILA / TRID',
  'Advertising & Marketing',
  'Complaints & UDAAP',
  'QC / Post-Closing',
  'IT / GLBA',
  'HR & LO Comp',
  'Licensing & NMLS',
  'Exam / Audit Prep',
  'Operations / Processing',
]

export const AUDIENCE_TAGS = [
  'Management / Owners',
  'Compliance Team',
  'Operations / Processing',
  'Loan Originators',
  'Branch Managers',
  'HR / Payroll',
]

export const DOC_TYPE_TAGS = [
  'Policy',
  'Procedure / SOP',
  'Checklist',
  'Form / Template',
  'Worksheet',
  'Job Aid / Guide',
  'Training / Slide Deck',
  'Reference Only',
]

export const SERVICE_LINE_TAGS = [
  'Company Licensing',
  'MLO Licensing',
  'Marketing Review',
  'Loan Audits',
  'BSA/AML Audit',
  'GLBA/IT Security Assessment',
  'Complaint Management',
  'MCR & State Filings',
  'Pipeline Management',
  'Compliance Committee',
  'Registered Agent Services',
  'Additional Services',
]

export const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

export const STATE_TAG_OPTIONS = [
  'Nationwide',
  'Federal',
  ...US_STATES.map(s => s.code),
]

// Internal Document Tags - Only shown when "Internal Only" is selected
export const INTERNAL_DOCUMENT_TAGS = [
  'Marketing Materials',
  'Master Service Agreement (MSA)',
  'Employment Agreement',
  'Independent Contractor Agreement',
  'Service Agreement Template',
  'Letterhead / Branding',
  'Pricing / Fee Schedule',
  'Internal Policy',
  'Client Onboarding Template',
  'NDA / Confidentiality Agreement',
  'Vendor Agreement',
  'Partnership Agreement',
]




