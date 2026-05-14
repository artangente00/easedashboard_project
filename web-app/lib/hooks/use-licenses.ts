'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface License {
  id: string
  client_id: string
  state: string
  license_type?: string | null
  license_number?: string | null
  status?: string
  issue_date?: string | null
  expiration_date?: string | null
  renewal_date?: string | null
  created_at: string
  updated_at: string
}

export function useLicenses(params?: PaginationParams & { client_id?: string }) {
  return useQuery({
    queryKey: ['licenses', params],
    queryFn: () => api.get<PaginatedResponse<License>>('/licenses', params as any),
  })
}

export function useLicense(id: string | undefined) {
  return useQuery({
    queryKey: ['licenses', id],
    queryFn: () => api.get<License>(`/licenses/${id}`),
    enabled: !!id,
  })
}

export function useCreateLicense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<License>) => api.post<License>('/licenses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] })
      queryClient.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

export function useUpdateLicense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<License> & { id: string }) =>
      api.patch<License>(`/licenses/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] })
      queryClient.invalidateQueries({ queryKey: ['licenses', variables.id] })
    },
  })
}

export function useDeleteLicense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/licenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] })
    },
  })
}

export function useRestoreLicense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post(`/licenses/${id}/restore`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] })
    },
  })
}
