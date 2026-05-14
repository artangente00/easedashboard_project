'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Filter, Calendar, X, Edit, FileText, Download, Upload, Eye, CheckCircle, Clock, AlertCircle, ChevronRight, ChevronDown, Users } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

// Type definitions
export type MeetingStatus = 'upcoming' | 'completed' | 'canceled'
export type MeetingFrequency = 'quarterly' | 'monthly' | 'bi_monthly' | 'ad_hoc'
export type AgendaCategory = 'policy_review' | 'compliance_general' | 'risk_assessment' | 'training' | 'audit_findings' | 'regulatory_updates' | 'other'
export type DocumentType = 'initial_draft' | 'additional_attachments' | 'approved_presentation' | 'minutes' | 'supporting_documentation'

export interface CommitteeMeeting {
  id: string
  clientId: string
  meetingDate: string // ISO date
  quarter: string // Q1, Q2, Q3, Q4
  frequency: MeetingFrequency
  status: MeetingStatus
  meetingLink: string | null
  attendees: string[]
  agendaTopics: AgendaTopic[]
  documents: MeetingDocument[]
  notes: string | null
  canceled: boolean
  createdAt: string
  updatedAt: string
}

export interface AgendaTopic {
  id: string
  meetingId: string
  title: string
  category: AgendaCategory
  keyOutcome: string | null
  preparationNeeded: string | null
  followUpItems: string[]
  owner: string | null
  attachments: AgendaAttachment[]
}

export interface AgendaAttachment {
  id: string
  topicId: string
  type: 'initial_draft' | 'supplemental_materials' | 'final_presentation'
  fileName: string
  fileUrl: string
  uploadedAt: string
}

export interface MeetingDocument {
  id: string
  meetingId: string
  type: DocumentType
  fileName: string
  fileUrl: string
  uploadedAt: string
}

interface ComplianceCommitteeViewProps {
  clientId: string
}

export default function ComplianceCommitteeView({ clientId }: ComplianceCommitteeViewProps) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scheduled' | 'history' | 'notes'>('dashboard')
  const [meetings, setMeetings] = useState<CommitteeMeeting[]>([])
  const [selectedMeeting, setSelectedMeeting] = useState<CommitteeMeeting | null>(null)
  const [showScheduleModal, setShowScheduleModal] = useState(false)
  const [showAgendaModal, setShowAgendaModal] = useState(false)
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set())
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'
  
  // Notes state
  const [notes, setNotes] = useState<string>('')
  
  // Filters
  const [quarterFilter, setQuarterFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  
  // Load notes from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    const stored = localStorage.getItem(`compliance_committee_notes_${clientId}`)
    if (stored) {
      setNotes(stored)
    }
  }, [clientId])
  
  // Save notes handler
  const handleSaveNotes = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`compliance_committee_notes_${clientId}`, notes)
      alert('Notes saved successfully')
    }
  }

  // Load meetings from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    const stored = localStorage.getItem(`compliance_committee_${clientId}`)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setMeetings(parsed)
        // Set default frequency if not set
        if (parsed.length > 0 && !parsed[0].frequency) {
          const updated = parsed.map((m: CommitteeMeeting) => ({
            ...m,
            frequency: 'quarterly' as MeetingFrequency
          }))
          setMeetings(updated)
          saveMeetings(updated)
        }
      } catch (e) {
        console.error('Error loading meetings:', e)
      }
    }
  }, [clientId])

  // Save meetings to localStorage
  const saveMeetings = (newMeetings: CommitteeMeeting[]) => {
    setMeetings(newMeetings)
    if (typeof window !== 'undefined') {
      localStorage.setItem(`compliance_committee_${clientId}`, JSON.stringify(newMeetings))
    }
  }

  // Get quarter from date
  const getQuarter = (date: Date): string => {
    const month = date.getMonth() + 1
    if (month <= 3) return 'Q1'
    if (month <= 6) return 'Q2'
    if (month <= 9) return 'Q3'
    return 'Q4'
  }

  // Filter meetings
  let filteredMeetings = meetings.filter(meeting => {
    if (quarterFilter !== 'all' && meeting.quarter !== quarterFilter) return false
    if (statusFilter !== 'all' && meeting.status !== statusFilter) return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesDate = meeting.meetingDate.toLowerCase().includes(query)
      const matchesQuarter = meeting.quarter.toLowerCase().includes(query)
      const matchesTopics = meeting.agendaTopics.some(topic => topic.title.toLowerCase().includes(query))
      if (!matchesDate && !matchesQuarter && !matchesTopics) return false
    }
    return true
  })

  // Sort meetings by date (newest first)
  filteredMeetings = [...filteredMeetings].sort((a, b) => 
    new Date(b.meetingDate).getTime() - new Date(a.meetingDate).getTime()
  )

  // Get next scheduled meeting
  const nextMeeting = meetings
    .filter(m => m.status === 'upcoming' && !m.canceled)
    .sort((a, b) => new Date(a.meetingDate).getTime() - new Date(b.meetingDate).getTime())[0]

  // Calculate dashboard metrics
  const dashboardMetrics = {
    meetingFrequency: meetings.length > 0 ? meetings[0]!.frequency : 'quarterly',
    nextScheduledMeeting: nextMeeting ? new Date(nextMeeting.meetingDate).toLocaleDateString() : 'Not scheduled',
    agendaItemsDrafted: meetings.reduce((sum, m) => sum + m.agendaTopics.length, 0),
    documentsPendingReview: meetings.reduce((sum, m) => sum + m.documents.filter(d => d.type === 'initial_draft').length, 0),
    outstandingFollowUps: meetings.reduce((sum, m) => 
      sum + m.agendaTopics.reduce((topicSum, topic) => topicSum + topic.followUpItems.length, 0), 0
    ),
    agendaCompletion: meetings.length > 0 
      ? Math.round((meetings.filter(m => m.agendaTopics.length > 0).length / meetings.length) * 100)
      : 0,
    documentsUploaded: meetings.length > 0
      ? Math.round((meetings.reduce((sum, m) => sum + m.documents.length, 0) / (meetings.length * 3)) * 100)
      : 0,
    followUpResolution: 0 // Would need to track completed follow-ups
  }

  const toggleTopicExpansion = (topicId: string) => {
    const newExpanded = new Set(expandedTopics)
    if (newExpanded.has(topicId)) {
      newExpanded.delete(topicId)
    } else {
      newExpanded.add(topicId)
    }
    setExpandedTopics(newExpanded)
  }

  const getStatusColor = (status: MeetingStatus) => {
    switch (status) {
      case 'upcoming': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'canceled': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const getStatusDisplay = (status: MeetingStatus) => {
    switch (status) {
      case 'upcoming': return 'Upcoming'
      case 'completed': return 'Completed'
      case 'canceled': return 'Canceled'
    }
  }

  const getCategoryDisplay = (category: AgendaCategory) => {
    switch (category) {
      case 'policy_review': return 'Policy Review'
      case 'compliance_general': return 'Compliance General Matters'
      case 'risk_assessment': return 'Risk Assessment'
      case 'training': return 'Training'
      case 'audit_findings': return 'Audit Findings'
      case 'regulatory_updates': return 'Regulatory Updates'
      case 'other': return 'Other'
    }
  }

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'dashboard'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Committee Dashboard
          </button>
          <button
            onClick={() => setActiveTab('scheduled')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'scheduled'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Scheduled Meetings
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'history'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Meeting History
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'notes'
                ? 'border-[#035F9E] text-[#035F9E]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Notes
          </button>
        </nav>
      </div>

      {/* Committee Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">COMMITTEE DASHBOARD</h2>
            
            {/* Key Metrics */}
            <div className="grid grid-cols-5 gap-4 mb-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">Meeting Frequency</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white capitalize">
                  {dashboardMetrics.meetingFrequency}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">Next Scheduled Meeting</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {dashboardMetrics.nextScheduledMeeting}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">Agenda Items Drafted</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {dashboardMetrics.agendaItemsDrafted}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">Documents Pending Review</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {dashboardMetrics.documentsPendingReview}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">Outstanding Follow-Ups</div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {dashboardMetrics.outstandingFollowUps}
                </div>
              </div>
            </div>

            {/* Progress Bars */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Progress</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 dark:text-gray-400">Agenda Completion</span>
                    <span className="font-medium text-gray-900 dark:text-white">{dashboardMetrics.agendaCompletion}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-[#035F9E] h-2 rounded-full transition-all"
                      style={{ width: `${dashboardMetrics.agendaCompletion}%` }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 dark:text-gray-400">Documents Uploaded</span>
                    <span className="font-medium text-gray-900 dark:text-white">{dashboardMetrics.documentsUploaded}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-[#035F9E] h-2 rounded-full transition-all"
                      style={{ width: `${dashboardMetrics.documentsUploaded}%` }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 dark:text-gray-400">Follow-Up Resolution</span>
                    <span className="font-medium text-gray-900 dark:text-white">{dashboardMetrics.followUpResolution}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-[#035F9E] h-2 rounded-full transition-all"
                      style={{ width: `${dashboardMetrics.followUpResolution}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Status Indicators */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Status</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Compliant this quarter</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Pending documents</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Overdue follow-ups</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scheduled Meetings Tab */}
      {activeTab === 'scheduled' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Scheduled Meetings</h2>
            {!isClientViewer && (
              <button
                onClick={() => setShowScheduleModal(true)}
                className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Schedule New Meeting
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={quarterFilter}
                onChange={(e) => setQuarterFilter(e.target.value)}
                className="pl-10 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="all">Filter: Q1/Q2/Q3/Q4</option>
                <option value="Q1">Q1</option>
                <option value="Q2">Q2</option>
                <option value="Q3">Q3</option>
                <option value="Q4">Q4</option>
              </select>
            </div>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Status</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="canceled">Canceled</option>
            </select>
            
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          {/* Meetings Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Meeting Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Quarter / Frequency</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Meeting Link</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Agenda Count</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Attachments Count</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredMeetings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No meetings found. Click "Schedule New Meeting" to create your first meeting.
                      </td>
                    </tr>
                  ) : (
                    filteredMeetings.map((meeting) => (
                      <tr
                        key={meeting.id}
                        onClick={() => setSelectedMeeting(meeting)}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                          {new Date(meeting.meetingDate).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {meeting.quarter} / {meeting.frequency === 'quarterly' ? 'Quarterly' : meeting.frequency === 'monthly' ? 'Monthly' : meeting.frequency === 'bi_monthly' ? 'Bi-Monthly' : 'Ad-Hoc'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(meeting.status)}`}>
                            {getStatusDisplay(meeting.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {meeting.meetingLink ? (
                            <a href={meeting.meetingLink} target="_blank" rel="noopener noreferrer" className="text-[#035F9E] hover:text-blue-700">
                              Teams Link
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {meeting.agendaTopics.length} Topic{meeting.agendaTopics.length !== 1 ? 's' : ''}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {meeting.documents.length} File{meeting.documents.length !== 1 ? 's' : ''}
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedMeeting(meeting)
                              }}
                              className="text-xs text-[#035F9E] hover:text-blue-700"
                            >
                              View
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                // Edit functionality
                              }}
                              className="text-xs text-[#035F9E] hover:text-blue-700"
                            >
                              Edit
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                const updated = meetings.map(m => 
                                  m.id === meeting.id 
                                    ? { ...m, canceled: true, status: 'canceled' as MeetingStatus, updatedAt: new Date().toISOString() }
                                    : m
                                )
                                saveMeetings(updated)
                              }}
                              className="text-xs text-red-600 hover:text-red-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Meeting History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Meeting History</h2>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <p className="text-gray-600 dark:text-gray-400">
              Completed meetings will appear here. Currently showing {meetings.filter(m => m.status === 'completed').length} completed meeting(s).
            </p>
          </div>
        </div>
      )}

      {/* Notes Tab */}
      {activeTab === 'notes' && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Notes</h2>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isClientViewer}
              rows={10}
              className={`w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none ${
                isClientViewer ? 'bg-gray-100 dark:bg-gray-900 cursor-not-allowed opacity-60' : ''
              }`}
              placeholder="Internal notes for Compliance Committee..."
            />
            {!isClientViewer && (
              <button
                onClick={handleSaveNotes}
                className="mt-4 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
              >
                Save Notes
              </button>
            )}
          </div>
        </div>
      )}

      {/* Meeting Detail View */}
      {selectedMeeting && (
        <MeetingDetailView
          meeting={selectedMeeting}
          onClose={() => setSelectedMeeting(null)}
          onUpdate={(updatedMeeting) => {
            const updated = meetings.map(m => m.id === updatedMeeting.id ? updatedMeeting : m)
            saveMeetings(updated)
            setSelectedMeeting(updatedMeeting)
          }}
          onAddAgenda={() => setShowAgendaModal(true)}
        />
      )}

      {/* Schedule Meeting Modal */}
      {showScheduleModal && (
        <ScheduleMeetingModal
          clientId={clientId}
          onClose={() => setShowScheduleModal(false)}
          onSave={(newMeeting) => {
            saveMeetings([...meetings, newMeeting])
            setShowScheduleModal(false)
          }}
        />
      )}

      {/* Add Agenda Topic Modal */}
      {showAgendaModal && selectedMeeting && (
        <AddAgendaTopicModal
          meetingId={selectedMeeting.id}
          onClose={() => setShowAgendaModal(false)}
          onSave={(newTopic) => {
            const updated = meetings.map(m => 
              m.id === selectedMeeting.id 
                ? { ...m, agendaTopics: [...m.agendaTopics, newTopic], updatedAt: new Date().toISOString() }
                : m
            )
            saveMeetings(updated)
            if (selectedMeeting) {
              setSelectedMeeting(updated.find(m => m.id === selectedMeeting.id)!)
            }
            setShowAgendaModal(false)
          }}
        />
      )}
    </div>
  )
}

// Meeting Detail View Component
function MeetingDetailView({
  meeting,
  onClose,
  onUpdate,
  onAddAgenda
}: {
  meeting: CommitteeMeeting
  onClose: () => void
  onUpdate: (meeting: CommitteeMeeting) => void
  onAddAgenda: () => void
}) {
  const [notes, setNotes] = useState(meeting.notes || '')
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set())

  const toggleTopicExpansion = (topicId: string) => {
    const newExpanded = new Set(expandedTopics)
    if (newExpanded.has(topicId)) {
      newExpanded.delete(topicId)
    } else {
      newExpanded.add(topicId)
    }
    setExpandedTopics(newExpanded)
  }

  const handleNotesSave = () => {
    onUpdate({ ...meeting, notes: notes || null, updatedAt: new Date().toISOString() })
  }

  const getCategoryDisplay = (category: AgendaCategory) => {
    switch (category) {
      case 'policy_review': return 'Policy Review'
      case 'compliance_general': return 'Compliance General Matters'
      case 'risk_assessment': return 'Risk Assessment'
      case 'training': return 'Training'
      case 'audit_findings': return 'Audit Findings'
      case 'regulatory_updates': return 'Regulatory Updates'
      case 'other': return 'Other'
    }
  }

  // Group topics by category
  const topicsByCategory = meeting.agendaTopics.reduce((acc, topic) => {
    if (!acc[topic.category]) {
      acc[topic.category] = []
    }
    acc[topic.category].push(topic)
    return acc
  }, {} as Record<AgendaCategory, AgendaTopic[]>)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">MEETING OVERVIEW</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Meeting Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Meeting Date:</span>
              <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                {new Date(meeting.meetingDate).toLocaleDateString()}
              </span>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Quarter:</span>
              <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{meeting.quarter}</span>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Meeting Link:</span>
              <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                {meeting.meetingLink ? (
                  <a href={meeting.meetingLink} target="_blank" rel="noopener noreferrer" className="text-[#035F9E] hover:text-blue-700">
                    Teams Link
                  </a>
                ) : (
                  'Not set'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={meeting.canceled}
                onChange={(e) => {
                  onUpdate({
                    ...meeting,
                    canceled: e.target.checked,
                    status: e.target.checked ? 'canceled' as MeetingStatus : 'upcoming' as MeetingStatus,
                    updatedAt: new Date().toISOString()
                  })
                }}
                className="rounded"
              />
              <label className="text-sm text-gray-600 dark:text-gray-400">Meeting Canceled</label>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Compliance Committee Frequency:</span>
              <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white capitalize">
                {meeting.frequency}
              </span>
            </div>
          </div>

          {/* Agenda Topics */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">AGENDA TOPICS</h3>
              <button
                onClick={onAddAgenda}
                className="flex items-center gap-2 px-3 py-1.5 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Agenda Topic
              </button>
            </div>
            
            {Object.entries(topicsByCategory).map(([category, topics]) => (
              <div key={category} className="mb-4">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category: {getCategoryDisplay(category as AgendaCategory)} ({topics.length})
                </div>
                <div className="space-y-2">
                  {topics.map(topic => (
                    <div key={topic.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div 
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => toggleTopicExpansion(topic.id)}
                      >
                        <div className="flex items-center gap-2">
                          {expandedTopics.has(topic.id) ? (
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          )}
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            Topic: {topic.title}
                          </span>
                        </div>
                        {topic.attachments.length > 0 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            Attachments ({topic.attachments.length})
                          </span>
                        )}
                      </div>
                      
                      {expandedTopics.has(topic.id) && (
                        <div className="mt-4 space-y-2 pl-6">
                          {topic.keyOutcome && (
                            <div>
                              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Key Outcome:</span>
                              <div className="text-sm text-gray-700 dark:text-gray-300 mt-1">{topic.keyOutcome}</div>
                            </div>
                          )}
                          {topic.preparationNeeded && (
                            <div>
                              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Preparation Needed:</span>
                              <div className="text-sm text-gray-700 dark:text-gray-300 mt-1">{topic.preparationNeeded}</div>
                            </div>
                          )}
                          {topic.followUpItems.length > 0 && (
                            <div>
                              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Follow-Up Items:</span>
                              <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 mt-1">
                                {topic.followUpItems.map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {topic.owner && (
                            <div>
                              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Owner:</span>
                              <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">{topic.owner}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            
            {meeting.agendaTopics.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No agenda topics added yet</p>
            )}
          </div>

          {/* Meeting Documents */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">MEETING DOCUMENTS</h3>
            <div className="space-y-4">
              {['initial_draft', 'additional_attachments', 'approved_presentation', 'minutes', 'supporting_documentation'].map(docType => {
                const docs = meeting.documents.filter(d => d.type === docType)
                const typeLabels: Record<DocumentType, string> = {
                  initial_draft: 'Initial Draft',
                  additional_attachments: 'Additional Attachments',
                  approved_presentation: 'Approved Presentation',
                  minutes: 'Minutes of Meeting',
                  supporting_documentation: 'Supporting Documentation'
                }
                return (
                  <div key={docType} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-2">
                      {typeLabels[docType as DocumentType]}
                    </div>
                    {docs.length === 0 ? (
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                        Drag/drop upload area
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {docs.map(doc => (
                          <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                            <span className="text-sm text-gray-700 dark:text-gray-300">{doc.fileName}</span>
                            <div className="flex items-center gap-2">
                              <button className="text-xs text-[#035F9E] hover:text-blue-700">View</button>
                              <a href={doc.fileUrl} download className="text-xs text-[#035F9E] hover:text-blue-700">Download</a>
                              <button className="text-xs text-[#035F9E] hover:text-blue-700">Replace</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Internal Notes */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">NOTES (Internal Only)</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={handleNotesSave}
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Internal notes for this meeting..."
            />
            <button
              onClick={handleNotesSave}
              className="mt-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg text-sm"
            >
              Save Notes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Schedule Meeting Modal Component
function ScheduleMeetingModal({
  clientId,
  onClose,
  onSave
}: {
  clientId: string
  onClose: () => void
  onSave: (meeting: CommitteeMeeting) => void
}) {
  const [formData, setFormData] = useState({
    meetingDate: '',
    meetingLink: '',
    attendees: [] as string[],
    frequency: 'quarterly' as MeetingFrequency
  })
  const [newAttendee, setNewAttendee] = useState('')

  const getQuarter = (date: Date): string => {
    const month = date.getMonth() + 1
    if (month <= 3) return 'Q1'
    if (month <= 6) return 'Q2'
    if (month <= 9) return 'Q3'
    return 'Q4'
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const meetingDate = new Date(formData.meetingDate)
    const quarter = getQuarter(meetingDate)
    const now = new Date().toISOString()
    
    const newMeeting: CommitteeMeeting = {
      id: `meeting-${Date.now()}`,
      clientId: clientId,
      meetingDate: formData.meetingDate,
      quarter: quarter,
      frequency: formData.frequency,
      status: 'upcoming',
      meetingLink: formData.meetingLink || null,
      attendees: formData.attendees,
      agendaTopics: [],
      documents: [],
      notes: null,
      canceled: false,
      createdAt: now,
      updatedAt: now
    }

    onSave(newMeeting)
  }

  const addAttendee = () => {
    if (newAttendee.trim() && !formData.attendees.includes(newAttendee.trim())) {
      setFormData(prev => ({
        ...prev,
        attendees: [...prev.attendees, newAttendee.trim()]
      }))
      setNewAttendee('')
    }
  }

  const removeAttendee = (attendee: string) => {
    setFormData(prev => ({
      ...prev,
      attendees: prev.attendees.filter(a => a !== attendee)
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Schedule Meeting</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Meeting Date (required) *
            </label>
            <input
              type="date"
              required
              value={formData.meetingDate}
              onChange={(e) => setFormData({ ...formData, meetingDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
            {formData.meetingDate && (
              <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Quarter: {getQuarter(new Date(formData.meetingDate))} (auto-calculated)
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Meeting Frequency
            </label>
            <select
              value={formData.frequency}
              onChange={(e) => setFormData({ ...formData, frequency: e.target.value as MeetingFrequency })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="quarterly">Quarterly</option>
              <option value="monthly">Monthly</option>
              <option value="bi_monthly">Bi-Monthly</option>
              <option value="ad_hoc">Ad-Hoc</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Meeting Link (URL)
            </label>
            <input
              type="url"
              value={formData.meetingLink}
              onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
              placeholder="https://teams.microsoft.com/..."
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Add Meeting Attendees (optional)
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newAttendee}
                onChange={(e) => setNewAttendee(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addAttendee()
                  }
                }}
                placeholder="Enter attendee name"
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
              <button
                type="button"
                onClick={addAttendee}
                className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
              >
                Add
              </button>
            </div>
            {formData.attendees.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.attendees.map((attendee, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded-lg text-sm"
                  >
                    {attendee}
                    <button
                      type="button"
                      onClick={() => removeAttendee(attendee)}
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-800"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Attach Meeting Charter (optional)
            </label>
            <input
              type="file"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Service Order
            </label>
            <input
              type="text"
              value="Compliance Committee"
              disabled
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">(locked)</p>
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
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Create Meeting
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Add Agenda Topic Modal Component
function AddAgendaTopicModal({
  meetingId,
  onClose,
  onSave
}: {
  meetingId: string
  onClose: () => void
  onSave: (topic: AgendaTopic) => void
}) {
  const [formData, setFormData] = useState({
    title: '',
    category: 'policy_review' as AgendaCategory,
    keyOutcome: '',
    preparationNeeded: '',
    followUpItems: [] as string[],
    owner: '',
    attachments: [] as File[]
  })
  const [newFollowUp, setNewFollowUp] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const now = new Date().toISOString()
    const newTopic: AgendaTopic = {
      id: `topic-${Date.now()}`,
      meetingId: meetingId,
      title: formData.title,
      category: formData.category,
      keyOutcome: formData.keyOutcome || null,
      preparationNeeded: formData.preparationNeeded || null,
      followUpItems: formData.followUpItems,
      owner: formData.owner || null,
      attachments: formData.attachments.map((file, idx) => ({
        id: `attachment-${Date.now()}-${idx}`,
        topicId: `topic-${Date.now()}`,
        type: 'initial_draft' as const, // Simplified for now
        fileName: file.name,
        fileUrl: URL.createObjectURL(file),
        uploadedAt: now
      }))
    }

    onSave(newTopic)
  }

  const addFollowUp = () => {
    if (newFollowUp.trim() && !formData.followUpItems.includes(newFollowUp.trim())) {
      setFormData(prev => ({
        ...prev,
        followUpItems: [...prev.followUpItems, newFollowUp.trim()]
      }))
      setNewFollowUp('')
    }
  }

  const removeFollowUp = (item: string) => {
    setFormData(prev => ({
      ...prev,
      followUpItems: prev.followUpItems.filter(f => f !== item)
    }))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'initial_draft' | 'supplemental_materials' | 'final_presentation') => {
    if (e.target.files) {
      setFormData(prev => ({
        ...prev,
        attachments: [...prev.attachments, ...Array.from(e.target.files || [])]
      }))
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Agenda Topic</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Topic Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Category * (pre-filled categories)
            </label>
            <select
              required
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as AgendaCategory })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="policy_review">Policy Review</option>
              <option value="compliance_general">Compliance General Matters</option>
              <option value="risk_assessment">Risk Assessment</option>
              <option value="training">Training</option>
              <option value="audit_findings">Audit Findings</option>
              <option value="regulatory_updates">Regulatory Updates</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Key Outcome
            </label>
            <textarea
              rows={3}
              value={formData.keyOutcome}
              onChange={(e) => setFormData({ ...formData, keyOutcome: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Preparation Needed
            </label>
            <textarea
              rows={3}
              value={formData.preparationNeeded}
              onChange={(e) => setFormData({ ...formData, preparationNeeded: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Follow-Up Items
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newFollowUp}
                onChange={(e) => setNewFollowUp(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addFollowUp()
                  }
                }}
                placeholder="Enter follow-up item"
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
              <button
                type="button"
                onClick={addFollowUp}
                className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
              >
                Add
              </button>
            </div>
            {formData.followUpItems.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.followUpItems.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded-lg text-sm"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeFollowUp(item)}
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-800"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Owner (optional)
            </label>
            <input
              type="text"
              value={formData.owner}
              onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Attach Supporting Documents
            </label>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Initial Draft</label>
                <input
                  type="file"
                  onChange={(e) => handleFileUpload(e, 'initial_draft')}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Supplemental Materials</label>
                <input
                  type="file"
                  onChange={(e) => handleFileUpload(e, 'supplemental_materials')}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Final Presentation</label>
                <input
                  type="file"
                  onChange={(e) => handleFileUpload(e, 'final_presentation')}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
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
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Create Topic
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}





