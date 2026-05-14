/**
 * Attachment Handler
 * Store attachments via FastAPI backend (replaces Supabase Storage)
 */

import { serverApi } from '@/lib/api-client';

/**
 * Store attachment from Mailgun webhook (File object) via FastAPI
 */
export async function storeAttachmentFromFile(
  file: File,
  ticketId: string,
  messageId: string,
  filename: string,
  contentType: string
): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('bucket', 'ticket-attachments');
  formData.append('path_prefix', `tickets/${ticketId}/${messageId}`);
  formData.append('filename', filename.replace(/[^a-zA-Z0-9._-]/g, '_'));
  formData.append('content_type', contentType || file.type || 'application/octet-stream');

  const result = await serverApi.upload<{ url: string }>('/storage/upload', formData);
  return result.url;
}

/**
 * Download attachment from URL and store via FastAPI (fallback method)
 */
export async function downloadAndStoreAttachment(
  attachmentUrl: string,
  ticketId: string,
  messageId: string,
  filename: string,
  contentType: string
): Promise<string> {
  const result = await serverApi.post<{ url: string }>('/storage/download-and-store', {
    source_url: attachmentUrl,
    bucket: 'ticket-attachments',
    path_prefix: `tickets/${ticketId}/${messageId}`,
    filename: filename.replace(/[^a-zA-Z0-9._-]/g, '_'),
    content_type: contentType || 'application/octet-stream',
  });
  return result.url;
}
