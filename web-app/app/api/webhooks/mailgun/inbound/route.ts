export const dynamic = 'force-dynamic'
/**
 * Mailgun Inbound Webhook Handler
 * Receives and processes inbound emails from Mailgun
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateMailgunWebhookSignature, InboundEmailData } from '@/lib/tickets/integrations/mailgun-webhook-client';
import { InboundEmailService } from '@/lib/tickets/integrations/inbound-email-service';
import { parseMailgunWebhook } from '@/lib/tickets/integrations/email-parser';
import { TicketService } from '@/lib/tickets/domain/ticket.service';
import { TicketRepository } from '@/lib/tickets/domain/ticket.repository';
import { AssignmentService } from '@/lib/tickets/workflows/assignment-rules';
import { SLAService } from '@/lib/tickets/workflows/sla-service';
import { EmailThreadingService } from '@/lib/tickets/integrations/email-threading';
import { TicketEmailService } from '@/lib/tickets/integrations/email-service';
import { storeAttachmentFromFile, downloadAndStoreAttachment } from '@/lib/tickets/integrations/attachment-handler';
import type { MessageDirection, MessageSource } from '@/lib/tickets/domain/ticket.types';
import { serverApi } from '@/lib/api-client'


// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
const inboundEmailService = new InboundEmailService();
const ticketRepository = new TicketRepository();
const assignmentService = new AssignmentService();
const slaService = new SLAService();
const emailThreadingService = new EmailThreadingService();
const emailService = new TicketEmailService(); // Keep Resend for outbound
const ticketService = new TicketService(
  ticketRepository,
  assignmentService,
  slaService
);

/**
 * GET handler for route validation
 * Mailgun may send a GET request to validate the endpoint when creating routes
 */
export async function GET(request: NextRequest) {
  return NextResponse.json(
    { 
      status: 'ok',
      message: 'Mailgun webhook endpoint is ready',
      endpoint: '/api/webhooks/mailgun/inbound'
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  try {
    // Get form data from Mailgun webhook FIRST (before any database calls)
    const formData = await request.formData();
    
    // Handle empty requests (Mailgun validation)
    // When Mailgun creates a route, it may send an empty POST to validate the endpoint
    const formDataEntries = Array.from(formData.entries());
    if (formDataEntries.length === 0) {
      return NextResponse.json({ status: 'ok' }, { status: 200 });
    }
    
    // Verify webhook signature FIRST
    const signature = formData.get('signature') as string | null;
    const token = formData.get('token') as string | null;
    const timestamp = formData.get('timestamp') as string | null;

    // Check for actual email data
    const fromEmail = (formData.get('From') as string) || (formData.get('from') as string) || '';
    const toEmail = (formData.get('To') as string) || (formData.get('to') as string) || '';
    const subject = (formData.get('Subject') as string) || (formData.get('subject') as string) || '';
    const bodyPlain = (formData.get('body-plain') as string) || '';
    
    // Determine if this is a sample POST:
    // Sample POSTs typically have:
    // - Missing or empty signature fields
    // - Missing or empty email data (from, to)
    // - No actual email content
    // - Test/dummy email addresses
    const hasSignature = signature && typeof signature === 'string' && signature.trim().length > 0;
    const hasToken = token && typeof token === 'string' && token.trim().length > 0;
    const hasTimestamp = timestamp && typeof timestamp === 'string' && timestamp.trim().length > 0;
    const hasEmailData = fromEmail.trim().length > 0 && toEmail.trim().length > 0;
    const hasBody = bodyPlain.trim().length > 0;
    
    // Check for test/dummy email patterns (including Mailgun sandbox/test domains)
    const isTestEmail = fromEmail.includes('test@') || 
                       fromEmail.includes('example@') || 
                       fromEmail.includes('sandbox') || // Mailgun sandbox emails
                       fromEmail.includes('mailgun.org') || // Mailgun test domain
                       toEmail.includes('test@') || 
                       toEmail.includes('example@') ||
                       toEmail.includes('sandbox') ||
                       toEmail.includes('mailgun.org') ||
                       fromEmail === '' || 
                       toEmail === '';
    
    // If missing signature OR missing email data OR no body OR test email, treat as sample POST
    const isSamplePost = !hasSignature || !hasToken || !hasTimestamp || !hasEmailData || !hasBody || isTestEmail;
    
    if (isSamplePost) {
      console.log('Sample POST detected - returning success without processing', {
        hasSignature,
        hasToken,
        hasTimestamp,
        hasEmailData,
        hasBody,
        isTestEmail,
        fromEmail: fromEmail.substring(0, 50),
        toEmail: toEmail.substring(0, 50)
      });
      // For sample POSTs, return a success message immediately
      // This prevents any database calls that might fail
      return NextResponse.json({
        status: 'sample_post_received',
        message: 'Webhook endpoint is working. Sample POST received but cannot process without real email data.',
        note: 'This is expected for Mailgun sample POSTs. Real emails will be processed normally.'
      }, { status: 200 });
    }
    
    // At this point, we have a real webhook with signature and email data
    // Verify prisma is available BEFORE any database operations
    if (!prisma) {
      console.error('Prisma client is not initialized');
      return NextResponse.json(
        { error: 'Database connection error' },
        { status: 500 }
      );
    }
    
    // Verify prisma is available (only for real webhooks)
    if (!prisma) {
      console.error('Prisma client is not initialized');
      return NextResponse.json(
        { error: 'Database connection error' },
        { status: 500 }
      );
    }
    
    // Validate signature for real webhooks
    try {
      const isValid = await validateMailgunWebhookSignature(token, timestamp, signature);
      if (!isValid) {
        console.error('Invalid webhook signature');
        return NextResponse.json(
          { error: 'Invalid webhook signature' },
          { status: 401 }
        );
      }
    } catch (sigError: any) {
      console.error('Error validating signature:', sigError);
      return NextResponse.json(
        { error: 'Signature validation failed' },
        { status: 401 }
      );
    }

    // Parse email data from form
    const headersStr = formData.get('headers') as string;
    let headers: Record<string, string> = {};
    try {
      headers = headersStr ? JSON.parse(headersStr) : {};
    } catch (e) {
      console.warn('Failed to parse headers JSON:', e);
    }

    const emailData: InboundEmailData = {
      headers,
      'message-id': (formData.get('Message-Id') as string) || (formData.get('message-id') as string) || '',
      'in-reply-to': (formData.get('In-Reply-To') as string) || undefined,
      'references': (formData.get('References') as string) || undefined,
      'from': (formData.get('From') as string) || (formData.get('from') as string) || '',
      'to': (formData.get('To') as string) || (formData.get('to') as string) || '',
      'subject': (formData.get('Subject') as string) || (formData.get('subject') as string) || '',
      'body-plain': (formData.get('body-plain') as string) || (formData.get('body-html') as string) || '',
      'body-html': (formData.get('body-html') as string) || undefined,
      'attachment-count': (formData.get('attachment-count') as string) || '0',
      'stripped-text': (formData.get('stripped-text') as string) || undefined,
      'stripped-html': (formData.get('stripped-html') as string) || undefined,
      'stripped-signature': (formData.get('stripped-signature') as string) || undefined,
      'sender-ip': (formData.get('sender-ip') as string) || undefined,
      'spam-score': (formData.get('X-Mailgun-Sscore') as string) || (formData.get('spam-score') as string) || undefined,
      'spam-report': (formData.get('X-Mailgun-Sreport') as string) || (formData.get('spam-report') as string) || undefined,
      'dkim': (formData.get('X-Mailgun-Dkim-Check-Result') as string) || (formData.get('dkim') as string) || undefined,
      'spf': (formData.get('X-Mailgun-Spf') as string) || (formData.get('spf') as string) || undefined,
    };

    // Double-check prisma is available before any operations
    if (!prisma) {
      console.error('Prisma client is not available - cannot process email');
      return NextResponse.json(
        { error: 'Database connection error' },
        { status: 500 }
      );
    }

    // Check for duplicate processing (idempotency) - only if we have a message ID
    const messageId = emailData['message-id'];
    if (messageId) {
      try {
        const existingMessage = await prisma.ticket_messages.findFirst({
          where: { email_message_id: messageId },
          select: { id: true },
        });

        if (existingMessage) {
          console.log(`Duplicate email detected: ${messageId}`);
          return NextResponse.json({ status: 'duplicate' }, { status: 200 });
        }
      } catch (dbError: any) {
        console.error('Database error checking for duplicate:', dbError);
        // If prisma is undefined, return error instead of continuing
        if (dbError.message?.includes('undefined') || dbError.message?.includes('findFirst')) {
          return NextResponse.json(
            { error: 'Database connection error' },
            { status: 500 }
          );
        }
        // Continue processing for other database errors
      }
    }

    // Parse email
    const parsedEmail = parseMailgunWebhook(emailData);

    // Process inbound email - wrap in try-catch to handle prisma errors gracefully
    let result;
    try {
      result = await inboundEmailService.processInboundEmail(emailData);
    } catch (serviceError: any) {
      console.error('Error in processInboundEmail:', serviceError);
      // If it's a prisma error, return a helpful error
      if (serviceError.message?.includes('undefined') || serviceError.message?.includes('findFirst')) {
        return NextResponse.json(
          { error: 'Database connection error' },
          { status: 500 }
        );
      }
      throw serviceError; // Re-throw other errors
    }

    if (result.isNewTicket) {
      // Extract client info from email
      const fromEmail = parsedEmail.from;
      
      // Try to find client by email or contact email
      if (!prisma) {
        console.error('Prisma client is not available');
        return NextResponse.json(
          { error: 'Database connection error' },
          { status: 500 }
        );
      }

      const client = await prisma.clients.findFirst({
        where: {
          OR: [
            { email: fromEmail },
            { contacts: { some: { email: fromEmail } } },
          ],
        },
        select: { id: true },
      });

      if (!client) {
        console.log('No client found for email:', fromEmail, '- Creating PENDING_ASSIGNMENT ticket');
        // Check if this might be a test email that slipped through
        if (fromEmail.includes('sandbox') || fromEmail.includes('mailgun.org') || fromEmail.includes('test@')) {
          return NextResponse.json({
            status: 'sample_post_received',
            message: 'Webhook endpoint is working. Sample POST received but cannot process without a real client email.',
            note: 'This is expected for Mailgun sample POSTs. Real emails from registered clients will be processed normally.',
            detected_test_email: fromEmail
          }, { status: 200 });
        }
        
        // Create PENDING_ASSIGNMENT ticket for unmatched emails
        // These will go into the assignment queue to be assigned a client and service order
        // Repository will automatically use "Unassigned (System)" client for PENDING_ASSIGNMENT tickets
        const pendingTicket = await ticketService.createTicket({
          client_id: null, // Will use "Unassigned (System)" client in repository
          contact_id: null,
          subject: parsedEmail.subject || 'Email from ' + fromEmail,
          description: parsedEmail.bodyText,
          priority: parsedEmail.spamScore && parsedEmail.spamScore > 5 ? 'LOW' : 'NORMAL',
          category: 'HELPDESK',
          status: 'PENDING_ASSIGNMENT' as any,
        });

        // Add initial message
        await ticketRepository.addMessage(pendingTicket.id, {
          direction: 'INBOUND' as MessageDirection,
          source: 'EMAIL' as MessageSource,
          author_contact_id: null,
          body_text: parsedEmail.bodyText,
          body_html: parsedEmail.bodyHtml || null,
          is_client_visible: true,
          email_message_id: parsedEmail.messageId,
          email_in_reply_to: parsedEmail.inReplyTo || null,
          email_references: parsedEmail.references || null,
        });

        // Create feed item
        await prisma.ticket_feed_items.create({
          data: {
            ticket_id: pendingTicket.id,
            type: 'CREATED',
            actor_name: fromEmail,
            content: 'Ticket created from email - pending assignment',
            metadata: { source: 'email', from: fromEmail, pending_assignment: true },
          },
        });

        return NextResponse.json({
          status: 'created_pending',
          ticketId: pendingTicket.id,
          message: 'Ticket created in PENDING_ASSIGNMENT queue',
        });
      }

      // Find contact if exists
      const contact = await prisma.client_contacts.findFirst({
        where: {
          client_id: client.id,
          email: fromEmail,
        },
        select: { id: true },
      });

      // Create new ticket with client
      const newTicket = await ticketService.createTicket({
        client_id: client.id,
        contact_id: contact?.id || null,
        subject: parsedEmail.subject || 'Email from ' + fromEmail,
        description: parsedEmail.bodyText,
        priority: parsedEmail.spamScore && parsedEmail.spamScore > 5 ? 'LOW' : 'NORMAL',
        category: 'HELPDESK', // API accepts both queue and category
        // Note: No service order required here - can be assigned later via assignment queue
      });

      // Add initial message
      await ticketRepository.addMessage(newTicket.id, {
        direction: 'INBOUND' as MessageDirection,
        source: 'EMAIL' as MessageSource,
        author_contact_id: contact?.id || null,
        body_text: parsedEmail.bodyText,
        body_html: parsedEmail.bodyHtml || null,
        is_client_visible: true,
        email_message_id: parsedEmail.messageId,
        email_in_reply_to: parsedEmail.inReplyTo || null,
        email_references: parsedEmail.references || null,
      });

      // Create feed item
      await prisma.ticket_feed_items.create({
        data: {
          ticket_id: newTicket.id,
          type: 'CREATED',
          actor_name: fromEmail,
          content: 'Ticket created from email',
          metadata: { source: 'email', from: fromEmail },
        },
      });

      return NextResponse.json({
        status: 'created',
        ticketId: newTicket.id,
      });
    } else if (result.ticketId) {
      // Add message to existing ticket
      const ticket = await ticketRepository.findById(result.ticketId, false);

      if (!ticket) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        );
      }

      // Find contact if exists
      const contact = await prisma.client_contacts.findFirst({
        where: {
          client_id: ticket.client_id,
          email: parsedEmail.from,
        },
        select: { id: true },
      });

      // Add message
      const message = await ticketRepository.addMessage(result.ticketId, {
        direction: 'INBOUND' as MessageDirection,
        source: 'EMAIL' as MessageSource,
        author_contact_id: contact?.id || null,
        body_text: parsedEmail.bodyText,
        body_html: parsedEmail.bodyHtml || null,
        is_client_visible: true,
        email_message_id: parsedEmail.messageId,
        email_in_reply_to: parsedEmail.inReplyTo || null,
        email_references: parsedEmail.references || null,
      });

      // Update ticket last activity
      await ticketRepository.updateLastActivity(result.ticketId);

      // Reopen if closed
      if (ticket.status === 'CLOSED') {
        await ticketRepository.update(result.ticketId, { status: 'REOPENED' });
        await prisma.ticket_feed_items.create({
          data: {
            ticket_id: result.ticketId,
            type: 'REOPENED',
            actor_name: parsedEmail.from,
            content: 'Ticket reopened via email',
            metadata: { source: 'email' },
          },
        });
      }

      // Create feed item
      await prisma.ticket_feed_items.create({
        data: {
          ticket_id: result.ticketId,
          type: 'MESSAGE_ADDED',
          actor_name: parsedEmail.from,
          content: 'New message received via email',
          metadata: { source: 'email', messageId: message.id },
        },
      });

      // Handle attachments if any
      if (parsedEmail.attachments.length > 0) {
        try {
          for (let i = 0; i < parsedEmail.attachments.length; i++) {
            const attachment = parsedEmail.attachments[i];
            if (!attachment) continue;
            const attachmentFile = formData.get(`attachment-${i + 1}`) as File;

            if (attachmentFile) {
              // Store attachment from File object
              const storageUrl = await storeAttachmentFromFile(
                attachmentFile,
                result.ticketId,
                message.id,
                attachment.filename,
                attachment.contentType
              );

              // Create attachment record
              await prisma.ticket_attachments.create({
                data: {
                  ticket_id: result.ticketId,
                  message_id: message.id,
                  storage_path: storageUrl,
                  filename: attachment.filename,
                  mime_type: attachment.contentType,
                  size_bytes: attachment.size || attachmentFile.size || null,
                },
              });
            } else if (attachment.url) {
              // Fallback: Download from URL if File object not available
              const storageUrl = await downloadAndStoreAttachment(
                attachment.url,
                result.ticketId,
                message.id,
                attachment.filename,
                attachment.contentType
              );

              // Create attachment record
              await prisma.ticket_attachments.create({
                data: {
                  ticket_id: result.ticketId,
                  message_id: message.id,
                  storage_path: storageUrl,
                  filename: attachment.filename,
                  mime_type: attachment.contentType,
                  size_bytes: attachment.size || null,
                },
              });
            }
          }
        } catch (attachmentError: any) {
          console.error('Error processing attachments:', attachmentError);
          // Don't fail the whole request if attachment processing fails
        }
      }

      return NextResponse.json({
        status: 'added',
        ticketId: result.ticketId,
        messageId: message.id,
      });
    } else {
      return NextResponse.json(
        { error: 'Could not process email' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Error processing inbound email:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

