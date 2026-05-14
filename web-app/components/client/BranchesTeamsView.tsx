'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  Building2, Users, Search, Filter, Plus, ChevronRight, UploadCloud,
  MapPinned, Edit, X, Download, LayoutDashboard, Home, Briefcase
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ClientTabHeader, { ClientSubTab } from './ClientTabHeader'

interface BranchesTeamsViewProps {
  clientId: string
}

type TabId = 
  | 'overview'
  | 'branches'
  | 'branch-detail'
  | 'dba-teams'
  | 'corporate-teams'
  | 'headquarters'

interface Branch {
  id: string
  name: string
  branchCode: string
  nmlsId: string
  city: string
  state: string
  isPrimary: boolean
  isActive: boolean
  managerId?: string
  manager?: string
  website?: string
  address?: string
  addressProvided?: boolean
  leaseDocument?: string
  teams?: number
  los?: number
}

interface DBATeam {
  id: string
  name: string
  dba: string
  primaryBranch: string
  primaryBranchId?: string
  managerId?: string
  manager?: string
  website?: string
  address?: string
  addressProvided?: boolean
  leaseDocument?: string
  isActive: boolean
  notes?: string
  members?: string[]
}

interface CorporateTeam {
  id: string
  name: string
  department: string
  managerId?: string
  manager?: string
  website?: string
  address?: string
  addressProvided?: boolean
  leaseDocument?: string
  isActive: boolean
  notes?: string
  members?: string[]
}

interface Headquarters {
  id: string
  name: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  phoneNumber?: string
  email?: string
  website?: string
  managerId?: string
  manager?: string
  addressProvided?: boolean
  leaseDocument?: string
  isActive: boolean
  notes?: string
}

interface Person {
  id: string
  fullName: string
  nmlsId: string
  role?: 'Owner/CEO' | 'Loan Officer' | 'LO Assistant' | 'Compliance Officer' | 'Staff' | 'Executive' | string
  branchTeam?: string
  email: string
  phoneNumber: string
}

const mockBranches: Branch[] = [
  {
    id: '1',
    name: 'Main HQ - Troy',
    branchCode: 'BR-001',
    nmlsId: '9999',
    city: 'Troy',
    state: 'MI',
    isPrimary: true,
    isActive: true,
    manager: 'John Doe',
    teams: 3,
    los: 12,
  },
  {
    id: '2',
    name: 'Orlando Branch',
    branchCode: 'BR-002',
    nmlsId: '8888',
    city: 'Orlando',
    state: 'FL',
    isPrimary: false,
    isActive: true,
    manager: 'Jane Smith',
    teams: 2,
    los: 7,
  },
  {
    id: '3',
    name: 'Remote / Online Team',
    branchCode: 'BR-003',
    nmlsId: '-',
    city: 'Remote',
    state: 'CO',
    isPrimary: false,
    isActive: false,
    teams: 1,
    los: 5,
  },
]

const mockDBATeams: DBATeam[] = [
  {
    id: '1',
    name: 'Homebuyer Helpers',
    dba: 'Homebuyer Hel.',
    primaryBranch: 'Main HQ - Troy',
    manager: 'John Doe',
    isActive: true,
    notes: 'Main retail team',
    members: ['John Doe', 'Jane Smith', 'Bob Johnson'],
  },
  {
    id: '2',
    name: 'Elite Online Team',
    dba: 'HH Lending',
    primaryBranch: 'Remote / Online',
    manager: 'Alice Brown',
    isActive: true,
    notes: 'Online only',
    members: ['Alice Brown', 'Charlie Wilson'],
  },
]

const mockCorporateTeams: CorporateTeam[] = [
  {
    id: '1',
    name: 'Licensing Department',
    department: 'Licensing',
    manager: 'Sarah Johnson',
    isActive: true,
  },
  {
    id: '2',
    name: 'Marketing Team',
    department: 'Marketing',
    manager: 'Mike Davis',
    isActive: true,
  },
  {
    id: '3',
    name: 'Compliance Department',
    department: 'Compliance',
    manager: 'Lisa Anderson',
    isActive: true,
  },
]

export default function BranchesTeamsView({ clientId }: BranchesTeamsViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [branches, setBranches] = useState<Branch[]>([])
  const [dbaTeams, setDbaTeams] = useState<DBATeam[]>([])
  const [corporateTeams, setCorporateTeams] = useState<CorporateTeam[]>([])
  const [headquarters, setHeadquarters] = useState<Headquarters[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
  const [selectedDBATeam, setSelectedDBATeam] = useState<DBATeam | null>(null)
  const [selectedCorporateTeam, setSelectedCorporateTeam] = useState<CorporateTeam | null>(null)
  const [selectedHeadquarters, setSelectedHeadquarters] = useState<Headquarters | null>(null)
  const [showBranchDrawer, setShowBranchDrawer] = useState(false)
  const [showDBATeamDrawer, setShowDBATeamDrawer] = useState(false)
  const [showCorporateTeamDrawer, setShowCorporateTeamDrawer] = useState(false)
  const [showHeadquartersDrawer, setShowHeadquartersDrawer] = useState(false)
  const [showAddBranchModal, setShowAddBranchModal] = useState(false)
  const [showAddDBATeamModal, setShowAddDBATeamModal] = useState(false)
  const [showAddCorporateTeamModal, setShowAddCorporateTeamModal] = useState(false)
  const [showAddHeadquartersModal, setShowAddHeadquartersModal] = useState(false)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [editingDBATeam, setEditingDBATeam] = useState<DBATeam | null>(null)
  const [editingCorporateTeam, setEditingCorporateTeam] = useState<CorporateTeam | null>(null)
  const [editingHeadquarters, setEditingHeadquarters] = useState<Headquarters | null>(null)
  const [branchAddressProvided, setBranchAddressProvided] = useState(false)
  const [dbaTeamAddressProvided, setDbaTeamAddressProvided] = useState(false)
  const [corporateTeamAddressProvided, setCorporateTeamAddressProvided] = useState(false)
  const [headquartersAddressProvided, setHeadquartersAddressProvided] = useState(false)

  useEffect(() => {
    fetchBranchesData()
  }, [clientId])

  const fetchBranchesData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [branchesRes, peopleRes] = await Promise.all([
        fetch(`/api/clients/${clientId}/branches`).catch(() => null),
        fetch(`/api/clients/${clientId}/people`).catch(() => null),
      ])

      if (branchesRes?.ok) {
        const data = await branchesRes.json()
        setBranches(data.branches || [])
        setDbaTeams(data.dbaTeams || [])
        setCorporateTeams(data.corporateTeams || [])
        setHeadquarters(data.headquarters || [])
      }
      if (peopleRes?.ok) {
        const data = await peopleRes.json()
        setPeople(data)
      }
    } catch (error) {
      console.error('Error fetching branches data:', error)
      setError('Unable to load branches data')
    } finally {
      setLoading(false)
    }
  }

  const totalBranches = branches.length
  const totalDBATeams = dbaTeams.length
  const totalCorporateTeams = corporateTeams.length
  const totalLOs = people.filter(p => p.role === 'Loan Officer' || p.role === 'LO Assistant').length
  const activeBranches = branches.filter(b => b.isActive).length
  const activeDBATeams = dbaTeams.filter(t => t.isActive).length
  const activeCorporateTeams = corporateTeams.filter(t => t.isActive).length
  const statesCovered = new Set(branches.map(b => b.state)).size

  const filteredBranches = useMemo(() => {
    if (!searchQuery) return branches
    const query = searchQuery.toLowerCase()
    return branches.filter(b =>
      b.name.toLowerCase().includes(query) ||
      b.city.toLowerCase().includes(query) ||
      b.state.toLowerCase().includes(query) ||
      b.branchCode.toLowerCase().includes(query) ||
      b.nmlsId.toLowerCase().includes(query)
    )
  }, [branches, searchQuery])

  const filteredDBATeams = useMemo(() => {
    if (!searchQuery) return dbaTeams
    const query = searchQuery.toLowerCase()
    return dbaTeams.filter(t =>
      t.name.toLowerCase().includes(query) ||
      t.dba.toLowerCase().includes(query) ||
      t.primaryBranch.toLowerCase().includes(query)
    )
  }, [dbaTeams, searchQuery])

  const filteredCorporateTeams = useMemo(() => {
    if (!searchQuery) return corporateTeams
    const query = searchQuery.toLowerCase()
    return corporateTeams.filter(t =>
      t.name.toLowerCase().includes(query) ||
      t.department.toLowerCase().includes(query)
    )
  }, [corporateTeams, searchQuery])

  const renderOverview = () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Branches</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalBranches}</p>
              <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">{activeBranches} active</p>
            </div>
            <Building2 className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total DBA Teams</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalDBATeams}</p>
              <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">{activeDBATeams} active</p>
            </div>
            <Users className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Corporate Teams</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalCorporateTeams}</p>
              <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">{activeCorporateTeams} active</p>
            </div>
            <Users className="w-8 h-8 text-indigo-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Loan Officers</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{totalLOs}</p>
            </div>
            <Users className="w-8 h-8 text-purple-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">States Covered</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{statesCovered}</p>
            </div>
            <MapPinned className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Branches</h3>
          <button
            onClick={() => setActiveTab('branches')}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            View All
          </button>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {branches.slice(0, 3).map((branch) => (
            <div
              key={branch.id}
              className="py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
              onClick={() => {
                setSelectedBranch(branch)
                setShowBranchDrawer(true)
              }}
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">{branch.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {branch.city}, {branch.state} • {branch.branchCode} • NMLS: {branch.nmlsId}
                  {branch.manager && ` • Manager: ${branch.manager}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    branch.isActive
                      ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  {branch.isActive ? 'Active' : 'Inactive'}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">DBA Teams</h3>
          <button
            onClick={() => setActiveTab('dba-teams')}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            View All
          </button>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {dbaTeams.slice(0, 3).map((team) => (
            <div
              key={team.id}
              className="py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
              onClick={() => {
                setSelectedDBATeam(team)
                setShowDBATeamDrawer(true)
              }}
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">{team.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  DBA: {team.dba} • Branch: {team.primaryBranch}
                  {team.manager && ` • Manager: ${team.manager}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    team.isActive
                      ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  {team.isActive ? 'Active' : 'Inactive'}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Corporate Teams</h3>
          <button
            onClick={() => setActiveTab('corporate-teams')}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            View All
          </button>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {corporateTeams.slice(0, 3).map((team) => (
            <div
              key={team.id}
              className="py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
              onClick={() => {
                setSelectedCorporateTeam(team)
                setShowCorporateTeamDrawer(true)
              }}
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">{team.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Department: {team.department}
                  {team.manager && ` • Manager: ${team.manager}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    team.isActive
                      ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  {team.isActive ? 'Active' : 'Inactive'}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const renderBranchDirectory = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Branches</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage branches for this client</p>
        </div>
        {!isClientViewer && (
          <button
            onClick={() => {
              setEditingBranch(null)
              setBranchAddressProvided(false)
              setShowAddBranchModal(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add Branch
          </button>
        )}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="relative w-full md:w-72 mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search branches..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={isClientViewer}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Branch Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">NMLS ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">City</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">State</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Primary?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Active?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Manager</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Website</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Address?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Lease</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredBranches.map((branch) => (
                <tr
                  key={branch.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                  onClick={() => {
                    setSelectedBranch(branch)
                    setShowBranchDrawer(true)
                  }}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{branch.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.branchCode}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.nmlsId}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.city}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.state}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.isPrimary ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${branch.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {branch.isActive ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.manager || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {branch.website ? <a href={branch.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline truncate max-w-xs block">{branch.website}</a> : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.addressProvided ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{branch.leaseDocument ? <span className="text-green-600 dark:text-green-400">✓</span> : '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {!isClientViewer && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingBranch(branch)
                          setBranchAddressProvided(branch.addressProvided || false)
                          setShowAddBranchModal(true)
                        }}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  const renderDBATeams = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">DBA Teams</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage DBA teams for this client</p>
        </div>
        {!isClientViewer && (
          <button
            onClick={() => {
              setEditingDBATeam(null)
              setDbaTeamAddressProvided(false)
              setShowAddDBATeamModal(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add DBA Team
          </button>
        )}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="relative w-full md:w-72 mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search DBA teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={isClientViewer}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">DBA Team Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">DBA</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Primary Branch</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Manager</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Website</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Address?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Lease</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Active?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredDBATeams.map((team) => (
                <tr
                  key={team.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                  onClick={() => {
                    setSelectedDBATeam(team)
                    setShowDBATeamDrawer(true)
                  }}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{team.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.dba}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.primaryBranch}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.manager || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {team.website ? <a href={team.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">{team.website}</a> : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.addressProvided ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.leaseDocument ? <span className="text-green-600 dark:text-green-400">✓</span> : '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${team.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {team.isActive ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {!isClientViewer && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingDBATeam(team)
                          setDbaTeamAddressProvided(team.addressProvided || false)
                          setShowAddDBATeamModal(true)
                        }}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  const renderCorporateTeams = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Corporate Teams</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage corporate teams and departments for this client</p>
        </div>
        {!isClientViewer && (
          <button
            onClick={() => {
              setEditingCorporateTeam(null)
              setCorporateTeamAddressProvided(false)
              setShowAddCorporateTeamModal(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add Corporate Team
          </button>
        )}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="relative w-full md:w-72 mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search corporate teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={isClientViewer}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Team Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Role/Dept</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Manager</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Website</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Address?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Lease</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Active?</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredCorporateTeams.map((team) => (
                <tr
                  key={team.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                  onClick={() => {
                    setSelectedCorporateTeam(team)
                    setShowCorporateTeamDrawer(true)
                  }}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{team.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.department}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.manager || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {team.website ? <a href={team.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">{team.website}</a> : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.addressProvided ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{team.leaseDocument ? <span className="text-green-600 dark:text-green-400">✓</span> : '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${team.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {team.isActive ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {!isClientViewer && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingCorporateTeam(team)
                          setCorporateTeamAddressProvided(team.addressProvided || false)
                          setShowAddCorporateTeamModal(true)
                        }}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )


  const renderBranchDetail = () => {
    if (!selectedBranch) return null
    return (
      <div className="fixed inset-0 z-50 overflow-hidden">
        <div className="absolute inset-0 bg-black/50" onClick={() => setShowBranchDrawer(false)} />
        <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white dark:bg-gray-800 shadow-2xl">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{selectedBranch.name}</h2>
              </div>
              <button onClick={() => setShowBranchDrawer(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-gray-500" />
                  Branch Information
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Branch Code</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedBranch.branchCode}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">NMLS ID</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedBranch.nmlsId}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Location</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedBranch.city}, {selectedBranch.state}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Primary Branch</span>
                    <span className={`text-sm font-semibold ${selectedBranch.isPrimary ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                      {selectedBranch.isPrimary ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${selectedBranch.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {selectedBranch.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {selectedBranch.website && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Website</span>
                      <a href={selectedBranch.website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {selectedBranch.website}
                      </a>
                    </div>
                  )}
                  {selectedBranch.manager && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Branch Manager</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedBranch.manager}</span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  Branch Managers
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                  {(() => {
                    const branchManagers = people.filter(p => 
                      p.branchTeam === selectedBranch.name && 
                      (p.role === 'Owner/CEO' || p.role === 'Executive' || p.role?.toLowerCase().includes('manager'))
                    )
                    if (branchManagers.length === 0) {
                      return (
                        <div className="px-4 py-8 text-center">
                          <Users className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                          <p className="text-sm text-gray-500 dark:text-gray-400">No managers assigned</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Add managers in the People tab and link them to this branch</p>
                        </div>
                      )
                    }
                    return (
                      <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {branchManagers.map((manager) => (
                          <div key={manager.id} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                                    {manager.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                  </span>
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{manager.fullName}</p>
                                  {manager.role && <p className="text-xs text-gray-500 dark:text-gray-400">{manager.role}</p>}
                                </div>
                              </div>
                              {manager.email && (
                                <a href={`mailto:${manager.email}`} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                                  {manager.email}
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  DBA Teams
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                  {(() => {
                    const branchTeams = dbaTeams.filter(t => t.primaryBranch === selectedBranch.name)
                    if (branchTeams.length === 0) {
                      return (
                        <div className="px-4 py-8 text-center">
                          <Users className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                          <p className="text-sm text-gray-500 dark:text-gray-400">No DBA teams associated with this branch</p>
                        </div>
                      )
                    }
                    return (
                      <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {branchTeams.map((team) => (
                          <div
                            key={team.id}
                            className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group"
                            onClick={() => {
                              setSelectedDBATeam(team)
                              setShowBranchDrawer(false)
                              setShowDBATeamDrawer(true)
                            }}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                <Users className="w-5 h-5 text-green-600 dark:text-green-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                  {team.name}
                                </p>
                                {team.dba && <p className="text-xs text-gray-500 dark:text-gray-400 truncate">DBA: {team.dba}</p>}
                              </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  Loan Officers
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                  {(() => {
                    const branchLOs = people.filter(p => 
                      p.branchTeam === selectedBranch.name && 
                      (p.role === 'Loan Officer' || p.role === 'LO Assistant')
                    )
                    if (branchLOs.length === 0) {
                      return (
                        <div className="px-4 py-8 text-center">
                          <Users className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                          <p className="text-sm text-gray-500 dark:text-gray-400">No loan officers associated with this branch</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Add them in the People tab and link them to this branch</p>
                        </div>
                      )
                    }
                    return (
                      <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {branchLOs.map((lo) => (
                          <div key={lo.id} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                                  <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                                    {lo.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                  </span>
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{lo.fullName}</p>
                                  {lo.nmlsId && <p className="text-xs text-gray-500 dark:text-gray-400">NMLS: {lo.nmlsId}</p>}
                                </div>
                              </div>
                              {lo.email && (
                                <a href={`mailto:${lo.email}`} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                                  {lo.email}
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              </div>
            </div>
            {!isClientViewer && (
              <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-6 py-4">
                <button
                  onClick={() => {
                    setEditingBranch(selectedBranch)
                    setBranchAddressProvided(selectedBranch.addressProvided || false)
                    setShowBranchDrawer(false)
                    setShowAddBranchModal(true)
                  }}
                  className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm hover:shadow-md"
                >
                  Edit Branch
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  const renderDBATeamDetail = () => {
    if (!selectedDBATeam) return null
    return (
      <div className="fixed inset-0 z-50 overflow-hidden">
        <div className="absolute inset-0 bg-black/50" onClick={() => setShowDBATeamDrawer(false)} />
        <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white dark:bg-gray-800 shadow-2xl">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-green-600 dark:text-green-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{selectedDBATeam.name}</h2>
              </div>
              <button onClick={() => setShowDBATeamDrawer(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  DBA Team Information
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">DBA Team Name</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedDBATeam.name}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">DBA</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedDBATeam.dba}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Primary Branch</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedDBATeam.primaryBranch}</span>
                  </div>
                  {selectedDBATeam.manager && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Manager</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedDBATeam.manager}</span>
                    </div>
                  )}
                  {selectedDBATeam.website && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Website</span>
                      <a href={selectedDBATeam.website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {selectedDBATeam.website}
                      </a>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Address Provided</span>
                    <span className={`text-sm font-semibold ${selectedDBATeam.addressProvided ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                      {selectedDBATeam.addressProvided ? 'Yes' : 'No'}
                    </span>
                  </div>
                  {selectedDBATeam.leaseDocument && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Lease Document</span>
                      <span className="text-sm font-semibold text-green-600 dark:text-green-400">✓ Uploaded</span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${selectedDBATeam.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {selectedDBATeam.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {selectedDBATeam.notes && (
                    <div className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">Notes</span>
                      <span className="text-sm text-gray-900 dark:text-white">{selectedDBATeam.notes}</span>
                    </div>
                  )}
                </div>
              </div>
              {selectedDBATeam.members && selectedDBATeam.members.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-500" />
                    Members
                  </h3>
                  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                    {selectedDBATeam.members.map((member, idx) => (
                      <div key={idx} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                              {member.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">{member}</span>
                        </div>
                      </div>
                    ))}
                    <div className="px-4 py-3">
                      <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                        Manage Members
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-6 py-4">
              {!isClientViewer && (
                <button
                  onClick={() => {
                    setEditingDBATeam(selectedDBATeam)
                    setDbaTeamAddressProvided(selectedDBATeam.addressProvided || false)
                    setShowDBATeamDrawer(false)
                    setShowAddDBATeamModal(true)
                  }}
                  className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm hover:shadow-md"
                >
                  Edit DBA Team
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderCorporateTeamDetail = () => {
    if (!selectedCorporateTeam) return null
    return (
      <div className="fixed inset-0 z-50 overflow-hidden">
        <div className="absolute inset-0 bg-black/50" onClick={() => setShowCorporateTeamDrawer(false)} />
        <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white dark:bg-gray-800 shadow-2xl">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{selectedCorporateTeam.name}</h2>
              </div>
              <button onClick={() => setShowCorporateTeamDrawer(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  Corporate Team Information
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Team Name</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedCorporateTeam.name}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Department</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedCorporateTeam.department}</span>
                  </div>
                  {selectedCorporateTeam.manager && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Manager</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedCorporateTeam.manager}</span>
                    </div>
                  )}
                  {selectedCorporateTeam.website && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Website</span>
                      <a href={selectedCorporateTeam.website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {selectedCorporateTeam.website}
                      </a>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Address Provided</span>
                    <span className={`text-sm font-semibold ${selectedCorporateTeam.addressProvided ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                      {selectedCorporateTeam.addressProvided ? 'Yes' : 'No'}
                    </span>
                  </div>
                  {selectedCorporateTeam.leaseDocument && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Lease Document</span>
                      <span className="text-sm font-semibold text-green-600 dark:text-green-400">✓ Uploaded</span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${selectedCorporateTeam.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {selectedCorporateTeam.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {selectedCorporateTeam.notes && (
                    <div className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">Notes</span>
                      <span className="text-sm text-gray-900 dark:text-white">{selectedCorporateTeam.notes}</span>
                    </div>
                  )}
                </div>
              </div>
              {selectedCorporateTeam.members && selectedCorporateTeam.members.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-500" />
                    Members
                  </h3>
                  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                    {selectedCorporateTeam.members.map((member, idx) => (
                      <div key={idx} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {member.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">{member}</span>
                        </div>
                      </div>
                    ))}
                    <div className="px-4 py-3">
                      <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                        Manage Members
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-6 py-4">
              {!isClientViewer && (
                <button
                  onClick={() => {
                    setEditingCorporateTeam(selectedCorporateTeam)
                    setCorporateTeamAddressProvided(selectedCorporateTeam.addressProvided || false)
                    setShowCorporateTeamDrawer(false)
                    setShowAddCorporateTeamModal(true)
                  }}
                  className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm hover:shadow-md"
                >
                  Edit Corporate Team
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderHeadquartersDetail = () => {
    if (!selectedHeadquarters) return null
    return (
      <div className="fixed inset-0 z-50 overflow-hidden">
        <div className="absolute inset-0 bg-black/50" onClick={() => setShowHeadquartersDrawer(false)} />
        <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white dark:bg-gray-800 shadow-2xl">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{selectedHeadquarters.name}</h2>
              </div>
              <button onClick={() => setShowHeadquartersDrawer(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-gray-500" />
                  Headquarters Information
                </h3>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Name</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedHeadquarters.name}</span>
                  </div>
                  {selectedHeadquarters.address && (
                    <div className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">Address</span>
                      <span className="text-sm text-gray-900 dark:text-white">{selectedHeadquarters.address}</span>
                      {(selectedHeadquarters.city || selectedHeadquarters.state || selectedHeadquarters.zipCode) && (
                        <span className="text-sm text-gray-900 dark:text-white block mt-1">
                          {selectedHeadquarters.city && selectedHeadquarters.state
                            ? `${selectedHeadquarters.city}, ${selectedHeadquarters.state}`
                            : selectedHeadquarters.city || selectedHeadquarters.state}
                          {selectedHeadquarters.zipCode && ` ${selectedHeadquarters.zipCode}`}
                        </span>
                      )}
                    </div>
                  )}
                  {selectedHeadquarters.phoneNumber && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Phone Number</span>
                      <a href={`tel:${selectedHeadquarters.phoneNumber}`} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {selectedHeadquarters.phoneNumber}
                      </a>
                    </div>
                  )}
                  {selectedHeadquarters.email && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Email</span>
                      <a href={`mailto:${selectedHeadquarters.email}`} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {selectedHeadquarters.email}
                      </a>
                    </div>
                  )}
                  {selectedHeadquarters.website && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Website</span>
                      <a href={selectedHeadquarters.website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {selectedHeadquarters.website}
                      </a>
                    </div>
                  )}
                  {selectedHeadquarters.manager && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Manager</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedHeadquarters.manager}</span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Address Provided</span>
                    <span className={`text-sm font-semibold ${selectedHeadquarters.addressProvided ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                      {selectedHeadquarters.addressProvided ? 'Yes' : 'No'}
                    </span>
                  </div>
                  {selectedHeadquarters.leaseDocument && (
                    <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Lease Document</span>
                      <span className="text-sm font-semibold text-green-600 dark:text-green-400">✓ Uploaded</span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${selectedHeadquarters.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {selectedHeadquarters.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {selectedHeadquarters.notes && (
                    <div className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">Notes</span>
                      <span className="text-sm text-gray-900 dark:text-white">{selectedHeadquarters.notes}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-6 py-4">
              {!isClientViewer && (
                <button
                  onClick={() => {
                    setEditingHeadquarters(selectedHeadquarters)
                    setHeadquartersAddressProvided(selectedHeadquarters.addressProvided || false)
                    setShowHeadquartersDrawer(false)
                    setShowAddHeadquartersModal(true)
                  }}
                  className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm hover:shadow-md"
                >
                  Edit Headquarters
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderHeadquarters = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Headquarters</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage headquarters information for this client</p>
        </div>
        {!isClientViewer && (
          <button
            onClick={() => {
              setEditingHeadquarters(null)
              setHeadquartersAddressProvided(false)
              setShowAddHeadquartersModal(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add Headquarters
          </button>
        )}
      </div>
      {headquarters.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No headquarters added yet. Click "Add Headquarters" to get started.
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="relative w-full md:w-72 mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search headquarters..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isClientViewer}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Manager</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Website</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Active?</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {headquarters
                  .filter((hq) => {
                    if (!searchQuery) return true
                    const query = searchQuery.toLowerCase()
                    return (
                      hq.name.toLowerCase().includes(query) ||
                      hq.city?.toLowerCase().includes(query) ||
                      hq.state?.toLowerCase().includes(query) ||
                      hq.address?.toLowerCase().includes(query)
                    )
                  })
                  .map((hq) => (
                    <tr
                      key={hq.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                      onClick={() => {
                        setSelectedHeadquarters(hq)
                        setShowHeadquartersDrawer(true)
                      }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{hq.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {hq.city && hq.state ? `${hq.city}, ${hq.state}` : hq.address ? hq.address.substring(0, 30) + '...' : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{hq.manager || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{hq.phoneNumber || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{hq.email || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {hq.website ? (
                          <a href={hq.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline truncate max-w-xs block">
                            {hq.website}
                          </a>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            hq.isActive
                              ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                              : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {hq.isActive ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {!isClientViewer && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingHeadquarters(hq)
                              setHeadquartersAddressProvided(hq.addressProvided || false)
                              setShowAddHeadquartersModal(true)
                            }}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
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

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview()
      case 'branches':
        return renderBranchDirectory()
      case 'branch-detail':
        return selectedBranch ? renderBranchDirectory() : renderOverview()
      case 'dba-teams':
        return renderDBATeams()
      case 'corporate-teams':
        return renderCorporateTeams()
      case 'headquarters':
        return renderHeadquarters()
      default:
        return renderOverview()
    }
  }

  const subTabs: ReadonlyArray<ClientSubTab<TabId>> = [
    { key: 'overview', label: 'Overview', Icon: LayoutDashboard as any },
    { key: 'headquarters', label: 'Headquarters', Icon: Home as any },
    { key: 'branches', label: 'Branches', Icon: Building2 as any },
    { key: 'dba-teams', label: 'DBA Teams', Icon: Users as any },
    { key: 'corporate-teams', label: 'Corporate Teams', Icon: Briefcase as any },
  ]

  if (loading) {
    return (
      <div className="w-full">
        <ClientTabHeader<TabId>
          title="Branches & Teams"
          subtitle="Manage branches and teams for this client"
          subTabs={subTabs}
          activeSubTabKey={activeTab}
          onSubTabChange={setActiveTab}
        />
        <div style={{ padding: 24 }}>
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading branches & teams...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="w-full">
        <ClientTabHeader<TabId>
          title="Branches & Teams"
          subtitle="Manage branches and teams for this client"
          subTabs={subTabs}
          activeSubTabKey={activeTab}
          onSubTabChange={setActiveTab}
        />
        <div style={{ padding: 24 }}>
          <div className="flex flex-col items-center justify-center py-12">
            <Building2 className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchBranchesData}
              className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors flex items-center gap-2"
            >
              <UploadCloud className="w-4 h-4" />
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (branches.length === 0 && dbaTeams.length === 0 && corporateTeams.length === 0 && headquarters.length === 0) {
    return (
      <div className="w-full">
        <ClientTabHeader<TabId>
          title="Branches & Teams"
          subtitle="Manage branches and teams for this client"
          subTabs={subTabs}
          activeSubTabKey={activeTab}
          onSubTabChange={setActiveTab}
        />
        <div style={{ padding: 24 }}>
          <div className="mt-8 flex flex-col items-center justify-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <Building2 className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">No branches configured</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Branch and team data will appear here once configured.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <ClientTabHeader<TabId>
        title="Branches & Teams"
        subtitle="Manage branches and teams for this client"
        subTabs={subTabs}
        activeSubTabKey={activeTab}
        onSubTabChange={setActiveTab}
      />
      <div style={{ padding: 24 }} className="space-y-6">
      {renderActiveTab()}
      {showBranchDrawer && renderBranchDetail()}
      {showDBATeamDrawer && renderDBATeamDetail()}
      {showCorporateTeamDrawer && renderCorporateTeamDetail()}
      {showHeadquartersDrawer && renderHeadquartersDetail()}
      
      {/* Add/Edit Branch Modal */}
      {showAddBranchModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowAddBranchModal(false)
            setEditingBranch(null)
            setBranchAddressProvided(false)
          }} />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white dark:bg-gray-800 rounded-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingBranch ? 'Edit Branch' : 'Add Branch'}
              </h3>
              <button
                onClick={() => {
                  setShowAddBranchModal(false)
                  setEditingBranch(null)
                  setBranchAddressProvided(false)
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                const managerId = formData.get('managerId') as string
                const selectedManager = people.find(p => p.id === managerId)
                
                const branchData: Partial<Branch> = {
                  name: formData.get('name') as string,
                  branchCode: formData.get('branchCode') as string,
                  nmlsId: formData.get('nmlsId') as string,
                  city: formData.get('city') as string,
                  state: formData.get('state') as string,
                  isPrimary: formData.get('isPrimary') === 'on',
                  isActive: formData.get('isActive') === 'on',
                  website: formData.get('website') as string || undefined,
                  managerId: managerId || undefined,
                  manager: selectedManager?.fullName || undefined,
                  address: formData.get('address') as string || undefined,
                  addressProvided: branchAddressProvided,
                  leaseDocument: formData.get('leaseDocument') ? 'uploaded' : editingBranch?.leaseDocument,
                }
                
                if (editingBranch) {
                  setBranches(branches.map(b => b.id === editingBranch.id ? { ...editingBranch, ...branchData } as Branch : b))
                } else {
                  const newBranch: Branch = {
                    id: Date.now().toString(),
                    ...branchData,
                  } as Branch
                  setBranches([...branches, newBranch])
                }
                setShowAddBranchModal(false)
                setEditingBranch(null)
                setBranchAddressProvided(false)
              }}
              className="p-6 space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={editingBranch?.name || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Branch Code *
                  </label>
                  <input
                    type="text"
                    name="branchCode"
                    defaultValue={editingBranch?.branchCode || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    NMLS ID *
                  </label>
                  <input
                    type="text"
                    name="nmlsId"
                    defaultValue={editingBranch?.nmlsId || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Website
                  </label>
                  <input
                    type="url"
                    name="website"
                    defaultValue={editingBranch?.website || ''}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    City *
                  </label>
                  <input
                    type="text"
                    name="city"
                    defaultValue={editingBranch?.city || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    State *
                  </label>
                  <input
                    type="text"
                    name="state"
                    defaultValue={editingBranch?.state || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Branch Manager
                </label>
                <select
                  name="managerId"
                  defaultValue={editingBranch?.managerId || ''}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select a manager</option>
                  {people.length === 0 ? (
                    <option value="" disabled>No people found. Add them in the People tab.</option>
                  ) : (
                    people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.fullName} {person.role ? `(${person.role})` : ''}
                      </option>
                    ))
                  )}
                </select>
                {people.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Add people in the People tab to assign as managers.
                  </p>
                )}
              </div>
              <div>
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={branchAddressProvided}
                    onChange={(e) => setBranchAddressProvided(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Do you have a branch address?
                  </span>
                </label>
                {branchAddressProvided && (
                  <textarea
                    name="address"
                    defaultValue={editingBranch?.address || ''}
                    placeholder="Enter branch address..."
                    rows={3}
                    className="w-full mt-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lease Document
                </label>
                <input
                  type="file"
                  name="leaseDocument"
                  accept=".pdf,.doc,.docx"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isPrimary"
                    defaultChecked={editingBranch?.isPrimary || false}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Primary Branch</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editingBranch?.isActive !== false}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddBranchModal(false)
                    setEditingBranch(null)
                    setBranchAddressProvided(false)
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                {!isClientViewer && (
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                  >
                    {editingBranch ? 'Update Branch' : 'Add Branch'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit DBA Team Modal */}
      {showAddDBATeamModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowAddDBATeamModal(false)
            setEditingDBATeam(null)
            setDbaTeamAddressProvided(false)
          }} />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white dark:bg-gray-800 rounded-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingDBATeam ? 'Edit DBA Team' : 'Add DBA Team'}
              </h3>
              <button
                onClick={() => {
                  setShowAddDBATeamModal(false)
                  setEditingDBATeam(null)
                  setDbaTeamAddressProvided(false)
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                const managerId = formData.get('managerId') as string
                const selectedManager = people.find(p => p.id === managerId)
                
                const teamData: Partial<DBATeam> = {
                  name: formData.get('name') as string,
                  dba: formData.get('dba') as string,
                  primaryBranch: formData.get('primaryBranch') as string,
                  managerId: managerId || undefined,
                  manager: selectedManager?.fullName || undefined,
                  website: formData.get('website') as string || undefined,
                  address: formData.get('address') as string || undefined,
                  addressProvided: dbaTeamAddressProvided,
                  leaseDocument: formData.get('leaseDocument') ? 'uploaded' : editingDBATeam?.leaseDocument,
                  isActive: formData.get('isActive') === 'on',
                  notes: formData.get('notes') as string || undefined,
                }
                
                if (editingDBATeam) {
                  setDbaTeams(dbaTeams.map(t => t.id === editingDBATeam.id ? { ...editingDBATeam, ...teamData } as DBATeam : t))
                } else {
                  const newTeam: DBATeam = {
                    id: Date.now().toString(),
                    ...teamData,
                  } as DBATeam
                  setDbaTeams([...dbaTeams, newTeam])
                }
                setShowAddDBATeamModal(false)
                setEditingDBATeam(null)
                setDbaTeamAddressProvided(false)
              }}
              className="p-6 space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    DBA Team Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={editingDBATeam?.name || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    DBA Name *
                  </label>
                  <input
                    type="text"
                    name="dba"
                    defaultValue={editingDBATeam?.dba || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Primary Branch *
                  </label>
                  <select
                    name="primaryBranch"
                    defaultValue={editingDBATeam?.primaryBranch || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Select a branch</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.name}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Website
                  </label>
                  <input
                    type="url"
                    name="website"
                    defaultValue={editingDBATeam?.website || ''}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  DBA Team Manager
                </label>
                <select
                  name="managerId"
                  defaultValue={editingDBATeam?.managerId || ''}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select a manager</option>
                  {people.length === 0 ? (
                    <option value="" disabled>No people found. Add them in the People tab.</option>
                  ) : (
                    people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.fullName} {person.role ? `(${person.role})` : ''}
                      </option>
                    ))
                  )}
                </select>
                {people.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Add people in the People tab to assign as managers.
                  </p>
                )}
              </div>
              <div>
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={dbaTeamAddressProvided}
                    onChange={(e) => setDbaTeamAddressProvided(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Do you have a DBA team address?
                  </span>
                </label>
                {dbaTeamAddressProvided && (
                  <textarea
                    name="address"
                    defaultValue={editingDBATeam?.address || ''}
                    placeholder="Enter DBA team address..."
                    rows={3}
                    className="w-full mt-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lease Document
                </label>
                <input
                  type="file"
                  name="leaseDocument"
                  accept=".pdf,.doc,.docx"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  name="notes"
                  defaultValue={editingDBATeam?.notes || ''}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editingDBATeam?.isActive !== false}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddDBATeamModal(false)
                    setEditingDBATeam(null)
                    setDbaTeamAddressProvided(false)
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                {!isClientViewer && (
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                  >
                    {editingDBATeam ? 'Update DBA Team' : 'Add DBA Team'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Corporate Team Modal */}
      {showAddCorporateTeamModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowAddCorporateTeamModal(false)
            setEditingCorporateTeam(null)
            setCorporateTeamAddressProvided(false)
          }} />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white dark:bg-gray-800 rounded-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingCorporateTeam ? 'Edit Corporate Team' : 'Add Corporate Team'}
              </h3>
              <button
                onClick={() => {
                  setShowAddCorporateTeamModal(false)
                  setEditingCorporateTeam(null)
                  setCorporateTeamAddressProvided(false)
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                const managerId = formData.get('managerId') as string
                const selectedManager = people.find(p => p.id === managerId)
                
                const teamData: Partial<CorporateTeam> = {
                  name: formData.get('name') as string,
                  department: formData.get('department') as string,
                  managerId: managerId || undefined,
                  manager: selectedManager?.fullName || undefined,
                  website: formData.get('website') as string || undefined,
                  address: formData.get('address') as string || undefined,
                  addressProvided: corporateTeamAddressProvided,
                  leaseDocument: formData.get('leaseDocument') ? 'uploaded' : editingCorporateTeam?.leaseDocument,
                  isActive: formData.get('isActive') === 'on',
                  notes: formData.get('notes') as string || undefined,
                }
                
                if (editingCorporateTeam) {
                  setCorporateTeams(corporateTeams.map(t => t.id === editingCorporateTeam.id ? { ...editingCorporateTeam, ...teamData } as CorporateTeam : t))
                } else {
                  const newTeam: CorporateTeam = {
                    id: Date.now().toString(),
                    ...teamData,
                  } as CorporateTeam
                  setCorporateTeams([...corporateTeams, newTeam])
                }
                setShowAddCorporateTeamModal(false)
                setEditingCorporateTeam(null)
                setCorporateTeamAddressProvided(false)
              }}
              className="p-6 space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Corporate Team Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={editingCorporateTeam?.name || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Department / Role *
                  </label>
                  <input
                    type="text"
                    name="department"
                    defaultValue={editingCorporateTeam?.department || ''}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Website
                </label>
                <input
                  type="url"
                  name="website"
                  defaultValue={editingCorporateTeam?.website || ''}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Corporate Team Manager
                </label>
                <select
                  name="managerId"
                  defaultValue={editingCorporateTeam?.managerId || ''}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select a manager</option>
                  {people.length === 0 ? (
                    <option value="" disabled>No people found. Add them in the People tab.</option>
                  ) : (
                    people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.fullName} {person.role ? `(${person.role})` : ''}
                      </option>
                    ))
                  )}
                </select>
                {people.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Add people in the People tab to assign as managers.
                  </p>
                )}
              </div>
              <div>
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={corporateTeamAddressProvided}
                    onChange={(e) => setCorporateTeamAddressProvided(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Corporate Team Address?
                  </span>
                </label>
                {corporateTeamAddressProvided && (
                  <textarea
                    name="address"
                    defaultValue={editingCorporateTeam?.address || ''}
                    placeholder="Enter corporate team address..."
                    rows={3}
                    className="w-full mt-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lease Document
                </label>
                <input
                  type="file"
                  name="leaseDocument"
                  accept=".pdf,.doc,.docx"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  name="notes"
                  defaultValue={editingCorporateTeam?.notes || ''}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editingCorporateTeam?.isActive !== false}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCorporateTeamModal(false)
                    setEditingCorporateTeam(null)
                    setCorporateTeamAddressProvided(false)
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                {!isClientViewer && (
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                  >
                    {editingCorporateTeam ? 'Update Corporate Team' : 'Add Corporate Team'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Headquarters Modal */}
      {showAddHeadquartersModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowAddHeadquartersModal(false)
            setEditingHeadquarters(null)
            setHeadquartersAddressProvided(false)
          }} />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white dark:bg-gray-800 rounded-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingHeadquarters ? 'Edit Headquarters' : 'Add Headquarters'}
              </h3>
              <button
                onClick={() => {
                  setShowAddHeadquartersModal(false)
                  setEditingHeadquarters(null)
                  setHeadquartersAddressProvided(false)
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.currentTarget)
                const managerId = formData.get('managerId') as string
                const selectedManager = people.find(p => p.id === managerId)
                
                const headquartersData: Partial<Headquarters> = {
                  name: formData.get('name') as string,
                  address: formData.get('address') as string || undefined,
                  city: formData.get('city') as string || undefined,
                  state: formData.get('state') as string || undefined,
                  zipCode: formData.get('zipCode') as string || undefined,
                  phoneNumber: formData.get('phoneNumber') as string || undefined,
                  email: formData.get('email') as string || undefined,
                  website: formData.get('website') as string || undefined,
                  managerId: managerId || undefined,
                  manager: selectedManager?.fullName || undefined,
                  addressProvided: headquartersAddressProvided,
                  leaseDocument: formData.get('leaseDocument') ? 'uploaded' : editingHeadquarters?.leaseDocument,
                  isActive: formData.get('isActive') === 'on',
                  notes: formData.get('notes') as string || undefined,
                }
                
                if (editingHeadquarters) {
                  setHeadquarters(headquarters.map(h => h.id === editingHeadquarters.id ? { ...editingHeadquarters, ...headquartersData } as Headquarters : h))
                } else {
                  const newHeadquarters: Headquarters = {
                    id: Date.now().toString(),
                    ...headquartersData,
                  } as Headquarters
                  setHeadquarters([...headquarters, newHeadquarters])
                }
                setShowAddHeadquartersModal(false)
                setEditingHeadquarters(null)
                setHeadquartersAddressProvided(false)
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Headquarters Name *
                </label>
                <input
                  type="text"
                  name="name"
                  defaultValue={editingHeadquarters?.name || ''}
                  required
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={headquartersAddressProvided}
                    onChange={(e) => setHeadquartersAddressProvided(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Do you have a headquarters address?
                  </span>
                </label>
                {headquartersAddressProvided && (
                  <div className="mt-2 space-y-4">
                    <textarea
                      name="address"
                      defaultValue={editingHeadquarters?.address || ''}
                      placeholder="Enter full address..."
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          City
                        </label>
                        <input
                          type="text"
                          name="city"
                          defaultValue={editingHeadquarters?.city || ''}
                          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          State
                        </label>
                        <input
                          type="text"
                          name="state"
                          defaultValue={editingHeadquarters?.state || ''}
                          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          ZIP Code
                        </label>
                        <input
                          type="text"
                          name="zipCode"
                          defaultValue={editingHeadquarters?.zipCode || ''}
                          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    defaultValue={editingHeadquarters?.phoneNumber || ''}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    defaultValue={editingHeadquarters?.email || ''}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Website
                </label>
                <input
                  type="url"
                  name="website"
                  defaultValue={editingHeadquarters?.website || ''}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Manager
                </label>
                <select
                  name="managerId"
                  defaultValue={editingHeadquarters?.managerId || ''}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select a manager</option>
                  {people.length === 0 ? (
                    <option value="" disabled>No people found. Add them in the People tab.</option>
                  ) : (
                    people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.fullName} {person.role ? `(${person.role})` : ''}
                      </option>
                    ))
                  )}
                </select>
                {people.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Add people in the People tab to assign as managers.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lease Document
                </label>
                <input
                  type="file"
                  name="leaseDocument"
                  accept=".pdf,.doc,.docx"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  name="notes"
                  defaultValue={editingHeadquarters?.notes || ''}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editingHeadquarters?.isActive !== false}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddHeadquartersModal(false)
                    setEditingHeadquarters(null)
                    setHeadquartersAddressProvided(false)
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                {!isClientViewer && (
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                  >
                    {editingHeadquarters ? 'Update Headquarters' : 'Add Headquarters'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
