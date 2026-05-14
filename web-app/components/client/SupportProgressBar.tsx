'use client'

import React from 'react'
import { Check } from 'lucide-react'
import { getStatusProgressStep, getProgressSteps, type ProgressStep } from '@/lib/tickets/client-status-mapping'
import type { TicketStatus } from '@/lib/tickets/domain/ticket.types'

interface SupportProgressBarProps {
  status: TicketStatus
  firstResponseAt: string | null
}

export default function SupportProgressBar({ status, firstResponseAt }: SupportProgressBarProps) {
  const currentStep = getStatusProgressStep(status, firstResponseAt)
  const steps = getProgressSteps()
  const currentIndex = steps.indexOf(currentStep)
  const totalSteps = steps.length

  // Calculate progress percentage
  const progress = ((currentIndex + 1) / totalSteps) * 100

  return (
    <div className="w-full py-4">
      {/* Progress Bar */}
      <div className="relative h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-4">
        {/* Filled portion */}
        <div
          className="absolute left-0 top-0 h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500 ease-out rounded-full"
          style={{ width: `${progress}%` }}
        />
        {/* Segments */}
        <div className="absolute inset-0 flex">
          {steps.map((_, index) => {
            const segmentWidth = 100 / totalSteps
            const isCompleted = index < currentIndex
            const isCurrent = index === currentIndex
            
            return (
              <div
                key={index}
                className="h-full border-r border-white dark:border-gray-800 last:border-r-0"
                style={{ width: `${segmentWidth}%` }}
              >
                {isCompleted && (
                  <div className="h-full bg-green-500 opacity-80" />
                )}
                {isCurrent && (
                  <div className="h-full bg-blue-600 animate-pulse" />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Step Labels */}
      <div className="flex justify-between items-start">
        {steps.map((step, index) => {
          const isCompleted = index < currentIndex
          const isCurrent = index === currentIndex
          const isUpcoming = index > currentIndex

          return (
            <div
              key={step}
              className="flex flex-col items-center flex-1 max-w-[16.66%]"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                  isCompleted
                    ? 'bg-green-500 text-white shadow-md'
                    : isCurrent
                    ? 'bg-blue-600 text-white shadow-lg ring-2 ring-blue-300 dark:ring-blue-700'
                    : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={`mt-2 text-xs font-medium text-center leading-tight ${
                  isCurrent
                    ? 'text-blue-600 dark:text-blue-400 font-semibold'
                    : isCompleted
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {step}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}



