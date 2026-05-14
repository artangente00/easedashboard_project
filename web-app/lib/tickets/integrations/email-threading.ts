import { serverApi } from '@/lib/api-client'
/**
 * Email Threading Service
 * Handles email message threading for ticket conversations
 */


// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export class EmailThreadingService {
  /**
   * Generate a unique Message-ID for outbound emails
   */
  generateMessageId(ticketId: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 15)
    const domain = process.env.EMAIL_DOMAIN || 'compliance-hub.com'
    return `<ticket-${ticketId}-${timestamp}-${random}@${domain}>`
  }

  /**
   * Find a ticket by email threading headers
   * Tries multiple strategies:
   * 1. In-Reply-To header matches email_message_id
   * 2. Message-ID matches email_message_id
   * 3. References header contains email_message_id
   */
  async findThreadedTicket(
    inReplyTo: string | null,
    messageId: string | null,
    references: string | null
  ): Promise<string | null> {
    if (!prisma) {
      console.error('[EmailThreading] Prisma client not available');
      return null;
    }

    if (!inReplyTo && !messageId && !references) {
      return null
    }

    // Strategy 1: Search by In-Reply-To
    if (inReplyTo) {
      const message = await prisma.ticket_messages.findFirst({
        where: {
          email_message_id: inReplyTo
        },
        select: {
          ticket_id: true
        }
      })

      if (message) {
        return message.ticket_id
      }
    }

    // Strategy 2: Search by Message-ID
    if (messageId) {
      const message = await prisma.ticket_messages.findFirst({
        where: {
          email_message_id: messageId
        },
        select: {
          ticket_id: true
        }
      })

      if (message) {
        return message.ticket_id
      }
    }

    // Strategy 3: Search in References header
    if (references) {
      // References can contain multiple message IDs separated by spaces
      const refIds = references.split(/\s+/).filter(Boolean)
      
      for (const refId of refIds) {
        const message = await prisma.ticket_messages.findFirst({
          where: {
            email_message_id: refId
          },
          select: {
            ticket_id: true
          }
        })

        if (message) {
          return message.ticket_id
        }
      }
    }

    // Strategy 4: Try to extract ticket ID from email address pattern
    // support+ticketId@domain or ticket-ticketId-*@domain
    if (messageId) {
      const ticketIdMatch = messageId.match(/ticket-([a-f0-9-]{36})/i)
      if (ticketIdMatch) {
        const ticketId = ticketIdMatch[1] ?? null
        // Verify ticket exists
        if (ticketId) {
          const ticket = await prisma.tickets.findUnique({
            where: { id: ticketId },
            select: { id: true }
          })
          if (ticket) {
            return ticketId
          }
        }
      }
    }

    return null
  }

  /**
   * Link a message to an email thread by storing threading headers
   */
  async linkMessageToThread(
    messageId: string,
    ticketId: string,
    emailMessageId: string,
    inReplyTo: string | null,
    references: string | null
  ): Promise<void> {
    await prisma.ticket_messages.update({
      where: { id: messageId },
      data: {
        email_message_id: emailMessageId,
        email_in_reply_to: inReplyTo,
        email_references: references
      }
    })
  }

  /**
   * Extract ticket ID from email address
   * Supports patterns like:
   * - support+ticketId@domain
   * - ticket-ticketId@domain
   */
  extractTicketIdFromEmail(email: string): string | null {
    // Pattern: support+{ticketId}@domain
    const plusPattern = email.match(/\+([a-f0-9-]{36})@/i)
    if (plusPattern) {
      return plusPattern[1] ?? null
    }

    // Pattern: ticket-{ticketId}@domain
    const ticketPattern = email.match(/ticket-([a-f0-9-]{36})@/i)
    if (ticketPattern) {
      return ticketPattern[1] ?? null
    }

    return null
  }

  /**
   * Build References header for email threading
   * Includes all previous message IDs in the thread
   */
  async buildReferencesHeader(ticketId: string, currentMessageId: string): Promise<string> {
    const messages = await prisma.ticket_messages.findMany({
      where: {
        ticket_id: ticketId,
        email_message_id: { not: null }
      },
      select: {
        email_message_id: true
      },
      orderBy: { created_at: 'asc' }
    })

    const messageIds = messages
      .map((m: any) => m.email_message_id)
      .filter((id: any): id is string => id !== null)
      .filter((id: any) => id !== currentMessageId) // Exclude current message

    return messageIds.join(' ')
  }

  /**
   * Find ticket by subject (fallback method when threading headers are not available)
   * Supports patterns like:
   * - [Ticket #123] in subject
   * - Fuzzy matching by subject and sender
   */
  async findTicketBySubject(
    subject: string,
    fromEmail: string,
    withinHours: number = 24
  ): Promise<string | null> {
    // Extract ticket ID from subject: "Re: [Ticket #123] ..."
    const subjectMatch = subject.match(/\[Ticket\s*#?([a-f0-9-]{36})\]/i)
    if (subjectMatch && subjectMatch[1]) {
      const ticketId = subjectMatch[1]
      const ticket = await prisma.tickets.findUnique({
        where: { id: ticketId },
        select: { id: true },
      })
      if (ticket) {
        console.log(`[EmailThreading] Found ticket by subject pattern: ${ticketId}`)
        return ticketId
      }
    }

    // Try fuzzy matching by subject and sender
    const cutoffDate = new Date()
    cutoffDate.setHours(cutoffDate.getHours() - withinHours)

    // Clean subject (remove Re:, Fwd:, etc.)
    const cleanSubject = subject.replace(/^(Re:|Fwd?:)\s*/i, '').trim()

    const tickets = await prisma.tickets.findMany({
      where: {
        subject: {
          contains: cleanSubject,
          mode: 'insensitive',
        },
        created_at: {
          gte: cutoffDate,
        },
      },
      select: { id: true },
      take: 1,
    })

    if (tickets.length > 0) {
      console.log(`[EmailThreading] Found ticket by fuzzy subject match: ${tickets[0].id}`)
      return tickets[0].id
    }

    return null
  }
}

