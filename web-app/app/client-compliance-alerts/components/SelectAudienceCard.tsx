'use client'

import { useState } from 'react'
import { AlertFormData, MatchingClient } from './ComposeAlertTab'
import { LICENSE_TYPE_LABELS } from '@/lib/licenseTypes'
import MultiSelect from './MultiSelect'
import ClientMultiSelect from './ClientMultiSelect'

interface SelectAudienceCardProps {
  formData: AlertFormData
  matchingClients: MatchingClient[]
  updateFormData: (updates: Partial<AlertFormData>) => void
  updateMatchingClients: (clients: MatchingClient[]) => void
}

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
]

export default function SelectAudienceCard({
  formData,
  matchingClients,
  updateFormData,
  updateMatchingClients,
}: SelectAudienceCardProps) {
  const [showExcluded, setShowExcluded] = useState(false)

  const handleAlertTypeChange = (type: 'state' | 'licenseType' | 'general') => {
    updateFormData({
      alertType: type,
      states: [],
      licenseTypes: [],
      generalScope: type === 'general' ? 'allActive' : undefined,
      customClientIds: [],
    })
  }

  const toggleClientSelection = (clientId: string) => {
    const updated = matchingClients.map(client =>
      client.id === clientId ? { ...client, isSelected: !client.isSelected } : client
    )
    updateMatchingClients(updated)
  }

  const selectedCount = matchingClients.filter(c => c.isSelected).length

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          Step 1: Select Audience
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Filter clients by state and license type to determine who will receive this alert.
        </p>
      </div>

      {/* Alert Type Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Alert Type
        </label>
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="alertType"
              value="state"
              checked={formData.alertType === 'state'}
              onChange={() => handleAlertTypeChange('state')}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">State-Based Alert</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="alertType"
              value="licenseType"
              checked={formData.alertType === 'licenseType'}
              onChange={() => handleAlertTypeChange('licenseType')}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">License-Type-Based Alert</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="alertType"
              value="general"
              checked={formData.alertType === 'general'}
              onChange={() => handleAlertTypeChange('general')}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">General Alert</span>
          </label>
        </div>
      </div>

      {/* Conditional Filter Controls */}
      {formData.alertType === 'state' && (
        <div className="space-y-4 mb-6">
          <div>
            <MultiSelect
              label="States"
              options={US_STATES}
              selected={formData.states}
              onChange={(selected) => updateFormData({ states: selected })}
              placeholder="Select one or more states"
              searchable={true}
            />
          </div>
          <div>
            <MultiSelect
              label="License Types (Optional)"
              options={LICENSE_TYPE_LABELS}
              selected={formData.licenseTypes}
              onChange={(selected) => updateFormData({ licenseTypes: selected })}
              placeholder="Filter by license type (optional)"
              searchable={true}
            />
          </div>
        </div>
      )}

      {formData.alertType === 'licenseType' && (
        <div className="space-y-4 mb-6">
          <MultiSelect
            label="License Types"
            options={LICENSE_TYPE_LABELS}
            selected={formData.licenseTypes}
            onChange={(selected) => updateFormData({ licenseTypes: selected })}
            placeholder="Select license types"
            required={true}
            searchable={true}
          />
          <MultiSelect
            label="States (Optional)"
            options={US_STATES}
            selected={formData.states}
            onChange={(selected) => updateFormData({ states: selected })}
            placeholder="Limit to specific states (optional)"
            searchable={true}
          />
        </div>
      )}

      {formData.alertType === 'general' && (
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              General Scope
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="generalScope"
                  value="allActive"
                  checked={formData.generalScope === 'allActive'}
                  onChange={() => updateFormData({ generalScope: 'allActive' })}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">All active clients</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="generalScope"
                  value="licensed"
                  checked={formData.generalScope === 'licensed'}
                  onChange={() => updateFormData({ generalScope: 'licensed' })}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Clients with any state license</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="generalScope"
                  value="custom"
                  checked={formData.generalScope === 'custom'}
                  onChange={() => updateFormData({ generalScope: 'custom' })}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Custom client selection</span>
              </label>
            </div>
          </div>
          {formData.generalScope === 'custom' && (
            <div>
              <ClientMultiSelect
                label="Clients"
                selectedClientIds={formData.customClientIds || []}
                onChange={(clientIds) => updateFormData({ customClientIds: clientIds })}
                placeholder="Search and select clients..."
                required={formData.generalScope === 'custom'}
              />
            </div>
          )}
        </div>
      )}

      {/* Checkboxes */}
      <div className="space-y-2 mb-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.onlyActiveClients}
            onChange={(e) => updateFormData({ onlyActiveClients: e.target.checked })}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Include only active clients</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.onlyActiveLicensesInSelectedStates}
            onChange={(e) => updateFormData({ onlyActiveLicensesInSelectedStates: e.target.checked })}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Include only clients with active licenses in selected states
          </span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.onlyComplianceSubscription}
            onChange={(e) => updateFormData({ onlyComplianceSubscription: e.target.checked })}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Include only clients with Compliance Subscription
          </span>
        </label>
      </div>

      {/* Audience Preview Table */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Matching Clients
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            These clients will receive this alert based on your selected filters.
          </p>
        </div>

        {matchingClients.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            {formData.states.length === 0 && formData.licenseTypes.length === 0 && !formData.generalScope
              ? 'Start by selecting an alert type and filters to view matching clients.'
              : 'No clients match the selected filters. Adjust your filters to widen the audience.'}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-2 px-3">
                      <input
                        type="checkbox"
                        checked={matchingClients.every(c => c.isSelected)}
                        onChange={(e) => {
                          const updated = matchingClients.map(c => ({ ...c, isSelected: e.target.checked }))
                          updateMatchingClients(updated)
                        }}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                    </th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Client Name</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Primary Contact</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Primary Contact Email</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">States</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">License Types</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {matchingClients.map((client) => (
                    <tr
                      key={client.id}
                      className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <td className="py-2 px-3">
                        <input
                          type="checkbox"
                          checked={client.isSelected || false}
                          onChange={() => toggleClientSelection(client.id)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                      </td>
                      <td className="py-2 px-3 text-gray-900 dark:text-white">{client.name}</td>
                      <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{client.primaryContactName}</td>
                      <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{client.primaryContactEmail}</td>
                      <td className="py-2 px-3 text-gray-700 dark:text-gray-300">
                        {client.states.join(', ')}
                      </td>
                      <td className="py-2 px-3 text-gray-700 dark:text-gray-300">
                        {client.licenseTypes.join(', ')}
                      </td>
                      <td className="py-2 px-3">
                        <span className={`px-2 py-1 rounded text-xs ${
                          client.status === 'Active'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {client.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Selected recipients: {selectedCount} clients
              </span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showExcluded}
                  onChange={(e) => setShowExcluded(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Show excluded clients</span>
              </label>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

