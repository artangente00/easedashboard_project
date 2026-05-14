'use client'

import { Users, AlertCircle } from 'lucide-react'

interface Notification {
  id: string
  message: string
  action: string
  icon: typeof Users
}

interface NotificationsCenterProps {
  notifications: Notification[]
}

export default function NotificationsCenter({ notifications }: NotificationsCenterProps) {
  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notifications Center</h3>
      <div className="space-y-3">
        {notifications.map((notification) => {
          const Icon = notification.icon
          return (
            <div
              key={notification.id}
              className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                <Icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                <span className="text-sm text-gray-700 dark:text-gray-300">{notification.message}</span>
              </div>
              <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
                {notification.action}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
