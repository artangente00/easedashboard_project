'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { Search, Calendar, Mail, ExternalLink, UserPlus, X, Loader2 } from 'lucide-react'

interface UnmatchedMeeting {
  id: string
  firefliesMeetingId: string
  meetingTitle?: string
  meetingDate: string
  transcriptSummary: string
  participantEmails: string[]
  firefliesMeetingUrl?: string
  createdAt: string
  processedAt: string | null
}

interface Client {
  id: string
  name: string
}

export default function UnmatchedMeetingsPage() {
  const [meetings, setMeetings] = useState<UnmatchedMeeting[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMeeting, setSelectedMeeting] = useState<UnmatchedMeeting | null>(null)
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ad_hoc')
  const [assigning, setAssigning] = useState(false)
  const [dateRange, setDateRange] = useState<string>('last_30_days')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchMeetings()
    fetchClients()
  }, [dateRange])

  const fetchMeetings = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        includeProcessed: 'false',
        dateRange
      })
      const response = await fetch(`/api/fireflies/unmatched?${params}`)
      if (response.ok) {
        const data = await response.json()
        setMeetings(data)
      } else {
        console.error('Error fetching unmatched meetings:', response.statusText)
      }
    } catch (error) {
      console.error('Error fetching unmatched meetings:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchClients = async () => {
    try {
      const response = await fetch('/api/clients')
      if (response.ok) {
        const data = await response.json()
        setClients(data)
      }
    } catch (error) {
      console.error('Error fetching clients:', error)
    }
  }

  const handleAssignToClient = async () => {
    if (!selectedMeeting || !selectedClientId) return

    try {
      setAssigning(true)
      const response = await fetch('/api/fireflies/unmatched', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meetingId: selectedMeeting.id,
          clientId: selectedClientId,
          category: selectedCategory
        }),
      })

      if (response.ok) {
        // Remove meeting from list
        setMeetings(meetings.filter(m => m.id !== selectedMeeting.id))
        setSelectedMeeting(null)
        setSelectedClientId('')
        alert('Meeting assigned successfully!')
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to assign meeting: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error assigning meeting:', error)
      alert('Failed to assign meeting. Please try again.')
    } finally {
      setAssigning(false)
    }
  }

  const handleDismiss = async (meetingId: string) => {
    if (!confirm('Are you sure you want to dismiss this meeting? It will be marked as processed.')) {
      return
    }

    try {
      const response = await fetch(`/api/fireflies/unmatched/${meetingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setMeetings(meetings.filter(m => m.id !== meetingId))
      } else {
        alert('Failed to dismiss meeting')
      }
    } catch (error) {
      console.error('Error dismissing meeting:', error)
      alert('Failed to dismiss meeting. Please try again.')
    }
  }

  // Filter meetings by search query
  const filteredMeetings = meetings.filter(meeting => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      meeting.meetingTitle?.toLowerCase().includes(query) ||
      meeting.transcriptSummary.toLowerCase().includes(query) ||
      meeting.participantEmails.some(email => email.toLowerCase().includes(query))
    )
  })

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title="Unmatched Fireflies Meetings" 
          subtitle="Review and assign meetings that couldn't be automatically matched to clients"
        />
        <div className="flex-1 overflow-y-auto p-8">
          {/* Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date Range
                </label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="last_7_days">Last 7 Days</option>
                  <option value="last_30_days">Last 30 Days</option>
                  <option value="last_90_days">Last 90 Days</option>
                  <option value="all">All Time</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Search
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by title, content, or participant email..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Meetings List */}
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-[#035F9E]" />
            </div>
          ) : filteredMeetings.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
              <p className="text-gray-600 dark:text-gray-400">
                {meetings.length === 0 
                  ? 'No unmatched meetings found. All meetings have been processed or assigned.'
                  : 'No meetings match your search criteria.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMeetings.map((meeting) => (
                <div
                  key={meeting.id}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {meeting.meetingTitle || 'Untitled Meeting'}
                        </h3>
                        {meeting.firefliesMeetingUrl && (
                          <a
                            href={meeting.firefliesMeetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#035F9E] hover:text-blue-700"
                            title="View in Fireflies"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(meeting.meetingDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          <span>{meeting.participantEmails.length} participant(s)</span>
                        </div>
                      </div>
                      <div className="mb-3">
                        <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3">
                          {meeting.transcriptSummary}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {meeting.participantEmails.slice(0, 5).map((email, idx) => (
                          <span
                            key={idx}
                            className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded"
                          >
                            {email}
                          </span>
                        ))}
                        {meeting.participantEmails.length > 5 && (
                          <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded">
                            +{meeting.participantEmails.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedMeeting(meeting)}
                        className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        Assign to Client
                      </button>
                      <button
                        onClick={() => handleDismiss(meeting.id)}
                        className="flex items-center gap-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 px-4 py-2 rounded-lg transition-colors text-gray-700 dark:text-gray-300"
                      >
                        <X className="w-4 h-4" />
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Assign Modal */}
          {selectedMeeting && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      Assign Meeting to Client
                    </h3>
                    <button
                      onClick={() => {
                        setSelectedMeeting(null)
                        setSelectedClientId('')
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Meeting: <span className="font-medium">{selectedMeeting.meetingTitle || 'Untitled Meeting'}</span>
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Date: {new Date(selectedMeeting.meetingDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Select Client *
                    </label>
                    <select
                      value={selectedClientId}
                      onChange={(e) => setSelectedClientId(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Choose a client...</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Meeting Category
                    </label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="ad_hoc">Ad-Hoc</option>
                      <option value="weekly">Weekly</option>
                      <option value="bi_weekly">Bi-Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>
                <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
                  <button
                    onClick={() => {
                      setSelectedMeeting(null)
                      setSelectedClientId('')
                    }}
                    className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAssignToClient}
                    disabled={!selectedClientId || assigning}
                    className="px-6 py-2 bg-[#035F9E] hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                  >
                    {assigning && <Loader2 className="w-4 h-4 animate-spin" />}
                    Assign Meeting
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

