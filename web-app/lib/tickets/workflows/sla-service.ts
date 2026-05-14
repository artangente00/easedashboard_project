/**
 * SLA Service
 * Handles Service Level Agreement tracking and escalation
 */

import type { Ticket, TicketCategory, TicketPriority, TicketSLA } from '../domain/ticket.types'
import { serverApi } from '@/lib/api-client'

// Fallback default: 48 business hours (2880 minutes)

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
const DEFAULT_FALLBACK_TARGET = 2880

export class SLAService {
  /**
   * Get SLA targets for a service ID from database
   * Falls back to default if not found
   */
  private async getSLATargets(serviceId: string): Promise<{ firstResponse: number; resolution: number }> {
    try {
      const setting = await prisma.$queryRaw<Array<{
        first_response_target_minutes: number
        resolution_target_minutes: number
      }>>`
        SELECT first_response_target_minutes, resolution_target_minutes
        FROM ticket_sla_service_settings
        WHERE service_id = ${serviceId}
        LIMIT 1
      `

      if (setting && setting.length > 0) {
        return {
          firstResponse: setting[0].first_response_target_minutes,
          resolution: setting[0].resolution_target_minutes
        }
      }
    } catch (error) {
      console.error('Error fetching SLA targets from database:', error)
    }

    // Fallback to default
    return {
      firstResponse: DEFAULT_FALLBACK_TARGET,
      resolution: DEFAULT_FALLBACK_TARGET
    }
  }

  /**
   * Initialize SLA tracking for a new ticket
   */
  async initializeSLA(ticket: Ticket): Promise<void> {
    // ticket.category is now a service ID (string)
    const targets = await this.getSLATargets(ticket.category)

    // Use Prisma's normal create method instead of raw SQL to avoid enum casting issues
    await prisma.ticket_sla.create({
      data: {
        ticket_id: ticket.id,
        category: ticket.category,
        priority: ticket.priority as any, // Prisma will handle the enum conversion
        first_response_target: targets.firstResponse,
        resolution_target: targets.resolution,
        is_breached: false,
        escalation_level: 0
      }
    })
  }

  /**
   * Record first response time
   */
  async recordFirstResponse(ticketId: string): Promise<void> {
    const ticket = await prisma.tickets.findUnique({
      where: { id: ticketId },
      select: { created_at: true }
    })

    if (!ticket) {
      throw new Error('Ticket not found')
    }

    const now = new Date()
    const elapsed = Math.floor((now.getTime() - ticket.created_at.getTime()) / (1000 * 60)) // minutes

    const sla = await prisma.ticket_sla.findUnique({
      where: { ticket_id: ticketId }
    })

    if (!sla) {
      // SLA not initialized, skip
      return
    }

    await prisma.ticket_sla.update({
      where: { ticket_id: ticketId },
      data: {
        first_response_at: now,
        first_response_elapsed: elapsed
      }
    })

    // Check if breached
    if (sla.first_response_target && elapsed > sla.first_response_target) {
      await this.markBreached(ticketId, 'first_response')
    }
  }

  /**
   * Check SLA status and update if breached
   */
  async checkSLA(ticketId: string): Promise<void> {
    const ticket = await prisma.tickets.findUnique({
      where: { id: ticketId },
      select: { created_at: true, status: true }
    })

    if (!ticket) {
      throw new Error('Ticket not found')
    }

    const sla = await prisma.ticket_sla.findUnique({
      where: { ticket_id: ticketId }
    })

    if (!sla) {
      return
    }

    const now = new Date()
    const ticketAge = Math.floor((now.getTime() - ticket.created_at.getTime()) / (1000 * 60)) // minutes

    let isBreached = false
    let breachReason = ''

    // Check first response SLA
    if (!sla.first_response_at && sla.first_response_target) {
      if (ticketAge > sla.first_response_target) {
        isBreached = true
        breachReason = 'first_response'
      }
    }

    // Check resolution SLA
    if (ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && sla.resolution_target) {
      if (ticketAge > sla.resolution_target) {
        isBreached = true
        breachReason = breachReason ? 'both' : 'resolution'
      }
    } else if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') {
      // Calculate resolution elapsed if not already set
      if (!sla.resolution_at) {
        const resolutionElapsed = Math.floor((now.getTime() - ticket.created_at.getTime()) / (1000 * 60))
        await prisma.ticket_sla.update({
          where: { ticket_id: ticketId },
          data: {
            resolution_at: now,
            resolution_elapsed: resolutionElapsed
          }
        })
      }
    }

    // Update breach status if needed
    if (isBreached && !sla.is_breached) {
      await this.markBreached(ticketId, breachReason)
    }
  }

  /**
   * Mark SLA as breached
   */
  private async markBreached(ticketId: string, reason: string): Promise<void> {
    const sla = await prisma.ticket_sla.findUnique({
      where: { ticket_id: ticketId }
    })

    if (!sla || sla.is_breached) {
      return // Already breached
    }

    await prisma.ticket_sla.update({
      where: { ticket_id: ticketId },
      data: {
        is_breached: true,
        breached_at: new Date(),
        escalation_level: sla.escalation_level + 1
      }
    })

    // Create event
    await prisma.ticket_events.create({
      data: {
        ticket_id: ticketId,
        event_type: 'SLA_BREACHED',
        metadata: {
          reason,
          escalation_level: sla.escalation_level + 1
        }
      }
    })

    // Create feed item
    await prisma.ticket_feed_items.create({
      data: {
        ticket_id: ticketId,
        type: 'SLA_BREACHED',
        content: `SLA breached: ${reason}`,
        metadata: {
          reason,
          escalation_level: sla.escalation_level + 1
        }
      }
    })

    // Auto-escalate if needed
    if (sla.escalation_level >= 2) {
      await this.escalateTicket(ticketId)
    }
  }

  /**
   * Escalate ticket
   */
  private async escalateTicket(ticketId: string): Promise<void> {
    const ticket = await prisma.tickets.findUnique({
      where: { id: ticketId },
      select: { status: true }
    })

    if (!ticket || ticket.status === 'ESCALATED') {
      return
    }

    await prisma.tickets.update({
      where: { id: ticketId },
      data: { status: 'ESCALATED' }
    })

    await prisma.ticket_events.create({
      data: {
        ticket_id: ticketId,
        event_type: 'ESCALATED',
        metadata: {
          reason: 'SLA breach',
          previous_status: ticket.status
        }
      }
    })

    await prisma.ticket_feed_items.create({
      data: {
        ticket_id: ticketId,
        type: 'ESCALATED',
        content: 'Ticket escalated due to SLA breach',
        metadata: {
          reason: 'SLA breach',
          previous_status: ticket.status
        }
      }
    })
  }

  /**
   * Get SLA for a ticket
   */
  async getSLA(ticketId: string): Promise<TicketSLA | null> {
    const sla = await prisma.ticket_sla.findUnique({
      where: { ticket_id: ticketId }
    })

    return sla as TicketSLA | null
  }
}


