/**
 * Email notifications for task assignments
 * Uses Resend for email delivery
 */

import { Resend } from 'resend'
import { getUserEmail, getUserName } from './notifications'

// Lazy initialization of Resend client
let resend: Resend | null = null

function getResendClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) {
    return null
  }
  
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY)
  }
  
  return resend
}

export interface TaskAssignmentEmailData {
  assigneeId: string // Database user ID
  taskName: string
  taskId: string
  assignerName?: string
  projectName?: string
  clientName?: string
  dueDate?: Date | string | null
  priority?: string
  details?: string | null
  taskUrl?: string
}

/**
 * Send email notification when a task is assigned
 */
export async function sendTaskAssignmentEmail(data: TaskAssignmentEmailData): Promise<boolean> {
  try {
    const client = getResendClient()
    if (!client) {
      console.warn('[sendTaskAssignmentEmail] RESEND_API_KEY not set. Email will not be sent.')
      return false
    }

    // Get assignee email and name
    const assigneeEmail = await getUserEmail(data.assigneeId)
    if (!assigneeEmail) {
      console.warn(`[sendTaskAssignmentEmail] Could not find email for user ${data.assigneeId}`)
      return false
    }

    const assigneeName = await getUserName(data.assigneeId) || 'there'
    const assignerName = data.assignerName || 'A team member'
    
    const fromEmail = process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM || 'noreply@easeca.com'
    const appName = 'EASE Dashboard'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ease-dashboard-eta.vercel.app'
    const taskUrl = data.taskUrl || `${appUrl}/tasks/${data.taskId}`
    
    // Format due date
    let dueDateText = ''
    if (data.dueDate) {
      const dueDate = typeof data.dueDate === 'string' ? new Date(data.dueDate) : data.dueDate
      dueDateText = dueDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    }

    // Format priority
    const priorityLabels: Record<string, string> = {
      'LOW': 'Low',
      'MEDIUM': 'Medium',
      'HIGH': 'High',
      'CRITICAL': 'Critical',
    }
    const priorityText = data.priority ? priorityLabels[data.priority] || data.priority : 'Not set'

    // Build context text
    let contextText = ''
    if (data.projectName) {
      contextText = `in project "${data.projectName}"`
    } else if (data.clientName) {
      contextText = `for client "${data.clientName}"`
    }

    const { error } = await client.emails.send({
      from: fromEmail,
      to: assigneeEmail,
      subject: `New Task Assigned: ${data.taskName}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>New Task Assigned</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #035F9E; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 28px;">New Task Assigned</h1>
            </div>
            
            <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; margin-bottom: 20px;">Hello ${assigneeName},</p>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                <strong>${assignerName}</strong> has assigned you a new task${contextText ? ` ${contextText}` : ''}:
              </p>
              
              <div style="background: #f9fafb; border: 2px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h2 style="margin: 0 0 15px 0; font-size: 20px; color: #1f2937;">${data.taskName}</h2>
                
                ${data.details ? `
                  <p style="margin: 15px 0; color: #4b5563; font-size: 14px;">
                    ${data.details}
                  </p>
                ` : ''}
                
                <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #e5e7eb;">
                  ${dueDateText ? `
                    <p style="margin: 5px 0; font-size: 14px; color: #6b7280;">
                      <strong style="color: #374151;">Due Date:</strong> ${dueDateText}
                    </p>
                  ` : ''}
                  
                  <p style="margin: 5px 0; font-size: 14px; color: #6b7280;">
                    <strong style="color: #374151;">Priority:</strong> ${priorityText}
                  </p>
                </div>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${taskUrl}" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  View Task
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
                You can view and manage this task in the ${appName} application.
              </p>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 10px;">
                Best regards,<br>
                <strong>${appName} Team</strong>
              </p>
            </div>
          </body>
        </html>
      `,
      text: `
New Task Assigned

Hello ${assigneeName},

${assignerName} has assigned you a new task${contextText ? ` ${contextText}` : ''}:

${data.taskName}

${data.details ? `${data.details}\n\n` : ''}${dueDateText ? `Due Date: ${dueDateText}\n` : ''}Priority: ${priorityText}

View task: ${taskUrl}

You can view and manage this task in the ${appName} application.

Best regards,
${appName} Team
      `,
    })

    if (error) {
      console.error('[sendTaskAssignmentEmail] Error sending email:', error)
      return false
    }

    console.log(`[sendTaskAssignmentEmail] Task assignment email sent successfully to ${assigneeEmail}`)
    return true
  } catch (error) {
    console.error('[sendTaskAssignmentEmail] Exception sending email:', error)
    return false
  }
}
