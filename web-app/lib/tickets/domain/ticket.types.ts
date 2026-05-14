/**
 * Ticket System Type Definitions
 * Core types for the enterprise ticket system
 */

export type TicketStatus = 'NEW' | 'OPEN' | 'PENDING_CLIENT' | 'PENDING_INTERNAL' | 'ESCALATED' | 'RESOLVED' | 'CLOSED' | 'REOPENED' | 'PENDING_ASSIGNMENT'
export type TicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'
// TicketCategory is now a string (service ID or special category like 'BILLING')
export type TicketCategory = string
export type MessageDirection = 'INBOUND' | 'OUTBOUND' | 'INTERNAL'
export type MessageSource = 'PORTAL' | 'EMAIL' | 'SYSTEM'
export type TicketEventType = 'CREATED' | 'STATUS_CHANGED' | 'ASSIGNED' | 'QUEUED' | 'REOPENED' | 'NOTE_ADDED' | 'EMAIL_RECEIVED' | 'EMAIL_SENT' | 'PRIORITY_CHANGED' | 'QUEUE_CHANGED' | 'SLA_BREACHED' | 'ESCALATED'
export type FeedItemType = 'CREATED' | 'STATUS_CHANGED' | 'ASSIGNED' | 'MESSAGE_ADDED' | 'ATTACHMENT_ADDED' | 'DOCUMENT_LINKED' | 'KNOWLEDGE_LINKED' | 'SLA_BREACHED' | 'ESCALATED' | 'RESOLVED' | 'REOPENED'
export type TicketTeamRole = 'OWNER' | 'CONTRIBUTOR' | 'WATCHER'
export type AnchorType = 'PRIMARY' | 'REFERENCE' | 'TEMPLATE'

export interface Ticket {
  id: string
  client_id: string
  contact_id?: string | null
  subject: string
  description?: string | null
  status: TicketStatus
  priority: TicketPriority
  category: TicketCategory
  owner_user_id?: string | null
  first_response_at?: string | null
  last_activity_at?: string | null
  related_type?: string | null
  related_id?: string | null
  source?: string | null
  sender_email?: string | null
  sender_name?: string | null
  is_unread?: boolean
  inbox_address?: string | null
  sla_hours?: number | null
  sla_due_at?: string | null
  sla_paused_at?: string | null
  created_at: string
  updated_at: string
  // Relations
  messages?: TicketMessage[]
  attachments?: TicketAttachment[]
  feed_items?: TicketFeedItem[]
  sla?: TicketSLA
  team_members?: TicketTeamMember[]
  document_anchors?: TicketDocumentAnchor[]
  knowledge_links?: TicketKnowledgeLink[]
  // Populated relations
  client?: {
    id: string
    name: string
    email?: string | null
    primary_contact_email?: string | null
  }
  contact?: {
    id: string
    name: string
    email: string
    phone?: string | null
  } | null
  owner?: {
    id: string
    first_name?: string | null
    last_name?: string | null
    email: string
  } | null
}

export interface TicketMessage {
  id: string
  ticket_id: string
  direction: MessageDirection
  source: MessageSource
  author_user_id?: string | null
  author_contact_id?: string | null
  body_text: string
  body_html?: string | null
  is_client_visible: boolean
  email_message_id?: string | null
  email_in_reply_to?: string | null
  email_references?: string | null
  email_parsed_from?: string | null
  email_parsed_to?: string[]
  email_parsed_cc?: string[]
  email_parsed_bcc?: string[]
  created_at: string
  attachments?: TicketAttachment[]
  // Populated relations
  author_user?: {
    id: string
    first_name?: string | null
    last_name?: string | null
    email: string
  } | null
  author_contact?: {
    id: string
    name: string
    email: string
  } | null
}

export interface TicketAttachment {
  id: string
  ticket_id: string
  message_id?: string | null
  storage_path: string
  filename: string
  mime_type?: string | null
  size_bytes?: number | null
  created_at: string
  signed_url?: string // Populated on fetch
}

export interface TicketEvent {
  id: string
  ticket_id: string
  event_type: TicketEventType
  metadata?: Record<string, any> | null
  created_by_user_id?: string | null
  created_at: string
  // Populated relations
  created_by?: {
    id: string
    first_name?: string | null
    last_name?: string | null
    email: string
  } | null
}

export interface TicketFeedItem {
  id: string
  ticket_id: string
  type: FeedItemType
  actor_id?: string | null
  actor_name?: string | null
  content?: string | null
  metadata?: Record<string, any> | null
  created_at: string
}

export interface TicketSLA {
  id: string
  ticket_id: string
  category: TicketCategory
  priority: TicketPriority
  first_response_target?: number | null
  resolution_target?: number | null
  first_response_at?: string | null
  first_response_elapsed?: number | null
  resolution_at?: string | null
  resolution_elapsed?: number | null
  is_breached: boolean
  breached_at?: string | null
  escalation_level: number
  time_remaining_minutes?: number | null
}

export interface TicketTeamMember {
  id: string
  ticket_id: string
  user_id: string
  role: TicketTeamRole
  added_at: string
  // Populated relations
  user?: {
    id: string
    first_name?: string | null
    last_name?: string | null
    email: string
  }
}

export interface TicketDocumentAnchor {
  id: string
  ticket_id: string
  document_type: string
  document_id: string
  document_table: string
  anchor_type: AnchorType
  relationship?: string | null
}

export interface TicketKnowledgeLink {
  id: string
  ticket_id: string
  knowledge_id: string
  relevance_score?: number | null
  suggested_by?: string | null
}

export interface TicketAssignmentRule {
  id: string
  name: string
  category: TicketCategory
  priority?: TicketPriority | null
  conditions: Record<string, any>
  assign_to_user_id?: string | null
  assign_to_queue?: TicketCategory | null
  is_active: boolean
  order: number
}

// Request/Response types
export interface CreateTicketData {
  client_id?: string | null // Optional for PENDING_ASSIGNMENT tickets
  contact_id?: string | null
  subject: string
  description?: string | null
  priority?: TicketPriority
  category?: TicketCategory
  status?: TicketStatus // Allow setting status during creation
  related_type?: string | null
  related_id?: string | null
  created_by_user_id?: string
  fallback_owner_id?: string | null // Used for rules-first assignment with fallback
}

export interface UpdateTicketData {
  subject?: string
  description?: string | null
  status?: TicketStatus
  priority?: TicketPriority
  category?: TicketCategory
  owner_user_id?: string | null
  related_type?: string | null
  related_id?: string | null
}

export interface CreateMessageData {
  direction: MessageDirection
  source: MessageSource
  body_text: string
  body_html?: string | null
  is_client_visible?: boolean
  author_user_id?: string | null
  author_contact_id?: string | null
  email_message_id?: string | null
  email_in_reply_to?: string | null
  email_references?: string | null
  email_parsed_to?: string[]
  email_parsed_cc?: string[]
  email_parsed_bcc?: string[]
}

export interface TicketFilters {
  status?: TicketStatus[]
  category?: TicketCategory[]
  priority?: TicketPriority[]
  queue?: string[]
  assigned_to?: string[]
  client_id?: string
  created_date_from?: string
  created_date_to?: string
  last_activity_from?: string
  last_activity_to?: string
  related_type?: string
  related_id?: string
  search_query?: string
  sla_breached?: boolean
}

export interface TicketStats {
  total: number
  by_status: Record<TicketStatus, number>
  by_category: Record<string, number> // Changed from Record<TicketCategory, number> since category is now string
  by_priority: Record<TicketPriority, number>
  sla_breached: number
  unassigned: number
}

export interface TicketRelatedRecord {
  id: string
  ticket_id: string
  related_type: 'service_order' | 'task' | 'project' | 'loan' | 'asset' | string
  related_id: string
  related_name?: string | null
  relationship_type: 'related' | 'blocked_by' | 'blocks' | 'duplicate_of'
  created_at: string
}

