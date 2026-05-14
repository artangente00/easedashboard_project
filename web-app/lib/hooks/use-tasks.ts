'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface Task {
  id: string
  title: string
  description?: string | null
  status: string
  priority?: string | null
  due_date?: string | null
  client_id?: string | null
  assigned_to?: string | null
  assigned_to_name?: string | null
  created_by?: string | null
  created_by_name?: string | null
  project_id?: string | null
  tags?: string[]
  created_at: string
  updated_at: string
}

export function useTasks(params?: PaginationParams & { client_id?: string; status?: string; assigned_to?: string }) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: () => api.get<PaginatedResponse<Task>>('/tasks', params as any),
  })
}

export function useTask(id: string | undefined) {
  return useQuery({
    queryKey: ['tasks', id],
    queryFn: () => api.get<Task>(`/tasks/${id}`),
    enabled: !!id,
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Task>) => api.post<Task>('/tasks', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Task> & { id: string }) =>
      api.patch<Task>(`/tasks/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['tasks', variables.id] })
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export function useTaskComments(taskId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', taskId, 'comments'],
    queryFn: () => api.get(`/tasks/${taskId}/comments`),
    enabled: !!taskId,
  })
}

export function useAddTaskComment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, ...data }: { taskId: string; content: string; author_id?: string }) =>
      api.post(`/tasks/${taskId}/comments`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', variables.taskId, 'comments'] })
    },
  })
}

export function useTaskAttachments(taskId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', taskId, 'attachments'],
    queryFn: () => api.get(`/tasks/${taskId}/attachments`),
    enabled: !!taskId,
  })
}
