'use client'

import { useState, useMemo, useEffect } from 'react'
import { Plus, X, ChevronDown, ChevronRight, Calendar, Search, ChevronLeft, List } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface MLOTrainingViewProps {
  clientId: string
}

// Training options list
const TRAINING_OPTIONS = [
  { label: 'Appraisal Independence Requirements (AIR) Training', value: 'air_training' },
  { label: 'BSA/AML and OFAC Compliance Training', value: 'bsa_aml_ofac_training' },
  { label: 'Fair Lending Compliance Training', value: 'fair_lending_training' },
  { label: 'FCRA Compliance Training', value: 'fcra_training' },
  { label: 'Fraud Awareness & Prevention Training', value: 'fraud_prevention_training' },
  { label: 'GLBA Privacy & Information Security Training', value: 'glba_training' },
  { label: 'Marketing & Advertising Compliance Training', value: 'marketing_compliance_training' },
  { label: 'TRID Compliance Training', value: 'trid_training' },
  { label: 'Loan Officer Assistant (LOA) Role-Specific Training', value: 'loa_role_training' },
]

interface Training {
  id: string
  name: string // This will store the value (e.g., 'air_training')
  dateAssigned: Date
  percentCompleted: number
  status: 'Open' | 'Done'
  notes?: string
}

// Helper function to get label from value
const getTrainingLabel = (value: string): string => {
  const option = TRAINING_OPTIONS.find(opt => opt.value === value)
  return option ? option.label : value
}

export default function MLOTrainingView({ clientId }: MLOTrainingViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [trainings, setTrainings] = useState<Training[]>([
    {
      id: '1',
      name: 'bsa_aml_ofac_training',
      dateAssigned: new Date('2026-01-31'),
      percentCompleted: 0,
      status: 'Open',
    },
    {
      id: '2',
      name: 'fair_lending_training',
      dateAssigned: new Date('2026-01-13'),
      percentCompleted: 0,
      status: 'Open',
    },
    {
      id: '3',
      name: 'trid_training',
      dateAssigned: new Date('2025-11-30'),
      percentCompleted: 0,
      status: 'Open',
    },
    {
      id: '4',
      name: 'glba_training',
      dateAssigned: new Date('2025-09-09'),
      percentCompleted: 60,
      status: 'Open',
    },
    {
      id: '5',
      name: 'fraud_prevention_training',
      dateAssigned: new Date('2025-09-09'),
      percentCompleted: 100,
      status: 'Done',
    },
  ])

  const currentYear = new Date().getFullYear()
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar')
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear())
  const [scheduledTrainings, setScheduledTrainings] = useState<Array<{ id: string; name: string; scheduledDate: string; status: 'pending' | 'scheduled' }>>([])
  const [scheduleFormDate, setScheduleFormDate] = useState('')
  const [scheduleFormTraining, setScheduleFormTraining] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set([currentYear, currentYear + 1]))
  const [selectedTraining, setSelectedTraining] = useState<Training | null>(null)
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString())
  const [selectedStatus, setSelectedStatus] = useState<string>('All')
  const [sortBy, setSortBy] = useState<string>('Date Assigned')
  const [searchQuery, setSearchQuery] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    dateAssigned: '',
    percentCompleted: 0,
    notes: '',
  })
  const [editFormData, setEditFormData] = useState<Partial<Training>>({})

  // Get unique years from trainings, always include current year
  const years = useMemo(() => {
    const yearSet = new Set(trainings.map(t => t.dateAssigned.getFullYear()))
    yearSet.add(currentYear) // Always include current year
    return Array.from(yearSet).sort((a, b) => b - a) // Sort descending
  }, [trainings, currentYear])

  // Filter and sort trainings
  const filteredAndSortedTrainings = useMemo(() => {
    let filtered = [...trainings]

    // Filter by year
    if (selectedYear !== 'All') {
      filtered = filtered.filter(t => t.dateAssigned.getFullYear() === parseInt(selectedYear))
    }

    // Filter by status
    if (selectedStatus !== 'All') {
      filtered = filtered.filter(t => t.status === selectedStatus)
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(t => {
        const label = getTrainingLabel(t.name).toLowerCase()
        return label.includes(query) || t.name.toLowerCase().includes(query)
      })
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'Date Assigned':
          return b.dateAssigned.getTime() - a.dateAssigned.getTime() // Newest first
        case 'Name':
          return a.name.localeCompare(b.name)
        case 'Percent Completed':
          return b.percentCompleted - a.percentCompleted
        default:
          return 0
      }
    })

    return filtered
  }, [trainings, selectedYear, selectedStatus, sortBy, searchQuery])

  // Group trainings by year
  const trainingsByYear = useMemo(() => {
    const grouped: Record<number, Training[]> = {}
    filteredAndSortedTrainings.forEach(training => {
      const year = training.dateAssigned.getFullYear()
      if (!grouped[year]) {
        grouped[year] = []
      }
      grouped[year].push(training)
    })
    return grouped
  }, [filteredAndSortedTrainings])

  const toggleYear = (year: number) => {
    const newExpanded = new Set(expandedYears)
    if (newExpanded.has(year)) {
      newExpanded.delete(year)
    } else {
      newExpanded.add(year)
    }
    setExpandedYears(newExpanded)
  }

  const handleViewTraining = (training: Training) => {
    setSelectedTraining(training)
    setEditFormData({
      name: training.name,
      dateAssigned: training.dateAssigned,
      percentCompleted: training.percentCompleted,
      status: training.status,
      notes: training.notes,
    })
  }

  const handleSaveTrainingDetails = () => {
    if (!selectedTraining || !editFormData) return

    const updatedTraining: Training = {
      ...selectedTraining,
      ...editFormData,
      dateAssigned: editFormData.dateAssigned || selectedTraining.dateAssigned,
      percentCompleted: editFormData.percentCompleted ?? selectedTraining.percentCompleted,
      status: (editFormData.percentCompleted === 100 ? 'Done' : editFormData.percentCompleted !== undefined && editFormData.percentCompleted < 100 ? 'Open' : editFormData.status) || selectedTraining.status,
    }

    setTrainings(trainings.map(t => t.id === selectedTraining.id ? updatedTraining : t))
    setSelectedTraining(null)
    setEditFormData({})
  }

  const handleAddTraining = () => {
    setFormData({
      name: '',
      dateAssigned: '',
      percentCompleted: 0,
      notes: '',
    })
    setShowAddModal(true)
  }

  const handleSaveTraining = () => {
    if (!formData.name.trim() || !formData.dateAssigned) {
      alert('Please fill in all required fields')
      return
    }

    if (formData.percentCompleted < 0 || formData.percentCompleted > 100) {
      alert('Percent completed must be between 0 and 100')
      return
    }

    // Check if this training already exists in the same calendar year
    if (checkTrainingExistsInYear(formData.name, formData.dateAssigned)) {
      const year = new Date(formData.dateAssigned).getFullYear()
      const trainingLabel = getTrainingLabel(formData.name)
      alert(`${trainingLabel} is already scheduled or assigned in ${year}. Each training can only be assigned once per calendar year.`)
      return
    }

    const newTraining: Training = {
      id: Date.now().toString(),
      name: formData.name,
      dateAssigned: new Date(formData.dateAssigned),
      percentCompleted: formData.percentCompleted,
      status: formData.percentCompleted === 100 ? 'Done' : 'Open',
      notes: formData.notes || undefined,
    }

    setTrainings([...trainings, newTraining])
    setShowAddModal(false)
    setFormData({
      name: '',
      dateAssigned: '',
      percentCompleted: 0,
      notes: '',
    })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
  }

  // Group trainings by month for year view
  const trainingsByMonth = useMemo(() => {
    const grouped: Record<number, Training[]> = {}
    filteredAndSortedTrainings.forEach(training => {
      const month = training.dateAssigned.getMonth()
      if (!grouped[month]) {
        grouped[month] = []
      }
      grouped[month].push(training)
    })
    return grouped
  }, [filteredAndSortedTrainings])

  // Group scheduled trainings by month
  const scheduledByMonth = useMemo(() => {
    const grouped: Record<number, typeof scheduledTrainings> = {}
    scheduledTrainings.forEach(scheduled => {
      const month = new Date(scheduled.scheduledDate).getMonth()
      if (!grouped[month]) {
        grouped[month] = []
      }
      grouped[month].push(scheduled)
    })
    return grouped
  }, [scheduledTrainings])

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  // Sync calendar year with selected year filter
  useEffect(() => {
    if (selectedYear !== 'All' && viewMode === 'calendar') {
      const year = parseInt(selectedYear)
      if (year !== calendarYear) {
        setCalendarYear(year)
      }
    }
  }, [selectedYear, viewMode])

  // Helper to get days in month
  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate()
  }

  // Helper to get first day of month
  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay()
  }

  // Check if training already exists in the same calendar year
  const checkTrainingExistsInYear = (trainingName: string, date: Date | string, excludeScheduledId?: string): boolean => {
    const checkDate = typeof date === 'string' ? new Date(date) : date
    const year = checkDate.getFullYear()
    
    // Check in actual trainings
    const existsInTrainings = trainings.some(t => 
      t.name === trainingName && t.dateAssigned.getFullYear() === year
    )
    
    // Check in scheduled trainings (excluding the one being converted if provided)
    const existsInScheduled = scheduledTrainings.some(s => 
      s.id !== excludeScheduledId &&
      s.name === trainingName && 
      new Date(s.scheduledDate).getFullYear() === year
    )
    
    return existsInTrainings || existsInScheduled
  }

  // Add training to schedule queue
  const handleAddToSchedule = (trainingName: string, scheduledDate: string) => {
    // Check if this training already exists in the same calendar year
    if (checkTrainingExistsInYear(trainingName, scheduledDate)) {
      const year = new Date(scheduledDate).getFullYear()
      const trainingLabel = getTrainingLabel(trainingName)
      alert(`${trainingLabel} is already scheduled or assigned in ${year}. Each training can only be assigned once per calendar year.`)
      return
    }

    const newScheduled = {
      id: Date.now().toString(),
      name: trainingName,
      scheduledDate,
      status: 'pending' as const
    }
    setScheduledTrainings([...scheduledTrainings, newScheduled])
  }

  // Remove from schedule
  const handleRemoveFromSchedule = (id: string) => {
    setScheduledTrainings(scheduledTrainings.filter(s => s.id !== id))
  }

  // Convert scheduled training to actual training
  const handleScheduleTraining = (scheduledId: string) => {
    const scheduled = scheduledTrainings.find(s => s.id === scheduledId)
    if (!scheduled) return

    // Check if this training already exists in the same calendar year (exclude current scheduled item)
    if (checkTrainingExistsInYear(scheduled.name, scheduled.scheduledDate, scheduledId)) {
      const year = new Date(scheduled.scheduledDate).getFullYear()
      const trainingLabel = getTrainingLabel(scheduled.name)
      alert(`${trainingLabel} is already assigned in ${year}. Each training can only be assigned once per calendar year.`)
      return
    }

    const newTraining: Training = {
      id: Date.now().toString(),
      name: scheduled.name,
      dateAssigned: new Date(scheduled.scheduledDate),
      percentCompleted: 0,
      status: 'Open',
    }

    setTrainings([...trainings, newTraining])
    handleRemoveFromSchedule(scheduledId)
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Trainings</h2>
          </div>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setViewMode('calendar')}
                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                  viewMode === 'calendar'
                    ? 'bg-white dark:bg-gray-600 text-[#3b82f6] dark:text-blue-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span className="text-sm font-medium">Calendar</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-gray-600 text-[#3b82f6] dark:text-blue-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
                <span className="text-sm font-medium">Training Records</span>
              </button>
            </div>
          {!isClientViewer && (
            <button
              onClick={handleAddTraining}
              className="flex items-center gap-2 bg-[#3b82f6] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Add Training</span>
            </button>
          )}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Year
            </label>
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none pr-8"
              >
                <option value="All">All</option>
                {years.map(year => (
                  <option key={year} value={year.toString()}>{year}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none pr-8"
              >
                <option value="All">All</option>
                <option value="Open">Open</option>
                <option value="Done">Done</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sort
            </label>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none pr-8"
              >
                <option value="Date Assigned">Date Assigned</option>
                <option value="Name">Name</option>
                <option value="Percent Completed">Percent Completed</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Calendar View - Year View */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Year Calendar - 2/3 width */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            {/* Calendar Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setCalendarYear(calendarYear - 1)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {calendarYear}
                  </h3>
                  <button
                    onClick={() => setCalendarYear(calendarYear + 1)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                </div>
                <button
                  onClick={() => setCalendarYear(new Date().getFullYear())}
                  className="px-4 py-2 text-sm text-[#3b82f6] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                >
                  This Year
                </button>
              </div>
            </div>

            {/* Year Calendar Grid - 12 Months */}
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4">
                {monthNames.map((monthName, monthIndex) => {
                  const monthTrainings = trainingsByMonth[monthIndex] || []
                  const monthScheduled = scheduledByMonth[monthIndex] || []
                  const isCurrentMonth = monthIndex === new Date().getMonth() && calendarYear === new Date().getFullYear()
                  const daysInMonth = getDaysInMonth(monthIndex, calendarYear)
                  const firstDay = getFirstDayOfMonth(monthIndex, calendarYear)
                  
                  return (
                    <div
                      key={monthIndex}
                      className={`border rounded-lg p-3 transition-colors ${
                        isCurrentMonth
                          ? 'border-[#3b82f6] ring-2 ring-[#3b82f6] ring-offset-1'
                          : 'border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      <div className="mb-2">
                        <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                          {monthNamesShort[monthIndex]}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          {monthTrainings.length > 0 && (
                            <span className="text-xs text-[#3b82f6] dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 px-1.5 py-0.5 rounded">
                              {monthTrainings.length} training{monthTrainings.length !== 1 ? 's' : ''}
                            </span>
                          )}
                          {monthScheduled.length > 0 && (
                            <span className="text-xs text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30 px-1.5 py-0.5 rounded">
                              {monthScheduled.length} scheduled
                            </span>
                          )}
                        </div>
                      </div>
                      
                      {/* Mini calendar grid */}
                      <div className="grid grid-cols-7 gap-0.5 text-xs">
                        {dayNames.map(day => (
                          <div key={day} className="text-center text-gray-400 dark:text-gray-600 font-medium py-1">
                            {day[0]}
                          </div>
                        ))}
                        {Array.from({ length: firstDay }).map((_, i) => (
                          <div key={`empty-${i}`} className="aspect-square"></div>
                        ))}
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                          const date = i + 1
                          const dateKey = new Date(calendarYear, monthIndex, date).toISOString().split('T')[0]
                          const dayTrainings = filteredAndSortedTrainings.filter(t => 
                            t.dateAssigned.toISOString().split('T')[0] === dateKey
                          )
                          const isToday = date === new Date().getDate() && isCurrentMonth
                          
                          return (
                            <div
                              key={date}
                              className={`aspect-square flex items-center justify-center text-xs rounded ${
                                isToday
                                  ? 'bg-[#3b82f6] text-white font-bold'
                                  : dayTrainings.length > 0
                                  ? 'bg-blue-100 dark:bg-blue-900/30 text-[#3b82f6] dark:text-blue-400'
                                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                              title={dayTrainings.length > 0 ? `${dayTrainings.length} training(s)` : ''}
                            >
                              {date}
                            </div>
                          )
                        })}
                      </div>
                      
                      {/* Training list for month */}
                      {(monthTrainings.length > 0 || monthScheduled.length > 0) && (
                        <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                          {monthTrainings.slice(0, 3).map(training => (
                            <div
                              key={training.id}
                              className="text-xs px-2 py-1 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors truncate"
                              style={{
                                backgroundColor: training.status === 'Done' 
                                  ? 'rgba(34, 197, 94, 0.1)' 
                                  : 'rgba(234, 179, 8, 0.1)',
                              }}
                              onClick={() => handleViewTraining(training)}
                              title={getTrainingLabel(training.name)}
                            >
                              {getTrainingLabel(training.name)}
                            </div>
                          ))}
                          {monthScheduled.slice(0, 2).map(scheduled => (
                            <div
                              key={scheduled.id}
                              className="text-xs px-2 py-1 rounded bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 truncate"
                              title={getTrainingLabel(scheduled.name)}
                            >
                              {getTrainingLabel(scheduled.name)} (Scheduled)
                            </div>
                          ))}
                          {(monthTrainings.length > 3 || monthScheduled.length > 2) && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 px-2">
                              +{monthTrainings.length - 3 + monthScheduled.length - 2} more
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Training Schedule Sidebar - 1/3 width */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Training Schedule</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Queue trainings for scheduling</p>
            </div>
            
            <div className="p-4 space-y-4">
              {/* Add to Schedule Form */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900/50">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Add Training to Schedule</h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Training
                    </label>
                    <select
                      value={scheduleFormTraining}
                      onChange={(e) => setScheduleFormTraining(e.target.value)}
                      disabled={isClientViewer}
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="">Select training...</option>
                      
                      {/* Available Trainings */}
                      <optgroup label="Available Trainings">
                        {TRAINING_OPTIONS.map(option => {
                          // Check if this training is already scheduled for the selected year
                          const checkYear = scheduleFormDate 
                            ? new Date(scheduleFormDate).getFullYear()
                            : calendarYear
                          const isAlreadyScheduled = checkTrainingExistsInYear(option.value, scheduleFormDate || new Date(calendarYear, 0, 1))
                          
                          return (
                            <option 
                              key={option.value} 
                              value={option.value}
                              disabled={isAlreadyScheduled}
                              style={isAlreadyScheduled ? { color: '#9ca3af', fontStyle: 'italic' } : {}}
                            >
                              {option.label}{isAlreadyScheduled ? ' (Already scheduled)' : ''}
                            </option>
                          )
                        })}
                      </optgroup>

                      {/* Already Assigned/Scheduled Trainings for Calendar Year */}
                      {(() => {
                        const checkYear = scheduleFormDate 
                          ? new Date(scheduleFormDate).getFullYear()
                          : calendarYear
                        
                        // Get assigned trainings for this year
                        const assignedForYear = trainings.filter(t => 
                          t.dateAssigned.getFullYear() === checkYear
                        )
                        
                        // Get scheduled trainings for this year
                        const scheduledForYear = scheduledTrainings.filter(s => 
                          new Date(s.scheduledDate).getFullYear() === checkYear
                        )
                        
                        const allAssigned = [...assignedForYear, ...scheduledForYear.map(s => ({
                          id: s.id,
                          name: s.name,
                          dateAssigned: new Date(s.scheduledDate),
                          percentCompleted: 0,
                          status: 'Open' as const,
                        }))]
                        
                        if (allAssigned.length > 0) {
                          return (
                            <optgroup label={`Already Assigned/Scheduled for ${checkYear}`}>
                              {allAssigned.map(training => (
                                <option 
                                  key={training.id} 
                                  value={training.name}
                                  disabled
                                  style={{ color: '#9ca3af', fontStyle: 'italic' }}
                                >
                                  {getTrainingLabel(training.name)} - {formatDate(training.dateAssigned)} ({training.status === 'Done' ? 'Done' : training.percentCompleted > 0 ? `${training.percentCompleted}%` : 'Open'})
                                </option>
                              ))}
                            </optgroup>
                          )
                        }
                        return null
                      })()}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Scheduled Date
                    </label>
                    <input
                      type="date"
                      value={scheduleFormDate}
                      onChange={(e) => setScheduleFormDate(e.target.value)}
                      disabled={isClientViewer}
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                  </div>
                  {!isClientViewer && (
                    <button
                      onClick={() => {
                        if (scheduleFormTraining && scheduleFormDate) {
                          handleAddToSchedule(scheduleFormTraining, scheduleFormDate)
                          setScheduleFormTraining('')
                          setScheduleFormDate('')
                        }
                      }}
                      className="w-full px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                    >
                      Add to Schedule
                    </button>
                  )}
                </div>
              </div>

              {/* Scheduled Trainings List */}
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  Scheduled ({scheduledTrainings.length})
                </h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {scheduledTrainings.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                      No trainings scheduled
                    </p>
                  ) : (
                    scheduledTrainings.map(scheduled => (
                      <div
                        key={scheduled.id}
                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-white dark:bg-gray-800"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {getTrainingLabel(scheduled.name)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {new Date(scheduled.scheduledDate).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric', 
                                year: 'numeric' 
                              })}
                            </p>
                          </div>
                          {!isClientViewer && (
                            <button
                              onClick={() => handleRemoveFromSchedule(scheduled.id)}
                              className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        {!isClientViewer && (
                          <button
                            onClick={() => handleScheduleTraining(scheduled.id)}
                            className="w-full px-3 py-1.5 text-xs bg-[#3b82f6] hover:bg-blue-700 text-white rounded transition-colors"
                          >
                            Schedule Now
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trainings Grouped by Year (List View) */}
      {viewMode === 'list' && (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase">
            Trainings (Grouped by Calendar Year)
          </h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {years.map(year => {
            const yearTrainings = trainingsByYear[year] || []
            const isExpanded = expandedYears.has(year)
            
            return (
              <div key={year}>
                <button
                  onClick={() => toggleYear(year)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {year} ({yearTrainings.length} {yearTrainings.length === 1 ? 'item' : 'items'})
                    </span>
                  </div>
                </button>
                
                {isExpanded && (
                  <div className="px-6 pb-4">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-900/50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Name
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Date Assigned
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              %
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              {/* Action column */}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {yearTrainings.map(training => (
                            <tr 
                              key={training.id} 
                              className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                              onClick={() => handleViewTraining(training)}
                            >
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                {getTrainingLabel(training.name)}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                {formatDate(training.dateAssigned)}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                {training.percentCompleted}%
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                  training.status === 'Done'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                    : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                                }`}>
                                  {training.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <ChevronRight className="w-5 h-5 text-gray-400" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          {years.length === 0 && (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-500 dark:text-gray-400">No trainings found</p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Add Training Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Add Training</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Name *
                </label>
                <div className="relative">
                  <select
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none pr-8"
                  >
                    <option value="">Select a training...</option>
                    {TRAINING_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date Assigned * <span className="text-xs text-gray-500">(controls which Year group)</span>
                </label>
                <input
                  type="date"
                  value={formData.dateAssigned}
                  onChange={(e) => setFormData({ ...formData, dateAssigned: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Percent Completed * <span className="text-xs text-gray-500">(0-100)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.percentCompleted}
                  onChange={(e) => setFormData({ ...formData, percentCompleted: parseInt(e.target.value) || 0 })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="0-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Enter notes (optional)"
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTraining}
                className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Training Detail Drawer */}
      {selectedTraining && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end"
          onClick={() => {
            setSelectedTraining(null)
            setEditFormData({})
          }}
        >
          <div 
            className="bg-white dark:bg-gray-800 w-full max-w-2xl h-full overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between z-10">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {getTrainingLabel(selectedTraining.name)}
              </h3>
              <button
                onClick={() => {
                  setSelectedTraining(null)
                  setEditFormData({})
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Training Name
                  </label>
                  <div className="relative">
                    <select
                      value={editFormData?.name || selectedTraining.name}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      disabled={isClientViewer}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none pr-8 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {TRAINING_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Date Assigned
                  </label>
                  <input
                    type="date"
                    value={editFormData?.dateAssigned 
                      ? new Date(editFormData.dateAssigned).toISOString().split('T')[0]
                      : selectedTraining.dateAssigned.toISOString().split('T')[0]
                    }
                    onChange={(e) => setEditFormData({ ...editFormData, dateAssigned: new Date(e.target.value) })}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Percent Completed
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editFormData?.percentCompleted ?? selectedTraining.percentCompleted}
                    onChange={(e) => setEditFormData({ ...editFormData, percentCompleted: parseInt(e.target.value) || 0 })}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Status
                  </label>
                  <select
                    value={editFormData?.status || selectedTraining.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as 'Open' | 'Done' })}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none pr-8 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="Open">Open</option>
                    <option value="Done">Done</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  value={editFormData?.notes || selectedTraining.notes || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                  disabled={isClientViewer}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Enter additional notes..."
                />
              </div>
              {!isClientViewer && (
                <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => {
                      setSelectedTraining(null)
                      setEditFormData({})
                    }}
                    className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveTrainingDetails}
                    className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

