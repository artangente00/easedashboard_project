'use client'

import { useState, useEffect } from 'react'
import { Plus, X, AlertTriangle } from 'lucide-react'

// US States for license selection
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

type PersonRole = 'Loan Officer' | 'LO Assistant' | 'Owner/CEO' | 'Executive' | 'Compliance Officer' | 'Staff'

const PRESET_ROLES: PersonRole[] = ['Loan Officer', 'LO Assistant', 'Owner/CEO', 'Executive', 'Compliance Officer', 'Staff']

interface OnboardingStepPeopleProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

export default function OnboardingStepPeople({
  clientId,
  data,
  onChange,
}: OnboardingStepPeopleProps) {
  const [people, setPeople] = useState<any[]>(data?.people || [])
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingPerson, setEditingPerson] = useState<any>(null)
  
  // Track if we've loaded initial data to prevent overwriting user changes
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false)
  // F-009: emails belonging to Step 4 Contacts. Used to show a "From Contacts"
  // badge on people who were auto-mirrored from a Contact entry, so the user
  // recognizes which rows still need licensing/role detail filled in.
  const [contactEmails, setContactEmails] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (clientId && !hasLoadedInitialData) {
      // Load existing people
      fetch(`/api/clients/${clientId}/people`)
        .then((res) => res.json())
        .then((json) => {
          // API returns array directly, not wrapped in { people: [...] }
          const peopleArray = Array.isArray(json) ? json : (json.people || [])
          const activePeople = peopleArray.filter((p: any) =>
            p.employmentStatus === 'Active' || !p.employmentStatus
          )
          setPeople(activePeople)
          onChange({ people: activePeople })
          setHasLoadedInitialData(true)
        })
        .catch((error) => {
          console.error('Error loading people:', error)
        })
    } else if (data && !hasLoadedInitialData) {
      // Only use provided data for initial state if we haven't loaded yet
      setPeople(data.people || [])
      setHasLoadedInitialData(true)
    }
  }, [clientId]) // Removed 'data' from dependencies to prevent overwriting user changes

  useEffect(() => {
    if (!clientId) return
    fetch(`/api/clients/${clientId}/contacts`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const arr = Array.isArray(json?.contacts) ? json.contacts : (Array.isArray(json) ? json : [])
        const emails = new Set<string>()
        for (const c of arr) {
          if (c?.email) emails.add(String(c.email).toLowerCase())
        }
        setContactEmails(emails)
      })
      .catch(() => {})
  }, [clientId])

  const handleAddPerson = async (personData: any) => {
    if (!clientId) {
      alert('Please complete the Overview step first to create the client.')
      return
    }

    // Extract contractFile from personData
    const { contractFile, ...person } = personData

    try {
      let savedPersonId: string | null = null

      if (editingPerson !== null && typeof editingPerson === 'number') {
        // Editing existing person - update in database
        const existingPerson = people[editingPerson]
        if (existingPerson?.id) {
          const response = await fetch(`/api/clients/${clientId}/people/${existingPerson.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(person),
          })
          if (response.ok) {
            const updatedPerson = await response.json()
            const updatedPeople = people.map((p, i) => (i === editingPerson ? updatedPerson : p))
            setPeople(updatedPeople)
            onChange({ people: updatedPeople })
            savedPersonId = updatedPerson.id
            setEditingPerson(null)
            setShowAddModal(false)
          } else {
            const error = await response.json().catch(() => ({}))
            alert(`Failed to update person: ${error.error || 'Unknown error'}`)
            return
          }
        } else {
          // Person doesn't have an ID yet, treat as new
          const response = await fetch(`/api/clients/${clientId}/people`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(person),
          })
          if (response.ok) {
            const newPerson = await response.json()
            const updatedPeople = people.map((p, i) => (i === editingPerson ? newPerson : p))
            setPeople(updatedPeople)
            onChange({ people: updatedPeople })
            savedPersonId = newPerson.id
            setEditingPerson(null)
            setShowAddModal(false)
          } else {
            const error = await response.json().catch(() => ({}))
            alert(`Failed to create person: ${error.error || 'Unknown error'}`)
            return
          }
        }
      } else {
        // Adding new person - save to database
        const response = await fetch(`/api/clients/${clientId}/people`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(person),
        })
        if (response.ok) {
          const newPerson = await response.json()
          const updatedPeople = [...people, newPerson]
          setPeople(updatedPeople)
          onChange({ people: updatedPeople })
          savedPersonId = newPerson.id
          setShowAddModal(false)
        } else {
          const error = await response.json().catch(() => ({}))
          alert(`Failed to create person: ${error.error || 'Unknown error'}`)
          return
        }
      }

      // Upload contract if file is provided and worker classification is set
      if (contractFile && savedPersonId && person.workerClassification) {
        try {
          const contractFormData = new FormData()
          contractFormData.append('file', contractFile)
          contractFormData.append('documentType', person.workerClassification === 'Employee' 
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
            alert(`Person saved successfully, but contract upload failed: ${errorData.error || 'Unknown error'}. You can upload it later.`)
          }
        } catch (error) {
          console.error('Error uploading contract:', error)
          // Don't fail the whole save, just warn
          alert('Person saved successfully, but contract upload failed. You can upload it later.')
        }
      } else if (person.workerClassification && !contractFile) {
        // Warn if worker classification is set but no contract uploaded
        const contractType = person.workerClassification === 'Employee'
          ? 'Employment Agreement'
          : 'Independent Contractor Agreement'
        alert(
          `Person saved successfully. Note: No ${contractType} was uploaded. ` +
          `A ${contractType} must be executed and uploaded for this ${person.workerClassification.toLowerCase()}. ` +
          `You can upload it later from the People section.`
        )
      }
    } catch (error) {
      console.error('Error saving person:', error)
      alert('Failed to save person. Please try again.')
    }
  }

  const handleRemovePerson = async (index: number) => {
    const personToRemove = people[index]
    if (!personToRemove) return

    // If person has an ID, delete from database
    if (personToRemove.id && clientId) {
      try {
        const response = await fetch(`/api/clients/${clientId}/people/${personToRemove.id}`, {
          method: 'DELETE',
        })
        if (!response.ok) {
          const error = await response.json().catch(() => ({}))
          alert(`Failed to delete person: ${error.error || 'Unknown error'}`)
          return
        }
      } catch (error) {
        console.error('Error deleting person:', error)
        alert('Failed to delete person. Please try again.')
        return
      }
    }

    // Update local state
    const newPeople = people.filter((_, i) => i !== index)
    setPeople(newPeople)
    onChange({ people: newPeople })
  }

  const handleEditPerson = (index: number) => {
    setEditingPerson(index)
    setShowAddModal(true)
  }

  useEffect(() => {
    onChange({ people })
  }, [people])

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Team Members
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Everyone on the client&apos;s team — including the contacts you added in Step 4. Used for the org chart, role assignments, and licensing/training tracking.
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          All Contacts are Team Members, but not all Team Members are Contacts. Add the wider team here.
        </p>
        {people.length === 0 && (
          <p className="mt-2 text-sm text-blue-700 dark:text-blue-400">
            💡 Add team members now to populate the org chart and enable role/license assignments. You can also add them later from the People tab.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium text-gray-900 dark:text-white">
          People ({people.length})
        </h4>
        <button
          onClick={() => {
            setEditingPerson(null)
            setShowAddModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Person
        </button>
      </div>

      {people.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No team members added yet. Click "Add Person" to get started.
        </div>
      ) : (
        <div className="space-y-3">
          {people.map((person, index) => {
            const isFromContacts = !!person.email && contactEmails.has(String(person.email).toLowerCase())
            return (
            <div
              key={index}
              className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-medium text-gray-900 dark:text-white flex items-center gap-2 flex-wrap">
                    <span>{person.fullName || person.full_name}</span>
                    {isFromContacts && (
                      <span
                        title="Mirrored from Step 4 Contacts. Fill in role / NMLS / state licenses below."
                        className="text-[10px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                      >
                        From Contacts
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {person.email} {person.phoneNumber || person.phone ? `• ${person.phoneNumber || person.phone}` : ''}
                  </div>
                  {person.role && (
                    <div className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                      {person.role}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEditPerson(index)}
                    className="text-[#035F9E] hover:underline text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleRemovePerson(index)}
                    className="text-red-500 hover:underline text-sm"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
            )
          })}
        </div>
      )}

      {showAddModal && (
        <PersonModal
          person={editingPerson !== null ? people[editingPerson] : null}
          onSave={handleAddPerson}
          onClose={() => {
            setShowAddModal(false)
            setEditingPerson(null)
          }}
        />
      )}
    </div>
  )
}

function PersonModal({
  person,
  onSave,
  onClose,
}: {
  person: any
  onSave: (person: any) => Promise<void>
  onClose: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [contractFile, setContractFile] = useState<File | null>(null)
  // F-009: when the existing person has a role that isn't in the preset list,
  // start in "Other" mode so the user sees the freeform value rather than a
  // mismatched dropdown selection.
  const [isOtherRole, setIsOtherRole] = useState<boolean>(
    !!person?.role && !(PRESET_ROLES as string[]).includes(person.role)
  )
  // Initialize form data with all fields matching Client Profile
  const [formData, setFormData] = useState({
    fullName: person?.fullName || person?.full_name || '',
    nmlsId: person?.nmlsId || person?.nmls_id || '',
    acceptableVariations: person?.acceptableVariations || person?.acceptable_variations || '',
    role: person?.role || 'Loan Officer',
    companyName: person?.companyName || person?.company_name || '',
    dba: person?.dba || '',
    branchTeam: person?.branchTeam || person?.branch_team || '',
    workerClassification: person?.workerClassification || person?.worker_classification || '',
    isRemoteWorker: person?.isRemoteWorker !== undefined ? person.isRemoteWorker : (person?.is_remote_worker !== undefined ? person.is_remote_worker : undefined),
    employmentStatus: person?.employmentStatus || person?.employment_status || 'Active',
    terminationDate: person?.terminationDate || person?.termination_date || '',
    employmentNotes: person?.employmentNotes || person?.employment_notes || '',
    isOwnerOrExec: person?.isOwnerOrExec || person?.is_owner_or_exec || false,
    isRegisteredBranchOrTeam: person?.isRegisteredBranchOrTeam || person?.is_registered_branch_or_team || false,
    email: person?.email || '',
    phoneNumber: person?.phoneNumber || person?.phone_number || person?.phone || '',
    address: person?.address || '',
    websiteUrl: person?.websiteUrl || person?.website_url || '',
    linkedinUrl: person?.linkedinUrl || person?.linkedin_url || '',
    facebookUrl: person?.facebookUrl || person?.facebook_url || '',
    twitterUrl: person?.twitterUrl || person?.twitter_url || '',
    instagramUrl: person?.instagramUrl || person?.instagram_url || '',
    redditUrl: person?.redditUrl || person?.reddit_url || '',
    tiktokUrl: person?.tiktokUrl || person?.tiktok_url || '',
    youtubeUrl: person?.youtubeUrl || person?.youtube_url || '',
    googleBusinessUrl: person?.googleBusinessUrl || person?.google_business_url || '',
    zillowUrl: person?.zillowUrl || person?.zillow_url || '',
    linktreeUrl: person?.linktreeUrl || person?.linktree_url || '',
    vimeoUrl: person?.vimeoUrl || person?.vimeo_url || '',
    yelpUrl: person?.yelpUrl || person?.yelp_url || '',
    alignableUrl: person?.alignableUrl || person?.alignable_url || '',
    mortgageMatchupUrl: person?.mortgageMatchupUrl || person?.mortgage_matchup_url || '',
    experienceUrl: person?.experienceUrl || person?.experience_url || '',
    // State licenses - initialize all to false
    ...US_STATES.reduce((acc, state) => {
      acc[state.value] = person?.[state.value] || false
      return acc
    }, {} as Record<string, boolean>),
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.fullName.trim()) {
      alert('Full Name is required')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...formData, contractFile })
    } catch (error) {
      console.error('Error saving person:', error)
      // Error is already handled in handleAddPerson
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between z-10">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {person ? 'Edit Person' : 'Add Person'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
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
              required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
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
                    value={isOtherRole ? '__other__' : (formData.role || '')}
                    onChange={(e) => {
                      const v = e.target.value
                      if (v === '__other__') {
                        setIsOtherRole(true)
                        setFormData({ ...formData, role: '' })
                      } else {
                        setIsOtherRole(false)
                        setFormData({ ...formData, role: v as PersonRole })
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    {PRESET_ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                    <option value="__other__">Other&hellip;</option>
                  </select>
                  {isOtherRole && (
                    <input
                      type="text"
                      value={formData.role || ''}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      placeholder="Custom role title"
                      className="mt-2 w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  )}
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
                      value={formData[key as keyof typeof formData] as string || ''}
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
                      checked={formData[state.value as keyof typeof formData] as boolean || false}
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
                        : 'Upload Independent Contractor Agreement'} <span className="text-red-500">*</span>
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
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : (person ? 'Update' : 'Add') + ' Person'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

