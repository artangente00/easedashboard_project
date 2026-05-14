export const STANDARD_DEPARTMENTS = [
  'Executive',
  'Operations',
  'Business Development',
  'Sales',
  'Client Success',
  'Client Support',
  'Compliance',
  'Audit & Risk',
  'BSA/AML Compliance',
  'Regulatory Affairs',
  'Licensing',
  'Training & Development',
  'Loan Operations',
  'Loan Auditing',
  'Marketing Review',
  'NMLS Auditing',
  'State Filings / MCR',
  'Pipeline Management',
  'IT / Technology',
  'Finance',
  'Accounting',
  'Human Resources',
  'Legal',
  'Administration',
] as const

export type Department = typeof STANDARD_DEPARTMENTS[number] | string

export const DEPARTMENT_GROUPS = {
  'Executive & Leadership': ['Executive', 'Operations', 'Administration'],
  'Core Business': ['Business Development', 'Sales', 'Client Success', 'Client Support'],
  'Compliance & Risk': ['Compliance', 'Audit & Risk', 'BSA/AML Compliance', 'Regulatory Affairs', 'Licensing'],
  'Specialized Teams': ['Loan Operations', 'Loan Auditing', 'Marketing Review', 'NMLS Auditing', 'State Filings / MCR', 'Training & Development'],
  'Support Functions': ['Pipeline Management', 'IT / Technology', 'Finance', 'Accounting', 'Human Resources', 'Legal'],
} as const


