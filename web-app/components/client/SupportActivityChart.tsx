'use client'

import React, { useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { formatQueueForClient } from '@/lib/tickets/client-status-mapping'

interface ActivityData {
  month: string
  count: number
  byCategory: Record<string, number> // Dynamic category keys (service IDs)
}

interface SupportActivityChartProps {
  data: ActivityData[]
}

const CHART_COLORS = [
  '#3b82f6', // blue - HELPDESK
  '#10b981', // green - LICENSING
  '#f59e0b', // amber - COMPLIANCE
  '#ef4444', // red - BILLING
  '#8b5cf6', // purple - OTHER
]

const CATEGORY_KEYS = ['HELPDESK', 'LICENSING', 'COMPLIANCE', 'BILLING', 'OTHER'] as const

/**
 * Map service ID to high-level category
 */
function mapServiceToCategory(serviceId: string): typeof CATEGORY_KEYS[number] {
  // Special category
  if (serviceId === 'BILLING') {
    return 'BILLING'
  }

  // Licensing services
  if (serviceId === 'company-licensing' || serviceId === 'mlo-licensing') {
    return 'LICENSING'
  }

  // Compliance services
  const complianceServices = [
    'compliance-huddle',
    'compliance-committee',
    'policies-procedures',
    'examinations',
    'audit-hound',
    'bsa-risk',
    'bond-audit',
    'it-security-risk',
    'glba-it-security',
    'bsa-aml-ofac-audit',
    'training-audit',
    'mlo-compensation-audit',
    'i9-audit',
    'compliance-blueprint',
    'consumer-complaint-program-review',
    'suspicious-activity-tracker',
    'consumer-complaint-tracker',
    'vendor-management-tool',
  ]
  if (complianceServices.includes(serviceId)) {
    return 'COMPLIANCE'
  }

  // Helpdesk (general services)
  if (serviceId === 'additional-services' || serviceId === 'unknown') {
    return 'HELPDESK'
  }

  // Default to OTHER for any unrecognized services
  return 'OTHER'
}

export default function SupportActivityChart({ data }: SupportActivityChartProps) {
  // Transform data to flatten nested structure and aggregate by category
  const transformedData = useMemo(() => {
    if (!data || data.length === 0) {
      return []
    }

    return data.map((item) => {
      // Initialize category counts
      const categoryCounts: Record<string, number> = {
        HELPDESK: 0,
        LICENSING: 0,
        COMPLIANCE: 0,
        BILLING: 0,
        OTHER: 0,
      }

      // Aggregate counts by mapping service IDs to categories
      Object.entries(item.byCategory || {}).forEach(([serviceId, count]) => {
        const category = mapServiceToCategory(serviceId)
        categoryCounts[category] = (categoryCounts[category] || 0) + count
      })

      // Return flattened structure for Recharts
      return {
        month: item.month,
        count: item.count,
        HELPDESK: categoryCounts.HELPDESK,
        LICENSING: categoryCounts.LICENSING,
        COMPLIANCE: categoryCounts.COMPLIANCE,
        BILLING: categoryCounts.BILLING,
        OTHER: categoryCounts.OTHER,
      }
    })
  }, [data])

  if (!transformedData || transformedData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p>No activity data available</p>
      </div>
    )
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={transformedData}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-gray-300 dark:stroke-gray-700" />
          <XAxis
            dataKey="month"
            className="text-gray-600 dark:text-gray-400"
            tick={{ fill: 'currentColor', fontSize: 12 }}
          />
          <YAxis
            className="text-gray-600 dark:text-gray-400"
            tick={{ fill: 'currentColor', fontSize: 12 }}
            label={{ value: 'Number of Cases', angle: -90, position: 'insideLeft', fill: 'currentColor' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--tw-color-gray-800)',
              border: '1px solid var(--tw-color-gray-700)',
              borderRadius: '0.5rem',
            }}
            labelStyle={{ color: 'var(--tw-color-gray-200)' }}
          />
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="line"
          />
          {CATEGORY_KEYS.map((category, index) => (
            <Line
              key={category}
              type="monotone"
              dataKey={category}
              name={formatQueueForClient(category)}
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth={2}
              dot={{ r: 4 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}




