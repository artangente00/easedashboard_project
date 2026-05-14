export const ALA_CARTE_SERVICES = [
  {
    key: 'BSA_AML_OFAC_AUDIT',
    label: 'BSA/AML & OFAC Audit (Annual)',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'IT_GLBA_AUDIT',
    label: 'IT/GLBA Audit (Annual)',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'BOND_AUDIT',
    label: 'Bond Audit (Annual)',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'MARKETING_AUDIT_SOCIAL_MEDIA',
    label: 'Marketing Audit – Social Media',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'MARKETING_REVIEW_WEBSITE',
    label: 'Marketing Review – Website (One-Time)',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'LOAN_FILE_AUDIT_BUNDLE',
    label: 'Loan File Audit – Bundle (10 Files)',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'FOUNDATIONAL_COMPLIANCE_ASSESSMENT',
    label: 'Foundational Compliance Assessment',
    category: 'AUDITS_AND_ASSESSMENTS',
  },
  {
    key: 'POLICIES_AND_PROCEDURES_PACKAGE',
    label: 'Policies & Procedures Package',
    category: 'POLICY_AND_TRAINING',
  },
  {
    key: 'SUITE_OF_8_TRAININGS',
    label: 'Suite of 8 Compliance Trainings',
    category: 'POLICY_AND_TRAINING',
  },
  {
    key: 'COMPLAINT_MANAGEMENT',
    label: 'Complaint Management (Monthly)',
    category: 'SUPPORT_SERVICES',
  },
  {
    key: 'COMPLIANCE_HUDDLE_MONTHLY',
    label: 'Compliance Huddle (Monthly)',
    category: 'SUPPORT_SERVICES',
  },
  {
    key: 'COMPLIANCE_HUDDLE_BIWEEKLY',
    label: 'Compliance Huddle (Biweekly)',
    category: 'SUPPORT_SERVICES',
  },
  {
    key: 'EXAM_SUPPORT',
    label: 'Exam Support',
    category: 'SUPPORT_SERVICES',
  },
  {
    key: 'NEW_COMPANY_LICENSING',
    label: 'New Company Licensing',
    category: 'LICENSING_AND_FILINGS',
  },
  {
    key: 'MCR_STATE_FILING',
    label: 'MCR / State Filing',
    category: 'LICENSING_AND_FILINGS',
  },
] as const

export type AlaCarteServiceKey = typeof ALA_CARTE_SERVICES[number]['key']
export type AlaCarteCategory = typeof ALA_CARTE_SERVICES[number]['category']

export const ALA_CARTE_CATEGORIES: AlaCarteCategory[] = [
  'AUDITS_AND_ASSESSMENTS',
  'POLICY_AND_TRAINING',
  'SUPPORT_SERVICES',
  'LICENSING_AND_FILINGS',
]

export function getCategoryLabel(category: AlaCarteCategory): string {
  const labels: Record<AlaCarteCategory, string> = {
    AUDITS_AND_ASSESSMENTS: 'Audits & Assessments',
    POLICY_AND_TRAINING: 'Policy & Training',
    SUPPORT_SERVICES: 'Support Services',
    LICENSING_AND_FILINGS: 'Licensing & Filings',
  }
  return labels[category]
}





