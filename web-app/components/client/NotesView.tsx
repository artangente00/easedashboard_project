'use client'

import { useState, useMemo, useEffect } from 'react'
import { Plus, StickyNote, Calendar, User, Search, X, Edit2, Trash2, ChevronDown, Loader2, AlertCircle, RotateCcw } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'

interface NotesViewProps {
  clientId: string
}

type NoteTag = 'Sales' | 'Risk' | 'Licensing' | 'Compliance' | 'Training' | 'Billing'

interface Note {
  id: string
  content: string
  author: string
  timestamp: Date
  tags: NoteTag[]
  associatedService?: string
}

type DateRange = 'All' | 'Last 7 Days' | 'Last 30 Days' | 'Last 90 Days'

const AVAILABLE_TAGS: NoteTag[] = ['Sales', 'Risk', 'Licensing', 'Compliance', 'Training', 'Billing']

const AVAILABLE_SERVICES = [
  'BSA Risk Assessment',
  'Bond Audit',
  'Licensing Management',
  'Branch & Team Mapping',
  'IT Security Risk Assessment',
  'Training Audit',
]

export default function NotesView({ clientId }: NotesViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedAuthor, setSelectedAuthor] = useState<string>('All')
  const [selectedTag, setSelectedTag] = useState<NoteTag | 'All'>('All')
  const [dateRange, setDateRange] = useState<DateRange>('Last 30 Days')
  const [showAddNoteModal, setShowAddNoteModal] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState<Partial<Note>>({
    content: '',
    author: user?.firstName && user?.lastName 
      ? `${user.firstName} ${user.lastName}`.trim()
      : user?.username || user?.email || 'Current User',
    tags: [],
    associatedService: undefined,
  })

  // Fetch notes from API
  useEffect(() => {
    fetchNotes()
  }, [clientId])

  const fetchNotes = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/clients/${clientId}/notes`)
      if (response.ok) {
        const data = await response.json()
        const transformedNotes = data.map((note: any) => ({
          ...note,
          timestamp: new Date(note.timestamp),
        }))
        setNotes(transformedNotes)
      } else {
        console.error('Error fetching notes:', response.statusText)
        setError('Unable to load notes')
      }
    } catch (error) {
      console.error('Error fetching notes:', error)
      setError('Unable to load notes')
    } finally {
      setLoading(false)
    }
  }

  // Get unique authors
  const uniqueAuthors = useMemo(() => {
    const authors = new Set(notes.map(n => n.author))
    return Array.from(authors)
  }, [notes])

  // Filter notes
  const filteredNotes = useMemo(() => {
    let filtered = [...notes]

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(note =>
        note.content.toLowerCase().includes(query) ||
        note.author.toLowerCase().includes(query)
      )
    }

    // Filter by author
    if (selectedAuthor !== 'All') {
      filtered = filtered.filter(note => note.author === selectedAuthor)
    }

    // Filter by tag
    if (selectedTag !== 'All') {
      filtered = filtered.filter(note => note.tags.includes(selectedTag))
    }

    // Filter by date range
    if (dateRange !== 'All') {
      const now = new Date()
      const rangeMap: Record<DateRange, number> = {
        'Last 7 Days': 7,
        'Last 30 Days': 30,
        'Last 90 Days': 90,
        'All': Infinity,
      }
      const days = rangeMap[dateRange]
      if (days !== Infinity) {
        const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
        filtered = filtered.filter(note => note.timestamp >= cutoffDate)
      }
    }

    // Sort by timestamp (newest first)
    return filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }, [notes, searchQuery, selectedAuthor, selectedTag, dateRange])

  const handleAddNote = () => {
    setEditingNote(null)
    setFormData({
      content: '',
      author: user?.firstName && user?.lastName 
        ? `${user.firstName} ${user.lastName}`.trim()
        : user?.username || user?.email || 'Current User',
      tags: [],
      associatedService: undefined,
    })
    setShowAddNoteModal(true)
  }

  const handleEditNote = (note: Note) => {
    setEditingNote(note)
    setFormData({
      content: note.content,
      author: note.author,
      tags: note.tags,
      associatedService: note.associatedService,
    })
    setShowAddNoteModal(true)
  }

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Are you sure you want to delete this note?')) {
      return
    }

    try {
      const response = await fetch(`/api/clients/${clientId}/notes/${noteId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        // Remove from local state
        setNotes(notes.filter(n => n.id !== noteId))
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to delete note: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error deleting note:', error)
      alert('Failed to delete note. Please try again.')
    }
  }

  const handleToggleTag = (tag: NoteTag) => {
    const currentTags = formData.tags || []
    const newTags = currentTags.includes(tag)
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag]
    setFormData({ ...formData, tags: newTags })
  }

  const handleSaveNote = async () => {
    if (!formData.content?.trim()) return

    try {
      setSaving(true)
      const userId = user?.id || null

      if (editingNote) {
        // Update existing note
        const response = await fetch(`/api/clients/${clientId}/notes/${editingNote.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: formData.content,
            author: formData.author,
            tags: formData.tags || [],
            associatedService: formData.associatedService,
          }),
        })

        if (response.ok) {
          const updatedNote = await response.json()
          setNotes(notes.map(n =>
            n.id === editingNote.id
              ? { ...updatedNote, timestamp: new Date(updatedNote.timestamp) }
              : n
          ))
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to update note: ${errorData.error || 'Unknown error'}`)
          return
        }
      } else {
        // Create new note
        const response = await fetch(`/api/clients/${clientId}/notes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: formData.content,
            author: formData.author || 'Current User',
            tags: formData.tags || [],
            associatedService: formData.associatedService,
            userId: userId,
          }),
        })

        if (response.ok) {
          const newNote = await response.json()
          setNotes([{ ...newNote, timestamp: new Date(newNote.timestamp) }, ...notes])
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to create note: ${errorData.error || 'Unknown error'}`)
          return
        }
      }

      setShowAddNoteModal(false)
      setEditingNote(null)
    } catch (error) {
      console.error('Error saving note:', error)
      alert('Failed to save note. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const formatTimestamp = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    }) + ' ' + date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  const getTagColor = (tag: NoteTag) => {
    const colors: Record<NoteTag, string> = {
      Sales: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      Risk: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
      Licensing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
      Compliance: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      Training: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      Billing: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400',
    }
    return colors[tag] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Notes"
        subtitle="Add and manage notes for this client"
        actions={
          !isClientViewer ? (
            <button onClick={handleAddNote} style={clientPrimaryButtonStyle}>
              <Plus size={15} />
              Add Note
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 24 }}>

      {/* Filters Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes..."
                disabled={isClientViewer}
                className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Filter
            </label>
            <select
              value={selectedAuthor}
              onChange={(e) => setSelectedAuthor(e.target.value)}
              disabled={isClientViewer}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="All">All</option>
              <option value="By Author">By Author ▼</option>
              {uniqueAuthors.map(author => (
                <option key={author} value={author}>{author}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              By Tag
            </label>
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value as NoteTag | 'All')}
              disabled={isClientViewer}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="All">All</option>
              {AVAILABLE_TAGS.map(tag => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Date Range
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              disabled={isClientViewer}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="All">All</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Notes List */}
      <div className="space-y-4">
        {error ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 flex flex-col items-center justify-center">
            <AlertCircle className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchNotes}
              className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#3b82f6] mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading notes...</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 flex flex-col items-center justify-center">
            <StickyNote className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              {notes.length === 0
                ? 'No notes yet'
                : 'No notes found matching your filters.'}
            </p>
            {notes.length === 0 && !isClientViewer && (
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">Click "Add Note" to create your first note.</p>
            )}
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div
              key={note.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <StickyNote className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex-1">
                      <p className="text-gray-900 dark:text-white mb-3 whitespace-pre-wrap">{note.content}</p>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{formatTimestamp(note.timestamp)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>{note.author}</span>
                        </div>
                      </div>
                    </div>
                    {!isClientViewer && (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => handleEditNote(note)}
                          className="text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  {/* Tags */}
                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {note.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getTagColor(tag)}`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {/* Associated Service */}
                  {note.associatedService && (
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 italic">
                      Service: {note.associatedService}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Note Modal */}
      {showAddNoteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingNote ? 'Edit Note' : 'Add Note'}
                </h3>
                <button
                  onClick={() => setShowAddNoteModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Note Content
                </label>
                <textarea
                  value={formData.content || ''}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Enter your note..."
                  rows={6}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Author
                </label>
                <input
                  type="text"
                  value={formData.author || ''}
                  onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                  readOnly={isClientViewer}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Author name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tags (Optional - associated with specific Service)
                </label>
                <div className="flex flex-wrap gap-2 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  {AVAILABLE_TAGS.map((tag) => (
                    <label
                      key={tag}
                      className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 p-2 rounded transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={(formData.tags || []).includes(tag)}
                        onChange={() => handleToggleTag(tag)}
                        disabled={isClientViewer}
                        className="w-4 h-4 text-[#3b82f6] focus:ring-[#3b82f6] border-gray-300 rounded"
                      />
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${getTagColor(tag)}`}>
                        {tag}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Associated Service (Optional)
                </label>
                <select
                  value={formData.associatedService || ''}
                  onChange={(e) => setFormData({ ...formData, associatedService: e.target.value || undefined })}
                  disabled={isClientViewer}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">None</option>
                  {AVAILABLE_SERVICES.map(service => (
                    <option key={service} value={service}>{service}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
              <button
                onClick={() => setShowAddNoteModal(false)}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
              >
                {isClientViewer ? 'Close' : 'Cancel'}
              </button>
              {!isClientViewer && (
                <button
                  onClick={handleSaveNote}
                  disabled={saving}
                  className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingNote ? 'Update' : 'Add'} Note
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
