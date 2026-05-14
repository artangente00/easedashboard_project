'use client'

import { useState, useEffect } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'

interface User {
  id: string
  username: string
  email: string
  first_name?: string
  last_name?: string
}

interface UserPickerProps {
  value?: string
  onChange?: (userId: string | null, userName: string | null) => void
  placeholder?: string
  allowMultiple?: boolean
  multipleValues?: string[]
  multipleNames?: string[]
  onMultipleChange?: (userIds: string[], userNames: string[]) => void
  disabled?: boolean
}

export default function UserPicker({
  value,
  onChange,
  placeholder = 'Select user...',
  allowMultiple = false,
  multipleValues = [],
  multipleNames = [],
  onMultipleChange,
  disabled = false,
}: UserPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  
  useEffect(() => {
    fetchUsers()
  }, [])
  
  const fetchUsers = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        setUsers(data.map((u: any) => ({
          id: u.id,
          username: u.username,
          email: u.email,
          first_name: u.first_name,
          last_name: u.last_name,
        })))
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const getUserName = (user: User) => {
    if (user.first_name && user.last_name) {
      return `${user.first_name} ${user.last_name}`
    }
    return user.username || user.email
  }
  
  const selectedUser = users.find(u => u.id === value)
  const selectedUserName = selectedUser ? getUserName(selectedUser) : null
  
  const filteredUsers = users.filter(user => {
    const name = getUserName(user).toLowerCase()
    const email = user.email?.toLowerCase() || ''
    const searchLower = search.toLowerCase()
    return name.includes(searchLower) || email.includes(searchLower)
  })
  
  const handleSelect = (user: User | null) => {
    if (allowMultiple && onMultipleChange) {
      if (user) {
        const userId = user.id
        const userName = getUserName(user)
        if (!multipleValues.includes(userId)) {
          onMultipleChange([...multipleValues, userId], [...multipleNames, userName])
        }
      }
      setIsOpen(false)
      setSearch('')
    } else {
      if (onChange) {
        if (user) {
          onChange(user.id, getUserName(user))
        } else {
          onChange(null, null)
        }
      }
      setIsOpen(false)
      setSearch('')
    }
  }
  
  const handleRemoveMultiple = (index: number) => {
    if (onMultipleChange) {
      const newIds = multipleValues.filter((_, i) => i !== index)
      const newNames = multipleNames.filter((_, i) => i !== index)
      onMultipleChange(newIds, newNames)
    }
  }
  
  return (
    <div className="relative">
      {allowMultiple ? (
        <div>
          <div className="flex flex-wrap gap-2 mb-2">
            {multipleNames.map((name, idx) => (
              <span
                key={idx}
                className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400 rounded text-sm flex items-center gap-1"
              >
                {name}
                <button
                  type="button"
                  onClick={() => handleRemoveMultiple(idx)}
                  className="hover:text-blue-600 dark:hover:text-blue-300"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-left flex items-center justify-between ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50 dark:hover:bg-gray-600'}`}
          >
            <span className="text-gray-500 dark:text-gray-400">{placeholder}</span>
            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-left flex items-center justify-between ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50 dark:hover:bg-gray-600'}`}
        >
          <span className={selectedUserName ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}>
            {selectedUserName || placeholder}
          </span>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
        </button>
      )}
      
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 max-h-60 overflow-hidden">
          <div className="p-2 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
                autoFocus
              />
            </div>
          </div>
          
          <div className="overflow-y-auto max-h-48">
            {loading ? (
              <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 text-center">
                Loading users...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 text-center">
                No users found
              </div>
            ) : (
              <>
                {!allowMultiple && (
                  <button
                    type="button"
                    onClick={() => handleSelect(null)}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <span className="text-gray-500 dark:text-gray-400">Clear selection</span>
                  </button>
                )}
                {filteredUsers.map((user) => {
                  const isSelected = allowMultiple
                    ? multipleValues.includes(user.id)
                    : value === user.id
                  
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleSelect(user)}
                      disabled={allowMultiple && isSelected}
                      className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between ${
                        isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                      } ${allowMultiple && isSelected ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div>
                        <div className="text-gray-900 dark:text-white font-medium">{getUserName(user)}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{user.email}</div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      )}
                    </button>
                  )
                })}
              </>
            )}
          </div>
        </div>
      )}
      
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}





