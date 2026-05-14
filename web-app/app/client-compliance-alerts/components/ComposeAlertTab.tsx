'use client'

import { useState, useEffect } from 'react'
import SelectAudienceCard from './SelectAudienceCard'
import ComposeEmailCard from './ComposeEmailCard'
import ReviewSendCard from './ReviewSendCard'

export interface MatchingClient {
  id: string
  name: string
  primaryContactName: string
  primaryContactEmail: string
  states: string[]
  licenseTypes: string[]
  status: string
  isSelected?: boolean
}

export interface AlertFormData {
  alertType: 'state' | 'licenseType' | 'general'
  states: string[]
  licenseTypes: string[]
  onlyActiveClients: boolean
  onlyActiveLicensesInSelectedStates: boolean
  onlyComplianceSubscription: boolean
  generalScope?: 'allActive' | 'licensed' | 'custom'
  customClientIds?: string[]
  fromAddress: string
  subject: string
  bodyText: string
  bodyHtml?: string
  sendTiming: 'now' | 'later'
  sendDate?: string
  sendTime?: string
  testEmail?: string
  ccInternalTeam?: string[]
  complianceConfirmed: boolean
  selectedRecipients: MatchingClient[]
}

interface ComposeAlertTabProps {
  onAlertSent?: () => void
}

export default function ComposeAlertTab({ onAlertSent }: ComposeAlertTabProps) {
  const [formData, setFormData] = useState<AlertFormData>({
    alertType: 'state',
    states: [],
    licenseTypes: [],
    onlyActiveClients: false,
    onlyActiveLicensesInSelectedStates: false,
    onlyComplianceSubscription: false,
    fromAddress: 'compliance@easeca.com',
    subject: '',
    bodyText: '',
    sendTiming: 'now',
    complianceConfirmed: false,
    selectedRecipients: [],
    ccInternalTeam: [],
  })

  const [matchingClients, setMatchingClients] = useState<MatchingClient[]>([])

  // Fetch matching clients when filters change
  useEffect(() => {
    const fetchMatchingClients = async () => {
      try {
        const response = await fetch('/api/client-compliance-alerts/matching-clients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            alertType: formData.alertType.toUpperCase().replace('TYPE', '_TYPE'),
            states: formData.states,
            licenseTypes: formData.licenseTypes,
            onlyActiveClients: formData.onlyActiveClients,
            onlyActiveLicensesInSelectedStates: formData.onlyActiveLicensesInSelectedStates,
            onlyComplianceSubscription: formData.onlyComplianceSubscription,
            generalScope: formData.generalScope,
            customClientIds: formData.customClientIds,
          }),
        })
        if (response.ok) {
          const data = await response.json()
          console.log(`[ComposeAlertTab] Received ${data.clients?.length || 0} matching clients from API`)
          setMatchingClients(data.clients || [])
        } else {
          const errorData = await response.json().catch(() => ({}))
          console.error('Error fetching matching clients:', errorData)
          // Don't use dummy data - show empty or error state
          setMatchingClients([])
        }
      } catch (error) {
        console.error('Error fetching matching clients:', error)
        // Don't use dummy data - show empty state
        setMatchingClients([])
      }
    }

    fetchMatchingClients()
  }, [
    formData.alertType,
    formData.states,
    formData.licenseTypes,
    formData.onlyActiveClients,
    formData.onlyActiveLicensesInSelectedStates,
    formData.onlyComplianceSubscription,
    formData.generalScope,
    formData.customClientIds,
  ])

  // Update selected recipients when matching clients change
  useEffect(() => {
    const selected = matchingClients.filter(c => c.isSelected)
    setFormData(prev => ({ ...prev, selectedRecipients: selected }))
  }, [matchingClients])

  const getDummyClients = (): MatchingClient[] => {
    return [
      {
        id: '1',
        name: 'ABC Mortgage',
        primaryContactName: 'John Doe',
        primaryContactEmail: 'john@abcmortgage.com',
        states: ['CA', 'TX', 'FL'],
        licenseTypes: ['Mortgage Broker', 'Mortgage Lender'],
        status: 'Active',
        isSelected: true,
      },
      {
        id: '2',
        name: 'XYZ Lending',
        primaryContactName: 'Jane Smith',
        primaryContactEmail: 'jane@xyzlending.com',
        states: ['NY', 'CA'],
        licenseTypes: ['Mortgage Lender'],
        status: 'Active',
        isSelected: true,
      },
      {
        id: '3',
        name: 'Premier Financial',
        primaryContactName: 'Bob Johnson',
        primaryContactEmail: 'bob@premierfinancial.com',
        states: ['TX', 'FL', 'GA'],
        licenseTypes: ['Mortgage Broker'],
        status: 'Active',
        isSelected: false,
      },
    ]
  }

  const updateFormData = (updates: Partial<AlertFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }))
  }

  const updateMatchingClients = (updates: MatchingClient[]) => {
    setMatchingClients(updates)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <SelectAudienceCard
        formData={formData}
        matchingClients={matchingClients}
        updateFormData={updateFormData}
        updateMatchingClients={updateMatchingClients}
      />
      <ComposeEmailCard
        formData={formData}
        updateFormData={updateFormData}
      />
      <ReviewSendCard
        formData={formData}
        matchingClients={matchingClients}
        updateFormData={updateFormData}
        onAlertSent={onAlertSent}
      />
    </div>
  )
}

