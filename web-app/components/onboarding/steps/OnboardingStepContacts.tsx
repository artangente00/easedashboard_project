'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Trash2 } from 'lucide-react'

interface OnboardingStepContactsProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

export default function OnboardingStepContacts({
  clientId,
  data,
  onChange,
}: OnboardingStepContactsProps) {
  const [contacts, setContacts] = useState<any[]>(data?.contacts || [])
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingContact, setEditingContact] = useState<any>(null)
  // F-009: emails already on the team roster (Step 6). Used to surface an
  // inline notice in the Add Contact modal so the user knows the records
  // will be linked instead of duplicated.
  const [peopleByEmail, setPeopleByEmail] = useState<Record<string, string>>({})

  useEffect(() => {
    if (clientId && !data) {
      // Load existing contacts
      fetch(`/api/clients/${clientId}/contacts`)
        .then((res) => res.json())
        .then((json) => {
          if (json.contacts) {
            setContacts(json.contacts)
            onChange({ contacts: json.contacts })
          }
        })
        .catch(console.error)
    }
  }, [clientId, data])

  useEffect(() => {
    if (!clientId) return
    fetch(`/api/clients/${clientId}/people`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const arr = Array.isArray(json) ? json : (json?.people || [])
        const map: Record<string, string> = {}
        for (const p of arr) {
          if (p?.email) map[String(p.email).toLowerCase()] = p.full_name || p.fullName || p.name || ''
        }
        setPeopleByEmail(map)
      })
      .catch(() => {})
  }, [clientId])

  const handleAddContact = (contact: any) => {
    // Convert roles array to the format expected by the API
    const contactWithRoles = {
      ...contact,
      roles: contact.roles || [],
    }
    
    if (editingContact !== null) {
      setContacts(contacts.map((c, i) => (i === editingContact ? contactWithRoles : c)))
      setEditingContact(null)
    } else {
      setContacts([...contacts, contactWithRoles])
    }
    setShowAddModal(false)
    onChange({ 
      contacts: editingContact !== null 
        ? contacts.map((c, i) => (i === editingContact ? contactWithRoles : c)) 
        : [...contacts, contactWithRoles] 
    })
  }

  const handleRemoveContact = (index: number) => {
    const newContacts = contacts.filter((_, i) => i !== index)
    setContacts(newContacts)
    onChange({ contacts: newContacts })
  }

  const handleEditContact = (index: number) => {
    setEditingContact(index)
    setShowAddModal(true)
  }

  const hasPrimaryComplianceContact = contacts.some((c) => 
    c.roles?.includes('Primary Compliance Contact') || c.isPrimaryComplianceContact
  )

  useEffect(() => {
    onChange({ contacts })
  }, [contacts])

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Client Contacts
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          The people we work with directly at the client — primary points-of-contact for billing, compliance, training, and portal access. At least one contact must be marked as <strong>Primary Compliance Contact</strong>.
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Heads-up: contacts you add here will also appear in <strong>Step 6 — People</strong> (the full team roster). Add the client&apos;s wider team in Step 6.
        </p>
        {!hasPrimaryComplianceContact && contacts.length > 0 && (
          <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
            ⚠️ At least one contact must be marked as Primary Compliance Contact
          </p>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium text-gray-900 dark:text-white">
          Contacts ({contacts.length})
        </h4>
        <button
          onClick={() => {
            setEditingContact(null)
            setShowAddModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Contact
        </button>
      </div>

      {contacts.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No contacts added yet. Click "Add Contact" to get started.
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((contact, index) => (
            <div
              key={index}
              className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {contact.name}
                    </span>
                    {contact.roles?.map((role: string) => (
                      <span 
                        key={role}
                        className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded"
                      >
                        {role}
                      </span>
                    ))}
                    {contact.isPrimaryComplianceContact && !contact.roles?.includes('Primary Compliance Contact') && (
                      <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded">
                        Primary Compliance Contact
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {contact.email} {contact.phone && `• ${contact.phone}`}
                  </div>
                  {contact.title && (
                    <div className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                      {contact.title}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEditContact(index)}
                    className="text-[#035F9E] hover:underline text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleRemoveContact(index)}
                    className="text-red-500 hover:underline text-sm"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <ContactModal
          contact={editingContact !== null ? contacts[editingContact] : null}
          existingContacts={contacts}
          peopleByEmail={peopleByEmail}
          onSave={handleAddContact}
          onClose={() => {
            setShowAddModal(false)
            setEditingContact(null)
          }}
        />
      )}
    </div>
  )
}

type ContactRole = 
  | 'Billing Contact'
  | 'Primary Compliance Contact'
  | 'Primary Portal User'
  | 'Secondary Portal User'
  | 'Training/HR Contact'

const ALL_ROLES: ContactRole[] = [
  'Billing Contact',
  'Primary Compliance Contact',
  'Primary Portal User',
  'Secondary Portal User',
  'Training/HR Contact',
]

function ContactModal({
  contact,
  existingContacts,
  peopleByEmail,
  onSave,
  onClose,
}: {
  contact: any
  existingContacts: any[]
  peopleByEmail: Record<string, string>
  onSave: (contact: any) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState({
    name: contact?.name || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    title: contact?.title || '',
    roles: contact?.roles || [],
  })

  const handleToggleRole = (role: ContactRole) => {
    const currentRoles = formData.roles || []
    const newRoles = currentRoles.includes(role)
      ? currentRoles.filter((r: string) => r !== role)
      : [...currentRoles, role]
    setFormData({ ...formData, roles: newRoles })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
              {contact ? 'Edit Contact' : 'Add Contact'}
            </h3>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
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
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Owner/CEO"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., john@example.com"
                />
                {(() => {
                  const matchName = peopleByEmail[formData.email.trim().toLowerCase()]
                  if (!matchName || !formData.email.trim()) return null
                  return (
                    <p className="mt-2 text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded px-3 py-2">
                      This email is already on the team roster as <strong>{matchName}</strong>. We&apos;ll link these records — Contacts info won&apos;t overwrite their Step 6 details.
                    </p>
                  )
                })()}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Phone
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  pattern="[0-9\s\-\(\)\+]+"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., 555-111-2222"
                  maxLength={20}
                />
              </div>
            </div>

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
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              {contact ? 'Update' : 'Add'} Contact
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

