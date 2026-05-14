import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export interface CreateTemplateInput {
  name: string
  description?: string
  subject: string
  bodyText: string
  bodyHtml?: string
  createdByUserId?: string
}

export interface UpdateTemplateInput {
  name?: string
  description?: string
  subject?: string
  bodyText?: string
  bodyHtml?: string
}

/**
 * List all alert templates
 */
export async function listAlertTemplates(userId?: string) {
  try {
    const templates = await prisma.alertTemplate.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })
    return templates
  } catch (error) {
    console.error('Error listing alert templates:', error)
    throw error
  }
}

/**
 * Get a single alert template by ID
 */
export async function getAlertTemplate(templateId: string) {
  try {
    const template = await prisma.alertTemplate.findUnique({
      where: { id: templateId },
    })
    return template
  } catch (error) {
    console.error('Error getting alert template:', error)
    throw error
  }
}

/**
 * Create a new alert template
 */
export async function createAlertTemplate(input: CreateTemplateInput) {
  try {
    const template = await prisma.alertTemplate.create({
      data: {
        name: input.name,
        description: input.description,
        subject: input.subject,
        bodyText: input.bodyText,
        bodyHtml: input.bodyHtml,
        createdByUserId: input.createdByUserId || null,
      },
    })
    return template
  } catch (error) {
    console.error('Error creating alert template:', error)
    throw error
  }
}

/**
 * Update an existing alert template
 */
export async function updateAlertTemplate(
  templateId: string,
  input: UpdateTemplateInput
) {
  try {
    const template = await prisma.alertTemplate.update({
      where: { id: templateId },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.subject && { subject: input.subject }),
        ...(input.bodyText && { bodyText: input.bodyText }),
        ...(input.bodyHtml !== undefined && { bodyHtml: input.bodyHtml }),
      },
    })
    return template
  } catch (error) {
    console.error('Error updating alert template:', error)
    throw error
  }
}

/**
 * Delete an alert template
 */
export async function deleteAlertTemplate(templateId: string) {
  try {
    await prisma.alertTemplate.delete({
      where: { id: templateId },
    })
    return true
  } catch (error) {
    console.error('Error deleting alert template:', error)
    throw error
  }
}


