/**
 * Notification system — stubbed pending FastAPI migration
 * All functions are no-ops to prevent prisma null crashes
 */

export interface CreateNotificationInput {
  userId: string
  type: 'TASK_ASSIGNED' | 'TASK_UPDATED' | 'TASK_COMMENT' | 'TASK_COMPLETED' | 'GENERAL'
  title: string
  message: string
  link?: string
  metadata?: Record<string, any>
}

export async function createNotification(_input: CreateNotificationInput): Promise<string | null> {
  return null
}

export async function getUserEmail(_userId: string): Promise<string | null> {
  return null
}

export async function getUserName(_userId: string): Promise<string | null> {
  return null
}

export async function markNotificationRead(_notificationId: string): Promise<void> {}

export async function getUnreadCount(_userId: string): Promise<number> {
  return 0
}
