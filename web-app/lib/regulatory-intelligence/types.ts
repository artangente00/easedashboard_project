/**
 * TypeScript types for Regulatory Intelligence Archive
 */

export type EnforcementType =
  | 'CONSENT_ORDER'
  | 'CEASE_AND_DESIST'
  | 'SETTLEMENT'
  | 'ADMINISTRATIVE_FINDING'
  | 'PENALTY_ASSESSMENT'
  | 'LICENSE_REVOCATION'
  | 'LICENSE_SUSPENSION'
  | 'LICENSE_RESTRICTION'
  | 'CIVIL_PENALTY'
  | 'OTHER'

export interface RegulatoryIntelligence {
  id: string
  state: string
  regulator_name: string
  enforcement_type: EnforcementType
  violation_category: string | null
  title: string
  respondent_name: string | null
  case_number: string | null
  date_issued: string | Date
  source_url: string | null
  statute_citation: string | null
  statute_subsections: string[]
  federal_citation: string | null
  summary: string
  allegations: string | null
  specific_example: string | null
  outcome_terms: string | null
  penalty_amount: number | null
  license_action: string | null
  is_client_safe: boolean
  internal_notes: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string | Date
  updated_at: string | Date
  tags?: RegulatoryIntelligenceTag[]
  documents?: RegulatoryIntelligenceDocument[]
}

export interface RegulatoryIntelligenceTag {
  id: string
  intelligence_id: string
  tag: string
}

export interface RegulatoryIntelligenceDocument {
  id: string
  intelligence_id: string
  file_name: string
  file_url: string
  file_size: number | null
  file_type: string | null
  uploaded_by: string | null
  uploaded_at: string | Date
}

export interface RegulatoryIntelligenceFilters {
  state?: string
  enforcement_type?: EnforcementType
  violation_category?: string
  tag?: string
  search?: string
  date_from?: string
  date_to?: string
  is_client_safe?: boolean // EASE only
}

export interface CreateRegulatoryIntelligenceInput {
  state: string
  regulator_name: string
  enforcement_type: EnforcementType
  violation_category?: string
  title: string
  respondent_name?: string
  case_number?: string
  date_issued: string
  source_url?: string
  statute_citation?: string
  statute_subsections?: string[]
  federal_citation?: string
  summary: string
  allegations?: string
  specific_example?: string
  outcome_terms?: string
  penalty_amount?: number
  license_action?: string
  is_client_safe?: boolean
  internal_notes?: string
  tags?: string[]
}

export interface UpdateRegulatoryIntelligenceInput
  extends Partial<CreateRegulatoryIntelligenceInput> {
  id: string
}



