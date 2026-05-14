/**
 * Email Service for Tickets
 * Sends ticket-related emails via the backend Mailgun endpoint
 */

import type { Ticket, TicketMessage } from '../domain/ticket.types'
import { getServiceName } from '../utils/service-helpers'

const BACKEND_BASE = process.env.NEXT_PUBLIC_APP_URL || ''

async function sendViaBackend(
  ticketId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const res = await fetch(`${BACKEND_BASE}/api/tickets/${ticketId}/send-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || `Failed to send email: ${res.status}`)
  }
}

export class TicketEmailService {
  /**
   * Send ticket reply email (for existing tickets)
   */
  async sendTicketReply(
    ticket: Ticket,
    message: TicketMessage,
    recipientEmail: string
  ): Promise<void> {
    const subject = ticket.subject.startsWith('Re:')
      ? ticket.subject
      : `Re: ${ticket.subject}`

    await sendViaBackend(ticket.id, {
      recipientEmail,
      subject,
      body_text: message.body_text,
      body_html: this.buildReplyEmailHTML(ticket, message),
      messageId: message.id,
    })
  }

  /**
   * Send initial outbound email (for new tickets)
   */
  async sendInitialEmail(
    ticket: Ticket,
    message: TicketMessage,
    recipientEmail: string,
    recipientName?: string
  ): Promise<void> {
    await sendViaBackend(ticket.id, {
      recipientEmail,
      recipientName,
      subject: ticket.subject,
      body_text: message.body_text,
      body_html: this.buildInitialEmailHTML(ticket, message, recipientName),
      messageId: message.id,
    })
  }

  /**
   * Send new ticket notification
   */
  async sendNewTicketNotification(
    ticket: Ticket,
    recipientEmail: string
  ): Promise<void> {
    await sendViaBackend(ticket.id, {
      recipientEmail,
      subject: `New Ticket: ${ticket.subject}`,
      body_text: this.buildNewTicketEmailText(ticket),
      body_html: this.buildNewTicketEmailHTML(ticket),
    })
  }

  /**
   * Send status change notification
   */
  async sendStatusChangeNotification(
    ticket: Ticket,
    oldStatus: string,
    newStatus: string,
    recipientEmail: string
  ): Promise<void> {
    await sendViaBackend(ticket.id, {
      recipientEmail,
      subject: `Ticket Status Updated: ${ticket.subject}`,
      body_text: this.buildStatusChangeEmailText(ticket, oldStatus, newStatus),
      body_html: this.buildStatusChangeEmailHTML(ticket, oldStatus, newStatus),
    })
  }

  private buildInitialEmailHTML(ticket: Ticket, message: TicketMessage, recipientName?: string): string {
    const authorName = message.author_user
      ? `${message.author_user.first_name || ''} ${message.author_user.last_name || ''}`.trim() || message.author_user.email
      : 'Support Team'

    const greeting = recipientName ? `Hi ${recipientName},` : 'Hello,'

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .ticket-header { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .ticket-id { font-weight: bold; color: #666; }
            .message-content { padding: 15px; background: #fff; border-left: 3px solid #3b82f6; }
            .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="ticket-header">
            <div class="ticket-id">Ticket #${ticket.id.substring(0, 8)}</div>
            <div style="font-size: 14px; margin-top: 5px;">${ticket.subject}</div>
          </div>
          <div class="message-content">
            <p>${greeting}</p>
            <div style="margin-top: 10px;">
              ${message.body_html || message.body_text.replace(/\n/g, '<br>')}
            </div>
            <p style="margin-top: 15px;">
              Best regards,<br>
              <strong>${authorName}</strong>
            </p>
          </div>
          <div class="footer">
            <p>You can reply to this email to continue the conversation.</p>
            <p style="margin-top: 10px;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://app.compliance-hub.com'}/clients/${ticket.client_id}?tab=tickets&ticketId=${ticket.id}" style="color: #3b82f6; text-decoration: none;">
                View this ticket in the portal &rarr;
              </a>
            </p>
            <p style="margin-top: 10px; color: #999; font-size: 11px;">
              This is an automated message from the Compliance Hub ticket system.
            </p>
          </div>
        </body>
      </html>
    `
  }

  private buildReplyEmailHTML(ticket: Ticket, message: TicketMessage): string {
    const authorName = message.author_user
      ? `${message.author_user.first_name || ''} ${message.author_user.last_name || ''}`.trim() || message.author_user.email
      : 'Support Team'

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .ticket-header { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .ticket-id { font-weight: bold; color: #666; }
            .message-content { padding: 15px; background: #fff; border-left: 3px solid #3b82f6; }
            .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="ticket-header">
            <div class="ticket-id">Ticket #${ticket.id.substring(0, 8)}</div>
            <div style="font-size: 14px; margin-top: 5px;">${ticket.subject}</div>
          </div>
          <div class="message-content">
            <p><strong>${authorName}</strong> replied:</p>
            <div style="margin-top: 10px;">
              ${message.body_html || message.body_text.replace(/\n/g, '<br>')}
            </div>
          </div>
          <div class="footer">
            <p>You can reply to this email to continue the conversation.</p>
            <p style="margin-top: 10px;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://app.compliance-hub.com'}/clients/${ticket.client_id}?tab=tickets&ticketId=${ticket.id}" style="color: #3b82f6; text-decoration: none;">
                View this ticket in the portal &rarr;
              </a>
            </p>
            <p style="margin-top: 10px; color: #999; font-size: 11px;">
              This is an automated message from the Compliance Hub ticket system.
            </p>
          </div>
        </body>
      </html>
    `
  }

  private buildNewTicketEmailHTML(ticket: Ticket): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .ticket-header { background: #3b82f6; color: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
            .ticket-details { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .detail-row { margin: 10px 0; }
            .detail-label { font-weight: bold; color: #666; }
            .button { display: inline-block; padding: 12px 24px; background: #3b82f6; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="ticket-header">
            <h2 style="margin: 0;">New Ticket Created</h2>
          </div>
          <div class="ticket-details">
            <div class="detail-row">
              <span class="detail-label">Subject:</span> ${ticket.subject}
            </div>
            ${ticket.description ? `
            <div class="detail-row">
              <span class="detail-label">Description:</span>
              <div style="margin-top: 5px;">${ticket.description}</div>
            </div>
            ` : ''}
            <div class="detail-row">
              <span class="detail-label">Priority:</span> ${ticket.priority}
            </div>
            <div class="detail-row">
              <span class="detail-label">Category:</span> ${getServiceName(ticket.category)}
            </div>
            <div class="detail-row">
              <span class="detail-label">Status:</span> ${ticket.status.replace('_', ' ')}
            </div>
          </div>
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://app.compliance-hub.com'}/clients/${ticket.client_id}?tab=tickets&ticketId=${ticket.id}" class="button">
            View Ticket
          </a>
        </body>
      </html>
    `
  }

  private buildNewTicketEmailText(ticket: Ticket): string {
    return `
New Ticket Created

Subject: ${ticket.subject}
${ticket.description ? `Description: ${ticket.description}\n` : ''}
Priority: ${ticket.priority}
Category: ${getServiceName(ticket.category)}
Status: ${ticket.status.replace('_', ' ')}

View ticket: ${process.env.NEXT_PUBLIC_APP_URL || 'https://app.compliance-hub.com'}/clients/${ticket.client_id}?tab=tickets&ticketId=${ticket.id}
    `.trim()
  }

  private buildStatusChangeEmailHTML(
    ticket: Ticket,
    oldStatus: string,
    newStatus: string
  ): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .status-change { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .status-badge { display: inline-block; padding: 5px 10px; border-radius: 3px; font-weight: bold; }
            .old-status { background: #e5e5e5; color: #666; }
            .new-status { background: #3b82f6; color: white; }
            .button { display: inline-block; padding: 12px 24px; background: #3b82f6; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <h2>Ticket Status Updated</h2>
          <div class="status-change">
            <p><strong>${ticket.subject}</strong></p>
            <p>
              Status changed from
              <span class="status-badge old-status">${oldStatus.replace('_', ' ')}</span>
              to
              <span class="status-badge new-status">${newStatus.replace('_', ' ')}</span>
            </p>
          </div>
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://app.compliance-hub.com'}/clients/${ticket.client_id}?tab=tickets&ticketId=${ticket.id}" class="button">
            View Ticket
          </a>
        </body>
      </html>
    `
  }

  private buildStatusChangeEmailText(
    ticket: Ticket,
    oldStatus: string,
    newStatus: string
  ): string {
    return `
Ticket Status Updated

${ticket.subject}

Status changed from ${oldStatus.replace('_', ' ')} to ${newStatus.replace('_', ' ')}

View ticket: ${process.env.NEXT_PUBLIC_APP_URL || 'https://app.compliance-hub.com'}/clients/${ticket.client_id}?tab=tickets&ticketId=${ticket.id}
    `.trim()
  }
}
