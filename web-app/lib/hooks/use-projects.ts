'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface Project {
  id: string
  name: string
  description?: string | null
  status: string
  client_id?: string | null
  owner_id?: string | null
  owner_name?: string | null
  start_date?: string | null
  end_date?: string | null
  priority?: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
}

export function useProjects(params?: PaginationParams & { client_id?: string; status?: string }) {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: () => api.get<PaginatedResponse<Project>>('/projects', params as any),
  })
}

export function useProject(id: string | undefined) {
  return useQuery({
    queryKey: ['projects', id],
    queryFn: () => api.get<Project>(`/projects/${id}`),
    enabled: !!id,
  })
}

export function useCreateProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Project>) => api.post<Project>('/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}

export function useUpdateProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Project> & { id: string }) =>
      api.patch<Project>(`/projects/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['projects', variables.id] })
    },
  })
}

export function useDeleteProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}

export function useProjectDocuments(projectId: string | undefined) {
  return useQuery({
    queryKey: ['projects', projectId, 'documents'],
    queryFn: () => api.get(`/projects/${projectId}/documents`),
    enabled: !!projectId,
  })
}
