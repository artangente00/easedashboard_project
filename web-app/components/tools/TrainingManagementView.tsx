'use client'

import { useState } from 'react'
import { Plus, GraduationCap } from 'lucide-react'

export default function TrainingManagementView() {
  const [trainings, setTrainings] = useState<any[]>([])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Training Programs</h2>
        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          New Training
        </button>
      </div>

      {trainings.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <GraduationCap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">No training programs yet. Add your first program to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Training items will be rendered here */}
        </div>
      )}
    </div>
  )
}












