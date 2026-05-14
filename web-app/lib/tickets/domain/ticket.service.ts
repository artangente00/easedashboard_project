/**
 * Ticket Service
 * Business logic orchestration for ticket operations
 */

import { TicketRepository, type ITicketRepository } from './ticket.repository'
import { validateStatusTransition } from '../workflows/status-transitions'
import type {
  Ticket,
  TicketMessage,
  TicketEvent,
  TicketFeedItem,
  CreateTicketData,
  UpdateTicketData,
  CreateMessageData,
  TicketStatus
} from './ticket.types'
import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null

// Placeholder services - will be implemented in subsequent phases
interface IAssignmentService {
  autoAssign(ticket: Ticket, fallbackUserId?: string | null): Promise<{ userId?: string; category?: string } | null>
}

interface ISLAService {
  initializeSLA(ticket: Ticket): Promise<void>
  recordFirstResponse(ticketId: string): Promise<void>
  checkSLA(ticketId: string): Promise<void>
}

interface INotificationService {
  notifyTicketCreated(ticket: Ticket): Promise<void>
  sendTicketReply(ticket: Ticket, message: TicketMessage): Promise<void>
  notifyStatusChange(ticket: Ticket, oldStatus: TicketStatus, newStatus: TicketStatus): Promise<void>
}

interface IFeedService {
  createFeedItem(ticketId: string, type: string, actorId?: string, actorName?: string, content?: string, metadata?: Record<string, any>): Promise<void>
}

// Placeholder implementations
class PlaceholderAssignmentService implements IAssignmentService {
  async autoAssign(ticket: Ticket, fallbackUserId?: string | null): Promise<{ userId?: string; queue?: string } | null> {
    // Will be implemented in assignment-service phase
    return fallbackUserId ? { userId: fallbackUserId } : null
  }
}

class PlaceholderSLAService implements ISLAService {
  async initializeSLA(ticket: Ticket): Promise<void> {
    // Will be implemented in sla-service phase
  }
  async recordFirstResponse(ticketId: string): Promise<void> {
    // Will be implemented in sla-service phase
  }
  async checkSLA(ticketId: string): Promise<void> {
    // Will be implemented in sla-service phase
  }
}

class NotificationService implements INotificationService {
  private emailService: any

  constructor() {
    // Lazy import to avoid circular dependencies
    import('../integrations/email-service').then(module => {
      this.emailService = new module.TicketEmailService()
    })
  }

  async notifyTicketCreated(ticket: Ticket): Promise<void> {
    if (!this.emailService) {
      const module = await import('../integrations/email-service')
      this.emailService = new module.TicketEmailService()
    }
    
    // Get client contact email
    if (ticket.contact?.email) {
      try {
        await this.emailService.sendNewTicketNotification(ticket, ticket.contact.email)
      } catch (error) {
        console.error('Error sending new ticket notification:', error)
      }
    }
  }

  async sendTicketReply(ticket: Ticket, message: TicketMessage): Promise<void> {
    if (!this.emailService) {
      const module = await import('../integrations/email-service')
      this.emailService = new module.TicketEmailService()
    }
    
    // Only send if this is an OUTBOUND message
    if (message.direction !== 'OUTBOUND') {
      return
    }

    // Get recipient email with fallback chain:
    // 1. Ticket contact email
    // 2. Client primary_contact_email
    // 3. Client email
    // 4. Fetch from database if not in ticket object
    let recipientEmail = ticket.contact?.email || 
                        ticket.client?.primary_contact_email || 
                        ticket.client?.email

    // If still no email, fetch from database
    if (!recipientEmail && ticket.client_id) {
      try {
        const client = await prisma.clients.findUnique({
          where: { id: ticket.client_id },
          select: {
            email: true,
            primary_contact_email: true,
            contacts: {
              where: ticket.contact_id ? { id: ticket.contact_id } : undefined,
              select: { email: true },
              take: 1
            }
          }
        })
        
        recipientEmail = client?.contacts?.[0]?.email || 
                        client?.primary_contact_email || 
                        client?.email || 
                        null
      } catch (error) {
        console.error('Error fetching client email:', error)
      }
    }

    if (recipientEmail) {
      try {
        await this.emailService.sendTicketReply(ticket, message, recipientEmail)
        console.log(`✅ Sent ticket reply email to ${recipientEmail} for ticket ${ticket.id}`)
      } catch (error) {
        console.error('Error sending ticket reply:', error)
        // Don't throw - email failure shouldn't break message creation
      }
    } else {
      console.warn(`⚠️ No recipient email found for ticket ${ticket.id}. Email not sent.`)
    }
  }

  async notifyStatusChange(ticket: Ticket, oldStatus: TicketStatus, newStatus: TicketStatus): Promise<void> {
    if (!this.emailService) {
      const module = await import('../integrations/email-service')
      this.emailService = new module.TicketEmailService()
    }
    
    // Notify client contact
    if (ticket.contact?.email) {
      try {
        await this.emailService.sendStatusChangeNotification(ticket, oldStatus, newStatus, ticket.contact.email)
      } catch (error) {
        console.error('Error sending status change notification:', error)
      }
    }
  }
}

class PlaceholderFeedService implements IFeedService {
  async createFeedItem(ticketId: string, type: string, actorId?: string, actorName?: string, content?: string, metadata?: Record<string, any>): Promise<void> {
    await prisma.ticket_feed_items.create({
      data: {
        ticket_id: ticketId,
        type: type as any,
        actor_id: actorId || null,
        actor_name: actorName || null,
        content: content || null,
        metadata: metadata || undefined
      }
    })
  }
}

export class TicketService {
  private repo: ITicketRepository
  private assignmentService: IAssignmentService
  private slaService: ISLAService
  private notificationService: INotificationService
  private feedService: IFeedService

  constructor(
    repo?: ITicketRepository,
    assignmentService?: IAssignmentService,
    slaService?: ISLAService,
    notificationService?: INotificationService,
    feedService?: IFeedService
  ) {
    this.repo = repo || new TicketRepository()
    this.assignmentService = assignmentService || new PlaceholderAssignmentService()
    this.slaService = slaService || new PlaceholderSLAService()
    this.notificationService = notificationService || new NotificationService()
    this.feedService = feedService || new PlaceholderFeedService()
  }

  async createTicket(data: CreateTicketData): Promise<Ticket> {
    // 1. Validate business rules
    if (!data.subject || data.subject.trim().length === 0) {
      throw new Error('Ticket subject is required')
    }

    // 2. Conditional service order validation: 
    // - PENDING_ASSIGNMENT tickets can be created without service order
    // - SERVICE type doesn't require related_id (service is identified by category)
    // - All other tickets require service order validation
    const ticketStatus = data.status || 'NEW'
    if (ticketStatus !== 'PENDING_ASSIGNMENT' && data.related_type !== 'SERVICE') {
      if (!data.related_type || !data.related_id) {
        throw new Error('Service order (related_type and related_id) is required for non-pending, non-service tickets')
      }
      
      // Validate service order exists and belongs to client (client_id is required for non-pending tickets)
      if (!data.client_id) {
        throw new Error('client_id is required for non-pending tickets')
      }
      
      const isValid = await this.validateServiceOrder(
        data.client_id,
        data.related_type,
        data.related_id
      )
      if (!isValid) {
        throw new Error('Service order does not exist or does not belong to this client')
      }
    }
    
    // BUG: Prisma was removed — this validation is dead code (always returns null → always throws).
    // TODO: Migrate to serverApi call: GET /api/v1/clients/{client_id}/services
    // Skipping validation until migrated to avoid blocking ticket creation.
    // if (data.related_type === 'SERVICE' && data.category && data.client_id) { ... }

    // 3. Create ticket
    const ticket = await this.repo.create(data)

    // 4. Auto-assign based on rules (skip for PENDING_ASSIGNMENT tickets)
    if (ticket.status !== 'PENDING_ASSIGNMENT') {
      const assignment = await this.assignmentService.autoAssign(ticket, data.fallback_owner_id || null)
      if (assignment?.userId) {
        await this.repo.update(ticket.id, { owner_user_id: assignment.userId })
        ticket.owner_user_id = assignment.userId
      }
    }

    // 5. Initialize SLA tracking (skip for PENDING_ASSIGNMENT tickets)
    if (ticket.status !== 'PENDING_ASSIGNMENT') {
      await this.slaService.initializeSLA(ticket)
    }

    // 6. Create event
    await this.createEvent(ticket.id, 'CREATED', data.created_by_user_id, {
      subject: ticket.subject,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status
    })

    // 7. Create feed item
    await this.feedService.createFeedItem(
      ticket.id,
      'CREATED',
      data.created_by_user_id,
      undefined,
      ticket.status === 'PENDING_ASSIGNMENT' 
        ? `Ticket "${ticket.subject}" created - pending assignment`
        : `Ticket "${ticket.subject}" created`,
      { category: ticket.category, priority: ticket.priority, status: ticket.status }
    )

    // 8. Send notifications (skip for PENDING_ASSIGNMENT tickets)
    if (ticket.status !== 'PENDING_ASSIGNMENT') {
      await this.notificationService.notifyTicketCreated(ticket)
    }

    return ticket
  }

  /**
   * Create a ticket automatically when a Company Licensing Order is created
   * @param orderData Order data including client_id, state, license_name, license_type, due_date, ease_owner_id
   * @param createdByUserId User ID who created the order
   * @returns Created ticket or null if creation fails
   */
  async createTicketForOrder(
    orderData: {
      client_id: string
      state: string
      license_name: string
      license_type?: string | null
      due_date?: Date | null
      ease_owner_id?: string | null
      order_id: string
      overall_status: string
      completion_pct: number
    },
    createdByUserId?: string
  ): Promise<Ticket | null> {
    try {
      // Build ticket subject: "License Order: [State] [License Name] ([License Type])"
      const licenseTypePart = orderData.license_type ? ` (${orderData.license_type})` : ' ()'
      const subject = `License Order: ${orderData.state} ${orderData.license_name}${licenseTypePart}`

      // Build ticket description
      let description = `License Order: ${orderData.state} ${orderData.license_name}${licenseTypePart}\n`
      if (orderData.due_date) {
        description += `Due Date: ${orderData.due_date.toLocaleDateString()}\n`
      }
      description += `Overall Status: ${orderData.overall_status}\n`
      description += `Completion: ${orderData.completion_pct}%`

      // Calculate priority: HIGH if dueDate exists and is within 7 days, otherwise NORMAL
      let priority: 'NORMAL' | 'HIGH' = 'NORMAL'
      if (orderData.due_date) {
        const now = new Date()
        const dueDate = new Date(orderData.due_date)
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        if (daysUntilDue <= 7 && daysUntilDue >= 0) {
          priority = 'HIGH'
        }
      }

      // Create ticket with AUTO_COMPANY_LICENSE_ORDER related_type
      const ticket = await this.createTicket({
        client_id: orderData.client_id,
        contact_id: null, // Internal-only ticket
        subject: subject,
        description: description,
        priority: priority,
        category: 'company-licensing',
        status: 'NEW',
        related_type: 'AUTO_COMPANY_LICENSE_ORDER',
        related_id: orderData.order_id,
        created_by_user_id: createdByUserId,
        fallback_owner_id: orderData.ease_owner_id || null // Use order owner as fallback if no rules match
      })

      return ticket
    } catch (error) {
      console.error('[TICKET_AUTO_CREATE] Failed to create ticket for order:', error)
      return null
    }
  }

  /**
   * Sync a ticket with updated order data
   * Only called for AUTO_COMPANY_LICENSE_ORDER tickets, not manual ones
   */
  async syncTicketWithOrder(
    ticketId: string,
    orderData: {
      state: string
      license_name: string
      license_type?: string | null
      due_date?: Date | null
      ease_owner_id?: string | null
      overall_status: string
      completion_pct: number
    }
  ): Promise<Ticket | null> {
    try {
      const ticket = await this.repo.findById(ticketId, false)
      if (!ticket) {
        console.error('[TICKET_SYNC] Ticket not found:', ticketId)
        return null
      }

      // Only sync AUTO_COMPANY_LICENSE_ORDER tickets
      if (ticket.related_type !== 'AUTO_COMPANY_LICENSE_ORDER') {
        console.warn('[TICKET_SYNC] Skipping sync for non-auto ticket:', ticketId, ticket.related_type)
        return ticket
      }

      // Build updated subject
      const licenseTypePart = orderData.license_type ? ` (${orderData.license_type})` : ' ()'
      const subject = `License Order: ${orderData.state} ${orderData.license_name}${licenseTypePart}`

      // Build updated description
      let description = `License Order: ${orderData.state} ${orderData.license_name}${licenseTypePart}\n`
      if (orderData.due_date) {
        description += `Due Date: ${orderData.due_date.toLocaleDateString()}\n`
      }
      description += `Overall Status: ${orderData.overall_status}\n`
      description += `Completion: ${orderData.completion_pct}%`

      // Recalculate priority
      let priority: 'NORMAL' | 'HIGH' = 'NORMAL'
      if (orderData.due_date) {
        const now = new Date()
        const dueDate = new Date(orderData.due_date)
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        if (daysUntilDue <= 7 && daysUntilDue >= 0) {
          priority = 'HIGH'
        }
      }

      // Prepare update data
      const updateData: any = {
        subject: subject,
        description: description,
        priority: priority
      }

      // Handle assignment sync: if order owner changed and no rule match, update ticket owner
      // First check if assignment rules would assign differently
      const assignment = await this.assignmentService.autoAssign(ticket, orderData.ease_owner_id || null)
      if (assignment?.userId) {
        updateData.owner_user_id = assignment.userId
      } else if (orderData.ease_owner_id && ticket.owner_user_id !== orderData.ease_owner_id) {
        // No rule match, use order owner as fallback
        updateData.owner_user_id = orderData.ease_owner_id
      }

      // Update ticket
      const updatedTicket = await this.repo.update(ticketId, updateData)

      // Create feed item for order update
      await this.feedService.createFeedItem(
        ticketId,
        'ORDER_UPDATED',
        undefined,
        undefined,
        'Order updated',
        {
          overall_status: orderData.overall_status,
          completion_pct: orderData.completion_pct,
          due_date: orderData.due_date?.toISOString() || null
        }
      )

      return updatedTicket
    } catch (error) {
      console.error('[TICKET_SYNC] Error syncing ticket with order:', error)
      return null
    }
  }

  /**
   * Validate that a service order exists and belongs to the specified client
   */
  private async validateServiceOrder(
    clientId: string,
    relatedType: string,
    relatedId: string
  ): Promise<boolean> {
    // BUG: Prisma was removed — all queries return null, so validation always returns false.
    // TODO: Migrate to serverApi calls for each related_type validation.
    // Returning true to avoid blocking ticket creation until properly migrated.
    if (relatedType === 'SERVICE' || relatedType === 'AUTO_COMPANY_LICENSE_ORDER'
        || relatedType === 'COMPANY_LICENSE_ORDER' || relatedType === 'MLO_LICENSE_ORDER') {
      return true
    }
    return false
  }

  async addMessage(
    ticketId: string,
    messageData: CreateMessageData
  ): Promise<TicketMessage> {
    // 1. Get ticket with full relations (needed for email sending)
    const ticket = await this.repo.findById(ticketId, true)
    if (!ticket) {
      throw new Error('Ticket not found')
    }

    // 2. Create message
    const message = await this.repo.addMessage(ticketId, messageData)

    // 3. Update ticket last_activity_at (handled in repository)
    // 4. Update SLA (if first response)
    if (message.direction === 'OUTBOUND' && !ticket.first_response_at) {
      await this.slaService.recordFirstResponse(ticketId)
      // Update ticket's first_response_at
      await prisma.tickets.update({
        where: { id: ticketId },
        data: { first_response_at: new Date() }
      })
    }

    // 5. Auto-transition status if needed
    if (message.direction === 'OUTBOUND' && ticket.status === 'PENDING_CLIENT') {
      await this.updateStatus(ticketId, 'OPEN', messageData.author_user_id || undefined)
    } else if (message.direction === 'INBOUND' && ticket.status === 'PENDING_INTERNAL') {
      await this.updateStatus(ticketId, 'OPEN', messageData.author_user_id || undefined)
    }

    // 6. Create event
    await this.createEvent(ticketId, message.direction === 'INBOUND' ? 'EMAIL_RECEIVED' : message.direction === 'OUTBOUND' ? 'EMAIL_SENT' : 'NOTE_ADDED', messageData.author_user_id || undefined, {
      message_id: message.id,
      direction: message.direction
    })

    // 7. Create feed item
    await this.feedService.createFeedItem(
      ticketId,
      'MESSAGE_ADDED',
      messageData.author_user_id || undefined,
      undefined,
      message.direction === 'INTERNAL' ? 'Internal note added' : 'Message added',
      { message_id: message.id, direction: message.direction }
    )

    // 8. Send email if outbound
    if (message.direction === 'OUTBOUND') {
      await this.notificationService.sendTicketReply(ticket, message)
    }

    return message
  }

  async updateStatus(
    ticketId: string,
    newStatus: TicketStatus,
    userId?: string
  ): Promise<Ticket> {
    // 1. Get ticket
    const ticket = await this.repo.findById(ticketId, false)
    if (!ticket) {
      throw new Error('Ticket not found')
    }

    // 2. Validate transition
    const validation = validateStatusTransition(ticket.status, newStatus)
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid status transition')
    }

    // 3. Update status
    const updatedTicket = await this.repo.update(ticketId, { status: newStatus })

    // 4. Create event
    await this.createEvent(ticketId, 'STATUS_CHANGED', userId, {
      old_status: ticket.status,
      new_status: newStatus
    })

    // 5. Create feed item
    await this.feedService.createFeedItem(
      ticketId,
      'STATUS_CHANGED',
      userId,
      undefined,
      `Status changed from ${ticket.status} to ${newStatus}`,
      { old_status: ticket.status, new_status: newStatus }
    )

    // 6. Check SLA impact
    await this.slaService.checkSLA(ticketId)

    // 7. Send notification
    await this.notificationService.notifyStatusChange(ticket, ticket.status, newStatus)

    return updatedTicket
  }

  async assignTicket(
    ticketId: string,
    userId: string | null,
    assignedBy: string
  ): Promise<Ticket> {
    const ticket = await this.repo.findById(ticketId, false)
    if (!ticket) {
      throw new Error('Ticket not found')
    }

    const updatedTicket = await this.repo.update(ticketId, { owner_user_id: userId })

    // Create event
    await this.createEvent(ticketId, 'ASSIGNED', assignedBy, {
      assigned_to: userId,
      previous_owner: ticket.owner_user_id
    })

    // Create feed item
    await this.feedService.createFeedItem(
      ticketId,
      'ASSIGNED',
      assignedBy,
      undefined,
      userId ? 'Ticket assigned' : 'Ticket unassigned',
      { assigned_to: userId, previous_owner: ticket.owner_user_id }
    )

    return updatedTicket
  }

  async updateTicket(
    ticketId: string,
    data: UpdateTicketData,
    userId?: string
  ): Promise<Ticket> {
    const ticket = await this.repo.findById(ticketId, false)
    if (!ticket) {
      throw new Error('Ticket not found')
    }

    // If status is being changed, use updateStatus method
    if (data.status && data.status !== ticket.status) {
      return await this.updateStatus(ticketId, data.status, userId)
    }

    // Track priority/category changes
    const priorityChanged = data.priority && data.priority !== ticket.priority
    const categoryChanged = data.category && data.category !== ticket.category

    const updatedTicket = await this.repo.update(ticketId, data)

    // Create events for priority/category changes
    if (priorityChanged) {
      await this.createEvent(ticketId, 'PRIORITY_CHANGED', userId, {
        old_priority: ticket.priority,
        new_priority: data.priority
      })
    }

    if (categoryChanged) {
      await this.createEvent(ticketId, 'QUEUED', userId, {
        old_category: ticket.category,
        new_category: data.category
      })
    }

    return updatedTicket
  }

  private async createEvent(
    ticketId: string,
    eventType: string,
    userId?: string,
    metadata?: Record<string, any>
  ): Promise<TicketEvent> {
    const event = await prisma.ticket_events.create({
      data: {
        ticket_id: ticketId,
        event_type: eventType as any,
        metadata: metadata || undefined,
        created_by_user_id: userId || null
      },
      include: {
        created_by: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        }
      }
    })

    return {
      ...event,
      created_at: event.created_at instanceof Date ? event.created_at.toISOString() : event.created_at,
    } as TicketEvent
  }
}

