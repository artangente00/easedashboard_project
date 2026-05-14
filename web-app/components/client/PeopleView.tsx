'use client'

import { useState, useMemo, useEffect } from 'react'
import { Plus, Search, X, ChevronRight, Download, Save, Loader2, Trash2, Upload, AlertTriangle, Users, Shield, Building2, User } from 'lucide-react'
import ClientTabHeader, { ClientSubTab } from './ClientTabHeader'
import { useRouter } from 'next/navigation'
import PeopleImportModal from './PeopleImportModal'
import ControlPersonsSubTab from './ControlPersonsSubTab'
import BranchesSubTab from './BranchesSubTab'
import ContactsSubTab from './ContactsSubTab'
import { useCanEdit } from '@/lib/hooks/useCanEdit'
import { useAuth } from '@/context/AuthContext'

interface PeopleViewProps {
  clientId: string
}

type PersonRole = 'Owner/CEO' | 'Loan Officer' | 'LO Assistant' | 'Compliance Officer' | 'Staff' | 'Executive'
type PersonFilter = 'All' | 'Owners/Execs' | 'Loan Officers' | 'Staff'
type EmploymentStatusFilter = 'All' | 'Active' | 'Inactive' | 'Terminated'
type WorkerClassificationFilter = 'All' | 'Employee' | 'Independent Contractor'
type RemoteFilter = 'All' | 'Remote' | 'On-Site'

interface Person {
  id: string
  // Basic fields
  nmlsId: string
  fullName: string
  acceptableVariations: string
  isOwnerOrExec: boolean
  companyName: string
  dba: string
  isRegisteredBranchOrTeam: boolean
  role?: PersonRole
  branchTeam?: string
  workerClassification?: 'Employee' | 'Independent Contractor'
  isRemoteWorker?: boolean
  employmentStatus?: 'Active' | 'Inactive' | 'Terminated'
  terminationDate?: string // ISO date string
  employmentNotes?: string
  
  // Contact fields
  email: string
  phoneNumber: string
  address: string
  websiteUrl: string
  
  // Social media URLs
  linkedinUrl: string
  facebookUrl: string
  twitterUrl: string
  instagramUrl: string
  redditUrl: string
  tiktokUrl: string
  youtubeUrl: string
  googleBusinessUrl: string
  zillowUrl: string
  linktreeUrl: string
  vimeoUrl: string
  yelpUrl: string
  alignableUrl: string
  mortgageMatchupUrl: string
  experienceUrl: string
  
  // State licenses (all states as booleans)
  licensedInAlabama: boolean
  licensedInAlaska: boolean
  licensedInArizona: boolean
  licensedInArkansas: boolean
  licensedInCalifornia: boolean
  licensedInColorado: boolean
  licensedInConnecticut: boolean
  licensedInDelaware: boolean
  licensedInDistrictOfColumbia: boolean
  licensedInFlorida: boolean
  licensedInGeorgia: boolean
  licensedInHawaii: boolean
  licensedInIdaho: boolean
  licensedInIllinois: boolean
  licensedInIndiana: boolean
  licensedInIowa: boolean
  licensedInKansas: boolean
  licensedInKentucky: boolean
  licensedInLouisiana: boolean
  licensedInMaine: boolean
  licensedInMaryland: boolean
  licensedInMassachusetts: boolean
  licensedInMichigan: boolean
  licensedInMinnesota: boolean
  licensedInMississippi: boolean
  licensedInMissouri: boolean
  licensedInMontana: boolean
  licensedInNebraska: boolean
  licensedInNevada: boolean
  licensedInNewHampshire: boolean
  licensedInNewJersey: boolean
  licensedInNewMexico: boolean
  licensedInNewYork: boolean
  licensedInNorthCarolina: boolean
  licensedInNorthDakota: boolean
  licensedInOhio: boolean
  licensedInOklahoma: boolean
  licensedInOregon: boolean
  licensedInPennsylvania: boolean
  licensedInPuertoRico: boolean
  licensedInRhodeIsland: boolean
  licensedInSouthCarolina: boolean
  licensedInSouthDakota: boolean
  licensedInTennessee: boolean
  licensedInTexas: boolean
  licensedInUtah: boolean
  licensedInVermont: boolean
  licensedInVirginia: boolean
  licensedInWashington: boolean
  licensedInWestVirginia: boolean
  licensedInWisconsin: boolean
  licensedInWyoming: boolean
  
  // Detailed license information from mlo_state_licenses
  licenses?: Array<{
    id: string
    stateCode: string
    licenseType: string
    status: string
    effectiveOn: string | null
    expiresOn: string | null
    nmlsLicenseId: string | null
  }>
}

// State code to name mapping for license display
const STATE_CODE_TO_NAME: Record<string, string> = {
  'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
  'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
  'DC': 'District of Columbia', 'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii',
  'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa',
  'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine',
  'MD': 'Maryland', 'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota',
  'MS': 'Mississippi', 'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska',
  'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico',
  'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio',
  'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island',
  'SC': 'South Carolina', 'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas',
  'UT': 'Utah', 'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington',
  'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming',
}

const US_STATES = [
  { key: 'Alabama', value: 'licensedInAlabama' },
  { key: 'Alaska', value: 'licensedInAlaska' },
  { key: 'Arizona', value: 'licensedInArizona' },
  { key: 'Arkansas', value: 'licensedInArkansas' },
  { key: 'California', value: 'licensedInCalifornia' },
  { key: 'Colorado', value: 'licensedInColorado' },
  { key: 'Connecticut', value: 'licensedInConnecticut' },
  { key: 'Delaware', value: 'licensedInDelaware' },
  { key: 'District of Columbia', value: 'licensedInDistrictOfColumbia' },
  { key: 'Florida', value: 'licensedInFlorida' },
  { key: 'Georgia', value: 'licensedInGeorgia' },
  { key: 'Hawaii', value: 'licensedInHawaii' },
  { key: 'Idaho', value: 'licensedInIdaho' },
  { key: 'Illinois', value: 'licensedInIllinois' },
  { key: 'Indiana', value: 'licensedInIndiana' },
  { key: 'Iowa', value: 'licensedInIowa' },
  { key: 'Kansas', value: 'licensedInKansas' },
  { key: 'Kentucky', value: 'licensedInKentucky' },
  { key: 'Louisiana', value: 'licensedInLouisiana' },
  { key: 'Maine', value: 'licensedInMaine' },
  { key: 'Maryland', value: 'licensedInMaryland' },
  { key: 'Massachusetts', value: 'licensedInMassachusetts' },
  { key: 'Michigan', value: 'licensedInMichigan' },
  { key: 'Minnesota', value: 'licensedInMinnesota' },
  { key: 'Mississippi', value: 'licensedInMississippi' },
  { key: 'Missouri', value: 'licensedInMissouri' },
  { key: 'Montana', value: 'licensedInMontana' },
  { key: 'Nebraska', value: 'licensedInNebraska' },
  { key: 'Nevada', value: 'licensedInNevada' },
  { key: 'New Hampshire', value: 'licensedInNewHampshire' },
  { key: 'New Jersey', value: 'licensedInNewJersey' },
  { key: 'New Mexico', value: 'licensedInNewMexico' },
  { key: 'New York', value: 'licensedInNewYork' },
  { key: 'North Carolina', value: 'licensedInNorthCarolina' },
  { key: 'North Dakota', value: 'licensedInNorthDakota' },
  { key: 'Ohio', value: 'licensedInOhio' },
  { key: 'Oklahoma', value: 'licensedInOklahoma' },
  { key: 'Oregon', value: 'licensedInOregon' },
  { key: 'Pennsylvania', value: 'licensedInPennsylvania' },
  { key: 'Puerto Rico', value: 'licensedInPuertoRico' },
  { key: 'Rhode Island', value: 'licensedInRhodeIsland' },
  { key: 'South Carolina', value: 'licensedInSouthCarolina' },
  { key: 'South Dakota', value: 'licensedInSouthDakota' },
  { key: 'Tennessee', value: 'licensedInTennessee' },
  { key: 'Texas', value: 'licensedInTexas' },
  { key: 'Utah', value: 'licensedInUtah' },
  { key: 'Vermont', value: 'licensedInVermont' },
  { key: 'Virginia', value: 'licensedInVirginia' },
  { key: 'Washington', value: 'licensedInWashington' },
  { key: 'West Virginia', value: 'licensedInWestVirginia' },
  { key: 'Wisconsin', value: 'licensedInWisconsin' },
  { key: 'Wyoming', value: 'licensedInWyoming' },
]

// Helper to create empty person
const createEmptyPerson = (): Person => ({
  id: '',
  nmlsId: '',
  fullName: '',
  acceptableVariations: '',
  isOwnerOrExec: false,
  companyName: '',
  dba: '',
  isRegisteredBranchOrTeam: false,
  role: 'Loan Officer',
  branchTeam: '',
  workerClassification: undefined,
  isRemoteWorker: false,
  employmentStatus: 'Active',
  terminationDate: undefined,
  employmentNotes: '',
  email: '',
  phoneNumber: '',
  address: '',
  websiteUrl: '',
  linkedinUrl: '',
  facebookUrl: '',
  twitterUrl: '',
  instagramUrl: '',
  redditUrl: '',
  tiktokUrl: '',
  youtubeUrl: '',
  googleBusinessUrl: '',
  zillowUrl: '',
  linktreeUrl: '',
  vimeoUrl: '',
  yelpUrl: '',
  alignableUrl: '',
  mortgageMatchupUrl: '',
  experienceUrl: '',
  licensedInAlabama: false,
  licensedInAlaska: false,
  licensedInArizona: false,
  licensedInArkansas: false,
  licensedInCalifornia: false,
  licensedInColorado: false,
  licensedInConnecticut: false,
  licensedInDelaware: false,
  licensedInDistrictOfColumbia: false,
  licensedInFlorida: false,
  licensedInGeorgia: false,
  licensedInHawaii: false,
  licensedInIdaho: false,
  licensedInIllinois: false,
  licensedInIndiana: false,
  licensedInIowa: false,
  licensedInKansas: false,
  licensedInKentucky: false,
  licensedInLouisiana: false,
  licensedInMaine: false,
  licensedInMaryland: false,
  licensedInMassachusetts: false,
  licensedInMichigan: false,
  licensedInMinnesota: false,
  licensedInMississippi: false,
  licensedInMissouri: false,
  licensedInMontana: false,
  licensedInNebraska: false,
  licensedInNevada: false,
  licensedInNewHampshire: false,
  licensedInNewJersey: false,
  licensedInNewMexico: false,
  licensedInNewYork: false,
  licensedInNorthCarolina: false,
  licensedInNorthDakota: false,
  licensedInOhio: false,
  licensedInOklahoma: false,
  licensedInOregon: false,
  licensedInPennsylvania: false,
  licensedInPuertoRico: false,
  licensedInRhodeIsland: false,
  licensedInSouthCarolina: false,
  licensedInSouthDakota: false,
  licensedInTennessee: false,
  licensedInTexas: false,
  licensedInUtah: false,
  licensedInVermont: false,
  licensedInVirginia: false,
  licensedInWashington: false,
  licensedInWestVirginia: false,
  licensedInWisconsin: false,
  licensedInWyoming: false,
})

export default function PeopleView({ clientId }: PeopleViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const canEdit = useCanEdit()
  const [activeSubTab, setActiveSubTab] = useState<'personnel' | 'control-persons' | 'branches' | 'contacts'>('personnel')
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<PersonFilter>('All')
  const [employmentStatusFilter, setEmploymentStatusFilter] = useState<EmploymentStatusFilter>('All')
  const [workerClassificationFilter, setWorkerClassificationFilter] = useState<WorkerClassificationFilter>('All')
  const [remoteFilter, setRemoteFilter] = useState<RemoteFilter>('All')
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null)
  const [showAddPersonModal, setShowAddPersonModal] = useState(false)
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)
  const [formData, setFormData] = useState<Person>(createEmptyPerson())
  const [contractFile, setContractFile] = useState<File | null>(null)
  const [showImportModal, setShowImportModal] = useState(false)

  // Fetch people from API
  useEffect(() => {
    fetchPeople()
  }, [clientId])

  const fetchPeople = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/clients/${clientId}/people`)
      if (response.ok) {
        const rawData = await response.json()
        setPeople(Array.isArray(rawData) ? rawData : (rawData?.items ?? []))
      } else {
        console.error('Error fetching people:', response.statusText)
        setError('Unable to load team members')
        setPeople([])
      }
    } catch (error) {
      console.error('Error fetching people:', error)
      setError('Unable to load team members')
      setPeople([])
    } finally {
      setLoading(false)
    }
  }

  // Filter people
  const filteredPeople = useMemo(() => {
    let filtered = [...people]

    // Role filter
    if (roleFilter !== 'All') {
      if (roleFilter === 'Owners/Execs') {
        filtered = filtered.filter(p => p.isOwnerOrExec || p.role === 'Owner/CEO' || p.role === 'Executive')
      } else if (roleFilter === 'Loan Officers') {
        filtered = filtered.filter(p => p.role === 'Loan Officer' || p.role === 'LO Assistant')
      } else if (roleFilter === 'Staff') {
        filtered = filtered.filter(p => !p.isOwnerOrExec && p.role !== 'Loan Officer' && p.role !== 'LO Assistant')
      }
    }

    // Employment status filter
    if (employmentStatusFilter !== 'All') {
      filtered = filtered.filter(p => (p.employmentStatus || 'Active') === employmentStatusFilter)
    }

    // Worker classification filter
    if (workerClassificationFilter !== 'All') {
      filtered = filtered.filter(p => p.workerClassification === workerClassificationFilter)
    }

    // Remote filter
    if (remoteFilter === 'Remote') {
      filtered = filtered.filter(p => p.isRemoteWorker === true)
    } else if (remoteFilter === 'On-Site') {
      filtered = filtered.filter(p => p.isRemoteWorker === false)
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(p =>
        p.fullName.toLowerCase().includes(query) ||
        p.email.toLowerCase().includes(query) ||
        p.phoneNumber.includes(query) ||
        p.nmlsId?.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [people, roleFilter, employmentStatusFilter, workerClassificationFilter, remoteFilter, searchQuery])

  // Excel Export
  const exportToExcel = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/people/export-excel`)
      if (!response.ok) {
        throw new Error('Failed to export Excel file')
      }
      
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const filename = `people-export-${new Date().toISOString().split('T')[0]}.xlsx`
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      alert('Failed to export Excel file. Please try again.')
    }
  }

  const handleAddPerson = () => {
    setEditingPerson(null)
    setFormData(createEmptyPerson())
    setContractFile(null)
    setShowAddPersonModal(true)
  }

  const handleEditPerson = (person: Person) => {
    // Calculate employment status from licenses if person has licenses
    // If has at least one active license, default to Active
    // But preserve existing status if manually set (allows override)
    let calculatedEmploymentStatus = person.employmentStatus || 'Active'
    
    if (person.licenses && person.licenses.length > 0) {
      // Check if person has at least one active license
      const hasActiveLicense = person.licenses.some(license => {
        const status = license.status.toLowerCase()
        return status.includes('active') || status.includes('approved')
      })
      
      // If has active license, default to Active
      if (hasActiveLicense) {
        calculatedEmploymentStatus = 'Active'
      } else if (!person.employmentStatus) {
        // If no active license and no existing status, default to Terminated
        calculatedEmploymentStatus = 'Terminated'
      }
      // If no active license but person already has a manually set status, keep it
      // This allows manual override to be preserved
    }
    
    setEditingPerson(person)
    setFormData({
      ...person,
      employmentStatus: calculatedEmploymentStatus as 'Active' | 'Inactive' | 'Terminated',
    })
    setContractFile(null)
    setShowAddPersonModal(true)
  }

  const handleViewPerson = (person: Person) => {
    setSelectedPerson(person)
  }

  const handleSavePerson = async () => {
    if (!formData.fullName.trim()) {
      alert('Full Name is required')
      return
    }

    try {
      setSaving(true)
      let savedPersonId: string | null = null
      
      if (editingPerson) {
        // Update existing person
        const response = await fetch(`/api/clients/${clientId}/people/${editingPerson.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        })

        if (response.ok) {
          const updatedPerson = await response.json()
          setPeople(people.map(p => p.id === editingPerson.id ? updatedPerson : p))
          savedPersonId = updatedPerson.id
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to update person: ${errorData.error || 'Unknown error'}`)
          return
        }
      } else {
        // Create new person
        const response = await fetch(`/api/clients/${clientId}/people`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        })

        if (response.ok) {
          const newPerson = await response.json()
          setPeople([newPerson, ...people])
          savedPersonId = newPerson.id
        } else {
          const errorData = await response.json().catch(() => ({}))
          alert(`Failed to create person: ${errorData.error || 'Unknown error'}`)
          return
        }
      }

      // Upload contract if file is provided and worker classification is set
      if (contractFile && savedPersonId && formData.workerClassification) {
        try {
          const contractFormData = new FormData()
          contractFormData.append('file', contractFile)
          contractFormData.append('documentType', formData.workerClassification === 'Employee' 
            ? 'EMPLOYMENT_AGREEMENT' 
            : 'INDEPENDENT_CONTRACTOR_AGREEMENT')

          const contractResponse = await fetch(`/api/clients/${clientId}/people/${savedPersonId}/contract/upload`, {
            method: 'POST',
            body: contractFormData,
          })

          if (!contractResponse.ok) {
            const errorData = await contractResponse.json().catch(() => ({}))
            console.error('Failed to upload contract:', errorData)
            // Don't fail the whole save, just warn
            alert(`Person saved successfully, but contract upload failed: ${errorData.error || 'Unknown error'}`)
          }
        } catch (error) {
          console.error('Error uploading contract:', error)
          // Don't fail the whole save, just warn
          alert('Person saved successfully, but contract upload failed. You can upload it later.')
        }
      } else if (formData.workerClassification && !contractFile) {
        // Warn if worker classification is set but no contract uploaded
        const contractType = formData.workerClassification === 'Employee'
          ? 'Employment Agreement'
          : 'Independent Contractor Agreement'
        alert(
          `Person saved successfully. Note: No ${contractType} was uploaded. ` +
          `A ${contractType} must be executed and uploaded for this ${formData.workerClassification.toLowerCase()}. ` +
          `You can upload it later from the People section.`
        )
      }

      setShowAddPersonModal(false)
      setEditingPerson(null)
      setContractFile(null)
    } catch (error) {
      console.error('Error saving person:', error)
      alert('Failed to save person. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeletePerson = async (personId: string) => {
    if (!confirm('Are you sure you want to delete this person?')) {
      return
    }

    try {
      const response = await fetch(`/api/clients/${clientId}/people/${personId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setPeople(people.filter(p => p.id !== personId))
        if (selectedPerson?.id === personId) {
          setSelectedPerson(null)
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to delete person: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error deleting person:', error)
      alert('Failed to delete person. Please try again.')
    }
  }

  const getRoleColor = (role?: PersonRole) => {
    if (!role) return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    if (role.includes('Owner') || role === 'Executive') {
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
    } else if (role === 'Loan Officer') {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
    } else if (role === 'LO Assistant') {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    }
    return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }

  const getStatusColor = (status?: string) => {
    if (!status || status === 'Active') {
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    } else if (status === 'Inactive') {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
    } else if (status === 'Terminated') {
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    }
    return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }

  const getLicensedStates = (person: Person): string[] => {
    return US_STATES
      .filter(state => person[state.value as keyof Person] === true)
      .map(state => state.key)
  }

  type PeopleTabId = 'personnel' | 'control-persons' | 'branches' | 'contacts'
  const SUB_TABS: ReadonlyArray<ClientSubTab<PeopleTabId>> = [
    { key: 'personnel', label: 'Personnel / LOs', Icon: User as any },
    { key: 'control-persons', label: 'Control Persons (MU2)', Icon: Shield as any },
    { key: 'branches', label: 'Branches & Teams', Icon: Building2 as any },
    { key: 'contacts', label: 'Contacts', Icon: Users as any },
  ]

  return (
    <div className="w-full">
      <ClientTabHeader<PeopleTabId>
        title="People"
        subtitle="Manage personnel, control persons, branches, and contacts"
        subTabs={SUB_TABS}
        activeSubTabKey={activeSubTab}
        onSubTabChange={setActiveSubTab}
      />
      <div style={{ padding: 24 }}>

      {activeSubTab === 'personnel' && (<>
      {/* Filters and Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col xl:flex-row gap-6 items-start xl:items-center justify-between">
          {/* Left side: Filters. The 4-column layout previously kicked in at
              the `lg` (1024px) breakpoint, which is exactly where the right
              actions panel (Search/Export/Import/Add) was also expanding —
              squeezing labels so "CLASSIFICATION" and "LOCATION" visually
              merged into one word (F-025). Push 4-col to `xl` and let the
              actions panel only go side-by-side at xl too. */}
          <div className="flex-1 w-full min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Role Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                  Role
                </label>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as PersonFilter)}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white bg-white"
                >
                  <option value="All">All Roles</option>
                  <option value="Owners/Execs">Owners/Execs</option>
                  <option value="Loan Officers">Loan Officers</option>
                  <option value="Staff">Staff</option>
                </select>
              </div>

              {/* Employment Status Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                  Status
                </label>
                <select
                  value={employmentStatusFilter}
                  onChange={(e) => setEmploymentStatusFilter(e.target.value as EmploymentStatusFilter)}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white bg-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Terminated">Terminated</option>
                </select>
              </div>

              {/* Worker Classification Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                  Classification
                </label>
                <select
                  value={workerClassificationFilter}
                  onChange={(e) => setWorkerClassificationFilter(e.target.value as WorkerClassificationFilter)}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white bg-white"
                >
                  <option value="All">All Types</option>
                  <option value="Employee">Employee</option>
                  <option value="Independent Contractor">Independent Contractor</option>
                </select>
              </div>

              {/* Remote Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                  Location
                </label>
                <select
                  value={remoteFilter}
                  onChange={(e) => setRemoteFilter(e.target.value as RemoteFilter)}
                  disabled={isClientViewer}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white bg-white"
                >
                  <option value="All">All Locations</option>
                  <option value="Remote">Remote</option>
                  <option value="On-Site">On-Site</option>
                </select>
              </div>
            </div>
          </div>
          
          {/* Right side: Search and Actions */}
          <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search people..."
                disabled={isClientViewer}
                className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              {!isClientViewer && (
                <>
                  <button
                    onClick={exportToExcel}
                    className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg transition-colors whitespace-nowrap text-sm font-medium"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export</span>
                  </button>
                  <button
                    onClick={() => setShowImportModal(true)}
                    className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg transition-colors whitespace-nowrap text-sm font-medium"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import NMLS</span>
                  </button>
                </>
              )}
              {!isClientViewer && canEdit && (
                <button
                  onClick={handleAddPerson}
                  className="flex items-center gap-2 bg-[#035F9E] hover:bg-[#024a7a] text-white px-4 py-2 rounded-lg transition-colors whitespace-nowrap text-sm font-medium"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Person</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* People Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  ROLE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  FULL NAME
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  STATUS
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  OWNER/EXEC?
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  BRANCH/TEAM
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  EMAIL
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  PHONE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {error ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
                    <button
                      onClick={fetchPeople}
                      className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-[#3b82f6] mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400">Loading team members...</p>
                  </td>
                </tr>
              ) : filteredPeople.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400">
                      {people.length === 0
                        ? 'No team members added yet'
                        : 'No people found matching your filters.'}
                    </p>
                    {people.length === 0 && !isClientViewer && (
                      <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">Click "Add Person" to get started.</p>
                    )}
                  </td>
                </tr>
              ) : (
                filteredPeople.map((person) => (
                <tr key={person.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    {person.role && (
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(person.role)}`}>
                        {person.role}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {person.fullName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(person.employmentStatus)}`}>
                      {person.employmentStatus || 'Active'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {person.isOwnerOrExec ? 'Yes' : 'No'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {person.branchTeam || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {person.email || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {person.phoneNumber || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-3">
                      {!isClientViewer && canEdit && (
                        <>
                          <button
                            onClick={() => handleEditPerson(person)}
                            className="text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeletePerson(person.id)}
                            className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleViewPerson(person)}
                        className="flex items-center gap-1 text-[#3b82f6] hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                      >
                        <span>View</span>
                        <ChevronRight className="w-4 h-4" />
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

      {/* Add/Edit Person Modal - This will be a large form, so let's create it in sections */}
      {showAddPersonModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between z-10">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingPerson ? 'Edit Person' : 'Add Person'}
              </h3>
              <button
                onClick={() => setShowAddPersonModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      NMLS ID
                    </label>
                    <input
                      type="text"
                      value={formData.nmlsId}
                      onChange={(e) => setFormData({ ...formData, nmlsId: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Acceptable Variations (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formData.acceptableVariations}
                      onChange={(e) => setFormData({ ...formData, acceptableVariations: e.target.value })}
                      placeholder="e.g., John D. Doe, Johnny Doe"
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Role
                    </label>
                    <select
                      value={formData.role || ''}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as PersonRole })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="Loan Officer">Loan Officer</option>
                      <option value="LO Assistant">LO Assistant</option>
                      <option value="Owner/CEO">Owner/CEO</option>
                      <option value="Executive">Executive</option>
                      <option value="Compliance Officer">Compliance Officer</option>
                      <option value="Staff">Staff</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      DBA
                    </label>
                    <input
                      type="text"
                      value={formData.dba}
                      onChange={(e) => setFormData({ ...formData, dba: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Branch/Team
                    </label>
                    <input
                      type="text"
                      value={formData.branchTeam || ''}
                      onChange={(e) => setFormData({ ...formData, branchTeam: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Worker Classification
                    </label>
                    <select
                      value={formData.workerClassification || ''}
                      onChange={(e) => setFormData({ ...formData, workerClassification: e.target.value as 'Employee' | 'Independent Contractor' | undefined })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Select...</option>
                      <option value="Employee">Employee</option>
                      <option value="Independent Contractor">Independent Contractor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Remote Worker
                    </label>
                    <select
                      value={formData.isRemoteWorker === undefined ? '' : formData.isRemoteWorker ? 'Yes' : 'No'}
                      onChange={(e) => setFormData({ ...formData, isRemoteWorker: e.target.value === 'Yes' })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Select...</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Employment Status *
                    </label>
                    <select
                      value={formData.employmentStatus || 'Active'}
                      onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value as 'Active' | 'Inactive' | 'Terminated' })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Terminated">Terminated</option>
                    </select>
                  </div>
                  {(formData.employmentStatus === 'Inactive' || formData.employmentStatus === 'Terminated') && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Termination/End Date
                        </label>
                        <input
                          type="date"
                          value={formData.terminationDate || ''}
                          onChange={(e) => setFormData({ ...formData, terminationDate: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Reason/Notes
                        </label>
                        <textarea
                          value={formData.employmentNotes || ''}
                          onChange={(e) => setFormData({ ...formData, employmentNotes: e.target.value })}
                          placeholder="Enter reason for status change, termination details, or other notes..."
                          rows={3}
                          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                    </>
                  )}
                  <div className="col-span-2 flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isOwnerOrExec}
                        onChange={(e) => setFormData({ ...formData, isOwnerOrExec: e.target.checked })}
                        className="w-4 h-4 text-[#3b82f6] focus:ring-[#3b82f6] border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Owner/Executive</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isRegisteredBranchOrTeam}
                        onChange={(e) => setFormData({ ...formData, isRegisteredBranchOrTeam: e.target.checked })}
                        className="w-4 h-4 text-[#3b82f6] focus:ring-[#3b82f6] border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Registered Branch/Team</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Contact Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Address
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      rows={2}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Website URL
                    </label>
                    <input
                      type="url"
                      value={formData.websiteUrl}
                      onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Social Media URLs */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Social Media URLs</h4>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { key: 'linkedinUrl', label: 'LinkedIn' },
                    { key: 'facebookUrl', label: 'Facebook' },
                    { key: 'twitterUrl', label: 'Twitter' },
                    { key: 'instagramUrl', label: 'Instagram' },
                    { key: 'redditUrl', label: 'Reddit' },
                    { key: 'tiktokUrl', label: 'TikTok' },
                    { key: 'youtubeUrl', label: 'YouTube' },
                    { key: 'googleBusinessUrl', label: 'Google Business' },
                    { key: 'zillowUrl', label: 'Zillow' },
                    { key: 'linktreeUrl', label: 'Linktree' },
                    { key: 'vimeoUrl', label: 'Vimeo' },
                    { key: 'yelpUrl', label: 'Yelp' },
                    { key: 'alignableUrl', label: 'Alignable' },
                    { key: 'mortgageMatchupUrl', label: 'Mortgage Matchup' },
                    { key: 'experienceUrl', label: 'Experience' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {label}
                      </label>
                      <input
                        type="url"
                        value={formData[key as keyof Person] as string}
                        onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* State Licenses */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">State Licenses</h4>
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg max-h-96 overflow-y-auto">
                  {US_STATES.map((state) => (
                    <label
                      key={state.value}
                      className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 p-2 rounded"
                    >
                      <input
                        type="checkbox"
                        checked={formData[state.value as keyof Person] as boolean}
                        onChange={(e) => setFormData({ ...formData, [state.value]: e.target.checked })}
                        className="w-4 h-4 text-[#3b82f6] focus:ring-[#3b82f6] border-gray-300 rounded"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{state.key}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Contract Management Section */}
              {formData.workerClassification && (
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Contract Management</h4>
                  </div>

                  <div className="space-y-4">
                    {/* Contract Status Alert */}
                    {!contractFile && (
                      <div className="p-4 rounded-lg border-2 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <h5 className="text-sm font-semibold text-red-900 dark:text-red-300 mb-1">
                              {formData.workerClassification === 'Employee' 
                                ? 'No Employment Agreement on file'
                                : 'No Independent Contractor Agreement on file'}
                            </h5>
                            <p className="text-xs text-red-700 dark:text-red-400">
                              A {formData.workerClassification === 'Employee' 
                                ? 'Employment Agreement' 
                                : 'Independent Contractor Agreement'} must be executed and uploaded for this {formData.workerClassification.toLowerCase()}.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Contract Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {formData.workerClassification === 'Employee' 
                          ? 'Upload Employment Agreement' 
                          : 'Upload Independent Contractor Agreement'} <span className="text-gray-500 font-normal">(required)</span>
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => setContractFile(e.target.files?.[0] || null)}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                      {contractFile && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                          Selected: {contractFile.name}
                        </p>
                      )}
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Accepted formats: PDF, DOC, DOCX
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-6 py-4 flex justify-end gap-4">
              <button
                onClick={() => setShowAddPersonModal(false)}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePerson}
                disabled={saving}
                className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {editingPerson ? 'Update' : 'Add'} Person
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Person Detail Drawer - Updated to show all fields */}
      {selectedPerson && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end">
          <div className="bg-white dark:bg-gray-800 w-full max-w-2xl h-full overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 px-6 py-5 flex items-center justify-between z-10 backdrop-blur-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                  {selectedPerson.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedPerson.fullName}</h3>
                  {selectedPerson.role && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{selectedPerson.role}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelectedPerson(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Core Information */}
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white">Core Information</h4>
                </div>
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">NMLS ID</label>
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      {selectedPerson.nmlsId || <span className="text-gray-400 italic">Not provided</span>}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Role</label>
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      {selectedPerson.role || <span className="text-gray-400 italic">Not provided</span>}
                    </p>
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Acceptable Name Variations</label>
                    <p className="text-base text-gray-900 dark:text-white">
                      {selectedPerson.acceptableVariations || <span className="text-gray-400 italic">None specified</span>}
                    </p>
                  </div>
                  {selectedPerson.companyName && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Company Name</label>
                      <p className="text-base font-medium text-gray-900 dark:text-white">{selectedPerson.companyName}</p>
                    </div>
                  )}
                  {selectedPerson.dba && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">DBA</label>
                      <p className="text-base font-medium text-gray-900 dark:text-white">{selectedPerson.dba}</p>
                    </div>
                  )}
                  {selectedPerson.branchTeam && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Branch/Team</label>
                      <p className="text-base font-medium text-gray-900 dark:text-white">{selectedPerson.branchTeam}</p>
                    </div>
                  )}
                  {selectedPerson.workerClassification && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Worker Classification</label>
                      <p className="text-base font-medium text-gray-900 dark:text-white">{selectedPerson.workerClassification}</p>
                    </div>
                  )}
                  {selectedPerson.isRemoteWorker !== undefined && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Remote Worker</label>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${selectedPerson.isRemoteWorker ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                        <p className="text-base font-medium text-gray-900 dark:text-white">
                          {selectedPerson.isRemoteWorker ? 'Yes' : 'No'}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Employment Status</label>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full ${getStatusColor(selectedPerson.employmentStatus)}`}>
                        {selectedPerson.employmentStatus || 'Active'}
                      </span>
                    </div>
                  </div>
                  {selectedPerson.terminationDate && (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Termination Date</label>
                      <p className="text-base font-medium text-gray-900 dark:text-white">
                        {new Date(selectedPerson.terminationDate).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </p>
                    </div>
                  )}
                  {selectedPerson.employmentNotes && (
                    <div className="col-span-2 space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Employment Notes</label>
                      <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                        {selectedPerson.employmentNotes}
                      </p>
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Owner/Executive</label>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${selectedPerson.isOwnerOrExec ? 'bg-blue-500' : 'bg-gray-400'}`}></span>
                      <p className="text-base font-medium text-gray-900 dark:text-white">
                        {selectedPerson.isOwnerOrExec ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white">Contact Information</h4>
                </div>
                <div className="space-y-4">
                  {selectedPerson.email && (
                    <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                      <div className="flex-1">
                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-1">Email</label>
                        <a 
                          href={`mailto:${selectedPerson.email}`}
                          className="text-base font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {selectedPerson.email}
                        </a>
                      </div>
                    </div>
                  )}
                  {selectedPerson.phoneNumber && (
                    <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                      <div className="flex-1">
                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-1">Phone</label>
                        <a 
                          href={`tel:${selectedPerson.phoneNumber}`}
                          className="text-base font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {selectedPerson.phoneNumber}
                        </a>
                      </div>
                    </div>
                  )}
                  {selectedPerson.address && (
                    <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="flex-1">
                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-1">Address</label>
                        <p className="text-base text-gray-900 dark:text-white whitespace-pre-line leading-relaxed">{selectedPerson.address}</p>
                      </div>
                    </div>
                  )}
                  {selectedPerson.websiteUrl && (
                    <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                      <div className="flex-1">
                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-1">Website</label>
                        <a
                          href={selectedPerson.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-base font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                        >
                          {selectedPerson.websiteUrl}
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Social Media */}
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white">Social Media</h4>
                </div>
                <div className="space-y-2">
                  {[
                    { key: 'linkedinUrl', label: 'LinkedIn' },
                    { key: 'facebookUrl', label: 'Facebook' },
                    { key: 'twitterUrl', label: 'Twitter' },
                    { key: 'instagramUrl', label: 'Instagram' },
                    { key: 'redditUrl', label: 'Reddit' },
                    { key: 'tiktokUrl', label: 'TikTok' },
                    { key: 'youtubeUrl', label: 'YouTube' },
                    { key: 'googleBusinessUrl', label: 'Google Business' },
                    { key: 'zillowUrl', label: 'Zillow' },
                    { key: 'linktreeUrl', label: 'Linktree' },
                    { key: 'vimeoUrl', label: 'Vimeo' },
                    { key: 'yelpUrl', label: 'Yelp' },
                    { key: 'alignableUrl', label: 'Alignable' },
                    { key: 'mortgageMatchupUrl', label: 'Mortgage Matchup' },
                    { key: 'experienceUrl', label: 'Experience' },
                  ].map(({ key, label }) => {
                    const url = selectedPerson[key as keyof Person] as string
                    return url ? (
                      <div key={key} className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 w-32">{label}</span>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline flex-1 truncate inline-flex items-center gap-1"
                        >
                          {url}
                          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      </div>
                    ) : null
                  })}
                  {![
                    'linkedinUrl', 'facebookUrl', 'twitterUrl', 'instagramUrl', 'redditUrl', 'tiktokUrl',
                    'youtubeUrl', 'googleBusinessUrl', 'zillowUrl', 'linktreeUrl', 'vimeoUrl', 'yelpUrl',
                    'alignableUrl', 'mortgageMatchupUrl', 'experienceUrl'
                  ].some(key => selectedPerson[key as keyof Person]) && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-4">No social media profiles linked</p>
                  )}
                </div>
              </div>

              {/* State Licenses */}
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white">State Licenses</h4>
                  </div>
                  {selectedPerson.licenses && selectedPerson.licenses.length > 0 && (
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {selectedPerson.licenses.length} license{selectedPerson.licenses.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                {selectedPerson.licenses && selectedPerson.licenses.length > 0 ? (
                  <div className="space-y-3">
                    {/* Group licenses by status */}
                    {['Active', 'Pending', 'Inactive', 'Expired'].map((statusGroup) => {
                      const licensesInGroup = selectedPerson.licenses!.filter(l => 
                        l.status.toLowerCase().includes(statusGroup.toLowerCase()) ||
                        (statusGroup === 'Expired' && l.expiresOn && new Date(l.expiresOn) < new Date())
                      )
                      if (licensesInGroup.length === 0) return null
                      
                      const statusColor = {
                        'Active': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
                        'Pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800',
                        'Inactive': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600',
                        'Expired': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 border-red-200 dark:border-red-800',
                      }[statusGroup] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600'
                      
                      return (
                        <div key={statusGroup} className="space-y-2">
                          <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            {statusGroup} ({licensesInGroup.length})
                          </h5>
                          <div className="space-y-2">
                            {licensesInGroup.map((license) => {
                              // Get state name from code
                              const stateName = STATE_CODE_TO_NAME[license.stateCode.toUpperCase()] || license.stateCode
                              return (
                                <div
                                  key={license.id}
                                  className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-2">
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                          {stateName} ({license.stateCode})
                                        </span>
                                        <span className={`px-2 py-1 text-xs font-medium rounded-full border ${statusColor}`}>
                                          {license.status}
                                        </span>
                                      </div>
                                      <div className="space-y-1 text-sm">
                                        <div>
                                          <span className="text-gray-500 dark:text-gray-400 font-medium">License Type:</span>{' '}
                                          <span className="text-gray-900 dark:text-white">{license.licenseType}</span>
                                        </div>
                                        {license.nmlsLicenseId && (
                                          <div>
                                            <span className="text-gray-500 dark:text-gray-400 font-medium">License #:</span>{' '}
                                            <span className="text-gray-900 dark:text-white">{license.nmlsLicenseId}</span>
                                          </div>
                                        )}
                                        <div className="flex gap-4 text-xs text-gray-500 dark:text-gray-400">
                                          {license.effectiveOn && (
                                            <span>
                                              <span className="font-medium">Effective:</span> {new Date(license.effectiveOn).toLocaleDateString()}
                                            </span>
                                          )}
                                          {license.expiresOn && (
                                            <span>
                                              <span className="font-medium">Expires:</span> {new Date(license.expiresOn).toLocaleDateString()}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : getLicensedStates(selectedPerson).length > 0 ? (
                  // Fallback to boolean flags if no detailed licenses
                  <div className="flex flex-wrap gap-2.5">
                    {getLicensedStates(selectedPerson).map((state) => (
                      <span
                        key={state}
                        className="px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-lg text-sm font-semibold border border-blue-200 dark:border-blue-800 shadow-sm"
                      >
                        {state}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-4">No state licenses on record</p>
                )}
              </div>

              {/* Contract Management Section */}
              {selectedPerson.workerClassification && (
                <ContractManagementSection 
                  clientId={clientId} 
                  personId={selectedPerson.id}
                  workerClassification={selectedPerson.workerClassification}
                />
              )}

              {/* Loan Audits (for Loan Officers) */}
              {selectedPerson.role === 'Loan Officer' && (
                <LoanAuditStatsSection clientId={clientId} personId={selectedPerson.id} />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      <PeopleImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        clientId={clientId}
        onSuccess={() => {
          fetchPeople()
          setShowImportModal(false)
        }}
      />
      </>)}

      {activeSubTab === 'control-persons' && (
        <ControlPersonsSubTab clientId={clientId} />
      )}

      {activeSubTab === 'branches' && (
        <BranchesSubTab clientId={clientId} />
      )}

      {activeSubTab === 'contacts' && (
        <ContactsSubTab clientId={clientId} />
      )}
      </div>
    </div>
  )
}

// Loan Audit Statistics Component
function LoanAuditStatsSection({ clientId, personId }: { clientId: string; personId: string }) {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [audits, setAudits] = useState<any[]>([])

  useEffect(() => {
    loadLoanAudits()
  }, [clientId, personId])

  const loadLoanAudits = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${clientId}/people/${personId}/loan-audits`)
      if (response.ok) {
        const data = await response.json()
        setAudits(data.audits || [])
        setStats(data.statistics || {})
      }
    } catch (error) {
      console.error('Error loading loan audits:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Loan Audits</h4>
        <div className="animate-pulse space-y-2">
          <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    )
  }

  if (!stats || stats.total === 0) {
    return (
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Loan Audits</h4>
        <p className="text-sm text-gray-500 dark:text-gray-400">No loan audits found</p>
      </div>
    )
  }

  const statusColors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
    IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
    READY_FOR_REVIEW: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    UNDER_REVIEW: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    APPROVED: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    NEEDS_REVISION: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
    COMPLETE: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  }

  return (
    <div>
      <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Loan Audits</h4>
      
      {/* Statistics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total Audits</div>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
          <div className="text-2xl font-bold text-green-700 dark:text-green-400">{stats.completed}</div>
          <div className="text-xs text-green-600 dark:text-green-500 uppercase tracking-wide">Completed</div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">{stats.inProgress}</div>
          <div className="text-xs text-blue-600 dark:text-blue-500 uppercase tracking-wide">In Progress</div>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800">
          <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">{stats.needsReview}</div>
          <div className="text-xs text-yellow-600 dark:text-yellow-500 uppercase tracking-wide">Needs Review</div>
        </div>
      </div>

      {/* Recent Audits List */}
      <div className="space-y-2">
        <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Recent Audits</h5>
        {audits.slice(0, 10).map((audit) => (
          <div
            key={audit.id}
            className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  Loan #{audit.loan_number}
                </span>
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${statusColors[audit.status] || statusColors.DRAFT}`}>
                  {audit.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {audit.cycle?.cycle_label || `${audit.cycle?.year}-Q${audit.cycle?.quarter}`} • {new Date(audit.created_at).toLocaleDateString()}
              </div>
            </div>
            {audit.overall_result && (
              <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {audit.overall_result}
              </div>
            )}
          </div>
        ))}
        {audits.length > 10 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
            Showing 10 of {audits.length} audits
          </p>
        )}
      </div>
    </div>
  )
}

// Contract Management Component
function ContractManagementSection({ 
  clientId, 
  personId, 
  workerClassification 
}: { 
  clientId: string
  personId: string
  workerClassification: 'Employee' | 'Independent Contractor'
}) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  const [contractDocument, setContractDocument] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)

  const requiredContractType = workerClassification === 'Employee' 
    ? 'EMPLOYMENT_AGREEMENT' 
    : 'INDEPENDENT_CONTRACTOR_AGREEMENT'

  const contractTypeName = workerClassification === 'Employee'
    ? 'Employment Agreement'
    : 'Independent Contractor Agreement'

  const fetchContract = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/clients/${clientId}/people/${personId}/contract`)
      if (response.ok) {
        const data = await response.json()
        setContractDocument(data.contract || null)
      }
    } catch (error) {
      console.error('Error fetching contract:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContract()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personId, clientId])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadFile(file)
    }
  }

  const handleUpload = async () => {
    if (!uploadFile) {
      alert('Please select a file to upload')
      return
    }

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('documentType', requiredContractType)

      const response = await fetch(`/api/clients/${clientId}/people/${personId}/contract/upload`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setContractDocument(data.document)
        setUploadFile(null)
        const fileInput = document.getElementById(`contract-file-${personId}`) as HTMLInputElement
        if (fileInput) fileInput.value = ''
        alert('Contract uploaded successfully!')
        fetchContract() // Refresh contract data
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to upload contract: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error uploading contract:', error)
      alert('Failed to upload contract. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
          <h4 className="text-lg font-bold text-gray-900 dark:text-white">Contract Management</h4>
        </div>
        <div className="animate-pulse">
          <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    )
  }

  const hasContract = contractDocument !== null

  return (
    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
        <h4 className="text-lg font-bold text-gray-900 dark:text-white">Contract Management</h4>
      </div>

      <div className="space-y-4">
        {/* Contract Status */}
        <div className={`p-4 rounded-lg border-2 border-dashed ${hasContract ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-red-500 bg-red-50 dark:bg-red-900/20'}`}>
          <div className="flex items-start gap-3">
            {hasContract ? (
              <>
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h5 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                    {contractTypeName} on file
                  </h5>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                    Uploaded on {new Date(contractDocument.created_at).toLocaleDateString()}
                  </p>
                  {contractDocument.file_url && (
                    <a
                      href={contractDocument.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Download className="w-4 h-4" />
                      View/Download Contract
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h5 className="text-sm font-semibold text-red-900 dark:text-red-300 mb-1">
                    No {contractTypeName} on file
                  </h5>
                  <p className="text-xs text-red-700 dark:text-red-400">
                    A {contractTypeName} must be executed and uploaded for this {workerClassification.toLowerCase()}.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Upload Section */}
        {!isClientViewer && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {hasContract ? 'Update' : 'Upload'} {contractTypeName}
              </label>
              <input
                id={`contract-file-${personId}`}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              />
              {uploadFile && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                  Selected: {uploadFile.name}
                </p>
              )}
            </div>
            <button
              onClick={handleUpload}
              disabled={!uploadFile || uploading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-sm font-medium"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  {hasContract ? 'Update Contract' : 'Upload Contract'}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
