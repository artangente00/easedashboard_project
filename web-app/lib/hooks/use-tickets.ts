'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type PaginatedResponse, type PaginationParams } from '@/lib/api-client'

export interface Ticket {
  id: string
  subject: string
  description?: string | null
  status: string
  priority?: string | null
  category?: string | null
  client_id?: string | null
  assigned_to?: string | null
  requester_email?: string | null
  created_at: string
  updated_at: string
}

export interface TicketMessage {
  id: string
  ticket_id: string
  content: string
  sender_type: string
  sender_id?: string | null
  sender_name?: string | null
  created_at: string
}

export function useTickets(params?: PaginationParams & { client_id?: string; status?: string }) {
  return useQuery({
    queryKey: ['tickets', params],
    queryFn: () => api.get<PaginatedResponse<Ticket>>('/tickets', params as any),
  })
}

export function useTicket(id: string | undefined) {
  return useQuery({
    queryKey: ['tickets', id],
    queryFn: () => api.get<Ticket>(`/tickets/${id}`),
    enabled: !!id,
  })
}

export function useCreateTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Ticket>) => api.post<Ticket>('/tickets', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
  })
}

export function useUpdateTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Ticket> & { id: string }) =>
      api.patch<Ticket>(`/tickets/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] })
      queryClient.invalidateQueries({ queryKey: ['tickets', variables.id] })
    },
  })
}

export function useTicketMessages(ticketId: string | undefined) {
  return useQuery({
    queryKey: ['tickets', ticketId, 'messages'],
    queryFn: () => api.get<TicketMessage[]>(`/tickets/${ticketId}/messages`),
    enabled: !!ticketId,
    refetchInterval: 10000, // Poll every 10 seconds for new messages
  })
}

export function useSendTicketMessage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ticketId, ...data }: { ticketId: string; content: string; sender_type?: string }) =>
      api.post(`/tickets/${ticketId}/messages`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tickets', variables.ticketId, 'messages'] })
      queryClient.invalidateQueries({ queryKey: ['tickets', variables.ticketId] })
    },
  })
}

export function useTicketAttachments(ticketId: string | undefined) {
  return useQuery({
    queryKey: ['tickets', ticketId, 'attachments'],
    queryFn: () => api.get(`/tickets/${ticketId}/attachments`),
    enabled: !!ticketId,
  })
}
