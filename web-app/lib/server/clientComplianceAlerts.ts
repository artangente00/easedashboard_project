import { serverApi } from '@/lib/api-client'

// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null
export interface AlertFilterInput {
  alertType: 'STATE_BASED' | 'LICENSE_TYPE_BASED' | 'GENERAL'
  states?: string[]
  licenseTypes?: string[]
  onlyActiveClients?: boolean
  onlyActiveLicensesInSelectedStates?: boolean
  onlyComplianceSubscription?: boolean
  generalScope?: 'allActive' | 'licensed' | 'custom'
  customClientIds?: string[]
}

export interface MatchingClient {
  id: string
  name: string
  primaryContactName: string
  primaryContactEmail: string
  states: string[]
  licenseTypes: string[]
  status: string
}

export interface CreateAlertInput {
  type: 'STATE_BASED' | 'LICENSE_TYPE_BASED' | 'GENERAL'
  fromAddress: string
  subject: string
  bodyText: string
  bodyHtml?: string
  filters: any
  sendAt?: Date | null
  createdByUserId?: string
  recipients: {
    clientId?: string
    contactId?: string
    email: string
    stateList: string[]
    licenseTypeList: string[]
  }[]
  ccInternalTeam?: string[]
}

export interface ListAlertsParams {
  search?: string
  dateRangeStart?: Date
  dateRangeEnd?: Date
  alertType?: string
  status?: string
  state?: string[]
  licenseType?: string[]
}

/**
 * Get matching clients based on alert filters
 * Queries the database for actual clients and their license information
 */
export async function getMatchingClientsForAlert(
  filters: AlertFilterInput
): Promise<MatchingClient[]> {
  try {
    // Build base where clause for clients
    const clientWhere: any = {}

    // Filter by active status
    // Note: is_active defaults to true, so we include both true and null (null means active)
    if (filters.onlyActiveClients) {
      clientWhere.OR = [
        { is_active: true },
        { is_active: null },
      ]
    }

    // Handle general scope filters
    if (filters.alertType === 'GENERAL') {
      if (filters.generalScope === 'allActive') {
        clientWhere.is_active = true
      } else if (filters.generalScope === 'custom' && filters.customClientIds) {
        clientWhere.id = { in: filters.customClientIds }
      }
      // For 'licensed', we'll filter by having license orders below
    }

    // Fetch all matching clients
    // Note: contacts relation might not exist yet, so we'll handle it gracefully
    let clients
    try {
      // First try with contacts included
      try {
        clients = await prisma.clients.findMany({
          where: clientWhere,
          include: {
            company_license_orders: {
              select: {
                state: true,
                license_name: true,
                license_type: true,
                overall_status: true,
              },
            },
            contacts: {
              select: {
                name: true,
                email: true,
                roles: true,
              },
            },
          },
        })
      } catch (contactsError: any) {
        // If contacts table doesn't exist, fetch without it
        if (contactsError.message?.includes('client_contacts') || 
            contactsError.message?.includes('does not exist') ||
            contactsError.code === 'P2021') {
          console.warn('Contacts table not found, fetching clients without contacts')
          clients = await prisma.clients.findMany({
            where: clientWhere,
            include: {
              company_license_orders: {
                select: {
                  state: true,
                  license_name: true,
                  license_type: true,
                  overall_status: true,
                },
              },
            },
          })
          // Add empty contacts array to each client
          clients = clients.map((client: any) => ({ ...client, contacts: [] }))
        } else {
          throw contactsError
        }
      }
    } catch (error: any) {
      console.error('Error fetching clients:', error)
      throw error
    }

    console.log(`[getMatchingClientsForAlert] Found ${clients.length} clients from database`)

    // Process clients and extract license information
    const matchingClients: MatchingClient[] = []

    for (const client of clients) {
      // Extract unique states and license types from company license orders
      const statesSet = new Set<string>()
      const licenseTypesSet = new Set<string>()

      // Get states and license types from company license orders
      for (const order of client.company_license_orders) {
        if (order.state) {
          statesSet.add(order.state)
        }
        if (order.license_name) {
          licenseTypesSet.add(order.license_name)
        }
        if (order.license_type) {
          licenseTypesSet.add(order.license_type)
        }
      }

      // Also check states_licensed field (comma-separated string)
      if (client.states_licensed) {
        const statesFromField = client.states_licensed.split(',').map((s: string) => s.trim()).filter(Boolean)
        statesFromField.forEach((state: string) => statesSet.add(state))
      }

      const states = Array.from(statesSet)
      const licenseTypes = Array.from(licenseTypesSet)

      // Apply state filter (only if states are actually selected)
      if (filters.states && filters.states.length > 0) {
        const hasMatchingState = states.some(state => filters.states!.includes(state))
        if (!hasMatchingState) continue
      }

      // Apply license type filter (only if license types are actually selected)
      if (filters.licenseTypes && filters.licenseTypes.length > 0) {
        const hasMatchingLicense = licenseTypes.some(licenseType =>
          filters.licenseTypes!.some(filterLicense =>
            licenseType.toLowerCase().includes(filterLicense.toLowerCase()) ||
            filterLicense.toLowerCase().includes(licenseType.toLowerCase())
          )
        )
        if (!hasMatchingLicense) continue
      }

      // Filter by active licenses in selected states (only if this filter is enabled AND states are selected)
      if (filters.onlyActiveLicensesInSelectedStates && filters.states && filters.states.length > 0) {
        const hasActiveLicenseInState = client.company_license_orders.some((order: { state: string | null; overall_status: string | null }) =>
          filters.states!.includes(order.state || '') &&
          (order.overall_status === 'Approved' || order.overall_status === 'In_Progress')
        )
        if (!hasActiveLicenseInState) continue
      }

      // Filter by compliance subscription (only if this filter is enabled)
      if (filters.onlyComplianceSubscription) {
        // Check if services field contains compliance-related terms
        const services = client.services?.toLowerCase() || ''
        const hasComplianceService = services.includes('compliance') ||
          services.includes('bsa') ||
          services.includes('audit')
        if (!hasComplianceService) continue
      }

      // For 'licensed' general scope, only include clients with licenses
      if (filters.alertType === 'GENERAL' && filters.generalScope === 'licensed') {
        if (licenseTypes.length === 0) continue
      }

      // Find Primary Compliance Contact from contacts (if contacts exist)
      let primaryComplianceContact = null
      if (client.contacts && Array.isArray(client.contacts)) {
        primaryComplianceContact = client.contacts.find((contact: any) =>
          contact.roles && Array.isArray(contact.roles) && contact.roles.includes('Primary Compliance Contact')
        )
      }

      // Use Primary Compliance Contact if found, otherwise fall back to primary_contact fields
      const primaryContactName = primaryComplianceContact?.name || client.primary_contact || 'N/A'
      const primaryContactEmail = primaryComplianceContact?.email || client.primary_contact_email || client.email || ''

      matchingClients.push({
        id: client.id,
        name: client.name,
        primaryContactName,
        primaryContactEmail,
        states,
        licenseTypes,
        status: client.is_active ? 'Active' : 'Inactive',
      })
    }

    // Remove duplicates (shouldn't happen, but just in case)
    const uniqueClients = Array.from(
      new Map(matchingClients.map(client => [client.id, client])).values()
    )

    console.log(`[getMatchingClientsForAlert] Returning ${uniqueClients.length} matching clients after filtering`)
    return uniqueClients
  } catch (error) {
    console.error('Error getting matching clients:', error)
    throw error
  }
}

/**
 * Create an alert and its recipients
 * If sendAt is null, the alert will be sent immediately
 */
export async function createAlertAndRecipients(
  input: CreateAlertInput
): Promise<any> {
  try {
    // Validate input
    if (!input.type) {
      throw new Error('Alert type is required')
    }
    if (!input.fromAddress) {
      throw new Error('From address is required')
    }
    if (!input.subject) {
      throw new Error('Subject is required')
    }
    if (!input.bodyText) {
      throw new Error('Body text is required')
    }
    if (!input.recipients || input.recipients.length === 0) {
      throw new Error('At least one recipient is required')
    }

    // Validate recipients
    for (const recipient of input.recipients) {
      if (!recipient.email) {
        throw new Error('Recipient email is required')
      }
      if (!Array.isArray(recipient.stateList)) {
        throw new Error('Recipient stateList must be an array')
      }
      if (!Array.isArray(recipient.licenseTypeList)) {
        throw new Error('Recipient licenseTypeList must be an array')
      }
    }

    const shouldSendNow = !input.sendAt

    console.log('Creating alert:', {
      type: input.type,
      recipientsCount: input.recipients.length,
      shouldSendNow,
    })

    const alert = await prisma.alert.create({
      data: {
        type: input.type,
        fromAddress: input.fromAddress,
        subject: input.subject,
        bodyText: input.bodyText,
        bodyHtml: input.bodyHtml,
        filters: {
          ...(input.filters || {}),
          ccInternalTeam: input.ccInternalTeam || [],
        } as any,
        sendAt: input.sendAt || null,
        status: shouldSendNow ? 'SENDING' : 'SCHEDULED',
        createdByUserId: input.createdByUserId || null,
        recipients: {
          create: input.recipients.map(recipient => ({
            clientId: recipient.clientId || null,
            contactId: recipient.contactId || null,
            email: recipient.email,
            stateList: recipient.stateList || [],
            licenseTypeList: recipient.licenseTypeList || [],
          })),
        },
      },
      include: {
        recipients: true,
      },
    })

    console.log('Alert created successfully:', alert.id)

    // If sending now, trigger email sending (non-blocking)
    if (shouldSendNow) {
      console.log(`🚀 Triggering email sending for alert ${alert.id} (async)`)
      // Send emails asynchronously (don't await to avoid blocking the response)
      // Add timeout to prevent alerts from being stuck in SENDING forever
      const emailSendingPromise = sendAlertEmails(alert.id)
      
      // Set a timeout to mark as failed if it takes too long (5 minutes)
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error('Email sending timed out after 5 minutes'))
        }, 5 * 60 * 1000) // 5 minutes
      })
      
      Promise.race([emailSendingPromise, timeoutPromise])
        .then(() => {
          console.log(`✅ Successfully sent all emails for alert ${alert.id}`)
        })
        .catch(error => {
          console.error(`❌ Error sending alert emails for alert ${alert.id}:`, error)
          console.error('Error details:', {
            message: error.message,
            stack: error.stack,
          })
          // Update alert status to FAILED if email sending fails completely
          prisma.alert.update({
            where: { id: alert.id },
            data: { status: 'FAILED' },
          }).catch((updateError: any) => {
            console.error('Failed to update alert status:', updateError)
          })
        })
    }

    return alert
  } catch (error: any) {
    console.error('Error creating alert:', error)
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
    })
    throw error
  }
}

/**
 * Send emails for an alert to all recipients
 */
export async function sendAlertEmails(alertId: string): Promise<void> {
  console.log(`📧 [sendAlertEmails] Starting for alert ${alertId}`)
  
  try {
    const alert = await prisma.alert.findUnique({
      where: { id: alertId },
      include: {
        recipients: true,
      },
    })

    if (!alert) {
      throw new Error(`Alert ${alertId} not found`)
    }

    console.log(`📋 [sendAlertEmails] Alert ${alertId} found. Status: ${alert.status}, Recipients: ${alert.recipients.length}`)

    if (alert.status === 'SENT' || alert.status === 'CANCELLED') {
      console.log(`⚠️ Alert ${alertId} is already ${alert.status}. Skipping.`)
      return // Already sent or cancelled
    }
    
    // Allow retrying FAILED or stuck SENDING alerts
    if (alert.status === 'FAILED' || alert.status === 'SENDING') {
      console.log(`🔄 Retrying alert ${alertId} with status: ${alert.status}`)
    }

    // Update status to SENDING (only if not already SENDING to avoid unnecessary DB writes)
    if (alert.status !== 'SENDING') {
      await prisma.alert.update({
        where: { id: alertId },
        data: { status: 'SENDING' },
      })
      console.log(`🔄 [sendAlertEmails] Updated alert ${alertId} status to SENDING`)
    }

    // Check if Resend is configured before proceeding
    if (!process.env.RESEND_API_KEY) {
      console.error(`❌ [sendAlertEmails] RESEND_API_KEY not configured for alert ${alertId}`)
      throw new Error('Email service not configured - RESEND_API_KEY missing')
    }
    
    console.log(`✅ [sendAlertEmails] Resend API key is configured`)
    
    const { sendComplianceAlertEmail } = await import('./alertEmailService')

    // Get client data for merge fields
    const clientIds = alert.recipients
      .map((r: any) => r.clientId)
      .filter((id: any): id is string => id !== null)

    const clients = clientIds.length > 0
      ? await prisma.clients.findMany({
          where: { id: { in: clientIds } },
          select: {
            id: true,
            name: true,
            primary_contact: true,
          },
        })
      : []

    const clientMap = new Map(clients.map((c: any) => [c.id, c]))

    // Send emails to all recipients
    console.log(`📧 Starting to send ${alert.recipients.length} emails for alert ${alertId}`)
    
    if (alert.recipients.length === 0) {
      console.warn(`⚠️ Alert ${alertId} has no recipients. Marking as SENT.`)
      const now = new Date()
      await prisma.alert.update({
        where: { id: alertId },
        data: {
          status: 'SENT',
          sentAt: now,
        },
      })
      return
    }
    
    const sendPromises = alert.recipients.map(async (recipient: any) => {
      try {
        const client: any = recipient.clientId ? clientMap.get(recipient.clientId) : null
        const clientName = client?.name || 'Valued Client'
        const primaryContactName = client?.primary_contact || recipient.email.split('@')[0]

        console.log(`📤 Sending email to ${recipient.email}...`)
        
        const result = await sendComplianceAlertEmail({
          to: recipient.email,
          from: alert.fromAddress,
          subject: alert.subject,
          bodyText: alert.bodyText,
          clientName,
          primaryContactName,
          stateList: recipient.stateList,
          licenseTypeList: recipient.licenseTypeList,
        })

        if (result.success) {
          console.log(`✅ Email sent successfully to ${recipient.email}`)
        } else {
          console.error(`❌ Failed to send email to ${recipient.email}:`, result.error)
        }

        // Update recipient status
        const recipientSentAt = result.success ? new Date() : null
        await prisma.alertRecipient.update({
          where: { id: recipient.id },
          data: {
            deliveryStatus: result.success ? 'SENT' : 'FAILED',
            deliveryError: result.error || null,
            sentAt: recipientSentAt,
          },
        })

        return result.success
      } catch (error: any) {
        console.error(`❌ Exception sending email to ${recipient.email}:`, error)
        console.error('Error details:', {
          message: error.message,
          stack: error.stack,
        })
        await prisma.alertRecipient.update({
          where: { id: recipient.id },
          data: {
            deliveryStatus: 'FAILED',
            deliveryError: error.message || 'Unknown error',
          },
        })
        return false
      }
    })

    const results = await Promise.all(sendPromises)
    const successCount = results.filter(r => r).length
    const failureCount = alert.recipients.length - successCount
    const allSucceeded = successCount === alert.recipients.length

    console.log(`📊 Email sending complete for alert ${alertId}: ${successCount} succeeded, ${failureCount} failed`)
    
    if (failureCount > 0) {
      console.error(`❌ ${failureCount} email(s) failed to send for alert ${alertId}`)
    }

    // Update alert status based on recipient delivery status
    // Re-check recipient statuses to ensure accuracy
    const updatedAlert = await prisma.alert.findUnique({
      where: { id: alertId },
      include: {
        recipients: true,
      },
    })
    
    if (!updatedAlert) {
      console.error(`❌ [sendAlertEmails] Alert ${alertId} not found when updating status`)
      return
    }
    
    const actualSentCount = updatedAlert.recipients.filter((r: any) => r.deliveryStatus === 'SENT').length
    const actualFailedCount = updatedAlert.recipients.filter((r: any) => r.deliveryStatus === 'FAILED').length
    const actualTotal = updatedAlert.recipients.length
    
    console.log(`📊 [sendAlertEmails] Actual recipient statuses: ${actualSentCount} SENT, ${actualFailedCount} FAILED out of ${actualTotal}`)
    
    // Determine final status based on actual recipient statuses
    const finalStatus = actualSentCount === actualTotal 
      ? 'SENT' 
      : actualSentCount > 0 
      ? 'SENT' // Partial success is still SENT
      : 'FAILED'
    
    const now = new Date()
    
    try {
      const updated = await prisma.alert.update({
        where: { id: alertId },
        data: {
          status: finalStatus,
          sentAt: finalStatus === 'SENT' ? now : alert.sentAt,
        },
      })
      console.log(`✅ [sendAlertEmails] Alert ${alertId} status updated to: ${finalStatus}`)
      console.log(`✅ [sendAlertEmails] Alert ${alertId} sentAt set to: ${updated.sentAt?.toISOString() || 'null'}`)
    } catch (updateError: any) {
      console.error(`❌ [sendAlertEmails] Failed to update alert ${alertId} status:`, updateError)
      console.error('Update error details:', {
        message: updateError.message,
        code: updateError.code,
        meta: updateError.meta,
      })
      // Don't throw - we still want to return success if emails were sent
    }

    // Send CC emails to internal team members if specified
    const ccInternalTeam = (alert.filters as any)?.ccInternalTeam || []
    if (ccInternalTeam.length > 0) {
      console.log(`📧 Sending CC emails to ${ccInternalTeam.length} internal team member(s) for alert ${alertId}`)
      
      const ccSendPromises = ccInternalTeam.map(async (ccEmail: string) => {
        try {
          // Use a generic client name for internal team emails
          const result = await sendComplianceAlertEmail({
            to: ccEmail,
            from: alert.fromAddress,
            subject: `[CC] ${alert.subject}`,
            bodyText: alert.bodyText,
            clientName: 'Internal Team',
            primaryContactName: ccEmail.split('@')[0] ?? ccEmail,
            stateList: [],
            licenseTypeList: [],
          })
          
          if (result.success) {
            console.log(`✅ CC email sent successfully to ${ccEmail}`)
          } else {
            console.error(`❌ Failed to send CC email to ${ccEmail}:`, result.error)
          }
        } catch (error: any) {
          console.error(`❌ Error sending CC email to ${ccEmail}:`, error.message)
        }
      })
      
      // Send CC emails in parallel (don't block on these)
      await Promise.all(ccSendPromises)
      console.log(`✅ Finished sending CC emails for alert ${alertId}`)
    }
  } catch (error: any) {
    console.error(`❌ [sendAlertEmails] Error in sendAlertEmails for alert ${alertId}:`, error)
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      stack: error.stack?.substring(0, 500),
    })
    
    // Update alert status to FAILED
    try {
      await prisma.alert.update({
        where: { id: alertId },
        data: { 
          status: 'FAILED',
          // Store error in a way we can retrieve it later if needed
        },
      })
      console.log(`✅ [sendAlertEmails] Updated alert ${alertId} status to FAILED`)
    } catch (updateError) {
      console.error(`❌ [sendAlertEmails] Failed to update alert ${alertId} status:`, updateError)
    }
    
    throw error
  }
}

/**
 * List alerts with filters
 */
export async function listAlerts(params: ListAlertsParams): Promise<any[]> {
  try {
    const where: any = {}

    if (params.search) {
      where.OR = [
        { subject: { contains: params.search, mode: 'insensitive' } },
        { bodyText: { contains: params.search, mode: 'insensitive' } },
      ]
    }

    if (params.alertType) {
      where.type = params.alertType
    }

    if (params.status) {
      where.status = params.status
    }

    if (params.dateRangeStart || params.dateRangeEnd) {
      where.createdAt = {}
      if (params.dateRangeStart) {
        where.createdAt.gte = params.dateRangeStart
      }
      if (params.dateRangeEnd) {
        where.createdAt.lte = params.dateRangeEnd
      }
    }

    const alerts = await prisma.alert.findMany({
      where,
      include: {
        recipients: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Transform to include recipient count and audience summary
    return alerts.map((alert: any) => ({
      ...alert,
      recipientsCount: alert.recipients.length,
      audienceSummary: generateAudienceSummary(alert),
    }))
  } catch (error) {
    console.error('Error listing alerts:', error)
    throw error
  }
}

/**
 * Get alert details by ID
 */
export async function getAlertDetails(alertId: string): Promise<any> {
  try {
    const alert = await prisma.alert.findUnique({
      where: { id: alertId },
      include: {
        recipients: true,
      },
    })

    if (!alert) {
      throw new Error('Alert not found')
    }

    return alert
  } catch (error) {
    console.error('Error getting alert details:', error)
    throw error
  }
}

/**
 * Generate audience summary from alert filters
 */
function generateAudienceSummary(alert: any): string {
  const filters = alert.filters as any
  if (!filters) return 'Unknown'

  if (filters.alertType === 'state' && filters.states) {
    const states = Array.isArray(filters.states) ? filters.states.join(', ') : filters.states
    const licenseTypes = filters.licenseTypes && Array.isArray(filters.licenseTypes)
      ? filters.licenseTypes.join(', ')
      : ''
    return licenseTypes ? `${states} - ${licenseTypes}` : states
  }

  if (filters.alertType === 'licenseType' && filters.licenseTypes) {
    const licenseTypes = Array.isArray(filters.licenseTypes) ? filters.licenseTypes.join(', ') : filters.licenseTypes
    return licenseTypes
  }

  if (filters.alertType === 'general') {
    if (filters.generalScope === 'allActive') return 'All Active Clients'
    if (filters.generalScope === 'licensed') return 'Clients with Any State License'
    if (filters.generalScope === 'custom') return 'Custom Selection'
  }

  return 'Unknown'
}

/**
 * Send test email
 * Uses Resend for email delivery
 */
export async function sendTestEmail(
  email: string,
  subject: string,
  bodyText: string,
  bodyHtml?: string
): Promise<{ success: boolean; error?: string }> {
  const { sendTestEmail: sendTest } = await import('./alertEmailService')
  return sendTest({
    to: email,
    from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
    subject,
    bodyText,
  })
}

