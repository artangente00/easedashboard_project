/**
 * Shared TypeScript types for the Ease Dashboard.
 * These replace Prisma-generated types now that we use FastAPI.
 * Based on backend Pydantic schemas + Prisma enum definitions.
 */

// ─── Prisma Enum Replacements ────────────────────────────────────────────────

export type ComponentStatus =
  | 'Not_Submitted'
  | 'App_in_Progress'
  | 'State_Conditions_Pending'
  | 'Submitted'
  | 'Approved'
  | 'Outstanding_Items'
  | 'Approved_Inactive'
  | 'Not_Ordered'
  | 'Ordered'
  | 'Not_Required'
  | 'Received'
  | 'Pending'
  | 'Reapply_for_Lender'
  | 'No_Action_Same_License'
  | 'Broker_and_Lender_Required'
  | 'Action_Needed'

export type LicenseOrderOverallStatus =
  | 'Not_Started'
  | 'In_Progress'
  | 'Deficiency'
  | 'Submitted'
  | 'Approved'
  | 'Closed'

export type TaskAuditAction =
  | 'CREATED'
  | 'FIELD_UPDATED'
  | 'COMMENT_ADDED'
  | 'COMMENT_DELETED'
  | 'FILE_UPLOADED'
  | 'FILE_DELETED'
  | 'COMPLETED'
  | 'CANCELLED'

export type LoanAuditFindingSeverity =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export type LoanAuditOverallResult =
  | 'PASS'
  | 'PASS_WITH_FINDINGS'
  | 'FAIL'

export type LoanAuditStatus =
  | 'DRAFT'
  | 'IN_PROGRESS'
  | 'READY_FOR_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'NEEDS_REVISION'
  | 'COMPLETE'
  | 'ON_HOLD'

export type CheckpointStatus = 'WAITING' | 'PASS' | 'FAIL' | 'N_A'

export type LoanAuditCycleStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETE' | 'REPORT_SENT'

// ─── Core Entity Types ───────────────────────────────────────────────────────

export interface Client {
  id: string
  company_name: string
  nmls_number?: string | null
  ein?: string | null
  primary_email?: string | null
  primary_phone?: string | null
  website?: string | null
  address_line1?: string | null
  address_line2?: string | null
  city?: string | null
  state?: string | null
  zip_code?: string | null
  status?: string | null
  organization_id?: string | null
  created_at: string
  updated_at: string
  license_count?: number
  active_task_count?: number
  open_ticket_count?: number
}

export interface License {
  id: string
  client_id: string
  license_type?: string | null
  state?: string | null
  license_number?: string | null
  status?: string | null
  issue_date?: string | null
  expiration_date?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  title: string
  description?: string | null
  status?: string | null
  priority?: string | null
  due_date?: string | null
  assigned_to_id?: string | null
  client_id: string
  project_id?: string | null
  created_at: string
  updated_at: string
}

export interface Ticket {
  id: string
  subject: string
  description?: string | null
  status?: string | null
  priority?: string | null
  category?: string | null
  assigned_to_id?: string | null
  client_id: string
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  name: string
  description?: string | null
  status?: string | null
  start_date?: string | null
  target_end_date?: string | null
  client_id: string
  created_at: string
  updated_at: string
}

export interface TeamMember {
  id: string
  first_name: string
  last_name: string
  email: string
  role?: string | null
  title?: string | null
  phone?: string | null
  department?: string | null
  is_active: boolean
  organization_id?: string | null
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  name: string
  document_type?: string | null
  description?: string | null
  file_key?: string | null
  file_size?: number | null
  mime_type?: string | null
  client_id: string
  uploaded_by_id?: string | null
  created_at: string
  updated_at: string
}

export interface PublicUser {
  id: string
  cognito_sub?: string | null
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  role?: string | null
  is_ease_team?: boolean
  client_id?: string | null
  created_at?: string
  updated_at?: string
}

export interface Notification {
  id: string
  user_id: string
  type: string
  title: string
  message: string
  link?: string | null
  metadata?: Record<string, any> | null
  read: boolean
  created_at: string
  updated_at?: string
}

export interface Invitation {
  id: string
  token: string
  email: string
  role: string
  client_id?: string | null
  is_ease_team: boolean
  status: string
  expires_at: string
  invited_by?: string | null
  accepted_by?: string | null
  accepted_at?: string | null
  created_at: string
  updated_at: string
}

export interface Alert {
  id: string
  alert_type: string
  from_address: string
  subject: string
  body_text: string
  body_html?: string | null
  status: string
  filters?: Record<string, any> | null
  created_by_user_id?: string | null
  send_at?: string | null
  sent_at?: string | null
  created_at: string
  updated_at: string
}

export interface AlertRecipient {
  id: string
  alert_id: string
  client_id: string
  contact_name: string
  contact_email: string
  delivery_status: string
  delivered_at?: string | null
  error_message?: string | null
}

export interface AlertTemplate {
  id: string
  name: string
  description?: string | null
  subject: string
  bodyText: string
  bodyHtml?: string | null
  createdByUserId?: string | null
  createdAt: string
  updatedAt: string
}

export interface Employee {
  id: string
  employee_id?: string | null
  first_name: string
  last_name: string
  email: string
  position?: string | null
  department?: string | null
  employment_status?: string | null
  worker_classification?: string | null
  user_id?: string | null
  manager_id?: string | null
  hire_date?: string | null
  created_at: string
  updated_at: string
}

export interface Lead {
  id: string
  company_name?: string | null
  contact_name?: string | null
  contact_email?: string | null
  contact_phone?: string | null
  status?: string | null
  source?: string | null
  notes?: string | null
  assigned_to_id?: string | null
  created_at: string
  updated_at: string
}

export interface CompanyLicenseOrder {
  id: string
  client_id: string
  state: string
  license_name: string
  license_type?: string | null
  overall_status: LicenseOrderOverallStatus
  mortgage_license?: ComponentStatus | null
  nmls_acn?: ComponentStatus | null
  sos_name_change?: ComponentStatus | null
  non_del_activity?: ComponentStatus | null
  qualified_individual?: ComponentStatus | null
  foreign_entity?: ComponentStatus | null
  surety_bond?: ComponentStatus | null
  due_date?: string | null
  ease_owner_id?: string | null
  created_at: string
  updated_at: string
}

export interface LoanAudit {
  id: string
  client_id: string
  loan_number?: string | null
  borrower_name?: string | null
  status: LoanAuditStatus
  overall_result?: LoanAuditOverallResult | null
  assigned_to_id?: string | null
  score?: number | null
  created_at: string
  updated_at: string
}

export interface TaskAuditLog {
  id: string
  taskId: string
  action: TaskAuditAction
  fieldName?: string | null
  oldValue?: string | null
  newValue?: string | null
  actorId?: string | null
  actorName?: string | null
  commentId?: string | null
  attachmentId?: string | null
  createdAt: string
}

export interface UserActivityLog {
  id: string
  user_id?: string | null
  clerk_user_id?: string | null
  user_email?: string | null
  user_name?: string | null
  user_role?: string | null
  action_type: string
  action: string
  description?: string | null
  ip_address?: string | null
  user_agent?: string | null
  metadata?: Record<string, any> | null
  created_at: string
}

// ─── Pagination ──────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

// ─── Utility types for any-typed Prisma replacements ─────────────────────────

/** Generic record type for database rows not yet fully typed */
export type DbRecord = Record<string, any>
