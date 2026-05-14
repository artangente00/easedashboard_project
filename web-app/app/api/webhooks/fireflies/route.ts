export const dynamic = 'force-dynamic'
/**
 * Fireflies.ai Webhook Handler
 * Receives webhooks from Fireflies when meetings are processed
 */

import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { serverApi } from '@/lib/api-client'
import { matchClientByEmails } from '@/lib/integrations/fireflies/client-matcher'
import { formatFirefliesMeeting, extractParticipantEmails } from '@/lib/integrations/fireflies/meeting-formatter'
import type { FirefliesWebhookPayload, FirefliesMeeting } from '@/lib/integrations/fireflies/types'
import { randomUUID } from 'crypto'

const WEBHOOK_SECRET = process.env.FIREFLIES_WEBHOOK_SECRET

/**
 * GET handler for webhook endpoint validation
 */
export async function GET(request: NextRequest) {
  return NextResponse.json(
    {
      status: 'ok',
      message: 'Fireflies webhook endpoint is ready',
      endpoint: '/api/webhooks/fireflies'
    },
    { status: 200 }
  )
}

/**
 * POST handler for Fireflies webhooks
 */
export async function POST(request: NextRequest) {
  try {
    // Get request body
    const payload = await request.json().catch(() => null)

    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      )
    }

    // Verify webhook signature if secret is configured
    if (WEBHOOK_SECRET) {
      const headerPayload = await headers()
      const signature = headerPayload.get('x-fireflies-signature') ||
                       headerPayload.get('signature') ||
                       headerPayload.get('x-webhook-signature')

      // TODO: Implement signature verification based on Fireflies documentation
      if (signature) {
        console.log('Webhook signature received (verification not yet implemented)')
      }
    }

    // Parse webhook payload
    const webhookPayload = payload as FirefliesWebhookPayload

    // Extract meeting data from payload
    const meetingData = webhookPayload.data || payload

    // Check idempotency - prevent duplicate processing
    const firefliesMeetingId = meetingData.id || meetingData.meeting_id
    if (!firefliesMeetingId) {
      return NextResponse.json(
        { error: 'Missing meeting ID in webhook payload' },
        { status: 400 }
      )
    }

    // Check if we've already processed this meeting
    try {
      const existingMeeting = await serverApi.get(`/compliance-huddle-meetings`, { fireflies_meeting_id: firefliesMeetingId })
      if (existingMeeting && (Array.isArray(existingMeeting) ? existingMeeting.length > 0 : existingMeeting.id)) {
        console.log(`Fireflies meeting ${firefliesMeetingId} already processed, skipping`)
        return NextResponse.json(
          { message: 'Meeting already processed' },
          { status: 200 }
        )
      }
    } catch (e) {
      // Not found is expected - continue processing
    }

    // Transform payload to FirefliesMeeting format
    const firefliesMeeting: FirefliesMeeting = {
      id: firefliesMeetingId,
      title: meetingData.title || meetingData.meeting_title,
      date: meetingData.date || meetingData.meeting_date || new Date().toISOString(),
      duration: meetingData.duration,
      transcript: meetingData.transcript || meetingData.transcript_summary,
      summary: meetingData.summary || meetingData.meeting_summary,
      participants: meetingData.participants || [],
      actionItems: meetingData.actionItems || meetingData.action_items || [],
      topics: meetingData.topics || meetingData.agenda_topics || [],
      url: meetingData.url || meetingData.meeting_url || meetingData.fireflies_meeting_url
    }

    // Extract participant emails
    const participantEmails = extractParticipantEmails(firefliesMeeting)

    // Match client by participant emails
    const matchResult = await matchClientByEmails(participantEmails)

    if (matchResult.clientId) {
      // Client matched - create Compliance Huddle meeting
      await createComplianceHuddleMeeting(firefliesMeeting, matchResult.clientId)

      console.log(`Created Compliance Huddle meeting for client ${matchResult.clientId} from Fireflies meeting ${firefliesMeetingId}`)

      return NextResponse.json(
        {
          message: 'Meeting processed successfully',
          clientId: matchResult.clientId,
          meetingId: firefliesMeetingId
        },
        { status: 200 }
      )
    } else {
      // No client match - store in unmatched meetings table
      await storeUnmatchedMeeting(firefliesMeeting, payload)

      console.log(`Stored unmatched Fireflies meeting ${firefliesMeetingId} for manual processing`)

      return NextResponse.json(
        {
          message: 'Meeting stored for manual review',
          meetingId: firefliesMeetingId
        },
        { status: 200 }
      )
    }
  } catch (error: any) {
    console.error('Error processing Fireflies webhook:', error)
    return NextResponse.json(
      { error: 'Error processing webhook', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * Create a Compliance Huddle meeting from Fireflies meeting data
 */
async function createComplianceHuddleMeeting(
  firefliesMeeting: FirefliesMeeting,
  clientId: string
): Promise<void> {
  // Format meeting data
  const formatted = formatFirefliesMeeting(firefliesMeeting)

  // Create meeting record via FastAPI
  const meetingId = randomUUID()
  const now = new Date().toISOString()

  await serverApi.post('/compliance-huddle-meetings', {
    id: meetingId,
    client_id: clientId,
    meeting_date: formatted.meetingDate,
    category: formatted.category,
    notes: formatted.notes,
    fireflies_meeting_id: formatted.firefliesMeetingId,
    fireflies_meeting_url: formatted.firefliesMeetingUrl || null,
    created_at: now,
    updated_at: now,
    agenda_topics: formatted.agendaTopics.map((topic: string, index: number) => ({
      id: randomUUID(),
      topic,
      order: index
    })),
    action_items: formatted.actionItems.map((item: any) => ({
      id: randomUUID(),
      description: item.description,
      owner: item.owner,
      due_date: item.dueDate,
      completed: false,
      completed_date: null
    }))
  })
}

/**
 * Store unmatched meeting for manual processing
 */
async function storeUnmatchedMeeting(
  firefliesMeeting: FirefliesMeeting,
  rawPayload: any
): Promise<void> {
  const participantEmails = extractParticipantEmails(firefliesMeeting)
  const transcriptSummary = firefliesMeeting.summary || firefliesMeeting.transcript || ''

  await serverApi.post('/fireflies-unmatched-meetings', {
    id: randomUUID(),
    fireflies_meeting_id: firefliesMeeting.id,
    meeting_title: firefliesMeeting.title || null,
    meeting_date: new Date(firefliesMeeting.date).toISOString(),
    transcript_summary: transcriptSummary,
    participant_emails: participantEmails,
    fireflies_meeting_url: firefliesMeeting.url || null,
    raw_webhook_data: rawPayload,
    created_at: new Date().toISOString(),
    processed_at: null
  })
}
