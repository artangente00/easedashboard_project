'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import AddEmployeeModal from '@/components/hr/AddEmployeeModal'

export default function NewEmployeePageClient() {
  const router = useRouter()

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-6">
          {/* Back Button */}
          <button
            onClick={() => router.push('/hr-team-management')}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to HR Team Management</span>
          </button>

          {/* Employee Form */}
          <AddEmployeeModal
            asPage={true}
            onClose={() => {
              router.push('/hr-team-management')
            }}
            onSuccess={() => {
              router.push('/hr-team-management')
              router.refresh()
            }}
          />
        </div>
      </div>
    </div>
  )
}
