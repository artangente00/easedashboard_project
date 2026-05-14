'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface Client {
  id: string
  name: string
  nmls_id?: string | null
  email?: string | null
  primary_contact_email?: string | null
  phone?: string | null
  address?: string | null
  city?: string | null
  state?: string | null
  zip?: string | null
  status?: string
  tier?: string | null
  created_at: string
  updated_at: string
}

export function useClients(params?: PaginationParams) {
  return useQuery({
    queryKey: ['clients', params],
    queryFn: () => api.get<PaginatedResponse<Client>>('/clients', params as any),
  })
}

export function useClient(id: string | undefined) {
  return useQuery({
    queryKey: ['clients', id],
    queryFn: () => api.get<Client>(`/clients/${id}`),
    enabled: !!id,
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Client>) => api.post<Client>('/clients', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

export function useUpdateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Client> & { id: string }) =>
      api.patch<Client>(`/clients/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
      queryClient.invalidateQueries({ queryKey: ['clients', variables.id] })
    },
  })
}

export function useDeleteClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

export function useClientLicenses(clientId: string | undefined) {
  return useQuery({
    queryKey: ['clients', clientId, 'licenses'],
    queryFn: () => api.get(`/clients/${clientId}/licenses`),
    enabled: !!clientId,
  })
}

export function useClientContacts(clientId: string | undefined) {
  return useQuery({
    queryKey: ['clients', clientId, 'contacts'],
    queryFn: () => api.get(`/clients/${clientId}/contacts`),
    enabled: !!clientId,
  })
}

export function useClientDocuments(clientId: string | undefined) {
  return useQuery({
    queryKey: ['clients', clientId, 'documents'],
    queryFn: () => api.get(`/clients/${clientId}/documents`),
    enabled: !!clientId,
  })
}

export function useClientExaminations(clientId: string | undefined) {
  return useQuery({
    queryKey: ['clients', clientId, 'examinations'],
    queryFn: () => api.get(`/clients/${clientId}/examinations`),
    enabled: !!clientId,
  })
}

export function useClientDashboard(clientId: string | undefined) {
  return useQuery({
    queryKey: ['clients', clientId, 'dashboard'],
    queryFn: () => api.get(`/clients/${clientId}/dashboard`),
    enabled: !!clientId,
  })
}
