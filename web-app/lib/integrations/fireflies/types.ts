/**
 * Fireflies.ai Integration Types
 * 
 * TypeScript interfaces for Fireflies webhook payloads and API responses
 */

/**
 * Participant in a Fireflies meeting
 */
export interface FirefliesParticipant {
  email: string
  name?: string
  role?: string
}

/**
 * Action item extracted from Fireflies meeting
 */
export interface FirefliesActionItem {
  text: string
  owner?: string
  dueDate?: string
}

/**
 * Fireflies meeting data structure
 */
export interface FirefliesMeeting {
  id: string
  title?: string
  date: string // ISO date string
  duration?: number // in seconds
  transcript?: string
  summary?: string
  participants: FirefliesParticipant[]
  actionItems?: FirefliesActionItem[]
  topics?: string[]
  url?: string
}

/**
 * Fireflies webhook event types
 */
export type FirefliesWebhookEventType = 
  | 'transcription_ready'
  | 'meeting_completed'
  | 'meeting_started'

/**
 * Fireflies webhook payload structure
 * Based on common webhook patterns - may need adjustment based on actual Fireflies API
 */
export interface FirefliesWebhookPayload {
  event: FirefliesWebhookEventType
  data: {
    id: string
    title?: string
    date?: string
    duration?: number
    transcript?: string
    summary?: string
    participants?: Array<{
      email: string
      name?: string
      role?: string
    }>
    actionItems?: Array<{
      text: string
      owner?: string
      dueDate?: string
    }>
    topics?: string[]
    url?: string
    [key: string]: any // Allow additional fields
  }
  timestamp?: string
  [key: string]: any // Allow additional fields
}

/**
 * Client match result from matching service
 */
export interface ClientMatchResult {
  clientId: string | null
  confidence: 'exact' | 'multiple' | 'none'
  matchedEmails?: string[]
}

