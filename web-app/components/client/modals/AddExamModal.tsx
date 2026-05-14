'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { X, ChevronDown } from 'lucide-react'
import type { Exam, ExamType, ExamStatus, RiskLevel } from '@/components/tools/ExaminationsView'

const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' }, { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' }, { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' }, { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' }, { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' }, { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' }, { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' },
]

const REGULATORS = [
  'Alabama State Banking Department',
  'Alaska Division of Banking & Securities',
  'Arizona Department of Insurance and Financial Institutions (DIFI)',
  'California Department of Financial Protection and Innovation (DFPI)',
  'Colorado Division of Banking',
  'Connecticut Department of Banking',
  'Florida Office of Financial Regulation (OFR)',
  'Georgia Department of Banking and Finance',
  'Illinois Department of Financial and Professional Regulation (IDFPR)',
  'Michigan Department of Insurance and Financial Services (DIFS)',
  'New York Department of Financial Services (NYDFS)',
  'Texas Department of Savings and Mortgage Lending (SML)',
  'Consumer Financial Protection Bureau (CFPB)',
  'Federal Deposit Insurance Corporation (FDIC)',
  'Office of the Comptroller of the Currency (OCC)',
  'Federal Reserve Board (FRB)',
  // Add more as needed
]

const EXAM_NAMES = [
  'Alabama Examination',
  'California Examination',
  'Florida Examination',
  'Illinois Examination',
  'Michigan Examination',
  'New York Examination',
  'Texas Examination',
  'Multi-State Examination',
  'CFPB Full-Scope Examination',
  'CFPB Targeted Examination',
  // Add more as needed
]

interface AddExamModalProps {
  clientId: string
  onClose: () => void
  onSave: (exam: Exam) => void
}

export default function AddExamModal({ clientId, onClose, onSave }: AddExamModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    states: [] as string[],
    regulator: '',
    examType: 'full_scope' as ExamType,
    status: 'scheduled' as ExamStatus,
    risk: 'medium' as RiskLevel,
    startDate: '',
    targetEndDate: '',
    nextDeadline: '',
    nextDeadlineDescription: '',
    easeOwnerName: '',
    clientContactName: '',
    clientContactEmail: '',
    clientContactPhone: '',
    notes: ''
  })
  
  const [isRegulatorDropdownOpen, setIsRegulatorDropdownOpen] = useState(false)
  const [regulatorSearchQuery, setRegulatorSearchQuery] = useState('')
  const regulatorDropdownRef = useRef<HTMLDivElement>(null)
  
  const [isExamNameDropdownOpen, setIsExamNameDropdownOpen] = useState(false)
  const [examNameSearchQuery, setExamNameSearchQuery] = useState('')
  const examNameDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (regulatorDropdownRef.current && !regulatorDropdownRef.current.contains(event.target as Node)) {
        setIsRegulatorDropdownOpen(false)
      }
      if (examNameDropdownRef.current && !examNameDropdownRef.current.contains(event.target as Node)) {
        setIsExamNameDropdownOpen(false)
      }
    }
    
    if (isRegulatorDropdownOpen || isExamNameDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isRegulatorDropdownOpen, isExamNameDropdownOpen])

  const filteredRegulators = useMemo(() => {
    if (!regulatorSearchQuery) return REGULATORS
    const query = regulatorSearchQuery.toLowerCase()
    return REGULATORS.filter(reg => reg.toLowerCase().includes(query))
  }, [regulatorSearchQuery])
  
  const filteredExamNames = useMemo(() => {
    if (!examNameSearchQuery) return EXAM_NAMES
    const query = examNameSearchQuery.toLowerCase()
    return EXAM_NAMES.filter(name => name.toLowerCase().includes(query))
  }, [examNameSearchQuery])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name) {
      alert('Please select an exam name')
      return
    }
    
    if (!formData.regulator) {
      alert('Please select a regulator')
      return
    }
    
    const now = new Date().toISOString()
    const newExam: Exam = {
      id: `exam-${Date.now()}`,
      clientId: clientId,
      name: formData.name,
      states: formData.states,
      regulator: formData.regulator,
      examType: formData.examType,
      status: formData.status,
      risk: formData.risk,
      startDate: formData.startDate || null,
      targetEndDate: formData.targetEndDate || null,
      nextDeadline: formData.nextDeadline || null,
      nextDeadlineDescription: formData.nextDeadlineDescription || null,
      easeOwnerId: formData.easeOwnerName || null,
      easeOwnerName: formData.easeOwnerName || null,
      clientContactName: formData.clientContactName || null,
      clientContactEmail: formData.clientContactEmail || null,
      clientContactPhone: formData.clientContactPhone || null,
      notes: formData.notes || null,
      findingsCount: 0,
      documentRequestsCount: 0,
      documentUploadsCount: 0,
      milestones: [],
      findings: [],
      remediations: [],
      attachments: [],
      createdAt: now,
      updatedAt: now
    }

    onSave(newExam)
  }

  const toggleState = (stateCode: string) => {
    setFormData(prev => ({
      ...prev,
      states: prev.states.includes(stateCode)
        ? prev.states.filter(s => s !== stateCode)
        : [...prev.states, stateCode]
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add New Exam</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="relative" ref={examNameDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Exam Name *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isExamNameDropdownOpen ? examNameSearchQuery : formData.name}
                onChange={(e) => {
                  setExamNameSearchQuery(e.target.value)
                  setIsExamNameDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsExamNameDropdownOpen(true)
                  setExamNameSearchQuery(formData.name)
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Search or select exam name..."
              />
              <button
                type="button"
                onClick={() => setIsExamNameDropdownOpen(!isExamNameDropdownOpen)}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isExamNameDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isExamNameDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                {filteredExamNames.map(examName => (
                  <button
                    key={examName}
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, name: examName })
                      setExamNameSearchQuery('')
                      setIsExamNameDropdownOpen(false)
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-900 dark:text-white"
                  >
                    {examName}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              States (multi-select) *
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {US_STATES.map(state => (
                  <label key={state.code} className="flex items-center gap-1.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded px-1 py-0.5 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.states.includes(state.code)}
                      onChange={() => toggleState(state.code)}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{state.code}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="relative" ref={regulatorDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Regulator *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isRegulatorDropdownOpen ? regulatorSearchQuery : formData.regulator}
                onChange={(e) => {
                  setRegulatorSearchQuery(e.target.value)
                  setIsRegulatorDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsRegulatorDropdownOpen(true)
                  setRegulatorSearchQuery(formData.regulator)
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Search or select regulator..."
              />
              <button
                type="button"
                onClick={() => setIsRegulatorDropdownOpen(!isRegulatorDropdownOpen)}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isRegulatorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isRegulatorDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                {filteredRegulators.map(regulator => (
                  <button
                    key={regulator}
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, regulator })
                      setRegulatorSearchQuery('')
                      setIsRegulatorDropdownOpen(false)
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-900 dark:text-white"
                  >
                    {regulator}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Exam Type *
              </label>
              <select
                required
                value={formData.examType}
                onChange={(e) => setFormData({ ...formData, examType: e.target.value as ExamType })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="full_scope">Full-Scope</option>
                <option value="targeted">Targeted</option>
                <option value="desk_review">Desk Review</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ExamStatus })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="scheduled">Scheduled</option>
                <option value="upcoming">Upcoming</option>
                <option value="response_due">Response Due</option>
                <option value="fieldwork">Fieldwork</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Risk Level *
            </label>
            <div className="flex gap-4">
              {(['high', 'medium', 'low'] as RiskLevel[]).map(risk => (
                <label key={risk} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="risk"
                    value={risk}
                    checked={formData.risk === risk}
                    onChange={(e) => setFormData({ ...formData, risk: e.target.value as RiskLevel })}
                    className="text-[#3b82f6] focus:ring-[#3b82f6]"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{risk}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Create Exam
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

