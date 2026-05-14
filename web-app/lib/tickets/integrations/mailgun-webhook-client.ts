/**
 * Mailgun Webhook Client
 * Handles Mailgun webhook signature verification and type-safe webhook data handling
 */

import crypto from 'crypto';

export interface MailgunWebhookData {
  signature: string;
  token: string;
  timestamp: string;
  [key: string]: string | File | undefined;
}

/**
 * Validate Mailgun webhook signature to ensure the request is authentic
 */
export async function validateMailgunWebhookSignature(
  token: string,
  timestamp: string,
  signature: string
): Promise<boolean> {
  const signingKey = process.env.MAILGUN_WEBHOOK_SIGNING_KEY;
  
  if (!signingKey) {
    throw new Error('MAILGUN_WEBHOOK_SIGNING_KEY not configured');
  }

  const encodedToken = crypto
    .createHmac('sha256', signingKey)
    .update(timestamp.concat(token))
    .digest('hex');

  return encodedToken === signature;
}

/**
 * Inbound email data structure from Mailgun webhook
 */
export interface InboundEmailData {
  headers: Record<string, string>;
  'message-id': string;
  'in-reply-to'?: string;
  'references'?: string;
  'from': string;
  'to': string;
  'subject': string;
  'body-plain': string;
  'body-html'?: string;
  'attachment-count'?: string;
  'stripped-text'?: string;
  'stripped-html'?: string;
  'stripped-signature'?: string;
  'sender-ip'?: string;
  'spam-score'?: string;
  'spam-report'?: string;
  'dkim'?: string;
  'spf'?: string;
}




