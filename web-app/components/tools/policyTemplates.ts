// Policy Templates Data
export interface PolicyTemplate {
  id: string
  name: string
  category: string
  is_core: boolean
  default_review_frequency: 'annual' | 'semiannual' | 'custom'
}

export const policyTemplates: PolicyTemplate[] = [
  {
    id: "atr_qm",
    name: "Ability-to-Repay & Qualified Mortgage Policy",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "air",
    name: "Appraisal Independence Requirements (AIR) Policy",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "arm",
    name: "ARM Loan Policy",
    category: "Mortgage Origination & Compliance",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "ecoa",
    name: "ECOA Policy (Equal Credit Opportunity Act)",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "fcra",
    name: "FCRA Policy (Fair Credit Reporting Act)",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "fair_lending",
    name: "Fair Lending Policy",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "high_cost",
    name: "High-Cost Mortgage Policy",
    category: "Mortgage Origination & Compliance",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "hpml",
    name: "Higher-Priced Mortgage Loans (HPML) Policy",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "mdia",
    name: "MDIA Policy (Mortgage Disclosure Improvement Act)",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "respa",
    name: "RESPA Policy (Real Estate Settlement Procedures Act)",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "trid",
    name: "TRID Policy (TILA-RESPA Integrated Disclosures)",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "origination_process",
    name: "Origination Process Policy",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "lo_comp",
    name: "LO Compensation Policy",
    category: "Mortgage Origination & Compliance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "bsa_policy",
    name: "Bank Secrecy Act / Anti-Money Laundering Policy",
    category: "BSA/AML & Financial Crimes",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "bsa_procedure",
    name: "Bank Secrecy Act / Anti-Money Laundering Procedure",
    category: "BSA/AML & Financial Crimes",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "ml_red_flags",
    name: "Money Laundering Red Flags Policy",
    category: "BSA/AML & Financial Crimes",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "fraud_red_flags",
    name: "Fraud Prevention & Red Flags Policy",
    category: "BSA/AML & Financial Crimes",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "safe_act",
    name: "SAFE Act Policy",
    category: "Licensing & Regulatory Governance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "branch_requirements",
    name: "Branch Office Requirements Policy",
    category: "Licensing & Regulatory Governance",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "cms",
    name: "Compliance Management System (CMS) Policy",
    category: "Licensing & Regulatory Governance",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "business_plan",
    name: "Business Plan",
    category: "Licensing & Regulatory Governance",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "it_glba",
    name: "IT Security & GLBA Privacy Policy",
    category: "Information Security & Privacy",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "clean_desk",
    name: "Clean Desk Policy",
    category: "Information Security & Privacy",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "vendor_oversight",
    name: "Vendor Oversight Policy",
    category: "Information Security & Privacy",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "record_retention",
    name: "Record Retention Policy",
    category: "Information Security & Privacy",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "disaster_recovery",
    name: "Disaster Recovery / Business Continuity Policy",
    category: "Information Security & Privacy",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "tcpa",
    name: "TCPA Compliance Policy",
    category: "Information Security & Privacy",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "marketing_compliance",
    name: "Marketing Compliance Policy",
    category: "Marketing & Communications",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "marketing_quick_guide",
    name: "Marketing Compliance Quick Guide",
    category: "Marketing & Communications",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "unsolicited_outreach",
    name: "Unsolicited Outreach Policy",
    category: "Marketing & Communications",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "internal_msp",
    name: "Internal Marketing Service Providers Policy",
    category: "Marketing & Communications",
    is_core: false,
    default_review_frequency: "annual"
  },
  {
    id: "hiring",
    name: "Hiring Policy",
    category: "HR / Personnel",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "training",
    name: "Training Policy",
    category: "HR / Personnel",
    is_core: true,
    default_review_frequency: "annual"
  },
  {
    id: "complaint_resolution",
    name: "Complaint Resolution Procedure",
    category: "HR / Personnel",
    is_core: true,
    default_review_frequency: "annual"
  }
]

// Get unique categories
export function getPolicyCategories(): string[] {
  return Array.from(new Set(policyTemplates.map(t => t.category))).sort()
}

// Get templates by category
export function getTemplatesByCategory(category: string): PolicyTemplate[] {
  return policyTemplates.filter(t => t.category === category)
}

// Get core templates only
export function getCoreTemplates(): PolicyTemplate[] {
  return policyTemplates.filter(t => t.is_core)
}





