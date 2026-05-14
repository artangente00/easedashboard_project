'use client'

import { useState, useEffect } from 'react'
import { allServicesList } from '@/components/client/servicesData'

interface OnboardingStepServicesProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

export default function OnboardingStepServices({
  clientId,
  data,
  onChange,
}: OnboardingStepServicesProps) {
  const [selectedServices, setSelectedServices] = useState<string[]>(
    data?.serviceIds || []
  )

  // Update when data changes (e.g., when resuming onboarding)
  useEffect(() => {
    if (data?.serviceIds) {
      setSelectedServices(data.serviceIds)
    }
  }, [data])

  const handleServiceToggle = (serviceId: string) => {
    const newSelection = selectedServices.includes(serviceId)
      ? selectedServices.filter((id) => id !== serviceId)
      : [...selectedServices, serviceId]
    setSelectedServices(newSelection)
    onChange({ serviceIds: newSelection })
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Select Services
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Choose which services this client will be using. You can update this later.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {allServicesList.map((service) => (
          <label
            key={service.id}
            className={`flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-colors ${
              selectedServices.includes(service.id)
                ? 'border-[#035F9E] bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <input
              type="checkbox"
              checked={selectedServices.includes(service.id)}
              onChange={() => handleServiceToggle(service.id)}
              className="mt-1 w-4 h-4 text-[#035F9E] border-gray-300 rounded focus:ring-[#035F9E]"
            />
            <div className="flex-1">
              <div className="font-medium text-gray-900 dark:text-white">
                {service.name}
              </div>
              {service.description && (
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {service.description}
                </div>
              )}
            </div>
          </label>
        ))}
      </div>
    </div>
  )
}

