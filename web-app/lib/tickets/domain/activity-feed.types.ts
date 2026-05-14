/**
 * Activity Feed Type Definitions
 * Unified activity feed types for Salesforce-style ticket console
 */

export type ActivityFeedItemType = 
  | 'email_in'           // Inbound email
  | 'email_out'          // Outbound email  
  | 'internal_note'      // Internal note
  | 'status_change'      // Status changed
  | 'assignment_change'  // Assigned/reassigned
  | 'attachment'         // File uploaded
  | 'comment'            // Comment added
  | 'sla_breach'         // SLA breached
  | 'priority_change'    // Priority changed
  | 'queue_change'       // Queue changed
  | 'escalated'          // Ticket escalated
  | 'resolved'           // Ticket resolved
  | 'reopened'           // Ticket reopened
  | 'created'            // Ticket created
  | 'call_log'           // Call logged

export interface ActivityFeedItem {
  id: string
  ticket_id: string
  type: ActivityFeedItemType
  created_at: string
  
  // Unified fields
  actor_id?: string | null
  actor_name?: string | null
  actor_email?: string | null
  content?: string | null
  content_html?: string | null
  
  // Type-specific metadata
  metadata?: {
    // For emails
    subject?: string
    from_email?: string
    to_emails?: string[]
    has_attachments?: boolean
    attachment_count?: number
    agent_name?: string
    
    // For status/assignment changes
    old_value?: string
    new_value?: string
    
    // For attachments
    filename?: string
    size_bytes?: number
    mime_type?: string
    storage_path?: string
    signed_url?: string
    
    // For SLA breach
    breach_type?: 'first_response' | 'resolution'
    target_minutes?: number
    actual_minutes?: number
    
    // For priority/queue changes
    old_priority?: string
    new_priority?: string
    old_queue?: string
    new_queue?: string
    
    // For assignment changes
    old_owner_id?: string
    old_owner_name?: string
    new_owner_id?: string
    new_owner_name?: string
    assigned_by?: string
    
    // For call logs
    call_type?: string
    duration_minutes?: number
    outcome?: string
    notes?: string
  }
  
  // Source reference (for linking back to original record)
  source_type: 'message' | 'event' | 'feed'
  source_id: string
}

export interface ActivityFeedFilters {
  type?: ActivityFeedItemType[]
  date_from?: string
  date_to?: string
}

