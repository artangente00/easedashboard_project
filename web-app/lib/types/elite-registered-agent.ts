// Types for Elite Registered Agent Module

// ============================================
// FILING TYPES & ENUMS
// ============================================

export enum FilingType {
  STATE_REGISTRATION = 'STATE_REGISTRATION',
  DBA_TRADE_NAME = 'DBA_TRADE_NAME',
  STATEMENT_OF_CHANGE = 'STATEMENT_OF_CHANGE',
  AMENDMENT = 'AMENDMENT',
  CERTIFICATE_OF_AUTHORITY = 'CERTIFICATE_OF_AUTHORITY',
  CERTIFICATE_OF_GOOD_STANDING = 'CERTIFICATE_OF_GOOD_STANDING',
  PERIODIC_REPORT = 'PERIODIC_REPORT',
  CONVERSION = 'CONVERSION',
  REINSTATEMENT = 'REINSTATEMENT',
  STATEMENT_CURING_DELINQUENCY = 'STATEMENT_CURING_DELINQUENCY',
  COMPANY_STATUS_REPORT = 'COMPANY_STATUS_REPORT',
  COMPANY_CERTIFIED_COPY = 'COMPANY_CERTIFIED_COPY',
  AD_HOC = 'AD_HOC',
}

export enum DomesticOrForeign {
  DOMESTIC = 'DOMESTIC',
  FOREIGN = 'FOREIGN',
}

export enum ExpediteLevel {
  STANDARD = 'STANDARD',
  EXPEDITED = 'EXPEDITED',
  SAME_DAY = 'SAME_DAY',
  NEXT_DAY = 'NEXT_DAY',
  TWO_HOUR = 'TWO_HOUR',
}

export enum DeliveryMethod {
  ONLINE = 'ONLINE',
  PAPER = 'PAPER',
  PORTAL = 'PORTAL',
  MAIL = 'MAIL',
  IN_PERSON = 'IN_PERSON',
}

export enum FilingRequestStatus {
  DRAFT = 'DRAFT',
  PENDING_INTERNAL_APPROVAL = 'PENDING_INTERNAL_APPROVAL',
  AWAITING_CLIENT_PAYMENT = 'AWAITING_CLIENT_PAYMENT',
  READY_FOR_FULFILLMENT = 'READY_FOR_FULFILLMENT',
  IN_PREPARATION = 'IN_PREPARATION',
  SUBMITTED_TO_STATE = 'SUBMITTED_TO_STATE',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

// ============================================
// FILING REQUEST
// ============================================

export interface FilingRequest {
  filing_request_id: string
  client_id: string
  filing_type: FilingType
  jurisdiction: string // State code, DC, or Puerto Rico
  entity_name?: string | null
  entity_type?: string | null // LLC, Corporation, LP, LLP, Nonprofit, etc.
  domestic_or_foreign?: DomesticOrForeign | null
  expedite_level: ExpediteLevel
  delivery_method: DeliveryMethod
  additional_parameters?: Record<string, any> | null // JSON blob for filing-specific parameters
  
  // Fee resolution fields
  fee_scenario_key?: string | null
  state_fee?: number | null
  elite_margin?: number | null
  total_client_charge?: number | null
  
  // Status and workflow
  status: FilingRequestStatus
  created_by?: string | null
  assigned_to?: string | null
  
  // Fulfillment tracking
  submitted_date?: Date | null
  accepted_date?: Date | null
  rejected_date?: Date | null
  rejection_reason?: string | null
  confirmation_number?: string | null
  notes?: string | null
  
  created_at: Date
  updated_at: Date
}

export interface CreateFilingRequestInput {
  client_id: string
  filing_type: FilingType
  jurisdiction: string
  entity_name?: string
  entity_type?: string
  domestic_or_foreign?: DomesticOrForeign | null
  expedite_level: ExpediteLevel
  delivery_method: DeliveryMethod
  additional_parameters?: Record<string, any>
  created_by?: string
  assigned_to?: string
}

export interface UpdateFilingRequestInput extends Partial<CreateFilingRequestInput> {
  status?: FilingRequestStatus
  state_fee?: number
  elite_margin?: number
  total_client_charge?: number
  fee_scenario_key?: string
  submitted_date?: Date
  accepted_date?: Date
  rejected_date?: Date
  rejection_reason?: string
  confirmation_number?: string
  notes?: string
}

// ============================================
// RESOLVED FEE (from JSON lookup)
// ============================================

export interface ResolvedFee {
  base_fee: number
  additional_fees: Array<{
    description: string
    amount: number
  }>
  total_state_fee: number
  quote_required?: boolean
  county_level?: boolean
  publication_required?: boolean
  scenario_key: string
  metadata?: Record<string, any>
}

// ============================================
// REGISTERED AGENT SERVICE
// ============================================

export enum RABillingAnchorType {
  ANNIVERSARY = 'ANNIVERSARY',
  FIXED_MONTH_DAY = 'FIXED_MONTH_DAY',
  ANNUAL_REPORT = 'ANNUAL_REPORT',
}

export enum RAServiceStatus {
  ACTIVE = 'ACTIVE',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING',
  SUSPENDED = 'SUSPENDED',
}

export interface RegisteredAgentService {
  ra_service_id: string
  client_id: string
  entity_name: string
  entity_type: string
  jurisdiction: string
  domestic_or_foreign: DomesticOrForeign
  
  // Pricing (calculated based on jurisdiction and filing type)
  provider_cost: number
  elite_margin: number
  client_annual_fee: number
  
  // Billing configuration
  billing_cycle: string // "ANNUAL"
  started_ra_on: Date
  billing_anchor_type: RABillingAnchorType
  billing_anchor_value?: string | null // e.g., "01-15" for Jan 15
  next_billing_date: Date
  
  // Status
  status: RAServiceStatus
  
  // Filing service configuration
  filing_type?: FilingType
  dba_name?: string | null
  expedite_level?: ExpediteLevel
  delivery_method?: DeliveryMethod
  
  // Metadata
  notes?: string | null
  task_id?: string | null // Link to ProjectTask for Compliance Operations
  created_at: Date
  updated_at: Date
}

export interface CreateRAServiceInput {
  client_id: string
  entity_name: string
  entity_type: string
  jurisdiction: string
  domestic_or_foreign: DomesticOrForeign
  started_ra_on: Date
  billing_anchor_type?: RABillingAnchorType
  billing_anchor_value?: string | null
  filing_type?: FilingType
  dba_name?: string | null
  expedite_level?: ExpediteLevel
  delivery_method?: DeliveryMethod
  notes?: string
  registration_number?: string
  assigned_to?: string
  effective_date?: string
  expiration_date?: string
  task_id?: string | null
}

export interface UpdateRAServiceInput extends Partial<CreateRAServiceInput> {
  status?: RAServiceStatus
  next_billing_date?: Date
}

// ============================================
// BILLING ITEM
// ============================================

export enum BillingItemType {
  FILING = 'FILING',
  RA_ANNUAL = 'RA_ANNUAL',
  OTHER = 'OTHER',
}

export interface BillingItem {
  billing_item_id: string
  client_id: string
  filing_request_id?: string | null
  ra_service_id?: string | null
  invoice_id?: string | null
  
  description: string
  type: BillingItemType
  
  // Cost breakdown
  provider_cost?: number | null
  state_fee?: number | null
  elite_margin: number
  total_amount: number // Client-facing charge
  
  created_at: Date
  updated_at: Date
}

export interface CreateBillingItemInput {
  client_id: string
  filing_request_id?: string | null
  ra_service_id?: string | null
  description: string
  type: BillingItemType
  provider_cost?: number | null
  state_fee?: number | null
  elite_margin: number
  total_amount: number
}

// ============================================
// INVOICE
// ============================================

export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  SENT = 'SENT',
  PAID = 'PAID',
  VOID = 'VOID',
}

export interface Invoice {
  invoice_id: string
  client_id: string
  invoice_number: string // Human-readable invoice number
  
  // Line items (references to billing_items)
  billing_item_ids: string[]
  
  // Totals
  subtotal: number
  tax: number
  total: number
  
  // Status and dates
  status: InvoiceStatus
  issue_date: Date
  due_date: Date
  paid_date?: Date | null
  
  // Metadata
  notes?: string | null
  created_at: Date
  updated_at: Date
}

export interface CreateInvoiceInput {
  client_id: string
  billing_item_ids: string[]
  subtotal: number
  tax?: number
  total?: number
  due_date: Date
  notes?: string
}

export interface UpdateInvoiceInput {
  status?: InvoiceStatus
  paid_date?: Date | null
  notes?: string
}

// ============================================
// LABELS & DISPLAY HELPERS
// ============================================

export const FILING_TYPE_LABELS: Record<FilingType, string> = {
  [FilingType.STATE_REGISTRATION]: 'State Registration',
  [FilingType.DBA_TRADE_NAME]: 'DBA / Trade Name',
  [FilingType.STATEMENT_OF_CHANGE]: 'Statement of Change (RA/RO)',
  [FilingType.AMENDMENT]: 'Amendment',
  [FilingType.CERTIFICATE_OF_AUTHORITY]: 'Certificate of Authority',
  [FilingType.CERTIFICATE_OF_GOOD_STANDING]: 'Certificate of Good Standing',
  [FilingType.PERIODIC_REPORT]: 'Periodic Report',
  [FilingType.CONVERSION]: 'Conversion',
  [FilingType.REINSTATEMENT]: 'Reinstatement',
  [FilingType.STATEMENT_CURING_DELINQUENCY]: 'Statement Curing Delinquency',
  [FilingType.COMPANY_STATUS_REPORT]: 'Company Status Report',
  [FilingType.COMPANY_CERTIFIED_COPY]: 'Company Certified Copy',
  [FilingType.AD_HOC]: 'Ad Hoc / Special Filing',
}

export const FILING_STATUS_LABELS: Record<FilingRequestStatus, string> = {
  [FilingRequestStatus.DRAFT]: 'Draft',
  [FilingRequestStatus.PENDING_INTERNAL_APPROVAL]: 'Pending Internal Approval',
  [FilingRequestStatus.AWAITING_CLIENT_PAYMENT]: 'Awaiting Client Payment',
  [FilingRequestStatus.READY_FOR_FULFILLMENT]: 'Ready for Fulfillment',
  [FilingRequestStatus.IN_PREPARATION]: 'In Preparation',
  [FilingRequestStatus.SUBMITTED_TO_STATE]: 'Submitted to State',
  [FilingRequestStatus.ACCEPTED]: 'Accepted',
  [FilingRequestStatus.REJECTED]: 'Rejected',
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  [InvoiceStatus.DRAFT]: 'Draft',
  [InvoiceStatus.SENT]: 'Sent',
  [InvoiceStatus.PAID]: 'Paid',
  [InvoiceStatus.VOID]: 'Void',
}

export const RA_STATUS_LABELS: Record<RAServiceStatus, string> = {
  [RAServiceStatus.ACTIVE]: 'Active',
  [RAServiceStatus.CANCELLED]: 'Cancelled',
  [RAServiceStatus.PENDING]: 'Pending',
  [RAServiceStatus.SUSPENDED]: 'Suspended',
}

// ============================================
// PERIODIC REPORT RULE
// ============================================

export type PeriodicReportFrequency = 'annual' | 'biennial' | 'other'
export type DueDateRuleType = 'fixed_month_day' | 'anniversary' | 'fiscal_year_end' | 'special'

export interface PeriodicReportRule {
  jurisdiction: string
  entityType: string
  hasPeriodicReport: boolean
  reportName?: string // e.g., "Annual Report", "Biennial Statement"
  frequency?: PeriodicReportFrequency
  dueDateRuleType?: DueDateRuleType
  dueDateRuleConfig?: DueDateRuleConfig
  notes?: string
}

// ============================================
// RA ANNUAL SERVICE (Extended Model)
// ============================================

export type BillingAnchorStrategy = 'linked_to_periodic_report' | 'independent'

export interface RAAnnualService {
  id: string
  clientId: string
  entityId?: string | null
  entityName: string
  jurisdiction: string
  entityType: string
  status: 'Active' | 'Inactive' | 'Cancelled'
  annualFee: number
  hardCost: number
  currency: string // "USD" for now
  billingFrequency: 'annual' // RA is always annual
  billingAnchorStrategy: BillingAnchorStrategy
  nextPeriodicReportDueDate: string | null // ISO date
  nextRABillingDate: string // ISO date
  lastBilledDate: string | null // ISO date
  createdAt: string // ISO date
  updatedAt: string // ISO date
  // T6: unified read from registered_agents JOIN. Surfaced via
  // GET /ra-services after the T2 unification. `is_orphaned=true` means
  // the service row has no matching registered_agents assignment — data
  // integrity signal for operators.
  ra_renewal_date?: string | null // ISO date, from registered_agents.renewal_date
  ra_entity_type?: string | null
  ra_entity_status?: string | null
  ra_provider_type?: 'EASE' | 'THIRD_PARTY' | null
  is_orphaned?: boolean
}

// ============================================
// ANNUAL FILING RULE
// ============================================

// DueDateRuleType is already defined above, reusing it here
export type EarliestFilingDateRuleType = 'days_before_due' | 'fixed_month_day' | 'anniversary'

// ============================================
// RA SERVICE DOCUMENTS
// ============================================

export enum RAServiceDocumentType {
  ANNUAL_REPORT = 'ANNUAL_REPORT',
  TAX_NOTICE = 'TAX_NOTICE',
  SERVICE_OF_PROCESS = 'SERVICE_OF_PROCESS',
  STATE_CORRESPONDENCE = 'STATE_CORRESPONDENCE',
  OTHER = 'OTHER',
}

export const RASERVICE_DOCUMENT_TYPE_LABELS: Record<RAServiceDocumentType, string> = {
  [RAServiceDocumentType.ANNUAL_REPORT]: 'Annual Report',
  [RAServiceDocumentType.TAX_NOTICE]: 'Tax Notice',
  [RAServiceDocumentType.SERVICE_OF_PROCESS]: 'Service of Process',
  [RAServiceDocumentType.STATE_CORRESPONDENCE]: 'State Correspondence',
  [RAServiceDocumentType.OTHER]: 'Other',
}

export interface RAServiceDocument {
  document_id: string
  ra_service_id: string
  document_type: RAServiceDocumentType
  file_name: string
  file_path: string
  file_url: string
  file_size: number
  mime_type: string
  received_date: Date
  description?: string | null
  uploaded_by?: string | null
  created_at: Date
  updated_at: Date
}

export interface CreateRAServiceDocumentInput {
  ra_service_id: string
  document_type: RAServiceDocumentType
  file: File
  received_date: string // ISO date string
  description?: string | null
}

// ============================================
// RA ANNUAL OVERVIEW
// ============================================

export interface RAAnnualOverviewState {
  jurisdiction: string
  ra_services: Array<{
    ra_service_id: string
    entity_name: string
    entity_type: string
    status: RAServiceStatus
    filing_type?: FilingType
    dba_name?: string | null
  }>
  filings: Array<{
    filing_request_id: string
    filing_type: FilingType
    entity_name?: string | null
    status: string
    submitted_date?: Date | null
    accepted_date?: Date | null
  }>
  queue_items: Array<{
    queue_item_id: string
    filing_type: FilingType
    due_date: Date
    earliest_filing_date: Date
    status: string
  }>
  document_count: number
}

export interface RAAnnualOverviewData {
  states: RAAnnualOverviewState[]
  total_services: number
  total_filings: number
  total_queue_items: number
  total_documents: number
}

export interface DueDateRuleConfig {
  // For fixed_month_day
  month?: number // 1-12
  day?: number // 1-31
  
  // For anniversary
  offsetMonths?: number
  offsetDays?: number
  
  // For fiscal_year_end
  monthsAfterFiscalYearEnd?: number
  
  // For special cases (biennial odd/even year logic, etc.)
  evenOddLogic?: 'even' | 'odd'
  [key: string]: any // Allow additional config fields
}

export interface EarliestFilingDateRuleConfig {
  // For days_before_due
  daysBefore?: number
  
  // For fixed_month_day
  month?: number
  day?: number
  
  // For anniversary
  offsetMonths?: number
  offsetDays?: number
  
  [key: string]: any
}

export interface AnnualFilingRule {
  jurisdiction: string // State code
  entityType: string // LLC, Corporation, etc.
  hasAnnualFiling: boolean
  filingType?: FilingType // PERIODIC_REPORT, etc.
  dueDateRuleType?: DueDateRuleType
  dueDateRuleConfig?: DueDateRuleConfig
  earliestFilingDateRuleType?: EarliestFilingDateRuleType
  earliestFilingDateRuleConfig?: EarliestFilingDateRuleConfig
  reportName?: string // e.g., "Annual Report", "Statement of Information"
  notes?: string
}

// ============================================
// FILING QUEUE ITEM
// ============================================

export enum FilingQueueStatus {
  PENDING = 'PENDING',
  IN_PREPARATION = 'IN_PREPARATION',
  SUBMITTED = 'SUBMITTED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export interface FilingQueueItem {
  queue_item_id: string
  ra_service_id: string
  filing_type: FilingType
  jurisdiction: string
  entity_name: string
  entity_type: string
  due_date: Date
  earliest_filing_date: Date
  status: FilingQueueStatus
  filing_request_id?: string | null
  created_at: Date
  updated_at: Date
}

export interface CreateFilingQueueItemInput {
  ra_service_id: string
  filing_type: FilingType
  jurisdiction: string
  entity_name: string
  entity_type: string
  due_date: Date
  earliest_filing_date: Date
}

export interface UpdateFilingQueueItemInput {
  status?: FilingQueueStatus
  filing_request_id?: string | null
}

// ============================================
// COMPLIANCE EVENT
// ============================================

export type ComplianceEventType = 'RA_ANNUAL_FEE' | 'PERIODIC_REPORT'
export type ComplianceEventStatus = 'Upcoming' | 'In Preparation' | 'Submitted' | 'Filed' | 'Cancelled'
export type CreatedFrom = 'rule_engine' | 'manual'

export interface ComplianceEvent {
  id: string
  clientId: string
  entityId?: string | null
  raServiceId: string
  eventType: ComplianceEventType
  title: string
  dueDate: string // ISO date
  status: ComplianceEventStatus
  linkedEventId?: string | null
  createdFrom: CreatedFrom
  filingRequestId?: string | null
  invoiceId?: string | null
}

