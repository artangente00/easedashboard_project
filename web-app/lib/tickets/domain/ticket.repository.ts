/**
 * Ticket Repository
 * Data access layer for ticket operations
 */

import type {
  Ticket,
  TicketMessage,
  TicketAttachment,
  TicketEvent,
  TicketFeedItem,
  TicketSLA,
  TicketTeamMember,
  CreateTicketData,
  UpdateTicketData,
  CreateMessageData,
  TicketFilters,
  TicketRelatedRecord
} from './ticket.types'
import type { ActivityFeedItem, ActivityFeedFilters } from './activity-feed.types'
import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null

export interface ITicketRepository {
  findById(id: string, includeRelations?: boolean): Promise<Ticket | null>
  findByClient(clientId: string, filters?: TicketFilters, excludeInternalTypes?: string[]): Promise<Ticket[]>
  create(data: CreateTicketData): Promise<Ticket>
  update(id: string, data: UpdateTicketData): Promise<Ticket>
  delete(id: string): Promise<void>
  addMessage(ticketId: string, message: CreateMessageData): Promise<TicketMessage>
  getMessages(ticketId: string, isClientUser?: boolean): Promise<TicketMessage[]>
  getAttachments(ticketId: string, messageId?: string): Promise<TicketAttachment[]>
  getEvents(ticketId: string): Promise<TicketEvent[]>
  getFeedItems(ticketId: string): Promise<TicketFeedItem[]>
  getRelatedTickets(relatedType: string, relatedId: string): Promise<Ticket[]>
  updateLastActivity(ticketId: string): Promise<void>
  getSLA(ticketId: string): Promise<TicketSLA | null>
  
  // Activity feed
  getActivityFeed(ticketId: string, filters?: ActivityFeedFilters): Promise<ActivityFeedItem[]>
  
  // Related records
  getRelatedRecords(ticketId: string): Promise<TicketRelatedRecord[]>
  addRelatedRecord(ticketId: string, data: { related_type: string; related_id: string; related_name?: string; relationship_type?: string }): Promise<TicketRelatedRecord>
  removeRelatedRecord(recordId: string): Promise<void>
}

// Helper functions to convert Prisma Date fields to ISO strings
function convertPrismaTicketToTicket(prismaTicket: any): Ticket {
  return {
    ...prismaTicket,
    created_at: prismaTicket.created_at instanceof Date ? prismaTicket.created_at.toISOString() : prismaTicket.created_at,
    updated_at: prismaTicket.updated_at instanceof Date ? prismaTicket.updated_at.toISOString() : prismaTicket.updated_at,
    first_response_at: prismaTicket.first_response_at instanceof Date ? prismaTicket.first_response_at.toISOString() : prismaTicket.first_response_at,
    last_activity_at: prismaTicket.last_activity_at instanceof Date ? prismaTicket.last_activity_at.toISOString() : prismaTicket.last_activity_at,
  } as Ticket
}

function convertPrismaMessageToMessage(prismaMessage: any): TicketMessage {
  return {
    ...prismaMessage,
    created_at: prismaMessage.created_at instanceof Date ? prismaMessage.created_at.toISOString() : prismaMessage.created_at,
  } as TicketMessage
}

function convertPrismaEventToEvent(prismaEvent: any): TicketEvent {
  return {
    ...prismaEvent,
    created_at: prismaEvent.created_at instanceof Date ? prismaEvent.created_at.toISOString() : prismaEvent.created_at,
  } as TicketEvent
}

function convertPrismaFeedItemToFeedItem(prismaFeedItem: any): TicketFeedItem {
  return {
    ...prismaFeedItem,
    created_at: prismaFeedItem.created_at instanceof Date ? prismaFeedItem.created_at.toISOString() : prismaFeedItem.created_at,
  } as TicketFeedItem
}

export class TicketRepository implements ITicketRepository {
  async findById(id: string, includeRelations: boolean = true): Promise<Ticket | null> {
    if (!prisma) {
      throw new Error('Prisma client not available')
    }

    try {
      console.log(`[TicketRepository] Finding ticket ${id} with relations: ${includeRelations}`)
      
      // First, load the base ticket quickly
      const ticket = await prisma.tickets.findUnique({
        where: { id },
        include: {
          client: {
            select: {
              id: true,
              name: true,
              email: true,
              primary_contact_email: true
            }
          },
          contact: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          owner: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              email: true
            }
          }
        }
      })

      if (!ticket) {
        console.log(`[TicketRepository] Ticket ${id} not found`)
        return null
      }

      // If relations not needed, return early
      if (!includeRelations) {
        return convertPrismaTicketToTicket(ticket)
      }

      // Now load all relations in parallel with error handling
      // Use Promise.allSettled to handle individual query failures gracefully
      // Add a helper function to add timeouts to each query
      const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, name: string): Promise<T> => {
        return Promise.race([
          promise,
          new Promise<T>((_, reject) => 
            setTimeout(() => reject(new Error(`${name} timed out after ${timeoutMs}ms`)), timeoutMs)
          )
        ])
      }

      const results = await Promise.allSettled([
        
        // Load messages separately with all relations
        withTimeout(
          prisma.ticket_messages.findMany({
            where: { ticket_id: id },
            orderBy: { created_at: 'asc' },
            include: {
              author_user: {
                select: {
                  id: true,
                  first_name: true,
                  last_name: true,
                  email: true
                }
              },
              author_contact: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              },
              attachments: true
            }
          }),
          5000, // 5 second timeout
          'messages query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load messages for ticket ${id}:`, err.message)
          return []
        }),
        
        // Load attachments separately
        withTimeout(
          prisma.ticket_attachments.findMany({
            where: { ticket_id: id }
          }),
          5000, // 5 second timeout
          'attachments query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load attachments for ticket ${id}:`, err.message)
          return []
        }),
        
        // Load feed items separately (with error handling)
        withTimeout(
          prisma.ticket_feed_items.findMany({
            where: { ticket_id: id },
            orderBy: { created_at: 'desc' },
            take: 50
          }),
          5000, // 5 second timeout
          'feed_items query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load feed_items for ticket ${id}:`, err.message)
          return []
        }),
        
        // Load team members separately (with error handling)
        withTimeout(
          prisma.ticket_team_members.findMany({
            where: { ticket_id: id },
            include: {
              user: {
                select: {
                  id: true,
                  first_name: true,
                  last_name: true,
                  email: true
                }
              }
            }
          }),
          5000, // 5 second timeout
          'team_members query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load team_members for ticket ${id}:`, err.message)
          return []
        }),
        
        // Load document anchors separately (with error handling)
        withTimeout(
          prisma.ticket_document_anchors.findMany({
            where: { ticket_id: id }
          }),
          5000, // 5 second timeout
          'document_anchors query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load document_anchors for ticket ${id}:`, err.message)
          return []
        }),
        
        // Load knowledge links separately (with error handling)
        withTimeout(
          prisma.ticket_knowledge_links.findMany({
            where: { ticket_id: id }
          }),
          5000, // 5 second timeout
          'knowledge_links query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load knowledge_links for ticket ${id}:`, err.message)
          return []
        }),
        
        // Load SLA separately
        withTimeout(
          prisma.ticket_sla.findUnique({
            where: { ticket_id: id }
          }),
          5000, // 5 second timeout
          'sla query'
        ).catch((err: any) => {
          console.warn(`[TicketRepository] Failed to load SLA for ticket ${id}:`, err.message)
          return null
        })
      ])

      // Extract results from Promise.allSettled, handling failures gracefully
      const messages = results[0].status === 'fulfilled' ? results[0].value : []
      const attachments = results[1].status === 'fulfilled' ? results[1].value : []
      const feedItems = results[2].status === 'fulfilled' ? results[2].value : []
      const teamMembers = results[3].status === 'fulfilled' ? results[3].value : []
      const documentAnchors = results[4].status === 'fulfilled' ? results[4].value : []
      const knowledgeLinks = results[5].status === 'fulfilled' ? results[5].value : []
      const sla = results[6].status === 'fulfilled' ? results[6].value : null

      // Log any failures
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          const queryNames = ['messages', 'attachments', 'feedItems', 'teamMembers', 'documentAnchors', 'knowledgeLinks', 'sla']
          console.warn(`[TicketRepository] Query ${queryNames[index]} failed for ticket ${id}:`, result.reason)
        }
      })

      // Combine all the data
      const result = convertPrismaTicketToTicket({
        ...ticket,
        messages,
        attachments,
        feed_items: feedItems,
        team_members: teamMembers,
        document_anchors: documentAnchors,
        knowledge_links: knowledgeLinks,
        sla
      })

      console.log(`[TicketRepository] Ticket ${id} loaded successfully`)
      return result
    } catch (error: any) {
      console.error(`[TicketRepository] Error finding ticket ${id}:`, error)
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        meta: error.meta
      })
      throw error
    }
  }

  async findByClient(clientId: string, filters?: TicketFilters, excludeInternalTypes?: string[]): Promise<Ticket[]> {
    const where: any = {
      client_id: clientId
    }

    if (filters) {
      if (filters.status && filters.status.length > 0) {
        where.status = { in: filters.status }
      }
      if (filters.category && filters.category.length > 0) {
        where.category = { in: filters.category }
      }
      if (filters.priority && filters.priority.length > 0) {
        where.priority = { in: filters.priority }
      }
      if (filters.assigned_to && filters.assigned_to.length > 0) {
        where.owner_user_id = { in: filters.assigned_to }
      }
      if (filters.created_date_from || filters.created_date_to) {
        where.created_at = {}
        if (filters.created_date_from) {
          where.created_at.gte = new Date(filters.created_date_from)
        }
        if (filters.created_date_to) {
          where.created_at.lte = new Date(filters.created_date_to)
        }
      }
      if (filters.last_activity_from || filters.last_activity_to) {
        where.last_activity_at = {}
        if (filters.last_activity_from) {
          where.last_activity_at.gte = new Date(filters.last_activity_from)
        }
        if (filters.last_activity_to) {
          where.last_activity_at.lte = new Date(filters.last_activity_to)
        }
      }
      if (filters.related_type && filters.related_id) {
        where.related_type = filters.related_type
        where.related_id = filters.related_id
      }
      if (filters.search_query) {
        where.OR = [
          { subject: { contains: filters.search_query, mode: 'insensitive' } },
          { description: { contains: filters.search_query, mode: 'insensitive' } }
        ]
      }
    }

    // Exclude internal ticket types if specified (after filters to properly combine with OR)
    if (excludeInternalTypes && excludeInternalTypes.length > 0) {
      const excludeCondition = {
        OR: [
          { related_type: null },
          { related_type: { notIn: excludeInternalTypes } }
        ]
      }
      
      if (where.OR) {
        // If OR already exists (from search_query), combine with AND
        where.AND = [
          { OR: where.OR },
          excludeCondition
        ]
        delete where.OR
      } else {
        where.AND = [excludeCondition]
      }
    }

    const tickets = await prisma.tickets.findMany({
      where,
      include: {
        messages: {
          orderBy: { created_at: 'desc' },
          take: 1, // Just get the last message for preview
          include: {
            author_user: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
                email: true
              }
            }
          }
        },
        owner: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        sla: true
      },
      orderBy: { last_activity_at: 'desc' }
    })

    return tickets.map(convertPrismaTicketToTicket)
  }

  async findAllTickets(filters?: TicketFilters, excludeInternalTypes?: string[]): Promise<Ticket[]> {
    const where: any = {}
    const hasExcludeFilter = excludeInternalTypes && excludeInternalTypes.length > 0

    // Build base filters first
    if (filters) {
      if (filters.status && filters.status.length > 0) {
        where.status = { in: filters.status }
      }
      if (filters.category && filters.category.length > 0) {
        where.category = { in: filters.category }
      }
      if (filters.priority && filters.priority.length > 0) {
        where.priority = { in: filters.priority }
      }
      if (filters.assigned_to && filters.assigned_to.length > 0) {
        // Handle unassigned filter (null values)
        const hasNull = filters.assigned_to.some(id => id === null)
        const validIds = filters.assigned_to.filter(id => id !== null)
        
        if (hasNull && validIds.length > 0) {
          where.OR = [
            { owner_user_id: { in: validIds } },
            { owner_user_id: null }
          ]
        } else if (hasNull) {
          where.owner_user_id = null
        } else {
          where.owner_user_id = { in: validIds }
        }
      }
      if (filters.client_id) {
        where.client_id = filters.client_id
      }
      if (filters.created_date_from || filters.created_date_to) {
        where.created_at = {}
        if (filters.created_date_from) {
          where.created_at.gte = new Date(filters.created_date_from)
        }
        if (filters.created_date_to) {
          where.created_at.lte = new Date(filters.created_date_to)
        }
      }
      if (filters.last_activity_from || filters.last_activity_to) {
        where.last_activity_at = {}
        if (filters.last_activity_from) {
          where.last_activity_at.gte = new Date(filters.last_activity_from)
        }
        if (filters.last_activity_to) {
          where.last_activity_at.lte = new Date(filters.last_activity_to)
        }
      }
      if (filters.related_type) {
        // Handle special filter values
        if (filters.related_type === 'general_compliance' || filters.related_type === 'compliance') {
          where.related_type = { in: ['general_compliance', 'compliance'] }
        } else if (filters.related_type === 'general') {
          // Get all service order IDs from servicesData (we'll import it)
          // For now, use a more generic approach: IS NULL OR NOT IN common types
          const generalOrConditions = [
            { related_type: null },
            {
              related_type: {
                notIn: [
                  'project',
                  'task',
                  'billing',
                  'general_compliance',
                  'compliance',
                  'company-licensing',
                  'mlo-licensing',
                  'bsa-risk',
                  'bond-audit',
                  'branch-team-mapping',
                  'it-security-risk',
                  'training-audit',
                  'compliance-huddle',
                  'policies-procedures',
                  'mlo-training',
                  'lms-training',
                  'mlo-compensation-audit',
                  'mortgage-call-report',
                  'state-filings',
                  'loan-audits',
                  'examinations',
                  'compliance-committee',
                  'i9-audit',
                  'marketing-reviews',
                  'pipeline-management',
                  'bsa-aml-ofac-audit',
                  'glba-it-security',
                  'compliance-blueprint',
                  'registered-agent',
                  'additional-services',
                  'suspicious-activity-tracker',
                  'consumer-complaint-tracker',
                  'consumer-complaint-program-review',
                  'vendor-management-tool',
                  'audit-hound'
                ]
              }
            }
          ]
          
          // If search_query exists, combine with AND
          if (filters.search_query) {
            where.AND = [
              { OR: generalOrConditions },
              {
                OR: [
                  { subject: { contains: filters.search_query, mode: 'insensitive' } },
                  { description: { contains: filters.search_query, mode: 'insensitive' } }
                ]
              }
            ]
          } else {
            where.OR = generalOrConditions
          }
        } else {
          // Exact match for specific service order ID, project, task, billing, etc.
          where.related_type = filters.related_type
        }
      }
      if (filters.related_id) {
        where.related_id = filters.related_id
      }
      if (filters.search_query && filters.related_type !== 'general') {
        // Only add search if we haven't already handled it in the general case
        where.OR = [
          { subject: { contains: filters.search_query, mode: 'insensitive' } },
          { description: { contains: filters.search_query, mode: 'insensitive' } }
        ]
      }
      if (filters.sla_breached !== undefined) {
        where.sla = {
          is_breached: filters.sla_breached
        }
      }
    }

    // Apply excludeInternalTypes filter - combine with existing conditions using AND
    if (hasExcludeFilter) {
      const excludeCondition = {
        OR: [
          { related_type: null },
          { related_type: { notIn: excludeInternalTypes! } }
        ]
      }

      // If we already have conditions, wrap them in AND
      if (Object.keys(where).length > 0) {
        // If where already has AND, add to it
        if (where.AND) {
          where.AND.push(excludeCondition)
        } else {
          // Wrap existing conditions in AND
          const existingConditions: any = {}
          Object.keys(where).forEach(key => {
            if (key !== 'AND') {
              existingConditions[key] = where[key]
            }
          })
          // Clear the original where and rebuild with AND
          Object.keys(where).forEach(key => {
            if (key !== 'AND') {
              delete where[key]
            }
          })
          where.AND = [existingConditions, excludeCondition]
        }
      } else {
        // No other conditions, just add the exclude filter
        where.OR = excludeCondition.OR
      }
    }

    const tickets = await prisma.tickets.findMany({
      where,
      include: {
        messages: {
          orderBy: { created_at: 'desc' },
          take: 1, // Just get the last message for preview
          include: {
            author_user: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
                email: true
              }
            }
          }
        },
        owner: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            primary_contact_email: true
          }
        },
        contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        sla: true
      },
      orderBy: { last_activity_at: 'desc' }
    })

    return tickets.map(convertPrismaTicketToTicket)
  }

  async create(data: CreateTicketData): Promise<Ticket> {
    // For PENDING_ASSIGNMENT tickets without client_id, find or create "Unassigned" system client
    let clientId = data.client_id
    if (!clientId && data.status === 'PENDING_ASSIGNMENT') {
      // Find or create an "Unassigned" system client for PENDING_ASSIGNMENT tickets
      let unassignedClient = await prisma.clients.findFirst({
        where: { name: 'Unassigned (System)' },
        select: { id: true }
      })
      
      if (!unassignedClient) {
        // Create the system client if it doesn't exist
        unassignedClient = await prisma.clients.create({
          data: {
            name: 'Unassigned (System)',
            is_active: false,
            status: 'Inactive',
            audit_status: 'N/A'
          },
          select: { id: true }
        })
      }
      
      clientId = unassignedClient.id
    }
    
    if (!clientId) {
      throw new Error('client_id is required for ticket creation')
    }
    
    const ticket = await prisma.tickets.create({
      data: {
        client_id: clientId,
        contact_id: data.contact_id || null,
        subject: data.subject,
        description: data.description || null,
        status: (data.status || 'NEW') as any,
        priority: data.priority || 'NORMAL',
        category: data.category || 'HELPDESK',
        related_type: data.related_type || null,
        related_id: data.related_id || null,
        last_activity_at: new Date()
      },
      include: {
        client: {
          select: {
            id: true,
            name: true
          }
        },
        contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return convertPrismaTicketToTicket(ticket)
  }

  async update(id: string, data: UpdateTicketData): Promise<Ticket> {
    const updateData: any = {}
    
    if (data.subject !== undefined) updateData.subject = data.subject
    if (data.description !== undefined) updateData.description = data.description
    if (data.status !== undefined) updateData.status = data.status
    if (data.priority !== undefined) updateData.priority = data.priority
    if (data.category !== undefined) updateData.category = data.category
    if (data.owner_user_id !== undefined) updateData.owner_user_id = data.owner_user_id
    if (data.related_type !== undefined) updateData.related_type = data.related_type
    if (data.related_id !== undefined) updateData.related_id = data.related_id
    // Allow client_id updates (for assignment workflow)
    if ((data as any).client_id !== undefined) {
      updateData.client_id = (data as any).client_id
    }

    // Always update last_activity_at on any update
    updateData.last_activity_at = new Date()
    updateData.updated_at = new Date()

    const ticket = await prisma.tickets.update({
      where: { id },
      data: updateData,
      include: {
        owner: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        }
      }
    })

    return convertPrismaTicketToTicket(ticket)
  }

  async delete(id: string): Promise<void> {
    await prisma.tickets.delete({
      where: { id }
    })
  }

  async addMessage(ticketId: string, message: CreateMessageData): Promise<TicketMessage> {
    const ticketMessage = await prisma.ticket_messages.create({
      data: {
        ticket_id: ticketId,
        direction: message.direction,
        source: message.source,
        body_text: message.body_text,
        body_html: message.body_html || null,
        is_client_visible: message.is_client_visible ?? true,
        author_user_id: message.author_user_id || null,
        author_contact_id: message.author_contact_id || null,
        email_message_id: message.email_message_id || null,
        email_in_reply_to: message.email_in_reply_to || null,
        email_references: message.email_references || null,
        email_parsed_to: message.email_parsed_to || [],
        email_parsed_cc: message.email_parsed_cc || [],
        email_parsed_bcc: message.email_parsed_bcc || []
      },
      include: {
        author_user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        author_contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        attachments: true
      }
    })

    // Update ticket's last_activity_at
    await this.updateLastActivity(ticketId)

    return convertPrismaMessageToMessage(ticketMessage)
  }

  async findMessageById(messageId: string): Promise<TicketMessage | null> {
    const message = await prisma.ticket_messages.findUnique({
      where: { id: messageId },
      include: {
        author_user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        author_contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        attachments: true
      }
    })

    return message ? convertPrismaMessageToMessage(message) : null
  }

  async getMessages(ticketId: string, isClientUser: boolean = false): Promise<TicketMessage[]> {
    const where: any = { ticket_id: ticketId }
    
    // Client users can only see client-visible messages
    if (isClientUser) {
      where.is_client_visible = true
    }

    const messages = await prisma.ticket_messages.findMany({
      where,
      select: {
        id: true,
        ticket_id: true,
        direction: true,
        source: true,
        author_user_id: true,
        author_contact_id: true,
        body_text: true,
        body_html: true,
        is_client_visible: true,
        email_message_id: true,
        email_in_reply_to: true,
        email_references: true,
        email_parsed_from: true,
        email_parsed_to: true,
        email_parsed_cc: true,
        email_parsed_bcc: true,
        created_at: true,
        author_user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        author_contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        attachments: true
      },
      orderBy: { created_at: 'asc' }
    })

    // Serialize dates to ISO strings for API response
    return messages.map((msg: any) => ({
      ...msg,
      created_at: msg.created_at.toISOString(),
      attachments: msg.attachments?.map((att: any) => ({
        ...att,
        created_at: att.created_at.toISOString()
      })) || []
    })) as TicketMessage[]
  }

  /**
   * Get the most recent client email (INBOUND message)
   */
  async getMostRecentClientEmail(ticketId: string): Promise<TicketMessage | null> {
    const message = await prisma.ticket_messages.findFirst({
      where: {
        ticket_id: ticketId,
        direction: 'INBOUND',
        is_client_visible: true
      },
      include: {
        author_contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        author_user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        attachments: true
      },
      orderBy: { created_at: 'desc' }
    })

    return message ? convertPrismaMessageToMessage(message) : null
  }

  async getAttachments(ticketId: string, messageId?: string): Promise<TicketAttachment[]> {
    const where: any = { ticket_id: ticketId }
    if (messageId) {
      where.message_id = messageId
    }

    const attachments = await prisma.ticket_attachments.findMany({
      where,
      orderBy: { created_at: 'desc' }
    })

    // Serialize dates to ISO strings for API response
    return attachments.map((att: any) => ({
      ...att,
      created_at: att.created_at ? att.created_at.toISOString() : new Date().toISOString()
    })) as TicketAttachment[]
  }

  async getEvents(ticketId: string): Promise<TicketEvent[]> {
    const events = await prisma.ticket_events.findMany({
      where: { ticket_id: ticketId },
      include: {
        created_by: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    })

    return events.map(convertPrismaEventToEvent)
  }

  async getFeedItems(ticketId: string): Promise<TicketFeedItem[]> {
    const feedItems = await prisma.ticket_feed_items.findMany({
      where: { ticket_id: ticketId },
      orderBy: { created_at: 'desc' },
      take: 100
    })

    return feedItems.map(convertPrismaFeedItemToFeedItem)
  }

  async getRelatedTickets(relatedType: string, relatedId: string): Promise<Ticket[]> {
    const tickets = await prisma.tickets.findMany({
      where: {
        related_type: relatedType,
        related_id: relatedId
      },
      include: {
        owner: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true
          }
        },
        sla: true
      },
      orderBy: { last_activity_at: 'desc' }
    })

    return tickets.map(convertPrismaTicketToTicket)
  }

  async updateLastActivity(ticketId: string): Promise<void> {
    await prisma.tickets.update({
      where: { id: ticketId },
      data: {
        last_activity_at: new Date()
      }
    })
  }

  async getSLA(ticketId: string): Promise<TicketSLA | null> {
    const sla = await prisma.ticket_sla.findUnique({
      where: { ticket_id: ticketId }
    })

    return sla as TicketSLA | null
  }

  async getActivityFeed(ticketId: string, filters?: ActivityFeedFilters): Promise<ActivityFeedItem[]> {
    if (!prisma) {
      throw new Error('Prisma client not available')
    }

    // Build WHERE clause for filters
    const messageWhere: any = { ticket_id: ticketId }
    const eventWhere: any = { ticket_id: ticketId }
    const feedWhere: any = { ticket_id: ticketId }

    if (filters?.type && filters.type.length > 0) {
      // Map activity feed types to source types
      const emailTypes = filters.type.filter(t => t === 'email_in' || t === 'email_out')
      const internalNoteTypes = filters.type.filter(t => t === 'internal_note')
      const commentTypes = filters.type.filter(t => t === 'comment')
      const systemTypes = filters.type.filter(t => 
        t === 'status_change' || t === 'assignment_change' || t === 'priority_change' || 
        t === 'queue_change' || t === 'sla_breach' || t === 'escalated' || 
        t === 'resolved' || t === 'reopened' || t === 'created'
      )

      if (emailTypes.length > 0) {
        messageWhere.direction = emailTypes.includes('email_in') && emailTypes.includes('email_out')
          ? undefined
          : emailTypes.includes('email_in') ? 'INBOUND' : 'OUTBOUND'
      }
      // Handle internal notes and comments separately
      if (internalNoteTypes.length > 0 || commentTypes.length > 0) {
        messageWhere.direction = 'INTERNAL'
        // Filter by is_client_visible if only one type is requested
        if (internalNoteTypes.length > 0 && commentTypes.length === 0) {
          messageWhere.is_client_visible = false
        } else if (commentTypes.length > 0 && internalNoteTypes.length === 0) {
          messageWhere.is_client_visible = true
        }
        // If both are requested, no additional filter needed (show all INTERNAL)
      }
      // System events are handled by event_type
    }

    if (filters?.date_from || filters?.date_to) {
      const dateFilter: any = {}
      if (filters.date_from) dateFilter.gte = new Date(filters.date_from)
      if (filters.date_to) dateFilter.lte = new Date(filters.date_to)
      messageWhere.created_at = dateFilter
      eventWhere.created_at = dateFilter
      feedWhere.created_at = dateFilter
    }

    // Fetch messages, events, and feed items
    const [messages, events, feedItems] = await Promise.all([
      prisma.ticket_messages.findMany({
        where: messageWhere,
        include: {
          author_user: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              email: true
            }
          },
          author_contact: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          attachments: {
            select: {
              id: true,
              filename: true,
              size_bytes: true,
              mime_type: true,
              storage_path: true
            }
          }
        },
        orderBy: { created_at: 'desc' }
      }),
      prisma.ticket_events.findMany({
        where: eventWhere,
        include: {
          created_by: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              email: true
            }
          }
        },
        orderBy: { created_at: 'desc' }
      }),
      prisma.ticket_feed_items.findMany({
        where: feedWhere,
        orderBy: { created_at: 'desc' }
      })
    ])

    // Transform messages to ActivityFeedItem
    const messageItems: ActivityFeedItem[] = messages
      .filter((msg: any) => {
        // Apply type filters (additional filtering after WHERE clause)
        if (filters?.type && filters.type.length > 0) {
          if (msg.direction === 'INBOUND' && !filters.type.includes('email_in')) return false
          if (msg.direction === 'OUTBOUND' && !filters.type.includes('email_out')) return false
          if (msg.direction === 'INTERNAL') {
            // Map INTERNAL messages based on is_client_visible
            // Default null/undefined to internal_note (team-only)
            const isClientVisible = msg.is_client_visible ?? false
            if (isClientVisible && !filters.type.includes('comment')) return false
            if (!isClientVisible && !filters.type.includes('internal_note')) return false
          }
        }
        return true
      })
      .map((msg: any) => {
        const actor = msg.author_user || msg.author_contact
        // Map message type based on direction and is_client_visible
        const type: ActivityFeedItem['type'] = 
          msg.direction === 'INBOUND' ? 'email_in' :
          msg.direction === 'OUTBOUND' ? 'email_out' :
          // For INTERNAL messages, check is_client_visible
          // Default null/undefined to internal_note (team-only)
          (msg.is_client_visible ?? false) ? 'comment' : 'internal_note'

        return {
          id: msg.id,
          ticket_id: msg.ticket_id,
          type,
          created_at: msg.created_at.toISOString(),
          actor_id: actor?.id || null,
          actor_name: msg.author_user 
            ? `${msg.author_user.first_name || ''} ${msg.author_user.last_name || ''}`.trim() || msg.author_user.email
            : msg.author_contact?.name || null,
          actor_email: msg.author_user?.email || msg.author_contact?.email || null,
          content: msg.body_text,
          content_html: msg.body_html || null,
          metadata: {
            agent_name: msg.direction === 'OUTBOUND' && msg.author_user 
              ? `${msg.author_user.first_name || ''} ${msg.author_user.last_name || ''}`.trim() || msg.author_user.email
              : undefined,
            from_email: msg.direction === 'INBOUND' ? msg.author_contact?.email || msg.author_user?.email : undefined,
            to_emails: msg.direction === 'OUTBOUND' ? [msg.author_contact?.email || ''].filter(Boolean) : undefined,
            has_attachments: msg.attachments.length > 0,
            attachment_count: msg.attachments.length
          },
          source_type: 'message' as const,
          source_id: msg.id
        }
      })

    // Transform events to ActivityFeedItem
    const eventItems: ActivityFeedItem[] = events
      .filter((evt: any) => {
        // Apply type filters
        if (filters?.type && filters.type.length > 0) {
          const eventTypeMap: Record<string, ActivityFeedItem['type']> = {
            'STATUS_CHANGED': 'status_change',
            'ASSIGNED': 'assignment_change',
            'PRIORITY_CHANGED': 'priority_change',
            'QUEUED': 'queue_change',
            'SLA_BREACHED': 'sla_breach',
            'ESCALATED': 'escalated',
            'RESOLVED': 'resolved',
            'REOPENED': 'reopened',
            'CREATED': 'created'
          }
          const mappedType = eventTypeMap[evt.event_type]
          if (!mappedType || !filters.type.includes(mappedType)) return false
        }
        return true
      })
      .map((evt: any) => {
        const eventTypeMap: Record<string, ActivityFeedItem['type']> = {
          'STATUS_CHANGED': 'status_change',
          'ASSIGNED': 'assignment_change',
          'PRIORITY_CHANGED': 'priority_change',
          'QUEUED': 'queue_change',
          'SLA_BREACHED': 'sla_breach',
          'ESCALATED': 'escalated',
          'RESOLVED': 'resolved',
          'REOPENED': 'reopened',
          'CREATED': 'created',
          'NOTE_ADDED': 'internal_note',
          'EMAIL_RECEIVED': 'email_in',
          'EMAIL_SENT': 'email_out'
        }

        const type = eventTypeMap[evt.event_type] || 'created'
        const metadata = evt.metadata as any || {}

        return {
          id: evt.id,
          ticket_id: evt.ticket_id,
          type,
          created_at: evt.created_at.toISOString(),
          actor_id: evt.created_by?.id || null,
          actor_name: evt.created_by
            ? `${evt.created_by.first_name || ''} ${evt.created_by.last_name || ''}`.trim() || evt.created_by.email
            : null,
          actor_email: evt.created_by?.email || null,
          content: metadata.reason || metadata.notes || null,
          metadata: {
            old_value: metadata.old_status || metadata.old_priority || metadata.old_category || metadata.old_owner_name,
            new_value: metadata.new_status || metadata.new_priority || metadata.new_category || metadata.new_owner_name,
            old_priority: metadata.old_priority,
            new_priority: metadata.new_priority,
            old_category: metadata.old_category,
            new_category: metadata.new_category,
            old_owner_id: metadata.old_owner_id,
            old_owner_name: metadata.old_owner_name,
            new_owner_id: metadata.new_owner_id,
            new_owner_name: metadata.new_owner_name,
            assigned_by: metadata.assigned_by,
            breach_type: metadata.breach_type,
            target_minutes: metadata.target_minutes,
            actual_minutes: metadata.actual_minutes
          },
          source_type: 'event' as const,
          source_id: evt.id
        }
      })

    // Transform feed items to ActivityFeedItem
    const feedItemItems: ActivityFeedItem[] = feedItems
      .filter((item: any) => {
        // Apply type filters
        if (filters?.type && filters.type.length > 0) {
          const feedTypeMap: Record<string, ActivityFeedItem['type']> = {
            'CREATED': 'created',
            'STATUS_CHANGED': 'status_change',
            'ASSIGNED': 'assignment_change',
            'MESSAGE_ADDED': 'internal_note',
            'ATTACHMENT_ADDED': 'attachment',
            'SLA_BREACHED': 'sla_breach',
            'ESCALATED': 'escalated',
            'RESOLVED': 'resolved',
            'REOPENED': 'reopened'
          }
          const mappedType = feedTypeMap[item.type]
          if (!mappedType || !filters.type.includes(mappedType)) return false
        }
        return true
      })
      .map((item: any) => {
        const feedTypeMap: Record<string, ActivityFeedItem['type']> = {
          'CREATED': 'created',
          'STATUS_CHANGED': 'status_change',
          'ASSIGNED': 'assignment_change',
          'MESSAGE_ADDED': 'internal_note',
          'ATTACHMENT_ADDED': 'attachment',
          'SLA_BREACHED': 'sla_breach',
          'ESCALATED': 'escalated',
          'RESOLVED': 'resolved',
          'REOPENED': 'reopened'
        }

        const type = feedTypeMap[item.type] || 'created'
        const metadata = item.metadata as any || {}

        return {
          id: item.id,
          ticket_id: item.ticket_id,
          type,
          created_at: item.created_at.toISOString(),
          actor_id: item.actor_id || null,
          actor_name: item.actor_name || null,
          content: item.content || null,
          metadata: {
            filename: metadata.filename,
            size_bytes: metadata.size_bytes,
            mime_type: metadata.mime_type
          },
          source_type: 'feed' as const,
          source_id: item.id
        }
      })

    // Combine and sort by created_at DESC
    const allItems = [...messageItems, ...eventItems, ...feedItemItems]
    allItems.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    return allItems
  }

  async getRelatedRecords(ticketId: string): Promise<TicketRelatedRecord[]> {
    if (!prisma) {
      throw new Error('Prisma client not available')
    }

    try {
      const records = await prisma.ticket_related_records.findMany({
        where: { ticket_id: ticketId },
        orderBy: { created_at: 'desc' }
      })

      return records.map((r: any) => ({
        id: r.id,
        ticket_id: r.ticket_id,
        related_type: r.related_type,
        related_id: r.related_id,
        related_name: r.related_name,
        relationship_type: r.relationship_type as 'related' | 'blocked_by' | 'blocks' | 'duplicate_of',
        created_at: r.created_at.toISOString()
      }))
    } catch (error: any) {
      // If table doesn't exist yet (migration not run), return empty array
      if (error.code === 'P2021' || error.message?.includes('does not exist')) {
        console.warn('ticket_related_records table does not exist yet. Migration may not have been run.')
        return []
      }
      throw error
    }
  }

  async addRelatedRecord(
    ticketId: string,
    data: { related_type: string; related_id: string; related_name?: string; relationship_type?: string }
  ): Promise<TicketRelatedRecord> {
    if (!prisma) {
      throw new Error('Prisma client not available')
    }

    const record = await prisma.ticket_related_records.create({
      data: {
        ticket_id: ticketId,
        related_type: data.related_type,
        related_id: data.related_id,
        related_name: data.related_name || null,
        relationship_type: (data.relationship_type || 'related') as string
      }
    })

    return {
      id: record.id,
      ticket_id: record.ticket_id,
      related_type: record.related_type,
      related_id: record.related_id,
      related_name: record.related_name,
      relationship_type: record.relationship_type as 'related' | 'blocked_by' | 'blocks' | 'duplicate_of',
      created_at: record.created_at.toISOString()
    }
  }

  async removeRelatedRecord(recordId: string): Promise<void> {
    if (!prisma) {
      throw new Error('Prisma client not available')
    }

    await prisma.ticket_related_records.delete({
      where: { id: recordId }
    })
  }
}

