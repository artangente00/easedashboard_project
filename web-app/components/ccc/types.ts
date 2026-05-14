export interface License {
  id: string
  client_id: string
  client_name?: string
  // Core
  state: string
  license_name_type?: string
  license_number?: string
  nmls_number?: string
  nmls_company_id?: string
  status: string
  // Dates
  effective_date?: string
  expires_date?: string
  expiry_date?: string          // alias
  renewal_date?: string         // alias
  license_status_date?: string
  original_license_date?: string
  renewed_through_year?: number
  // Entity
  company_name?: string
  industry_type?: string
  branch_id_nmls?: string
  // Address
  street?: string
  city?: string
  address_state?: string
  country?: string
  postal_code?: string
  // Contacts
  company_contact_name?: string
  company_contact_phone?: string
  company_contact_email?: string
  complaint_contact_name?: string
  complaint_contact_phone?: string
  complaint_contact_email?: string
  // EASE fields
  registered_agent_name?: string
  surety_bond_amount?: number
  assigned_name?: string
  ease_ra?: boolean
  ra_owner?: string
  ra_status?: string
  notes?: string
  // Import tracking
  last_import_at?: string
}

export type SortKey = 'client_name' | 'state' | 'status' | 'effective_date' | 'expires_date' | 'license_name_type' | 'company_name'

export interface LicenseItem {
  id: string
  license_number?: string
  license_item_type?: string
  license_item_title?: string
  license_item_category?: string
  ease_priority?: string
  item_created_date?: string
  first_seen_in_report_at?: string
  last_seen_in_report_at?: string
  active_in_last_report?: boolean
  resolved_at?: string
  resolution_notes?: string
  // individual-specific
  individual_nmls_id?: string
  last_name?: string
  first_name?: string
}

export interface Obligation {
  id: string
  obligation_type: string
  obligation_name: string
  description?: string
  frequency?: string
  due_date?: string
  compliance_status: string
  cost?: number
  responsible_party?: string
  is_recurring?: boolean
  source?: string
}

export interface RequirementsSummary {
  total_obligations: number
  completed: number
  in_progress: number
  not_started: number
  overdue: number
  completion_pct: number
  open_deficiencies: number
  total_items: number
}

export interface CCCViewProps {
  clientId?: string
  embedded?: boolean
}

export interface ClientOption {
  id: string
  name: string
}
