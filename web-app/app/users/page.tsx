'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/lib/permissions'
import type { ExtendedUserRole } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'
import { Plus, User, Mail, Shield, Building2, Edit, Trash2, Users, Upload, Copy, CheckCircle, AlertCircle, Search, MoreVertical, Clock, X, RefreshCw, ChevronDown, HelpCircle } from 'lucide-react'
import Avatar from '@/components/Avatar'

interface UserManagement {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  role: ExtendedUserRole
  clientId?: string
  title?: string
  department?: string
  profilePicture?: string
  cognito_sub?: string
  is_ease_team?: boolean
  clientName?: string
  billingAccess?: boolean
  fulfillmentContact?: boolean
  activationStatus?: 'active' | 'inactive' | 'pending'
}

// Mock users - In production, this would come from an API
const mockUsers: UserManagement[] = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@easecompliance.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    title: 'Administrator',
    department: 'IT',
  },
  {
    id: '2',
    username: 'jane.doe',
    email: 'jane.doe@easecompliance.com',
    firstName: 'Jane',
    lastName: 'Doe',
    role: 'compliance_officer',
    title: 'Compliance Officer',
    department: 'Compliance',
  },
  {
    id: '3',
    username: 'john.smith',
    email: 'john.smith@easecompliance.com',
    firstName: 'John',
    lastName: 'Smith',
    role: 'compliance_officer',
    title: 'Senior Compliance Officer',
    department: 'Compliance',
  },
  {
    id: '4',
    username: 'abc.mortgage',
    email: 'contact@abcmortgage.com',
    firstName: 'ABC',
    lastName: 'Mortgage',
    role: 'client',
    clientId: '1',
    title: 'Compliance Manager',
  },
  {
    id: '5',
    username: 'xyz.financial',
    email: 'compliance@xyzfinancial.com',
    firstName: 'XYZ',
    lastName: 'Financial',
    role: 'client',
    clientId: '2',
    title: 'Risk Officer',
  },
]

const roleColors = {
  super_admin: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
  team_member: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  client_admin: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  client_viewer: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400',
}

const roleLabels = {
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  team_member: 'Team Member',
  client_admin: 'Client Administrator',
  client_viewer: 'Client Viewer',
}

export default function UsersPage() {
  const { user: currentUser, hasAccess } = useAuth()
  const { clients, loading: clientsLoading } = useClients()
  
  // Initialize with mock users so page is never empty
  // Loading starts as false since we have mock users to show
  const [users, setUsers] = useState<UserManagement[]>(mockUsers)
  const [allUsers, setAllUsers] = useState<UserManagement[]>([]) // Store all users for filtering
  const [filter, setFilter] = useState<'all' | 'ease_team' | 'clients'>('all')
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number }>({ top: 0, right: 0 })
  const [searchQuery, setSearchQuery] = useState('')
  const [invitations, setInvitations] = useState<any[]>([])
  const [isLoadingInvitations, setIsLoadingInvitations] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showActionsMenu, setShowActionsMenu] = useState<string | null>(null)
  
  // Filter states
  const [filterCompany, setFilterCompany] = useState<string>('')
  const [filterAccessLevel, setFilterAccessLevel] = useState<string>('')
  const [filterActivationStatus, setFilterActivationStatus] = useState<string>('')
  const [filterName, setFilterName] = useState<string>('')
  const [expandedUserDetails, setExpandedUserDetails] = useState<string | null>(null)
  
  // Load users from API
  const loadUsers = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      // Add timeout to prevent hanging
      const controller = new AbortController()
      const timeoutId = setTimeout(() => {
        controller.abort()
      }, 8000) // 8 second timeout
      
      const response = await fetch('/api/users', {
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      
      // Log response details for debugging
      console.log('Users API response status:', response.status, response.statusText)
      
      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = 'Failed to load users'
        let errorData: any = null
        
        try {
          const text = await response.text()
          console.error('Error response text:', text)
          
          if (text) {
            try {
              errorData = JSON.parse(text)
              errorMessage = errorData.error || errorData.message || errorMessage
            } catch {
              // If not JSON, use the text as error message
              errorMessage = text || response.statusText || errorMessage
            }
          } else {
            errorMessage = response.statusText || errorMessage
          }
        } catch (parseError) {
          console.error('Error parsing error response:', parseError)
          errorMessage = response.statusText || 'Failed to load users'
        }
        
        console.error('API error:', errorMessage)
        throw new Error(errorMessage)
      }
      
      const data = await response.json()
      console.log('Users API response data:', data)
      
      // Check if the response contains an error field
      if (data && typeof data === 'object' && 'error' in data) {
        throw new Error(data.error)
      }
      
      // Ensure data is an array
      if (!Array.isArray(data)) {
        console.error('Unexpected response format:', data)
        throw new Error('Invalid response format from server')
      }
      
      console.log(`Loaded ${data.length} users from API`)
      
      // Map database users to UserManagement format
      // Profile pictures are now included in the API response from storage
      const mappedUsers: UserManagement[] = data.map((user: any) => {
        console.log('Mapping user:', user.id, user.username, user.clients)
        // Determine activation status based on cognito_sub
        let activationStatus: 'active' | 'inactive' | 'pending' = 'pending'
        if (user.cognito_sub) {
          activationStatus = 'active'
        } else {
          activationStatus = 'inactive'
        }
        
        return {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.first_name || '',
          lastName: user.last_name || '',
          role: user.role as UserRole,
          clientId: user.client_id || undefined,
          title: user.title || undefined,
          department: user.department || undefined,
          profilePicture: user.profilePicture || undefined,
          cognito_sub: user.cognito_sub || undefined,
          is_ease_team: user.is_ease_team || false,
          clientName: user.clients?.name || undefined,
          billingAccess: user.billing_access || false,
          fulfillmentContact: user.fulfillment_contact || false,
          activationStatus,
        }
      })
      
      console.log(`Mapped ${mappedUsers.length} users`)
      setAllUsers(mappedUsers) // Store all users
      
      // Apply filter
      const filteredUsers = filter === 'all' 
        ? mappedUsers 
        : filter === 'ease_team'
        ? mappedUsers.filter(u => {
            // EASE Team: Users with EASE Internal organization (Super Admin, Admin, Team Member roles)
            const isEaseRole = ['super_admin', 'admin', 'team_member'].includes(u.role)
            return isEaseRole || u.is_ease_team === true
          })
        : mappedUsers.filter(u => {
            // Client Users: Only Client Administrator and Client Viewer roles
            return ['client_admin', 'client_viewer'].includes(u.role)
          })
      
      setUsers(filteredUsers)
    } catch (err: any) {
      // Handle timeout separately
      if (err.name === 'AbortError') {
        console.warn('⚠️ Users: Request timeout, using mock users as fallback')
        setError('Request timeout - using demo data')
        setIsLoading(false)
        setUsers(mockUsers)
        return
      }
      console.error('Error loading users:', err)
      console.error('Error details:', {
        message: err?.message,
        stack: err?.stack,
        name: err?.name,
      })
      
      const errorMessage = err?.message || 'Unknown error'
      
      // Provide helpful error messages
      if (errorMessage.includes('DATABASE_URL') || errorMessage.includes('connection') || errorMessage.includes('Database')) {
        setError('Database connection failed. Add DATABASE_URL in Vercel Settings → Environment Variables. Use connection pooling URL (port 6543 with ?pgbouncer=true). See VERCEL_DATABASE_SETUP.md for details.')
      } else if (errorMessage.includes('P1001') || errorMessage.includes('Can\'t reach database')) {
        setError('Cannot connect to database. Verify your database is active and DATABASE_URL is configured correctly.')
      } else if (errorMessage.includes('Prisma client') || errorMessage.includes('PrismaClient')) {
        setError('Database client not initialized. Please run: npx prisma generate')
      } else if (errorMessage.includes('Authentication failed')) {
        setError('Database authentication failed. Check your DATABASE_URL password in Vercel environment variables.')
      } else {
        setError(`Failed to load users: ${errorMessage}. Check the browser console for details.`)
      }
      
      // Fallback to mock users on error (for development)
      if (process.env.NODE_ENV === 'development') {
        console.warn('Using mock users as fallback in development mode')
        setAllUsers(mockUsers)
        // Apply filter to mock users
        const filteredMockUsers = filter === 'all' 
          ? mockUsers 
          : filter === 'ease_team'
          ? mockUsers.filter(u => u.is_ease_team === true)
          : mockUsers.filter(u => u.is_ease_team !== true)
        setUsers(filteredMockUsers)
      }
    } finally {
      setIsLoading(false)
    }
  }
  
  // Load users and invitations on mount
  useEffect(() => {
    loadUsers()
    loadInvitations()
    
    // Safety net: Force loading to false after 10 seconds
    const safetyTimeout = setTimeout(() => {
      if (isLoading) {
        console.warn('⚠️ Users: Safety timeout - forcing loading to false')
        setIsLoading(false)
        // Users already initialized with mockUsers, so no need to set them here
        // The real API data will replace mock users if successful
      }
    }, 10000)
    
    return () => clearTimeout(safetyTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Close actions menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.actions-menu') && !target.closest('.actions-menu-trigger')) {
        setShowActionsMenu(null)
      }
    }
    if (showActionsMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showActionsMenu])
  
  // Update users when team members change (for profile pictures)
  useEffect(() => {
    const handleUpdate = () => {
      loadUsers()
    }
    window.addEventListener('userProfileUpdated', handleUpdate)
    return () => {
      window.removeEventListener('userProfileUpdated', handleUpdate)
    }
  }, [])

  // Load invitations
  const loadInvitations = async () => {
    try {
      setIsLoadingInvitations(true)
      const response = await fetch('/api/invitations')
      if (response.ok) {
        const data = await response.json()
        setInvitations(data || [])
      }
    } catch (err) {
      console.error('Error loading invitations:', err)
    } finally {
      setIsLoadingInvitations(false)
    }
  }

  // Track which invitations are currently being mutated (prevents double-clicks).
  const [invitationBusy, setInvitationBusy] = useState<Record<string, 'resend' | 'cancel' | 'copy'>>({})

  const setBusy = (token: string, op: 'resend' | 'cancel' | 'copy' | null) => {
    setInvitationBusy((prev) => {
      const next = { ...prev }
      if (op) next[token] = op
      else delete next[token]
      return next
    })
  }

  const buildInviteUrl = (token: string) =>
    `${typeof window !== 'undefined' ? window.location.origin : ''}/accept-invitation?token=${encodeURIComponent(token)}`

  const formatAgo = (iso: string): string => {
    const diffMs = Date.now() - new Date(iso).getTime()
    const mins = Math.round(diffMs / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.round(mins / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.round(hours / 24)
    return `${days}d ago`
  }

  // Calculate metrics (use allUsers if available, otherwise use users)
  const usersForMetrics = allUsers.length > 0 ? allUsers : users
  const metrics = {
    totalUsers: usersForMetrics.length,
    easeTeamCount: usersForMetrics.filter(u => u.is_ease_team === true).length,
    clientUsersCount: usersForMetrics.filter(u => u.is_ease_team !== true && u.cognito_sub).length,
    unlinkedCount: usersForMetrics.filter(u => !u.cognito_sub).length,
  }

  // Apply filter and search when they change
  useEffect(() => {
    if (allUsers.length > 0) {
      let filteredUsers = filter === 'all' 
        ? allUsers 
        : filter === 'ease_team'
        ? allUsers.filter(u => {
            // EASE Team: Users with EASE Internal organization (Super Admin, Admin, Team Member roles)
            const isEaseRole = ['super_admin', 'admin', 'team_member'].includes(u.role)
            return isEaseRole || u.is_ease_team === true
          })
        : allUsers.filter(u => {
            // Client Users: Only Client Administrator and Client Viewer roles
            return ['client_admin', 'client_viewer'].includes(u.role)
          })
      
      setUsers(filteredUsers)
    }
  }, [filter, allUsers])
  const [showAddUser, setShowAddUser] = useState(false)
  const [showEditUser, setShowEditUser] = useState(false)
  const [editingUser, setEditingUser] = useState<UserManagement | null>(null)
  const [selectedRole, setSelectedRole] = useState<ExtendedUserRole>('team_member')
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [formState, setFormState] = useState({
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    title: '',
    department: '',
  })
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null)
  const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(null)
  const [uploadingPicture, setUploadingPicture] = useState(false)

  // All authenticated users can access user management (role restrictions removed)

  // Get access level label based on role
  const getAccessLevelLabel = (role: ExtendedUserRole): string => {
    if (role === 'super_admin') return 'Super Admin'
    if (role === 'admin') return 'Admin'
    if (role === 'team_member') return 'Team Member'
    if (role === 'client_admin') return 'Client Admin'
    if (role === 'client_viewer') return 'Client Viewer'
    if (role === 'compliance_officer') return 'Compliance Officer'
    if (role === 'client') return 'Client User'
    if (role === 'manager') return 'Manager'
    if (role === 'analyst') return 'Analyst'
    // fallback: capitalize and replace underscores
    return (role as string).split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  }

  // Apply all filters
  const applyFilters = (userList: UserManagement[]): UserManagement[] => {
    let filtered = userList

    // Filter by company
    if (filterCompany) {
      filtered = filtered.filter(u => 
        u.clientName?.toLowerCase().includes(filterCompany.toLowerCase()) ||
        (u.is_ease_team && filterCompany.toLowerCase() === 'ease internal')
      )
    }

    // Filter by access level
    if (filterAccessLevel) {
      filtered = filtered.filter(u => u.role === filterAccessLevel)
    }

    // Filter by activation status
    if (filterActivationStatus) {
      filtered = filtered.filter(u => u.activationStatus === filterActivationStatus)
    }

    // Filter by name
    if (filterName) {
      const nameQuery = filterName.toLowerCase()
      filtered = filtered.filter(u => 
        u.firstName.toLowerCase().includes(nameQuery) ||
        u.lastName.toLowerCase().includes(nameQuery) ||
        u.email.toLowerCase().includes(nameQuery)
      )
    }

    return filtered
  }

  // Get filtered users
  const filteredUsers = applyFilters(users)

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div style={{ flex:1, overflowY:"auto", padding:24 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
            {/* Page Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 style={{ fontSize:20, fontWeight:600, color:"#111827", margin:0 }}>Users</h1>
                <p style={{ fontSize:13, color:"#6B7280", marginTop:2 }}>Create and manage user access across EASE.</p>
              </div>
              <div className="flex gap-3">
                {/* "Link Existing User" button intentionally removed —
                    feature is not implemented; was firing alert("coming soon")
                    in a production tool. Reintroduce when the flow ships. */}
                <button
                  onClick={() => setShowAddUser(true)}
                  style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px", borderRadius:6, background:"#035F9E", color:"white", border:"none", fontSize:13, fontWeight:500, cursor:"pointer" }}
                >
                  <Plus className="w-4 h-4" />
                  Invite User
                </button>
              </div>
            </div>

            {/* Filter Section */}
            <div style={{ background:"white", borderRadius:8, border:"1px solid #E5E7EB", padding:"16px 20px", marginBottom:0 }}>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Company</label>
                  <select
                    value={filterCompany}
                    onChange={(e) => setFilterCompany(e.target.value)}
                    style={{ width:"100%", padding:"6px 10px", border:"1px solid #E5E7EB", borderRadius:6, fontSize:13, color:"#111827", background:"white" }}>
                    <option value="">All Companies</option>
                    <option value="EASE Internal">EASE Internal</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.name}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Access Level</label>
                  <select
                    value={filterAccessLevel}
                    onChange={(e) => setFilterAccessLevel(e.target.value)}
                    style={{ width:"100%", padding:"6px 10px", border:"1px solid #E5E7EB", borderRadius:6, fontSize:13, color:"#111827", background:"white" }}>
                    <option value="">All Access Levels</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="admin">Admin</option>
                    <option value="team_member">Team Member</option>
                    <option value="client_admin">Client Admin</option>
                    <option value="client_viewer">Client Viewer</option>
                  </select>
                </div>
                <div>
                  <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Status</label>
                  <select
                    value={filterActivationStatus}
                    onChange={(e) => setFilterActivationStatus(e.target.value)}
                    style={{ width:"100%", padding:"6px 10px", border:"1px solid #E5E7EB", borderRadius:6, fontSize:13, color:"#111827", background:"white" }}>
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label style={{ display:"block", fontSize:11, fontWeight:600, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Search</label>
                  <input
                    type="text"
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                    placeholder="Search by name..."
                    style={{ width:"100%", padding:"6px 10px", border:"1px solid #E5E7EB", borderRadius:6, fontSize:13, color:"#111827", background:"white" }}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setFilterCompany('')
                    setFilterAccessLevel('')
                    setFilterActivationStatus('')
                    setFilterName('')
                  }}
                  style={{ padding:"6px 14px", borderRadius:6, background:"#035F9E", color:"white", border:"none", fontSize:13, fontWeight:500, cursor:"pointer" }}
                >
                  Filter
                </button>
                <button
                  onClick={() => {
                    setFilterCompany('')
                    setFilterAccessLevel('')
                    setFilterActivationStatus('')
                    setFilterName('')
                  }}
                  className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Clear Filter
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            {/* Pending Invitations Section */}
            {invitations.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Pending Invitations</h3>
                      <span style={{ padding:"1px 7px", background:"#035F9E", color:"white", borderRadius:4, fontSize:11, fontWeight:600 }}>
                        {invitations.length}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {invitations.map((invitation) => {
                    const busy = invitationBusy[invitation.token]
                    const isExpired = invitation.is_expired
                    const wasResent = invitation.was_resent
                    const inviterName = invitation.inviter_name || invitation.inviter_email || null
                    return (
                    <div key={invitation.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isExpired ? 'bg-red-100 dark:bg-red-900/20' : 'bg-blue-100 dark:bg-blue-900/20'}`}>
                              <Mail className={`w-5 h-5 ${isExpired ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'}`} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-medium text-gray-900 dark:text-white">{invitation.email}</p>
                                {isExpired && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 uppercase tracking-wider">
                                    Expired
                                  </span>
                                )}
                                {invitation.delivery_status === 'delivered' && (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 uppercase tracking-wider"
                                    title={`Delivered${invitation.delivered_at ? ' ' + formatAgo(invitation.delivered_at) : ''}`}
                                  >
                                    Delivered
                                  </span>
                                )}
                                {invitation.delivery_status === 'failed' && (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 uppercase tracking-wider"
                                    title={invitation.delivery_detail || 'Email bounced'}
                                  >
                                    Bounced
                                  </span>
                                )}
                                {invitation.delivery_status === 'complained' && (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 uppercase tracking-wider"
                                    title={invitation.delivery_detail || 'Recipient marked as spam'}
                                  >
                                    Complained
                                  </span>
                                )}
                                {invitation.delivery_status === 'pending' && !isExpired && (
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 uppercase tracking-wider"
                                    title="Email sent, awaiting Mailgun confirmation"
                                  >
                                    Sending
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${roleColors[invitation.role as UserRole] || 'bg-gray-100 text-gray-800'}`}>
                                  {roleLabels[invitation.role as UserRole] || invitation.role}
                                </span>
                                {invitation.clients && (
                                  <span className="text-xs text-gray-500 dark:text-gray-400">
                                    • {invitation.clients.name}
                                  </span>
                                )}
                                {invitation.is_ease_team && (
                                  <span className="text-xs text-gray-500 dark:text-gray-400">• EASE Team</span>
                                )}
                                {inviterName && (
                                  <span className="text-xs text-gray-500 dark:text-gray-400">
                                    • Invited by {inviterName}
                                  </span>
                                )}
                                {wasResent && invitation.resent_at && (
                                  <span className="text-xs text-blue-600 dark:text-blue-400">
                                    • Resent {formatAgo(invitation.resent_at)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className={`text-xs ${isExpired ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
                              {isExpired ? 'Expired ' : 'Expires '}
                              {new Date(invitation.expires_at).toLocaleDateString()}
                            </p>
                          </div>
                          <button
                            disabled={!!busy}
                            onClick={async () => {
                              setBusy(invitation.token, 'copy')
                              try {
                                await navigator.clipboard.writeText(buildInviteUrl(invitation.token))
                                alert('Invitation link copied to clipboard. You can share it directly with the invitee.')
                              } catch {
                                prompt('Copy this invitation link:', buildInviteUrl(invitation.token))
                              } finally {
                                setBusy(invitation.token, null)
                              }
                            }}
                            className="text-gray-600 hover:text-gray-800 dark:text-gray-400 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Copy invitation link"
                            aria-label={`Copy invitation link for ${invitation.email}`}
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            disabled={!!busy}
                            onClick={async () => {
                              setBusy(invitation.token, 'resend')
                              try {
                                const response = await fetch(`/api/invitations/${invitation.token}`, {
                                  method: 'POST',
                                })
                                if (response.ok) {
                                  alert(`Invitation resent to ${invitation.email}. New expiration in 7 days.`)
                                  await loadInvitations()
                                } else {
                                  const err = await response.json().catch(() => ({}))
                                  const msg = err.error || err.detail || 'Failed to resend invitation'
                                  alert(response.status === 429 ? msg : msg)
                                }
                              } catch (err) {
                                console.error('Error resending invitation:', err)
                                alert('Failed to resend invitation')
                              } finally {
                                setBusy(invitation.token, null)
                              }
                            }}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Resend invitation"
                            aria-label={`Resend invitation to ${invitation.email}`}
                          >
                            <RefreshCw className={`w-4 h-4 ${busy === 'resend' ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            disabled={!!busy}
                            onClick={async () => {
                              if (!confirm(`Cancel invitation for ${invitation.email}?`)) return
                              setBusy(invitation.token, 'cancel')
                              try {
                                const response = await fetch(`/api/invitations/${invitation.token}`, {
                                  method: 'DELETE',
                                })
                                if (response.ok) {
                                  await loadInvitations()
                                } else {
                                  const err = await response.json().catch(() => ({}))
                                  alert(err.error || 'Failed to cancel invitation')
                                }
                              } catch (err) {
                                console.error('Error canceling invitation:', err)
                                alert('Failed to cancel invitation')
                              } finally {
                                setBusy(invitation.token, null)
                              }
                            }}
                            className="text-red-600 hover:text-red-700 dark:text-red-400 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Cancel invitation"
                            aria-label={`Cancel invitation for ${invitation.email}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            )}

            {/* Loading State */}
            {isLoading ? (
              <div style={{ background:"white", borderRadius:8, border:"1px solid #E5E7EB", padding:32 }}>
                <div className="space-y-4">
                  {/* Skeleton for metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
                    ))}
                  </div>
                  {/* Skeleton for table */}
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
                    ))}
                  </div>
                </div>
              </div>
            ) : filteredUsers.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
                  <Users className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    {filterCompany || filterAccessLevel || filterActivationStatus || filterName ? 'No users match your filters' : 'No users found'}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
                    {filterCompany || filterAccessLevel || filterActivationStatus || filterName
                      ? 'Try adjusting your filters to see more results.'
                      : 'Get started by inviting your first user to the platform.'}
                  </p>
                  {!(filterCompany || filterAccessLevel || filterActivationStatus || filterName) && (
                    <button
                      onClick={() => setShowAddUser(true)}
                      style={{ display:"flex", alignItems:"center", gap:6, padding:"6px 14px", borderRadius:6, background:"#035F9E", color:"white", border:"none", fontSize:13, fontWeight:500, cursor:"pointer" }}
                    >
                      <Plus className="w-4 h-4" />
                      Invite Your First User
                    </button>
                  )}
                  {(filterCompany || filterAccessLevel || filterActivationStatus || filterName) && (
                    <button
                      onClick={() => {
                        setFilterCompany('')
                        setFilterAccessLevel('')
                        setFilterActivationStatus('')
                        setFilterName('')
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ background:"white", borderRadius:8, border:"1px solid #E5E7EB", overflow:"hidden" }}>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead style={{ background:"#FAFAFA", position:"sticky", top:0, zIndex:10 }}>
                        <tr>
                          <th style={{ padding:"10px 16px", textAlign:"left", fontSize:11, fontWeight:600, color:"#9CA3AF", textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:"1px solid #E5E7EB", whiteSpace:"nowrap" }}>
                            USER
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            ROLE
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            COMPANY
                          </th>
                          <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            STATUS
                          </th>
                          <th style={{ padding:"10px 16px", textAlign:"right", fontSize:11, fontWeight:600, color:"#9CA3AF", textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:"1px solid #E5E7EB" }}>
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                        {filteredUsers.map((user) => (
                          <tr key={user.id} className="user-row" style={{ borderBottom:"1px solid #F3F4F6", cursor:"default" }}>
                            <td style={{ padding:"8px 16px", verticalAlign:"middle" }}>
                              <div className="flex items-center gap-3">
                                <Avatar src={user.profilePicture} name={`${user.firstName} ${user.lastName}`} size="sm" />
                                <div>
                                  <div style={{ fontSize:13, fontWeight:500, color:"#111827" }}>{user.firstName} {user.lastName}</div>
                                  {user.title && <div style={{ fontSize:11, color:"#9CA3AF" }}>{user.title}{user.clientName ? ` · ${user.clientName}` : ""}</div>}
                                </div>
                              </div>
                            </td>
                            <td style={{ padding:"12px 16px", whiteSpace:"nowrap", verticalAlign:"middle" }}>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                roleColors[user.role as keyof typeof roleColors] || 'bg-gray-100 text-gray-800'
                              }`}
                              style={{ borderRadius: 4, fontSize: 11, fontWeight: 600, padding: '2px 8px' }}
                              >
                                {roleLabels[user.role as keyof typeof roleLabels] || user.role}
                              </span>
                            </td>
                            <td style={{ padding:"8px 16px", verticalAlign:"middle" }}>
                              {user.clientName
                                ? <span style={{ fontSize:13, color:"#374151", fontWeight: 500 }}>{user.clientName}</span>
                                : <span style={{ fontSize:12, color:"#6B7280", fontStyle:"italic" }}>EASE Internal</span>
                              }
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                              style={{
                                display: 'inline-flex', alignItems: 'center',
                                background: user.activationStatus === 'active' ? '#ECFDF5' : user.activationStatus === 'inactive' ? '#FEF2F2' : '#FFFBEB',
                                color: user.activationStatus === 'active' ? '#065F46' : user.activationStatus === 'inactive' ? '#991B1B' : '#92400E',
                                border: `1px solid ${user.activationStatus === 'active' ? '#A7F3D0' : user.activationStatus === 'inactive' ? '#FECACA' : '#FDE68A'}`,
                                borderRadius: 4, fontSize: 11, fontWeight: 600, padding: '2px 8px',
                              }}
                            >
                              {user.activationStatus === 'active' ? 'Active' : user.activationStatus === 'inactive' ? 'Inactive' : 'Pending'}
                              </span>
                            </td>
                            <td style={{ padding:"12px 16px", whiteSpace:"nowrap", textAlign:"right", verticalAlign:"middle" }}>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => {
                                    setEditingUser(user)
                                    setFormState({
                                      username: user.username,
                                      email: user.email,
                                      firstName: user.firstName,
                                      lastName: user.lastName,
                                      title: user.title || '',
                                      department: user.department || '',
                                    })
                                    setSelectedRole(user.role)
                                    setSelectedClientId(user.clientId || '')
                                    setProfilePicturePreview(user.profilePicture || null)
                                    setProfilePictureFile(null)
                                    setShowEditUser(true)
                                  }}
                                  style={{ display:"flex", alignItems:"center", gap:4, padding:"5px 8px", borderRadius:6, border:"1px solid #E5E7EB", background:"white", color:"#374151", fontSize:12, fontWeight:500, cursor:"pointer" }}
                                  title="Edit user"
                                >
                                  <Edit size={13} />
                                  Edit
                                </button>
                                <button
                                  onClick={async () => {
                                    if (!confirm(`Are you sure you want to delete ${user.firstName} ${user.lastName}?`)) {
                                      return
                                    }
                                    try {
                                      const response = await fetch(`/api/users/${user.id}`, {
                                        method: 'DELETE',
                                      })
                                      if (!response.ok) {
                                        throw new Error('Failed to delete user')
                                      }
                                      await loadUsers()
                                    } catch (err) {
                                      console.error('Error deleting user:', err)
                                      alert('Failed to delete user. Please try again.')
                                    }
                                  }}
                                  style={{ display:"flex", alignItems:"center", gap:4, padding:"5px 8px", borderRadius:6, border:"1px solid #FECACA", background:"white", color:"#DC2626", fontSize:12, fontWeight:500, cursor:"pointer" }}
                                  title="Delete user"
                                >
                                  <Trash2 size={13} />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {/* Invite User Modal */}
            {showAddUser && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Invite User</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Send an invitation. The recipient will set their own password on first sign-in.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowAddUser(false)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <Plus className="w-5 h-5 rotate-45" />
                    </button>
                  </div>

                  <form
                    className="p-6 space-y-4"
                    onSubmit={async (e) => {
                      e.preventDefault()

                      // Validate required fields
                      if (!formState.email || !formState.firstName || !formState.lastName || !selectedRole) {
                        alert('Please fill in all required fields (email, first name, last name, role)')
                        return
                      }

                      // If creating a client user, require a client to be selected
                      if ((selectedRole === 'client_admin' || selectedRole === 'client_viewer') && !selectedClientId) {
                        alert('Please select a client for client users')
                        return
                      }

                      // Validate EASE team email domain
                      if (['super_admin', 'admin', 'team_member'].includes(selectedRole)) {
                        const emailDomain = formState.email.split('@')[1]?.toLowerCase()
                        if (emailDomain !== 'easeca.com') {
                          alert('EASE team members must use @easeca.com email addresses')
                          return
                        }
                      }

                      try {
                        setUploadingPicture(true)

                        const isInternalRole = ['super_admin', 'admin', 'team_member'].includes(selectedRole)

                        if (isInternalRole) {
                          // Internal EASE team — token-based invitation flow.
                          const response = await fetch('/api/invitations', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              email: formState.email.toLowerCase(),
                              role: selectedRole,
                              firstName: formState.firstName,
                              lastName: formState.lastName,
                            }),
                          })

                          if (!response.ok) {
                            setUploadingPicture(false)
                            let errorMessage = 'Failed to send invitation'
                            try {
                              const errorData = await response.json()
                              errorMessage = errorData.error || errorMessage
                            } catch {
                              errorMessage = response.statusText || errorMessage
                            }
                            alert(errorMessage)
                            return
                          }

                          setUploadingPicture(false)
                          alert(`Invitation sent to ${formState.email}. They'll receive an email to set up their account.`)
                          await loadInvitations()
                        } else {
                          // Client users — existing temporary-password flow.
                          const response = await fetch('/api/users', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              email: formState.email.toLowerCase(),
                              username: formState.email.toLowerCase().split('@')[0],
                              firstName: formState.firstName,
                              lastName: formState.lastName,
                              role: selectedRole,
                              clientId: (selectedRole === 'client_admin' || selectedRole === 'client_viewer') ? selectedClientId : undefined,
                            }),
                          })

                          if (!response.ok) {
                            setUploadingPicture(false)
                            let errorMessage = 'Failed to create user'
                            try {
                              const errorData = await response.json()
                              errorMessage = errorData.error || errorMessage
                            } catch {
                              errorMessage = response.statusText || errorMessage
                            }
                            alert(errorMessage)
                            return
                          }

                          const data = await response.json()
                          setUploadingPicture(false)
                          if (data.emailSent) {
                            alert(`User created successfully! Login credentials sent to ${formState.email}.`)
                          } else {
                            alert(`User created! Email delivery failed.\n\nTemporary password: ${data.temporaryPassword}\n\nPlease share this with the user securely.`)
                          }
                          await loadUsers()
                        }

                        // Reset form
                        setFormState({
                          username: '',
                          email: '',
                          firstName: '',
                          lastName: '',
                          title: '',
                          department: '',
                        })
                        setSelectedRole('team_member')
                        setSelectedClientId('')
                        setShowAddUser(false)
                      } catch (err: any) {
                        console.error('Error creating user:', err)
                        setUploadingPicture(false)
                        const errorMessage = err?.message || 'Failed to create user. Please try again.'
                        alert(errorMessage)
                      }
                    }}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          value={formState.email}
                          onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          placeholder="user@example.com"
                          required
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Must match client domain for client users, or @easeca.com for EASE team
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Role *
                        </label>
                        <select
                          value={selectedRole}
                          onChange={(e) => {
                            setSelectedRole(e.target.value as ExtendedUserRole)
                            // Clear client selection if switching to EASE role
                            if (['super_admin', 'admin', 'team_member'].includes(e.target.value)) {
                              setSelectedClientId('')
                            }
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                        >
                          <optgroup label="EASE Team">
                            <option value="super_admin">Super Administrator</option>
                            <option value="admin">Administrator</option>
                            <option value="team_member">Team Member</option>
                          </optgroup>
                          <optgroup label="Client Users">
                            <option value="client_admin">Client Administrator</option>
                            <option value="client_viewer">Client Viewer</option>
                          </optgroup>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          First Name *
                        </label>
                        <input
                          type="text"
                          value={formState.firstName}
                          onChange={(e) => setFormState({ ...formState, firstName: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          placeholder="First name"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          value={formState.lastName}
                          onChange={(e) => setFormState({ ...formState, lastName: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          placeholder="Last name"
                          required
                        />
                      </div>
                    </div>

                    {(selectedRole === 'client_admin' || selectedRole === 'client_viewer') && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Client *
                        </label>
                        <select
                          value={selectedClientId}
                          onChange={(e) => setSelectedClientId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          required
                          disabled={clientsLoading}
                        >
                          <option value="">
                            {clientsLoading ? 'Loading clients...' : 'Select client...'}
                          </option>
                          {clients.length === 0 && !clientsLoading && (
                            <option value="" disabled>No clients available</option>
                          )}
                          {clients.map((client) => (
                            <option key={client.id} value={client.id}>
                              {client.name} (NMLS: {client.nmlsId || 'N/A'})
                            </option>
                          ))}
                        </select>
                        {clientsLoading && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Loading clients...
                          </p>
                        )}
                        {!clientsLoading && clients.length === 0 && (
                          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                            ⚠️ No clients found. Please create a client first.
                          </p>
                        )}
                        {!clientsLoading && clients.length > 0 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Email must match this client's domain exactly
                          </p>
                        )}
                      </div>
                    )}

                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-blue-800 dark:text-blue-300">
                          <p className="font-semibold mb-1">How invitations work:</p>
                          <ul className="list-disc list-inside space-y-1">
                            <li>An email is sent with a secure link valid for 7 days</li>
                            <li>The recipient sets their own password on first sign-in</li>
                            <li>Role and access are configured when they accept</li>
                            <li>You can cancel or resend pending invitations anytime</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t border-gray-200 dark:border-gray-700 mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddUser(false)
                          setFormState({
                            username: '',
                            email: '',
                            firstName: '',
                            lastName: '',
                            title: '',
                            department: '',
                          })
                          setSelectedRole('team_member')
                          setSelectedClientId('')
                        }}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={uploadingPicture}
                        className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-sm"
                      >
                        {uploadingPicture ? 'Sending…' : 'Send Invitation'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Edit User Modal */}
            {showEditUser && editingUser && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Edit User</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Update user information and permissions.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setShowEditUser(false)
                        setEditingUser(null)
                        setFormState({
                          username: '',
                          email: '',
                          firstName: '',
                          lastName: '',
                          title: '',
                          department: '',
                        })
                        setProfilePictureFile(null)
                        setProfilePicturePreview(null)
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <Plus className="w-5 h-5 rotate-45" />
                    </button>
                  </div>

                  <form
                    className="p-6 space-y-4"
                    onSubmit={async (e) => {
                      e.preventDefault()

                      if (!formState.username || !formState.email || !formState.firstName || !formState.lastName) {
                        return
                      }

                      try {
                        // Upload profile picture if a new one was selected
                        let profilePictureUrl = editingUser.profilePicture
                        if (profilePictureFile) {
                          setUploadingPicture(true)
                          const formData = new FormData()
                          formData.append('file', profilePictureFile)
                          
                          const uploadResponse = await fetch(`/api/users/${editingUser.id}/profile-picture`, {
                            method: 'POST',
                            body: formData,
                          })

                          if (uploadResponse.ok) {
                            const { url } = await uploadResponse.json()
                            profilePictureUrl = url
                          }
                          setUploadingPicture(false)
                        }

                        // Update user
                        const response = await fetch(`/api/users/${editingUser.id}`, {
                          method: 'PUT',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            username: formState.username,
                            email: formState.email,
                            firstName: formState.firstName,
                            lastName: formState.lastName,
                            role: selectedRole,
                            clientId: (selectedRole === 'client_admin' || selectedRole === 'client_viewer') ? (selectedClientId || null) : null,
                            title: formState.title || undefined,
                            department: (selectedRole === 'client_admin' || selectedRole === 'client_viewer') ? undefined : formState.department || undefined,
                            profilePicture: profilePictureUrl,
                          }),
                        })

                        if (!response.ok) {
                          const error = await response.json()
                          const errorMessage = error.error || 'Failed to update user'
                          const errorDetails = error.details ? `\n\nDetails: ${error.details}` : ''
                          alert(`${errorMessage}${errorDetails}`)
                          setUploadingPicture(false)
                          return
                        }

                        // Reload users
                        await loadUsers()

                        // Reset form
                        setShowEditUser(false)
                        setEditingUser(null)
                        setFormState({
                          username: '',
                          email: '',
                          firstName: '',
                          lastName: '',
                          title: '',
                          department: '',
                        })
                        setProfilePictureFile(null)
                        setProfilePicturePreview(null)
                      } catch (err) {
                        console.error('Error updating user:', err)
                        alert('Failed to update user. Please try again.')
                        setUploadingPicture(false)
                      }
                    }}
                  >
                    {/* Profile Picture Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Profile Picture
                      </label>
                      <div className="flex items-center gap-4">
                        <div className="w-24 h-24 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 dark:bg-gray-700">
                          {profilePicturePreview ? (
                            <img src={profilePicturePreview} alt="Preview" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-8 h-8 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <label className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg cursor-pointer transition-colors text-sm">
                            <Upload className="w-4 h-4" />
                            <span>Upload Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                  setProfilePictureFile(file)
                                  const reader = new FileReader()
                                  reader.onloadend = () => {
                                    setProfilePicturePreview(reader.result as string)
                                  }
                                  reader.readAsDataURL(file)
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">PNG, JPG up to 5MB</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          First Name
                        </label>
                        <input
                          type="text"
                          value={formState.firstName}
                          onChange={(e) => setFormState({ ...formState, firstName: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Last Name
                        </label>
                        <input
                          type="text"
                          value={formState.lastName}
                          onChange={(e) => setFormState({ ...formState, lastName: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          value={formState.username}
                          onChange={(e) => setFormState({ ...formState, username: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          placeholder="e.g. jane.doe"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          value={formState.email}
                          onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Role
                        </label>
                        <select
                          value={selectedRole}
                          onChange={(e) => {
                            setSelectedRole(e.target.value as ExtendedUserRole)
                            // Clear client selection if switching to EASE role
                            if (['super_admin', 'admin', 'team_member'].includes(e.target.value)) {
                              setSelectedClientId('')
                            }
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                        >
                          <optgroup label="EASE Team">
                            <option value="super_admin">Super Administrator</option>
                            <option value="admin">Administrator</option>
                            <option value="team_member">Team Member</option>
                          </optgroup>
                          <optgroup label="Client Users">
                            <option value="client_admin">Client Administrator</option>
                            <option value="client_viewer">Client Viewer</option>
                          </optgroup>
                        </select>
                      </div>

                      {(selectedRole === 'client_admin' || selectedRole === 'client_viewer') ? (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Linked Client Account
                          </label>
                          <select
                            value={selectedClientId}
                            onChange={(e) => setSelectedClientId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                            required
                            disabled={clientsLoading}
                          >
                            <option value="">
                              {clientsLoading ? 'Loading clients...' : 'Select client...'}
                            </option>
                            {clients.length === 0 && !clientsLoading && (
                              <option value="" disabled>No clients available</option>
                            )}
                            {clients.map((client) => (
                              <option key={client.id} value={client.id}>
                                {client.name} (NMLS: {client.nmlsId || 'N/A'})
                              </option>
                            ))}
                          </select>
                          {clientsLoading && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Loading clients...
                            </p>
                          )}
                          {!clientsLoading && clients.length === 0 && (
                            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                              ⚠️ No clients found. Please create a client first.
                            </p>
                          )}
                        </div>
                      ) : (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Department
                          </label>
                          <input
                            type="text"
                            value={formState.department}
                            onChange={(e) => setFormState({ ...formState, department: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                            placeholder="e.g. Compliance, IT"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={formState.title}
                        onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                        placeholder="e.g. Compliance Officer"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t border-gray-200 dark:border-gray-700 mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditUser(false)
                          setEditingUser(null)
                          setFormState({
                            username: '',
                            email: '',
                            firstName: '',
                            lastName: '',
                            title: '',
                            department: '',
                          })
                          setProfilePictureFile(null)
                          setProfilePicturePreview(null)
                        }}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={uploadingPicture}
                        className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-sm"
                      >
                        {uploadingPicture ? 'Uploading...' : 'Update User'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </Layout>
  )
}

