/**
 * Fireflies Meeting Formatter Service
 * 
 * Converts Fireflies meeting data into Compliance Huddle meeting structure
 */

import type { FirefliesMeeting, FirefliesActionItem, FirefliesParticipant } from './types'

export type MeetingCategory = 'weekly' | 'bi_weekly' | 'monthly' | 'ad_hoc'

/**
 * Formatted Compliance Huddle meeting structure
 */
export interface FormattedComplianceHuddleMeeting {
  meetingDate: Date
  category: MeetingCategory
  notes: string
  firefliesMeetingId: string
  firefliesMeetingUrl?: string
  agendaTopics: string[]
  actionItems: Array<{
    description: string
    owner: string
    dueDate: Date | null
  }>
}

/**
 * Format Fireflies meeting data into Compliance Huddle meeting structure
 */
export function formatFirefliesMeeting(
  meeting: FirefliesMeeting
): FormattedComplianceHuddleMeeting {
  // Parse meeting date
  const meetingDate = new Date(meeting.date)

  // Default category to 'ad_hoc' for Fireflies meetings
  // Could be enhanced to detect frequency from meeting title/description
  const category: MeetingCategory = 'ad_hoc'

  // Combine transcript and summary into notes
  const notesParts: string[] = []
  
  // Add participant information
  if (meeting.participants && meeting.participants.length > 0) {
    const participantList = meeting.participants
      .map(p => p.name ? `${p.name} (${p.email})` : p.email)
      .join(', ')
    notesParts.push(`Participants: ${participantList}`)
  }

  // Add duration if available
  if (meeting.duration) {
    const minutes = Math.floor(meeting.duration / 60)
    const seconds = meeting.duration % 60
    notesParts.push(`Duration: ${minutes}:${seconds.toString().padStart(2, '0')}`)
  }

  notesParts.push('') // Empty line separator

  // Add summary if available (usually more concise)
  if (meeting.summary) {
    notesParts.push('Summary:')
    notesParts.push(meeting.summary)
    notesParts.push('') // Empty line separator
  }

  // Add full transcript if available
  if (meeting.transcript) {
    if (meeting.summary) {
      notesParts.push('Full Transcript:')
    }
    notesParts.push(meeting.transcript)
  }

  // Add link to Fireflies meeting
  if (meeting.url) {
    notesParts.push('')
    notesParts.push(`View full meeting: ${meeting.url}`)
  }

  const notes = notesParts.join('\n')

  // Extract agenda topics
  const agendaTopics: string[] = []
  if (meeting.topics && meeting.topics.length > 0) {
    agendaTopics.push(...meeting.topics)
  } else if (meeting.title) {
    // Use title as a topic if no explicit topics provided
    agendaTopics.push(meeting.title)
  }

  // Format action items
  const actionItems = (meeting.actionItems || []).map((item: FirefliesActionItem) => ({
    description: item.text,
    owner: item.owner || 'Unassigned',
    dueDate: item.dueDate ? new Date(item.dueDate) : null
  }))

  return {
    meetingDate,
    category,
    notes,
    firefliesMeetingId: meeting.id,
    firefliesMeetingUrl: meeting.url,
    agendaTopics,
    actionItems
  }
}

/**
 * Extract participant emails from Fireflies meeting
 */
export function extractParticipantEmails(meeting: FirefliesMeeting): string[] {
  return (meeting.participants || [])
    .map(p => p.email)
    .filter((email): email is string => !!email && email.includes('@'))
}

