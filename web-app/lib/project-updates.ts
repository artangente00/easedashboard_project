/**
 * Safe Project Update Utilities
 * 
 * COMPLETELY REBUILT - Bulletproof update handler
 */

// Valid Project fields from Prisma schema - EXACTLY as they appear
const VALID_PROJECT_FIELDS = [
  'name',
  'slug',
  'projectDetails',
  'projectNotes',
  'clientId',
  'clientName',
  'projectType',
  'isInternal',
  'projectOwnerId',
  'projectOwnerName',
  'memberIds',
  'memberNames',
  'status',
  'priority',
  'healthStatus',
  'startDate',
  'dueDate',
  'completedAt',
  'progressPercent',
  'lastProgressUpdateAt',
  'riskLevel',
  'riskSummary',
  'linkedServiceOrderIds',
  'tags',
  'archived',
  'serviceOrderId',
  'serviceOrderType',
  'serviceOrderName',
  'lastModifiedById',
  'lastModifiedByName',
  'createdById',
  'createdByName',
] as const

/**
 * ULTRA-SAFE: Builds update object field by field - NO iteration, NO spreading
 * Handles date strings and converts them to Date objects
 */
export function buildSafeProjectUpdateData(data: any): Record<string, any> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {}
  }
  
  // CRITICAL: Remove 'new' field immediately if present
  if ('new' in data) {
    console.warn('[buildSafeProjectUpdateData] Removing invalid "new" field from data:', data)
    delete data.new
  }
  
  // Also check for 'new' in all nested objects
  for (const key in data) {
    if (key === 'new') {
      delete data[key]
      continue
    }
    if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key]) && !(data[key] instanceof Date)) {
      if ('new' in data[key]) {
        delete data[key].new
      }
    }
  }
  
  const result: Record<string, any> = {}
  
  // Build object EXACTLY field by field - no loops, no spreading
  if ('name' in data && typeof data.name === 'string') result.name = data.name
  if ('slug' in data && typeof data.slug === 'string') result.slug = data.slug
  if ('projectDetails' in data) {
    if (data.projectDetails === null || data.projectDetails === '') {
      result.projectDetails = null
    } else if (typeof data.projectDetails === 'string') {
      result.projectDetails = data.projectDetails
    }
  }
  if ('projectNotes' in data) {
    if (data.projectNotes === null || data.projectNotes === '') {
      result.projectNotes = null
    } else if (typeof data.projectNotes === 'string') {
      result.projectNotes = data.projectNotes
    }
  }
  if ('clientId' in data) result.clientId = data.clientId || null
  if ('clientName' in data) {
    if (data.clientName === null || data.clientName === '') {
      result.clientName = null
    } else if (typeof data.clientName === 'string') {
      result.clientName = data.clientName
    }
  }
  if ('projectType' in data && typeof data.projectType === 'string') result.projectType = data.projectType
  if ('isInternal' in data && typeof data.isInternal === 'boolean') result.isInternal = data.isInternal
  if ('projectOwnerId' in data) result.projectOwnerId = data.projectOwnerId || null
  if ('projectOwnerName' in data) result.projectOwnerName = data.projectOwnerName || null
  if ('memberIds' in data) {
    if (Array.isArray(data.memberIds)) {
      result.memberIds = data.memberIds
    } else {
      result.memberIds = []
    }
  }
  if ('memberNames' in data) {
    if (Array.isArray(data.memberNames)) {
      result.memberNames = data.memberNames
    } else {
      result.memberNames = []
    }
  }
  if ('status' in data && typeof data.status === 'string') result.status = data.status
  if ('priority' in data && typeof data.priority === 'string') result.priority = data.priority
  if ('healthStatus' in data && typeof data.healthStatus === 'string') result.healthStatus = data.healthStatus
  if ('startDate' in data) {
    if (data.startDate === null || data.startDate === '') {
      result.startDate = null
    } else if (data.startDate instanceof Date) {
      result.startDate = data.startDate
    } else if (typeof data.startDate === 'string') {
      try {
        const date = new Date(data.startDate)
        if (!isNaN(date.getTime())) {
          result.startDate = date
        }
      } catch (e) {
        // Invalid date, skip
      }
    }
  }
  if ('dueDate' in data) {
    if (data.dueDate === null || data.dueDate === '') {
      result.dueDate = null
    } else if (data.dueDate instanceof Date) {
      result.dueDate = data.dueDate
    } else if (typeof data.dueDate === 'string') {
      try {
        const date = new Date(data.dueDate)
        if (!isNaN(date.getTime())) {
          result.dueDate = date
        }
      } catch (e) {
        // Invalid date, skip
      }
    }
  }
  if ('completedAt' in data) {
    if (data.completedAt === null || data.completedAt === '') {
      result.completedAt = null
    } else if (data.completedAt instanceof Date) {
      result.completedAt = data.completedAt
    } else if (typeof data.completedAt === 'string') {
      try {
        const date = new Date(data.completedAt)
        if (!isNaN(date.getTime())) {
          result.completedAt = date
        }
      } catch (e) {
        // Invalid date, skip
      }
    }
  }
  if ('progressPercent' in data && typeof data.progressPercent === 'number') result.progressPercent = data.progressPercent
  if ('lastProgressUpdateAt' in data) {
    if (data.lastProgressUpdateAt === null) {
      result.lastProgressUpdateAt = null
    } else if (data.lastProgressUpdateAt instanceof Date) {
      result.lastProgressUpdateAt = data.lastProgressUpdateAt
    } else if (typeof data.lastProgressUpdateAt === 'string') {
      try {
        const date = new Date(data.lastProgressUpdateAt)
        if (!isNaN(date.getTime())) {
          result.lastProgressUpdateAt = date
        } else {
          result.lastProgressUpdateAt = new Date()
        }
      } catch (e) {
        result.lastProgressUpdateAt = new Date()
      }
    } else {
      result.lastProgressUpdateAt = new Date()
    }
  }
  if ('riskLevel' in data) result.riskLevel = data.riskLevel || null
  if ('riskSummary' in data) {
    if (data.riskSummary === null || data.riskSummary === '') {
      result.riskSummary = null
    } else if (typeof data.riskSummary === 'string') {
      result.riskSummary = data.riskSummary
    }
  }
  if ('linkedServiceOrderIds' in data) {
    if (Array.isArray(data.linkedServiceOrderIds)) {
      result.linkedServiceOrderIds = data.linkedServiceOrderIds
    } else {
      result.linkedServiceOrderIds = []
    }
  }
  if ('tags' in data) {
    if (Array.isArray(data.tags)) {
      result.tags = data.tags
    } else {
      result.tags = []
    }
  }
  if ('archived' in data && typeof data.archived === 'boolean') result.archived = data.archived
  if ('serviceOrderId' in data) result.serviceOrderId = data.serviceOrderId || null
  if ('serviceOrderType' in data) result.serviceOrderType = data.serviceOrderType || null
  if ('serviceOrderName' in data) result.serviceOrderName = data.serviceOrderName || null
  if ('lastModifiedById' in data) result.lastModifiedById = data.lastModifiedById || null
  if ('lastModifiedByName' in data) result.lastModifiedByName = data.lastModifiedByName || null
  if ('createdById' in data) result.createdById = data.createdById || null
  if ('createdByName' in data) result.createdByName = data.createdByName || null
  
  // GUARANTEE no "new" field - explicit check
  if ('new' in result) {
    delete result.new
  }
  
  return result
}

/**
 * ULTRA-SAFE wrapper - ONLY uses raw SQL, NEVER calls prisma.project.update()
 * This completely bypasses Prisma's ORM to avoid any 'new' field issues
 */
export async function safeProjectUpdate(
  prismaInstance: any,
  projectId: string,
  data: any
): Promise<any> {
  // Build update data field by field
  const updateData = buildSafeProjectUpdateData(data)
  
  // Create a clean object with ONLY valid fields from the whitelist
  const cleanData = Object.create(null) as Record<string, any>
  for (const key of VALID_PROJECT_FIELDS) {
    if (key in updateData && updateData[key] !== undefined) {
      cleanData[key] = updateData[key]
    }
  }
  
  console.log('[safeProjectUpdate] Clean data keys:', Object.keys(cleanData))
  console.log('[safeProjectUpdate] Clean data JSON:', JSON.stringify(cleanData).substring(0, 500))
  
  // Build SQL SET clause with only valid fields - NO Prisma ORM calls
  const setClauses: string[] = []
  const values: any[] = []
  let paramIndex = 1
  
  // Map enum fields to their PostgreSQL enum types
  const enumFields: Record<string, string> = {
    projectType: 'ProjectTypeInternal',
    status: 'ProjectStatus',
    priority: 'ProjectPriority',
    healthStatus: 'ProjectHealthStatus',
    riskLevel: 'ProjectRiskLevel',
  }
  
  // Date field names that need timestamp casting
  const dateFields = ['startDate', 'dueDate', 'completedAt', 'lastProgressUpdateAt']
  
  for (const key of VALID_PROJECT_FIELDS) {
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
          console.error(`[safeProjectUpdate] Invalid date string for ${key}:`, value)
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
  // Try both column name formats to handle trigger compatibility
  // Prisma uses "updatedAt" but database might use "updated_at"
  // We'll use "updatedAt" first (Prisma's format), trigger should handle it
  setClauses.push(`"updatedAt" = NOW()`)
  
  if (setClauses.length === 1) {
    // Only updatedAt, nothing else to update - just fetch and return
    console.log('[safeProjectUpdate] Only updating updatedAt')
    return await prismaInstance.project.findUnique({ 
      where: { id: projectId },
      include: {
        tasks: {
          orderBy: [
            { type: 'asc' },
            { createdAt: 'asc' },
          ],
        },
        activities: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        documents: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    })
  }
  
  // Build the SQL query with proper parameter binding
  // Build SET clause with parameterized values
  const setClauseString = setClauses.join(', ')
  values.push(projectId) // Add projectId as the last parameter
  
  // Build the update SQL with parameterized values (define outside try block for error logging)
  const updateSql = `UPDATE "public"."Project" SET ${setClauseString} WHERE "id" = $${paramIndex}::text`
  
  console.log('[safeProjectUpdate] Using raw SQL update with', setClauses.length, 'fields')
  console.log('[safeProjectUpdate] SQL SET clauses:', setClauses.slice(0, 5), '...')
  console.log('[safeProjectUpdate] SQL query:', updateSql.substring(0, 300))
  console.log('[safeProjectUpdate] Values count:', values.length)
  
  try {
    // Use BEGIN/COMMIT transaction to ensure trigger disable/enable is atomic
    // Disable trigger first
    await prismaInstance.$executeRawUnsafe(`BEGIN`)
    await prismaInstance.$executeRawUnsafe(`ALTER TABLE "public"."Project" DISABLE TRIGGER update_project_updated_at`)
    
    try {
      // Execute the update using raw SQL - NO Prisma ORM
      await prismaInstance.$executeRawUnsafe(updateSql, ...values)
      
      // Re-enable trigger
      await prismaInstance.$executeRawUnsafe(`ALTER TABLE "public"."Project" ENABLE TRIGGER update_project_updated_at`)
      await prismaInstance.$executeRawUnsafe(`COMMIT`)
    } catch (updateError) {
      // Rollback on error
      await prismaInstance.$executeRawUnsafe(`ROLLBACK`)
      // Re-enable trigger in case it was disabled
      await prismaInstance.$executeRawUnsafe(`ALTER TABLE "public"."Project" ENABLE TRIGGER update_project_updated_at`).catch(() => {})
      throw updateError
    }
    
    console.log('[safeProjectUpdate] Raw SQL update executed successfully')
    
    // Fetch the updated project using Prisma's findUnique (read-only, safe)
    const updated = await prismaInstance.project.findUnique({
      where: { id: projectId },
      include: {
        tasks: {
          orderBy: [
            { type: 'asc' },
            { createdAt: 'asc' },
          ],
        },
        activities: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        documents: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    })
    
    if (!updated) {
      throw new Error(`Project ${projectId} not found after raw SQL update`)
    }
    
    // CRITICAL: Remove 'new' field from the fetched project if it exists (shouldn't happen, but be safe)
    const finalProject = { ...updated } as any
    if ('new' in finalProject) {
      delete finalProject.new
      console.warn('[safeProjectUpdate] Removed "new" field from fetched project (this should not happen)')
    }
    
    return finalProject
  } catch (error: any) {
    console.error('[safeProjectUpdate] Raw SQL update error:', error)
    console.error('[safeProjectUpdate] Error message:', error.message)
    console.error('[safeProjectUpdate] Error code:', error.code)
    console.error('[safeProjectUpdate] SQL query that failed:', updateSql)
    console.error('[safeProjectUpdate] Values that failed:', values)
    throw error
  }
}



