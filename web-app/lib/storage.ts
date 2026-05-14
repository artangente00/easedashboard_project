/**
 * Storage utilities — FastAPI-backed file operations
 * Replaces previous Supabase Storage implementation.
 * All file operations now go through the FastAPI backend.
 */

import { serverApi } from './api-client'

export interface UploadFileOptions {
  file: File
  auditId: string
  riskFactorId: string
  onProgress?: (progress: number) => void
}

export interface FileMetadata {
  name: string
  id: string
  created_at: string
  updated_at: string
  last_accessed_at: string
  metadata: {
    size: number
    mimetype: string
  }
}

/**
 * Upload a file to storage via FastAPI
 * @param options Upload options including file, auditId, and riskFactorId
 * @returns The file path if successful, null if error
 */
export async function uploadAuditAttachment({
  file,
  auditId,
  riskFactorId,
}: UploadFileOptions): Promise<string | null> {
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('audit_id', auditId)
    formData.append('risk_factor_id', riskFactorId)
    formData.append('bucket', 'bsa-audit-attachments')

    const result = await serverApi.upload<{ path: string }>('/storage/upload', formData)
    return result.path
  } catch (error) {
    console.error('Upload error:', error)
    return null
  }
}

/**
 * Get a signed URL to download/view a file
 * @param filePath The storage path of the file
 * @param expiresIn Expiration time in seconds (default: 1 hour)
 * @returns Signed URL or null if error
 */
export async function getFileUrl(
  filePath: string,
  expiresIn: number = 3600
): Promise<string | null> {
  try {
    const result = await serverApi.post<{ url: string }>('/storage/signed-url', {
      bucket: 'bsa-audit-attachments',
      path: filePath,
      expires_in: expiresIn,
    })
    return result.url
  } catch (error) {
    console.error('Error creating signed URL:', error)
    return null
  }
}

/**
 * List all files for a specific audit
 * @param auditId The audit ID
 * @returns Array of file metadata
 */
export async function listAuditFiles(auditId: string): Promise<FileMetadata[]> {
  try {
    const result = await serverApi.get<FileMetadata[]>('/storage/list', {
      bucket: 'bsa-audit-attachments',
      prefix: auditId,
    })
    return result || []
  } catch (error) {
    console.error('Error listing files:', error)
    return []
  }
}

/**
 * List files for a specific risk factor within an audit
 * @param auditId The audit ID
 * @param riskFactorId The risk factor ID
 * @returns Array of file metadata
 */
export async function listRiskFactorFiles(
  auditId: string,
  riskFactorId: string
): Promise<FileMetadata[]> {
  try {
    const result = await serverApi.get<FileMetadata[]>('/storage/list', {
      bucket: 'bsa-audit-attachments',
      prefix: `${auditId}/${riskFactorId}`,
    })
    return result || []
  } catch (error) {
    console.error('Error listing risk factor files:', error)
    return []
  }
}

/**
 * Delete a file from storage
 * @param filePath The storage path of the file to delete
 * @returns True if successful, false if error
 */
export async function deleteFile(filePath: string): Promise<boolean> {
  try {
    await serverApi.post('/storage/delete', {
      bucket: 'bsa-audit-attachments',
      paths: [filePath],
    })
    return true
  } catch (error) {
    console.error('Error deleting file:', error)
    return false
  }
}

/**
 * Upload a profile picture via FastAPI
 * @param file The image file to upload
 * @param userId The user ID
 * @returns The public URL if successful, null if error
 */
export async function uploadProfilePicture(
  file: File,
  userId: string
): Promise<string | null> {
  try {
    if (!file.type.startsWith('image/')) {
      throw new Error('File must be an image')
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image size must be less than 5MB')
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('user_id', userId)
    formData.append('bucket', 'profile-pictures')

    const result = await serverApi.upload<{ url: string }>('/storage/upload-profile-picture', formData)
    return result.url
  } catch (error: any) {
    console.error('Upload exception:', error)
    throw error
  }
}

/**
 * Get profile picture URL for a user
 * @param userId The user ID
 * @param fileName Optional specific file name, otherwise gets the most recent
 * @returns Public URL or null if error
 */
export async function getProfilePictureUrl(
  userId: string,
  fileName?: string
): Promise<string | null> {
  try {
    const result = await serverApi.get<{ url: string | null }>('/storage/profile-picture-url', {
      user_id: userId,
      file_name: fileName,
    })
    return result.url
  } catch (error) {
    console.error('Error getting profile picture:', error)
    return null
  }
}

/**
 * Delete a profile picture
 * @param userId The user ID
 * @param fileName Optional specific file name, otherwise deletes all
 * @returns True if successful, false if error
 */
export async function deleteProfilePicture(
  userId: string,
  fileName?: string
): Promise<boolean> {
  try {
    await serverApi.post('/storage/delete-profile-picture', {
      user_id: userId,
      file_name: fileName,
    })
    return true
  } catch (error) {
    console.error('Error deleting profile picture:', error)
    return false
  }
}

/**
 * Delete all files for a specific audit (useful when deleting an audit)
 * @param auditId The audit ID
 * @returns True if successful, false if error
 */
export async function deleteAuditFiles(auditId: string): Promise<boolean> {
  try {
    await serverApi.post('/storage/delete-folder', {
      bucket: 'bsa-audit-attachments',
      prefix: auditId,
    })
    return true
  } catch (error) {
    console.error('Exception deleting audit files:', error)
    return false
  }
}
