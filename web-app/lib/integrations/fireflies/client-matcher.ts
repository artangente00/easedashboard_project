/**
 * Fireflies Client Matching Service
 * 
 * Matches Fireflies meeting participants to clients by email addresses
 */

import type { FirefliesParticipant, ClientMatchResult } from './types'
import { serverApi } from '@/lib/api-client'

/**
 * Match a list of participant emails to a client
 * 
 * Matching logic:
 * 1. Check client_contacts.email
 * 2. Check clients.primary_contact_email
 * 3. Check clients.email
 * 
 * Returns the client_id if exactly one match is found, null otherwise
 */

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export async function matchClientByEmails(
  participantEmails: string[]
): Promise<ClientMatchResult> {
  if (participantEmails.length === 0) {
    return { clientId: null, confidence: 'none' }
  }

  // Normalize emails (lowercase, trim)
  const normalizedEmails = participantEmails.map(email => 
    email.toLowerCase().trim()
  ).filter(email => email.includes('@'))

  if (normalizedEmails.length === 0) {
    return { clientId: null, confidence: 'none' }
  }

  // Query for matching clients using Prisma queries with case-insensitive matching
  // We'll query each source separately and combine results
  const matchingClients: Array<{ client_id: string; email: string }> = []

  // Check client_contacts - use OR with multiple email matches
  for (const email of normalizedEmails) {
    const contacts = await prisma.client_contacts.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive'
        }
      },
      select: {
        client_id: true,
        email: true
      }
    })
    matchingClients.push(...contacts.map((c: any) => ({ client_id: c.client_id, email: c.email })))
  }

  // Check clients.primary_contact_email
  for (const email of normalizedEmails) {
    const clients = await prisma.clients.findMany({
      where: {
        primary_contact_email: {
          equals: email,
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        primary_contact_email: true
      }
    })
    matchingClients.push(...clients
      .filter((c: any) => c.primary_contact_email)
      .map((c: any) => ({ client_id: c.id, email: c.primary_contact_email! })))
  }

  // Check clients.email
  for (const email of normalizedEmails) {
    const clients = await prisma.clients.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        email: true
      }
    })
    matchingClients.push(...clients
      .filter((c: any) => c.email)
      .map((c: any) => ({ client_id: c.id, email: c.email! })))
  }

  // Remove duplicates
  const uniqueClients = new Map<string, { client_id: string; email: string }>()
  for (const client of matchingClients) {
    const key = `${client.client_id}:${client.email.toLowerCase()}`
    if (!uniqueClients.has(key)) {
      uniqueClients.set(key, client)
    }
  }
  const deduplicatedClients = Array.from(uniqueClients.values())

  if (deduplicatedClients.length === 0) {
    return { clientId: null, confidence: 'none' }
  }

  // Get unique client IDs
  const uniqueClientIds = [...new Set(deduplicatedClients.map(c => c.client_id))]
  
  if (uniqueClientIds.length === 0) {
    return { clientId: null, confidence: 'none' }
  }

  if (uniqueClientIds.length === 1) {
    // Exact match - one client found
    const matchedEmails = deduplicatedClients
      .filter(c => c.client_id === uniqueClientIds[0])
      .map(c => c.email)
    
    return {
      clientId: uniqueClientIds[0] ?? null,
      confidence: 'exact',
      matchedEmails
    }
  }

  // Multiple clients matched - log warning and return first one
  console.warn(
    `Multiple clients matched for participant emails: ${participantEmails.join(', ')}. ` +
    `Matched clients: ${uniqueClientIds.join(', ')}. Using first match.`
  )

  const matchedEmails = deduplicatedClients
    .filter(c => c.client_id === uniqueClientIds[0])
    .map(c => c.email)

  return {
    clientId: uniqueClientIds[0] ?? null,
    confidence: 'multiple',
    matchedEmails
  }
}

/**
 * Match a single participant email to clients (for testing/debugging)
 */
export async function matchClientByEmail(email: string): Promise<ClientMatchResult> {
  return matchClientByEmails([email])
}

