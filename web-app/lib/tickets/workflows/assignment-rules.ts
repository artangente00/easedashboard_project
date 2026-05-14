/**
 * Assignment Rules Service
 * Handles automatic ticket assignment based on configurable rules
 */

import type { Ticket, TicketCategory, TicketPriority } from '../domain/ticket.types'
import { serverApi } from '@/lib/api-client'


// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export interface AssignmentRule {
  id: string
  name: string
  category: TicketCategory
  priority?: TicketPriority | null
  conditions: Record<string, any>
  assign_to_user_id?: string | null
  assign_to_queue?: TicketCategory | null
  is_active: boolean
  order: number
}

export interface AssignmentResult {
  userId?: string
  category?: TicketCategory
}

export class AssignmentService {
  /**
   * Auto-assign a ticket based on active assignment rules
   * @param ticket The ticket to assign
   * @param fallbackUserId Optional user ID to use if no rules match (rules-first precedence)
   */
  async autoAssign(ticket: Ticket, fallbackUserId?: string | null): Promise<AssignmentResult | null> {
    // 1. Fetch active assignment rules for queue/priority
    const rules = await prisma.ticket_assignment_rules.findMany({
      where: {
        is_active: true,
        category: ticket.category,
        OR: [
          { priority: ticket.priority },
          { priority: null } // Rules that apply to all priorities
        ]
      },
      orderBy: { order: 'asc' }
    })

    // 2. Evaluate rules in order (convert JsonValue to Record<string, any>)
    for (const ruleRow of rules) {
      const rule: AssignmentRule = {
        id: ruleRow.id,
        name: ruleRow.name,
        category: ruleRow.category as TicketCategory,
        priority: ruleRow.priority,
        conditions: (ruleRow.conditions as Record<string, any>) || {},
        assign_to_user_id: ruleRow.assign_to_user_id,
        assign_to_queue: ruleRow.assign_to_queue as TicketCategory | null,
        is_active: ruleRow.is_active,
        order: ruleRow.order,
      }
      const matches = await this.evaluateRule(rule, ticket)
      if (matches) {
        return {
          userId: rule.assign_to_user_id || undefined,
          category: rule.assign_to_queue || undefined // Map assign_to_queue to category
        }
      }
    }

    // 3. No matching rule found - use fallback if provided
    if (fallbackUserId) {
      return {
        userId: fallbackUserId,
        category: undefined
      }
    }

    return null
  }

  /**
   * Evaluate if a rule matches the ticket
   */
  async evaluateRule(rule: AssignmentRule, ticket: Ticket): Promise<boolean> {
    const conditions = rule.conditions

    // If no conditions, rule always matches
    if (!conditions || Object.keys(conditions).length === 0) {
      return true
    }

    // Evaluate each condition
    for (const [key, value] of Object.entries(conditions)) {
      switch (key) {
        case 'category':
          if (ticket.category !== value) return false
          break
        case 'priority':
          if (ticket.priority !== value) return false
          break
        case 'related_type':
          if (ticket.related_type !== value) return false
          break
        case 'client_id':
          if (ticket.client_id !== value) return false
          break
        case 'subject_contains':
          if (!ticket.subject.toLowerCase().includes(String(value).toLowerCase())) return false
          break
        case 'description_contains':
          if (!ticket.description?.toLowerCase().includes(String(value).toLowerCase())) return false
          break
        default:
          // Unknown condition - skip or log warning
          console.warn(`Unknown assignment rule condition: ${key}`)
      }
    }

    return true
  }

  /**
   * Get all assignment rules
   */
  async getRules(): Promise<AssignmentRule[]> {
    const rules = await prisma.ticket_assignment_rules.findMany({
      orderBy: [{ category: 'asc' }, { order: 'asc' }]
    })

    return rules.map((rule: any) => ({
      id: rule.id,
      name: rule.name,
      category: rule.category as TicketCategory,
      priority: rule.priority,
      conditions: (rule.conditions as Record<string, any>) || {},
      assign_to_user_id: rule.assign_to_user_id,
      assign_to_queue: rule.assign_to_queue as TicketCategory | null,
      is_active: rule.is_active,
      order: rule.order,
    }))
  }

  /**
   * Create a new assignment rule
   */
  async createRule(data: {
    name: string
    category: TicketCategory
    priority?: TicketPriority | null
    conditions: Record<string, any>
    assign_to_user_id?: string | null
    assign_to_queue?: TicketCategory | null
    is_active?: boolean
    order?: number
  }): Promise<AssignmentRule> {
    const rule = await prisma.ticket_assignment_rules.create({
      data: {
        name: data.name,
        category: data.category, // Updated to use category field
        priority: data.priority || null,
        conditions: data.conditions,
        assign_to_user_id: data.assign_to_user_id || null,
        assign_to_queue: data.assign_to_queue || null, // Keep database field name for now
        is_active: data.is_active ?? true,
        order: data.order ?? 0
      }
    })

    return {
      ...rule,
      conditions: (rule.conditions as Record<string, any>) || {},
    } as AssignmentRule
  }

  /**
   * Update an assignment rule
   */
  async updateRule(id: string, data: Partial<AssignmentRule>): Promise<AssignmentRule> {
    const rule = await prisma.ticket_assignment_rules.update({
      where: { id },
      data: {
        name: data.name,
        category: data.category, // Updated to use category field
        priority: data.priority,
        conditions: data.conditions,
        assign_to_user_id: data.assign_to_user_id,
        assign_to_queue: data.assign_to_queue,
        is_active: data.is_active,
        order: data.order
      }
    })

    return {
      ...rule,
      conditions: (rule.conditions as Record<string, any>) || {},
    } as AssignmentRule
  }

  /**
   * Delete an assignment rule
   */
  async deleteRule(id: string): Promise<void> {
    await prisma.ticket_assignment_rules.delete({
      where: { id }
    })
  }
}

