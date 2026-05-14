'use client'

import React from 'react'
import { useAuth } from '@/context/AuthContext'

interface StatusCounts {
  open: number
  inProgress: number
  waitingOnYou: number
  submitted: number
  closed: number
}

interface SupportStatusPanelProps {
  statusCounts: StatusCounts
  onStatusClick?: (status: string) => void
}

export default function SupportStatusPanel({ statusCounts, onStatusClick }: SupportStatusPanelProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const statusItems = [
    {
      label: 'Open (All)',
      value: statusCounts.open,
      color: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      key: 'open'
    },
    {
      label: 'In Progress',
      value: statusCounts.inProgress,
      color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      key: 'inProgress'
    },
    {
      label: 'Waiting on You',
      value: statusCounts.waitingOnYou,
      color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      key: 'waitingOnYou'
    },
    {
      label: 'Submitted',
      value: statusCounts.submitted,
      color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      key: 'submitted'
    },
    {
      label: 'Closed',
      value: statusCounts.closed,
      color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      key: 'closed'
    }
  ]

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Case Summary Status
      </h3>
      <div className="space-y-3">
        {statusItems.map((item) => (
          <button
            key={item.key}
            onClick={() => !isClientViewer && onStatusClick?.(item.key)}
            disabled={isClientViewer}
            className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors ${
              onStatusClick && !isClientViewer ? 'hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer' : ''
            } ${isClientViewer ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {item.label}
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${item.color}`}>
              {item.value}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}



