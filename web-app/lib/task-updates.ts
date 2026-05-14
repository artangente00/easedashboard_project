/**
 * Safe Task Update Utilities
 * 
 * Uses raw SQL to bypass Prisma's ORM and avoid 'new' field issues
 */

// Valid ProjectTask fields from Prisma schema - EXACTLY as they appear
const VALID_TASK_FIELDS = [
  'name',
  'type',
  'status',
  'priority',
  'isBlocked',
  'details',
  'dueDate',
  'completedAt',
  'assigneeId',
  'assigneeName',
  'reminderAt',
  'projectId',
  'clientId',
  'clientName',
  'serviceOrderId',
  'serviceOrderName',
  'isInternal',
  'internalTaskType',
  'requestedBy',
  'category',
  'tags',
  'clientImpact',
  'estimatedEffort',
  'requiresReview',
  'reviewerId',
  'reviewerName',
  'waitingOn',
  'waitingSince',
  'nextStep',
  'outcome',
  'resolutionLink',
  'parentTaskId',
  'order',
  'phase',
] as const

/**
 * ULTRA-SAFE wrapper - ONLY uses raw SQL, NEVER calls prisma.projectTask.update()
 * This completely bypasses Prisma's ORM to avoid any 'new' field issues
 */
export async function safeTaskUpdate(
  prismaInstance: any,
  taskId: string,
  data: any
): Promise<any> {
  // Create a clean object with ONLY valid fields from the whitelist
  const cleanData = Object.create(null) as Record<string, any>
  for (const key of VALID_TASK_FIELDS) {
    if (key in data && data[key] !== undefined) {
      cleanData[key] = data[key]
    }
  }
  
  // GUARANTEE no 'new' field
  if ('new' in cleanData) {
    delete cleanData.new
    console.error('[safeTaskUpdate] CRITICAL: "new" field found in cleanData!')
  }
  
  console.log('[safeTaskUpdate] Clean data keys:', Object.keys(cleanData))
  console.log('[safeTaskUpdate] Clean data JSON:', JSON.stringify(cleanData).substring(0, 500))
  
  // Build SQL SET clause with only valid fields - NO Prisma ORM calls
  const setClauses: string[] = []
  const values: any[] = []
  let paramIndex = 1
  
  // Map enum fields to their PostgreSQL enum types
  const enumFields: Record<string, string> = {
    type: 'ProjectTaskType',
    status: 'TaskStatus',
    priority: 'TaskPriority',
    category: 'TaskCategory',
    clientImpact: 'ClientImpact',
    estimatedEffort: 'EstimatedEffort',
    waitingOn: 'WaitingOn',
    internalTaskType: 'InternalTaskType',
  }
  
  // Date field names that need timestamp casting
  const dateFields = ['dueDate', 'completedAt', 'reminderAt', 'waitingSince']
  
  for (const key of VALID_TASK_FIELDS) {
    if (key in cleanData && cleanData[key] !== undefined) {
      const value = cleanData[key]
      if (value === null) {
        setClauses.push(`"${key}" = NULL`)
      } else if (value instanceof Date) {
        // Date object - cast to timestamp
        setClauses.push(`"${key}" = $${paramIndex}::timestamp without time zone`)
        values.push(value)
        paramIndex++
      } else if (dateFields.includes(key) && typeof value === 'string') {
        // Date string - parse and cast to timestamp
        try {
          const dateValue = new Date(value)
          if (!isNaN(dateValue.getTime())) {
            setClauses.push(`"${key}" = $${paramIndex}::timestamp without time zone`)
            values.push(dateValue)
            paramIndex++
          }
        } catch (e) {
          console.error(`[safeTaskUpdate] Invalid date string for ${key}:`, value)
          // Skip invalid dates
        }
      } else if (Array.isArray(value)) {
        setClauses.push(`"${key}" = $${paramIndex}::text[]`)
        values.push(value)
        paramIndex++
      } else if (typeof value === 'boolean') {
        setClauses.push(`"${key}" = $${paramIndex}::boolean`)
        values.push(value)
        paramIndex++
      } else if (typeof value === 'number') {
        setClauses.push(`"${key}" = $${paramIndex}::integer`)
        values.push(value)
        paramIndex++
      } else if (enumFields[key]) {
        // Handle enum types - cast to the specific enum type
        setClauses.push(`"${key}" = $${paramIndex}::"${enumFields[key]}"`)
        values.push(String(value))
        paramIndex++
      } else {
        setClauses.push(`"${key}" = $${paramIndex}::text`)
        values.push(String(value))
        paramIndex++
      }
    }
  }
  
  // Always update updatedAt manually
  setClauses.push(`"updatedAt" = NOW()`)
  
  if (setClauses.length === 1) {
    // Only updatedAt, nothing else to update - just fetch and return
    console.log('[safeTaskUpdate] Only updating updatedAt')
    return await prismaInstance.projectTask.findUnique({ 
      where: { id: taskId },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            slug: true,
            clientName: true,
          },
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        attachments: {
          orderBy: { createdAt: 'desc' },
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    })
  }
  
  // Build the SQL query with proper parameter binding
  const updateSql = `
    UPDATE "public"."ProjectTask"
    SET ${setClauses.join(', ')}
    WHERE "id" = $${paramIndex}::text
  `
  values.push(taskId)
  
  console.log('[safeTaskUpdate] Using raw SQL update with', setClauses.length, 'fields')
  console.log('[safeTaskUpdate] SQL SET clauses:', setClauses.slice(0, 5), '...')
  console.log('[safeTaskUpdate] SQL query:', updateSql.substring(0, 300))
  console.log('[safeTaskUpdate] Values count:', values.length)
  
  try {
    // Temporarily disable the trigger to avoid the "updated_at" vs "updatedAt" conflict
    await prismaInstance.$executeRawUnsafe(`ALTER TABLE "public"."ProjectTask" DISABLE TRIGGER update_project_task_updated_at`)
    
    try {
      // Execute the update using raw SQL - NO Prisma ORM
      await prismaInstance.$executeRawUnsafe(updateSql, ...values)
    } finally {
      // Always re-enable the trigger, even if update fails
      await prismaInstance.$executeRawUnsafe(`ALTER TABLE "public"."ProjectTask" ENABLE TRIGGER update_project_task_updated_at`)
    }
    
    console.log('[safeTaskUpdate] Raw SQL update executed successfully')
    
    // Fetch the updated task using Prisma's findUnique (read-only, safe)
    const updated = await prismaInstance.projectTask.findUnique({
      where: { id: taskId },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            slug: true,
            clientName: true,
          },
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        attachments: {
          orderBy: { createdAt: 'desc' },
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    })
    
    if (!updated) {
      throw new Error(`Task ${taskId} not found after raw SQL update`)
    }
    
    // CRITICAL: Remove 'new' field from the fetched task if it exists (shouldn't happen, but be safe)
    const finalTask = { ...updated } as any
    if ('new' in finalTask) {
      delete finalTask.new
      console.warn('[safeTaskUpdate] Removed "new" field from fetched task (this should not happen)')
    }
    
    return finalTask
  } catch (error: any) {
    console.error('[safeTaskUpdate] Raw SQL update error:', error)
    console.error('[safeTaskUpdate] Error message:', error.message)
    console.error('[safeTaskUpdate] Error code:', error.code)
    console.error('[safeTaskUpdate] SQL query that failed:', updateSql)
    console.error('[safeTaskUpdate] Values that failed:', values)
    throw error
  }
}
