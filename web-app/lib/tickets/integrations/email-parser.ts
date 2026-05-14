/**
 * Email Parser
 * Parse Mailgun webhook payload into structured data
 */

import { InboundEmailData } from './mailgun-webhook-client';

export interface ParsedEmail {
  messageId: string;
  inReplyTo?: string;
  references?: string;
  from: string;
  to: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  strippedText?: string;
  strippedHtml?: string;
  senderIp?: string;
  spamScore?: number;
  spamReport?: string;
  dkim?: string;
  spf?: string;
  attachments: Array<{
    filename: string;
    contentType: string;
    size: number;
    url?: string;
  }>;
  headers: Record<string, string>;
}

/**
 * Parse Mailgun webhook data into structured ParsedEmail object
 */
export function parseMailgunWebhook(data: InboundEmailData): ParsedEmail {
  // Extract threading headers
  const messageId = data['message-id'] || '';
  const inReplyTo = data['in-reply-to'];
  const references = data['references'];

  // Parse attachments
  const attachmentCount = parseInt(data['attachment-count'] || '0', 10);
  const attachments: ParsedEmail['attachments'] = [];

  for (let i = 1; i <= attachmentCount; i++) {
    const attachmentInfo = (data as any)[`attachment-${i}-info`];
    if (attachmentInfo) {
      try {
        const info = typeof attachmentInfo === 'string' 
          ? JSON.parse(attachmentInfo) 
          : attachmentInfo;
        attachments.push({
          filename: info.filename || `attachment-${i}`,
          contentType: info.contentType || 'application/octet-stream',
          size: info.size || 0,
        });
      } catch (e) {
        console.error('Error parsing attachment info:', e);
      }
    }
  }

  // Parse spam score
  const spamScore = data['spam-score'] 
    ? parseFloat(data['spam-score']) 
    : undefined;

  return {
    messageId,
    inReplyTo,
    references,
    from: data.from || '',
    to: data.to || '',
    subject: data.subject || '',
    bodyText: data['body-plain'] || data['stripped-text'] || '',
    bodyHtml: data['body-html'] || data['stripped-html'],
    strippedText: data['stripped-text'],
    strippedHtml: data['stripped-html'],
    senderIp: data['sender-ip'],
    spamScore,
    spamReport: data['spam-report'],
    dkim: data['dkim'],
    spf: data['spf'],
    attachments,
    headers: data.headers || {},
  };
}




