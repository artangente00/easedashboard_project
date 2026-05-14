import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export interface AuditTrailEntryData {
  auditId: string
  action: string
  performedBy?: string
  details?: Record<string, any>
  relatedFindingId?: string
  relatedCheckpointId?: string
  relatedAttachmentId?: string
  oldValue?: any
  newValue?: any
  oldStatus?: string
  newStatus?: string
  assignmentChanges?: Record<string, any>
}

/**
 * Creates an audit trail entry for loan audit activities
 */
export async function createAuditTrailEntry(data: AuditTrailEntryData): Promise<void> {
  try {
    if (!data.performedBy) {
      console.warn('Audit trail entry created without performedBy user ID')
      return
    }

    // Include related IDs in the details stored in new_value for easier retrieval
    const newValueWithRelated = data.newValue ? {
      ...data.newValue,
      ...(data.relatedFindingId && { findingId: data.relatedFindingId }),
      ...(data.relatedCheckpointId && { checkpointId: data.relatedCheckpointId }),
      ...(data.relatedAttachmentId && { attachmentId: data.relatedAttachmentId }),
    } : {
      ...(data.relatedFindingId && { findingId: data.relatedFindingId }),
      ...(data.relatedCheckpointId && { checkpointId: data.relatedCheckpointId }),
      ...(data.relatedAttachmentId && { attachmentId: data.relatedAttachmentId }),
    }

    await prisma.loan_audit_audit_trail.create({
      data: {
        audit_id: data.auditId,
        user_id: data.performedBy,
        action: data.action,
        field_name: data.details?.fieldName || null,
        notes: data.details?.notes || null,
        old_value: data.oldValue ? JSON.stringify(data.oldValue) : undefined,
        new_value: Object.keys(newValueWithRelated).length > 0 ? JSON.stringify(newValueWithRelated) : (data.details ? JSON.stringify(data.details) : undefined),
        old_status: data.oldStatus || null,
        new_status: data.newStatus || null,
        assignment_changes: data.assignmentChanges ? JSON.stringify(data.assignmentChanges) : undefined,
      },
    })
  } catch (error) {
    console.error('Error creating audit trail entry:', error)
    // Don't throw - audit trail failures shouldn't break the main operation
  }
}

/**
 * Gets audit trail entries for a loan audit
 */
export async function getAuditTrail(auditId: string) {
  return prisma.loan_audit_audit_trail.findMany({
    where: { audit_id: auditId },
    include: {
      user: {
        select: {
          id: true,
          first_name: true,
          last_name: true,
          email: true,
        },
      },
    },
    orderBy: { timestamp: 'desc' },
  })
}

