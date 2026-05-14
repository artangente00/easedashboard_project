'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, apiClient, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface Document {
  id: string
  name: string
  file_path: string
  file_url?: string | null
  file_size?: number | null
  mime_type?: string | null
  category?: string | null
  client_id?: string | null
  uploaded_by?: string | null
  uploaded_by_name?: string | null
  created_at: string
  updated_at: string
}

export function useDocuments(params?: PaginationParams & { client_id?: string; category?: string }) {
  return useQuery({
    queryKey: ['documents', params],
    queryFn: () => api.get<PaginatedResponse<Document>>('/documents', params as any),
  })
}

export function useDocument(id: string | undefined) {
  return useQuery({
    queryKey: ['documents', id],
    queryFn: () => api.get<Document>(`/documents/${id}`),
    enabled: !!id,
  })
}

export function useUploadDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      file,
      metadata,
    }: {
      file: File
      metadata: { client_id?: string; category?: string; name?: string }
    }) => {
      const formData = new FormData()
      formData.append('file', file)
      Object.entries(metadata).forEach(([key, value]) => {
        if (value) formData.append(key, value)
      })
      return apiClient<Document>('/documents/upload', {
        method: 'POST',
        body: formData,
        raw: true,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}

export function useDeleteDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}

export function useDocumentDownloadUrl(documentId: string | undefined) {
  return useQuery({
    queryKey: ['documents', documentId, 'download-url'],
    queryFn: () => api.get<{ url: string }>(`/documents/${documentId}/download-url`),
    enabled: !!documentId,
  })
}
