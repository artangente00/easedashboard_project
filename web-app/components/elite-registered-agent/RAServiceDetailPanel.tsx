'use client'

import React from 'react'
import { X, Calendar, DollarSign, FileText } from 'lucide-react'
import type { RAAnnualService, ComplianceEvent } from '@/lib/types/elite-registered-agent'
import { generateComplianceEventsForRAService } from '@/lib/elite-registered-agent/ra-service-helpers'
import { getPeriodicReportRule } from '@/lib/elite-registered-agent/mock-data'

interface RAServiceDetailPanelProps {
  raService: RAAnnualService
  onClose: () => void
}

export default function RAServiceDetailPanel({
  raService,
  onClose,
}: RAServiceDetailPanelProps) {
  const rule = getPeriodicReportRule(raService.jurisdiction, raService.entityType)
  const today = new Date()
  const complianceEvents = generateComplianceEventsForRAService(raService, rule, today)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: raService.currency || 'USD',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'Inactive':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
      case 'Cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  const getEventStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Upcoming':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'In Preparation':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'Submitted':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      case 'Filed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'Cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  const getEventIcon = (eventType: string) => {
    return eventType === 'RA_ANNUAL_FEE' ? DollarSign : FileText
  }

  const getEventDescription = (event: ComplianceEvent) => {
    if (event.eventType === 'RA_ANNUAL_FEE') {
      return `Annual Registered Agent fee for ${raService.jurisdiction}`
    } else {
      return `Periodic report filing requirement for ${raService.jurisdiction}`
    }
  }

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-2xl bg-white dark:bg-gray-800 shadow-xl z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {raService.entityName}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {raService.entityType} • {raService.jurisdiction}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          aria-label="Close panel"
        >
          <X className="w-6 h-6 text-gray-500 dark:text-gray-400" />
        </button>
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Summary Section */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Summary
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Status
                </span>
              </div>
              <span
                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(
                  raService.status
                )}`}
              >
                {raService.status}
              </span>
            </div>

            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Annual RA Fee
                </span>
              </div>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {formatCurrency(raService.annualFee)}
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Next RA Billing Date
                </span>
              </div>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {formatDate(raService.nextRABillingDate)}
              </p>
            </div>

            {raService.nextPeriodicReportDueDate && (
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Next Periodic Report Due Date
                  </span>
                </div>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {formatDate(raService.nextPeriodicReportDueDate)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Timeline Section */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Upcoming Timeline
          </h3>
          <div className="space-y-4">
            {complianceEvents.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                No upcoming events
              </p>
            ) : (
              complianceEvents.map((event, index) => {
                const Icon = getEventIcon(event.eventType)
                const isPast = new Date(event.dueDate) < today

                return (
                  <div
                    key={event.id}
                    className="flex gap-4 pb-4 border-b border-gray-200 dark:border-gray-700 last:border-0"
                  >
                    <div className="flex-shrink-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          isPast
                            ? 'bg-gray-200 dark:bg-gray-700'
                            : 'bg-blue-100 dark:bg-blue-900'
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 ${
                            isPast
                              ? 'text-gray-500 dark:text-gray-400'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        />
                      </div>
                      {index < complianceEvents.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-200 dark:bg-gray-700 mx-auto mt-2"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-1">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                          {event.title}
                        </h4>
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${getEventStatusBadgeClass(
                            event.status
                          )}`}
                        >
                          {event.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {getEventDescription(event)}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <Calendar className="w-3 h-3" />
                        <span>Due: {formatDate(event.dueDate)}</span>
                      </div>
                      {event.linkedEventId && (
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                          Linked to related event
                        </p>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}





