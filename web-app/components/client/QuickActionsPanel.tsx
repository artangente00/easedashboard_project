'use client'

import { useState } from 'react'
import {
  FileText,
  Package,
  AlertTriangle,
  MessageSquare,
  Building2,
  ClipboardCheck,
  X,
} from 'lucide-react'
import NewTicketModal from '@/components/tickets/NewTicketModal'
import SuspiciousActivityDetailView from '@/components/tools/SuspiciousActivityDetailView'
import ConsumerComplaintDetailView from '@/components/tools/ConsumerComplaintDetailView'
import AddLicenseOrderModal from './modals/AddLicenseOrderModal'
import AddVendorModal from './modals/AddVendorModal'
import AddExamModal from './modals/AddExamModal'

interface QuickActionsPanelProps {
  clientId: string
  onActionComplete?: () => void
}

interface QuickAction {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  buttonType: 'primary' | 'secondary' | 'alert'
  color: string
}

const quickActions: QuickAction[] = [
  {
    id: 'company-license',
    label: 'Request a New Company License',
    icon: FileText,
    buttonType: 'primary',
    color: 'blue',
  },
  {
    id: 'service-order',
    label: 'Request a New Service Order',
    icon: Package,
    buttonType: 'primary',
    color: 'purple',
  },
  {
    id: 'suspicious-activity',
    label: 'Log a Suspicious Activity',
    icon: AlertTriangle,
    buttonType: 'alert',
    color: 'red',
  },
  {
    id: 'complaint',
    label: 'Log a Complaint',
    icon: MessageSquare,
    buttonType: 'alert',
    color: 'orange',
  },
  {
    id: 'vendor',
    label: 'Add a New Vendor',
    icon: Building2,
    buttonType: 'secondary',
    color: 'green',
  },
  {
    id: 'exam',
    label: 'Add a New Exam',
    icon: ClipboardCheck,
    buttonType: 'secondary',
    color: 'indigo',
  },
]

export default function QuickActionsPanel({ clientId, onActionComplete }: QuickActionsPanelProps) {
  const [activeModal, setActiveModal] = useState<string | null>(null)

  const handleActionClick = (actionId: string) => {
    setActiveModal(actionId)
  }

  const handleClose = () => {
    setActiveModal(null)
  }

  const handleSuccess = () => {
    handleClose()
    if (onActionComplete) {
      onActionComplete()
    }
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 h-full">
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Quick Actions</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Quickly access common workflows and requests
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon
            
            // Determine button styles based on type
            let buttonClasses = ''
            let iconClasses = ''
            
            if (action.buttonType === 'primary') {
              // Primary buttons: solid background, white text
              if (action.color === 'blue') {
                buttonClasses = `
                  bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700
                  text-white shadow-md hover:shadow-lg
                `
                iconClasses = 'text-white'
              } else if (action.color === 'purple') {
                buttonClasses = `
                  bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-700
                  text-white shadow-md hover:shadow-lg
                `
                iconClasses = 'text-white'
              }
            } else if (action.buttonType === 'secondary') {
              // Secondary buttons: tinted background, dark text
              if (action.color === 'green') {
                buttonClasses = `
                  bg-green-50 hover:bg-green-100 dark:bg-green-900/30 dark:hover:bg-green-900/40
                  text-green-700 dark:text-green-300
                  border border-green-200 dark:border-green-800
                  shadow-sm hover:shadow-md
                `
                iconClasses = 'text-green-600 dark:text-green-400'
              } else if (action.color === 'indigo') {
                buttonClasses = `
                  bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/40
                  text-indigo-700 dark:text-indigo-300
                  border border-indigo-200 dark:border-indigo-800
                  shadow-sm hover:shadow-md
                `
                iconClasses = 'text-indigo-600 dark:text-indigo-400'
              }
            } else if (action.buttonType === 'alert') {
              // Alert buttons: warning colors, stronger shadow
              if (action.color === 'red') {
                buttonClasses = `
                  bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700
                  text-white shadow-lg hover:shadow-xl
                `
                iconClasses = 'text-white'
              } else if (action.color === 'orange') {
                buttonClasses = `
                  bg-orange-600 hover:bg-orange-700 dark:bg-orange-600 dark:hover:bg-orange-700
                  text-white shadow-lg hover:shadow-xl
                `
                iconClasses = 'text-white'
              }
            }
            
            return (
              <button
                key={action.id}
                onClick={() => handleActionClick(action.id)}
                className={`
                  flex items-center justify-center gap-3 px-6 py-4 rounded-lg
                  font-semibold text-sm
                  transition-all duration-200
                  hover:scale-[1.02] active:scale-[0.98]
                  focus:outline-none focus:ring-2 focus:ring-offset-2
                  ${action.buttonType === 'primary' && action.color === 'blue' ? 'focus:ring-blue-500' : ''}
                  ${action.buttonType === 'primary' && action.color === 'purple' ? 'focus:ring-purple-500' : ''}
                  ${action.buttonType === 'secondary' && action.color === 'green' ? 'focus:ring-green-500' : ''}
                  ${action.buttonType === 'secondary' && action.color === 'indigo' ? 'focus:ring-indigo-500' : ''}
                  ${action.buttonType === 'alert' && action.color === 'red' ? 'focus:ring-red-500' : ''}
                  ${action.buttonType === 'alert' && action.color === 'orange' ? 'focus:ring-orange-500' : ''}
                  ${buttonClasses}
                  group cursor-pointer
                `}
              >
                <Icon className={`w-5 h-5 ${iconClasses} group-hover:scale-110 transition-transform`} />
                <span>{action.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Modals */}
      {activeModal === 'company-license' && (
        <AddLicenseOrderModal
          clientId={clientId}
          onClose={handleClose}
          onSave={async (order) => {
            try {
              const response = await fetch('/api/company-licensing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  clientId,
                  state: order.state,
                  licenseName: order.licenseName,
                  licenseType: order.licenseType,
                  dueDate: order.dueDate,
                  easeOwnerId: order.easeOwnerId,
                }),
              })
              if (response.ok) {
                handleSuccess()
              } else {
                const error = await response.json()
                alert(error.error || 'Failed to create license order')
              }
            } catch (error) {
              console.error('Error creating license order:', error)
              alert('Failed to create license order')
            }
          }}
        />
      )}

      {activeModal === 'service-order' && (
        <NewTicketModal
          clientId={clientId}
          onClose={handleClose}
          onCreated={(ticket) => {
            handleSuccess()
          }}
        />
      )}

      {activeModal === 'suspicious-activity' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Log Suspicious Activity</h2>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SuspiciousActivityDetailView
                clientId={clientId}
                reportId={null}
                onClose={handleSuccess}
              />
            </div>
          </div>
        </div>
      )}

      {activeModal === 'complaint' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Log a Complaint</h2>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ConsumerComplaintDetailView
                complaint={null}
                clientId={clientId}
                onClose={handleSuccess}
                onNewComplaint={handleSuccess}
              />
            </div>
          </div>
        </div>
      )}

      {activeModal === 'vendor' && (
        <AddVendorModal
          clientId={clientId}
          onClose={handleClose}
          onSave={handleSuccess}
        />
      )}

      {activeModal === 'exam' && (
        <AddExamModal
          clientId={clientId}
          onClose={handleClose}
          onSave={async (exam) => {
            try {
              const response = await fetch(`/api/clients/${clientId}/examinations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(exam),
              })
              if (response.ok) {
                handleSuccess()
              } else {
                const error = await response.json()
                alert(error.error || 'Failed to create examination')
              }
            } catch (error) {
              console.error('Error creating examination:', error)
              alert('Failed to create examination')
            }
          }}
        />
      )}
    </>
  )
}

