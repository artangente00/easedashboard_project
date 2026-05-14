/**
 * Inbound Email Service
 * Service to process inbound emails from Mailgun and integrate with ticket system
 */

import { EmailThreadingService } from './email-threading';
import { InboundEmailData } from './mailgun-webhook-client';
import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export class InboundEmailService {
  private threadingService: EmailThreadingService;

  constructor() {
    this.threadingService = new EmailThreadingService();
  }

  /**
   * Process inbound email and determine if it should create a new ticket
   * or be added to an existing ticket
   */
  async processInboundEmail(data: InboundEmailData): Promise<{
    ticketId: string | null;
    isNewTicket: boolean;
    messageId: string;
  }> {
    // Check prisma is available
    if (!prisma) {
      console.error('[InboundEmailService] Prisma client not available');
      return {
        ticketId: null,
        isNewTicket: true,
        messageId: data['message-id'] || '',
      };
    }

    // Extract threading headers
    const messageId = data['message-id'];
    const inReplyTo = data['in-reply-to'];
    const references = data['references'];

    // Try to match to existing ticket using threading headers
    const ticketId = await this.threadingService.findThreadedTicket(
      inReplyTo || null,
      messageId || null,
      references || null
    );

    if (ticketId) {
      // Add message to existing ticket
      return {
        ticketId,
        isNewTicket: false,
        messageId: messageId || '',
      };
    }

    // Try to extract ticket ID from email address pattern
    // support+ticketId@domain
    const extractedTicketId = this.threadingService.extractTicketIdFromEmail(
      data.to
    );

    if (extractedTicketId) {
      // Verify ticket exists
      const ticket = await prisma.tickets.findUnique({
        where: { id: extractedTicketId },
        select: { id: true },
      });

      if (ticket) {
        return {
          ticketId: extractedTicketId,
          isNewTicket: false,
          messageId: messageId || '',
        };
      }
    }

    // Fallback: Try subject-based matching
    if (data.subject && data.from) {
      const subjectTicketId = await this.threadingService.findTicketBySubject(
        data.subject,
        data.from,
        24 // Within 24 hours
      );

      if (subjectTicketId) {
        return {
          ticketId: subjectTicketId,
          isNewTicket: false,
          messageId: messageId || '',
        };
      }
    }

    // Create new ticket
    return {
      ticketId: null,
      isNewTicket: true,
      messageId: messageId || '',
    };
  }
}

