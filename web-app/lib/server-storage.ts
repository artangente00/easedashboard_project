/**
 * Server-side storage helper — FastAPI-backed file operations
 * Drop-in replacement for the Supabase storage admin client pattern used in API routes.
 *
 * Usage:
 *   import { storageClient } from '@/lib/server-storage'
 *   await storageClient.upload('bucket', path, buffer, contentType)
 */

import { serverApi } from './api-client'

export const storageClient = {
  /**
   * Upload a file buffer to storage
   */
  async upload(
    bucket: string,
    filePath: string,
    fileData: ArrayBuffer | Buffer | Blob | File,
    contentType?: string
  ): Promise<{ path: string; url: string }> {
    const formData = new FormData()

    if (fileData instanceof File) {
      formData.append('file', fileData)
    } else if (fileData instanceof Blob) {
      formData.append('file', fileData, filePath.split('/').pop() || 'file')
    } else {
      // ArrayBuffer or Buffer
      const blob = new Blob([fileData as BlobPart], { type: contentType || 'application/octet-stream' })
      formData.append('file', blob, filePath.split('/').pop() || 'file')
    }

    formData.append('bucket', bucket)
    formData.append('path', filePath)
    if (contentType) {
      formData.append('content_type', contentType)
    }

    return serverApi.upload<{ path: string; url: string }>('/storage/upload', formData)
  },

  /**
   * Get a public URL for a file
   */
  getPublicUrl(bucket: string, filePath: string): string {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE || 'https://easecompliance.ai/api/v1'
    return `${apiBase}/storage/${bucket}/${filePath}`
  },

  /**
   * Create a signed/temporary URL for file access
   */
  async createSignedUrl(
    bucket: string,
    filePath: string,
    expiresIn: number = 3600
  ): Promise<string> {
    const result = await serverApi.post<{ url: string }>('/storage/signed-url', {
      bucket,
      path: filePath,
      expires_in: expiresIn,
    })
    return result.url
  },

  /**
   * List files in a path
   */
  async list(bucket: string, prefix: string): Promise<any[]> {
    return serverApi.get<any[]>('/storage/list', { bucket, prefix })
  },

  /**
   * Delete files from storage
   */
  async remove(bucket: string, paths: string[]): Promise<void> {
    await serverApi.post('/storage/delete', { bucket, paths })
  },

  /**
   * Download a file from a URL and store it in storage
   */
  async downloadAndStore(
    sourceUrl: string,
    bucket: string,
    filePath: string,
    contentType?: string
  ): Promise<{ path: string; url: string }> {
    return serverApi.post<{ path: string; url: string }>('/storage/download-and-store', {
      source_url: sourceUrl,
      bucket,
      path: filePath,
      content_type: contentType,
    })
  },
}
