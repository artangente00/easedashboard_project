'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface TeamMember {
  id: string
  username: string
  email: string
  first_name?: string | null
  last_name?: string | null
  role: string
  client_id?: string | null
  title?: string | null
  department?: string | null
  phone?: string | null
  profile_picture?: string | null
  is_ease_team?: boolean
  created_at: string
  updated_at: string
}

export function useTeamMembers(params?: PaginationParams & { role?: string }) {
  return useQuery({
    queryKey: ['team-members', params],
    queryFn: () => api.get<PaginatedResponse<TeamMember>>('/users', params as any),
  })
}

export function useTeamMember(id: string | undefined) {
  return useQuery({
    queryKey: ['team-members', id],
    queryFn: () => api.get<TeamMember>(`/users/${id}`),
    enabled: !!id,
  })
}

export function useCreateTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<TeamMember> & { password?: string }) =>
      api.post<TeamMember>('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
    },
  })
}

export function useUpdateTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<TeamMember> & { id: string }) =>
      api.patch<TeamMember>(`/users/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
      queryClient.invalidateQueries({ queryKey: ['team-members', variables.id] })
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ userId, sendEmail }: { userId: string; sendEmail?: boolean }) =>
      api.post(`/users/${userId}/reset-password`, { sendEmail }),
  })
}
