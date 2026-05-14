'use client'

import { useState, useEffect } from 'react'
import { Upload, X, Download, File } from 'lucide-react'
import { apiClient } from '@/lib/api-client'

interface Attachment {
  id: string
  fileName: string
  fileUrl: string
  fileSize?: number | null
  mimeType?: string | null
  uploadedById?: string | null
  uploadedByName: string
  createdAt: string
}

interface TaskAttachmentsProps {
  taskId: string
  userId: string
  userName: string
  onUpdate?: () => void
}

export default function TaskAttachments({ taskId, userId, userName, onUpdate }: TaskAttachmentsProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchAttachments()
  }, [taskId])

  const fetchAttachments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tasks/${taskId}/attachments`)
      if (response.ok) {
        const data = await response.json()
        setAttachments(Array.isArray(data) ? data : data?.items || [])
      }
    } catch (error) {
      console.error('Error fetching attachments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      // Upload via FastAPI storage endpoint
      const formData = new FormData()
      formData.append('file', file)
      formData.append('bucket', 'task-attachments')
      formData.append('path_prefix', taskId)

      const uploadResult = await apiClient<{ url: string }>('/storage/upload', {
        method: 'POST',
        body: formData,
        raw: true,
      })

      // Create attachment record
      const response = await fetch(`/api/tasks/${taskId}/attachments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileUrl: uploadResult.url,
          fileSize: file.size,
          mimeType: file.type,
          uploadedById: userId,
          uploadedByName: userName,
        }),
      })

      if (response.ok) {
        await fetchAttachments()
        onUpdate?.()
      } else {
        throw new Error('Failed to create attachment record')
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      alert('Failed to upload file')
    } finally {
      setUploading(false)
      // Reset input
      e.target.value = ''
    }
  }

  const handleDelete = async (attachmentId: string) => {
    if (!confirm('Are you sure you want to delete this attachment?')) return

    try {
      const response = await fetch(`/api/tasks/${taskId}/attachments/${attachmentId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorId: userId,
          actorName: userName,
        }),
      })

      if (response.ok) {
        await fetchAttachments()
        onUpdate?.()
      } else {
        throw new Error('Failed to delete attachment')
      }
    } catch (error) {
      console.error('Error deleting attachment:', error)
      alert('Failed to delete attachment')
    }
  }

  const formatFileSize = (bytes?: number | null): string => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Attachments</h3>
        <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer flex items-center gap-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed">
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Upload File'}
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {loading ? (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400">Loading attachments...</div>
      ) : attachments.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          No attachments yet. Upload a file to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <File className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-white truncate">
                    {attachment.fileName}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(attachment.fileSize)} • Uploaded by {attachment.uploadedByName} • {formatDate(attachment.createdAt)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={attachment.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => handleDelete(attachment.id)}
                  className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Delete"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

