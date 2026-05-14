'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, ChevronRight, X, Trash2, Users, AlertCircle, RotateCcw } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ClientTabHeader, { clientPrimaryButtonStyle } from './ClientTabHeader'

interface ContactsViewProps {
  clientId: string
}

type ContactRole = 
  | 'Billing Contact'
  | 'Primary Compliance Contact'
  | 'Primary Portal User'
  | 'Secondary Portal User'
  | 'Training/HR Contact'

interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  roles: ContactRole[]
}

const ALL_ROLES: ContactRole[] = [
  'Billing Contact',
  'Primary Compliance Contact',
  'Primary Portal User',
  'Secondary Portal User',
  'Training/HR Contact',
]

export default function ContactsView({ clientId }: ContactsViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAddContactModal, setShowAddContactModal] = useState(false)
  const [editingContact, setEditingContact] = useState<Contact | null>(null)
  const [formData, setFormData] = useState<Partial<Contact>>({
    name: '',
    title: '',
    email: '',
    phone: '',
    roles: [],
  })

  useEffect(() => {
    fetchContacts()
  }, [clientId])

  const fetchContacts = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/clients/${clientId}/contacts`)
      if (response.ok) {
        const data = await response.json()
        setContacts(data)
      } else {
        console.error('Failed to fetch contacts:', response.statusText)
        setError('Unable to load contacts')
        setContacts([])
      }
    } catch (error) {
      console.error('Error fetching contacts:', error)
      setError('Unable to load contacts')
      setContacts([])
    } finally {
      setLoading(false)
    }
  }

  const handleAddContact = () => {
    setEditingContact(null)
    setFormData({
      name: '',
      title: '',
      email: '',
      phone: '',
      roles: [],
    })
    setShowAddContactModal(true)
  }

  const handleEditContact = (contact: Contact) => {
    setEditingContact(contact)
    setFormData(contact)
    setShowAddContactModal(true)
  }

  const handleToggleRole = (role: ContactRole) => {
    const currentRoles = formData.roles || []
    const newRoles = currentRoles.includes(role)
      ? currentRoles.filter(r => r !== role)
      : [...currentRoles, role]
    setFormData({ ...formData, roles: newRoles })
  }

  const handleSaveContact = async () => {
    try {
      if (editingContact) {
        // Update existing contact
        const response = await fetch(`/api/clients/${clientId}/contacts/${editingContact.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
        if (response.ok) {
          await fetchContacts()
          setShowAddContactModal(false)
          setEditingContact(null)
        } else {
          const error = await response.json()
          alert(error.error || 'Failed to update contact')
        }
      } else {
        // Create new contact
        const response = await fetch(`/api/clients/${clientId}/contacts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            userId: user?.id || null, // Include user ID for activity tracking
          }),
        })
        if (response.ok) {
          const newContact = await response.json()
          console.log('Contact created:', newContact)
          await fetchContacts() // Refresh the list from database
          setShowAddContactModal(false)
          setEditingContact(null)
          // Reset form
          setFormData({
            name: '',
            title: '',
            email: '',
            phone: '',
            roles: [],
          })
        } else {
          const error = await response.json()
          console.error('Failed to create contact:', error)
          alert(error.error || 'Failed to create contact')
        }
      }
    } catch (error) {
      console.error('Error saving contact:', error)
      alert('Failed to save contact')
    }
  }

  const handleDeleteContact = async (contactId: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return

    try {
      const response = await fetch(`/api/clients/${clientId}/contacts/${contactId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        await fetchContacts()
      } else {
        alert('Failed to delete contact')
      }
    } catch (error) {
      console.error('Error deleting contact:', error)
      alert('Failed to delete contact')
    }
  }

  const getRoleDisplayName = (role: ContactRole): string => {
    const roleMap: Record<ContactRole, string> = {
      'Billing Contact': 'Billing',
      'Primary Compliance Contact': 'Primary Compliance',
      'Primary Portal User': 'Portal',
      'Secondary Portal User': 'Secondary Portal',
      'Training/HR Contact': 'Training/HR',
    }
    return roleMap[role] || role
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Contacts"
        subtitle="Manage contacts for this client"
        actions={
          !isClientViewer ? (
            <button onClick={handleAddContact} style={clientPrimaryButtonStyle}>
              <Plus size={15} />
              Add Contact
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 24 }}>

      {/* MAIN CONTACTS Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-6">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white uppercase">Main Contacts</h3>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
              <button
                onClick={fetchContacts}
                className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="p-8 text-center text-gray-600 dark:text-gray-400">
              Loading contacts...
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Users className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No contacts found</p>
              {!isClientViewer && (
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">Click "Add Contact" to create one.</p>
              )}
            </div>
          ) : (
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Roles
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {contacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {contact.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {contact.title}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {contact.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {contact.phone}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="flex flex-wrap gap-1">
                      {contact.roles.map((role) => (
                        <span
                          key={role}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
                        >
                          {getRoleDisplayName(role)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {!isClientViewer && (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleEditContact(contact)}
                          className="flex items-center gap-1 text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        >
                          <span>Edit</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteContact(contact.id)}
                          className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                          title="Delete contact"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {/* Add/Edit Contact Modal */}
      {showAddContactModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingContact ? 'Edit Contact' : 'Add Contact'}
                </h3>
                <button
                  onClick={() => setShowAddContactModal(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    readOnly={isClientViewer}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., John Smith"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={formData.title || ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    readOnly={isClientViewer}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., Owner/CEO"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    readOnly={isClientViewer}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., john@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    pattern="[0-9\s\-\(\)\+]+"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    readOnly={isClientViewer}
                    disabled={isClientViewer}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., 555-111-2222"
                    maxLength={20}
                  />
                </div>
              </div>
              
              {/* Role checkboxes per contact */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Roles
                </label>
                <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  {ALL_ROLES.map((role) => (
                    <label
                      key={role}
                      className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 p-2 rounded transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={(formData.roles || []).includes(role)}
                        onChange={() => handleToggleRole(role)}
                        disabled={isClientViewer}
                        className="w-4 h-4 text-[#3b82f6] focus:ring-[#3b82f6] border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{role}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
              <button
                onClick={() => setShowAddContactModal(false)}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
              >
                {isClientViewer ? 'Close' : 'Cancel'}
              </button>
              {!isClientViewer && (
                <button
                  onClick={handleSaveContact}
                  className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  {editingContact ? 'Update' : 'Add'} Contact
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
