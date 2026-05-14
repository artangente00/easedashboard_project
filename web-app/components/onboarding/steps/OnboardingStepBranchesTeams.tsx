'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Trash2, Edit } from 'lucide-react'

interface OnboardingStepBranchesTeamsProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC', 'PR',
]

export default function OnboardingStepBranchesTeams({
  clientId,
  data,
  onChange,
}: OnboardingStepBranchesTeamsProps) {
  const [branches, setBranches] = useState<any[]>(data?.branches || [])
  const [dbaTeams, setDbaTeams] = useState<any[]>(data?.dbaTeams || data?.teams?.filter((t: any) => t.teamType === 'DBA Team' || t.team_type === 'DBA Team') || [])
  const [corporateTeams, setCorporateTeams] = useState<any[]>(data?.corporateTeams || data?.teams?.filter((t: any) => t.teamType === 'Corporate Team' || t.team_type === 'Corporate Team') || [])
  const [people, setPeople] = useState<any[]>([])
  const [dbas, setDbas] = useState<any[]>([])

  const [showBranchModal, setShowBranchModal] = useState(false)
  const [showDBATeamModal, setShowDBATeamModal] = useState(false)
  const [showCorporateTeamModal, setShowCorporateTeamModal] = useState(false)

  const [editingBranch, setEditingBranch] = useState<any>(null)
  const [editingDBATeam, setEditingDBATeam] = useState<any>(null)
  const [editingCorporateTeam, setEditingCorporateTeam] = useState<any>(null)

  const [branchAddressProvided, setBranchAddressProvided] = useState(false)
  const [dbaTeamAddressProvided, setDbaTeamAddressProvided] = useState(false)
  const [corporateTeamAddressProvided, setCorporateTeamAddressProvided] = useState(false)
  
  // Toggle states for skipping sections - initialize from data prop
  const [noBranch, setNoBranch] = useState<boolean>(data?.noBranch || false)
  const [noDBATeam, setNoDBATeam] = useState<boolean>(data?.noDBATeam || false)
  const [noCorporateTeam, setNoCorporateTeam] = useState<boolean>(data?.noCorporateTeam || false)

  // Track if we've loaded initial data to prevent overwriting user changes
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false)

  useEffect(() => {
    if (clientId) {
      // Load existing branches and teams
      Promise.all([
        fetch(`/api/clients/${clientId}/onboarding`).then((res) => res.json()),
        fetch(`/api/clients/${clientId}/people`).then((res) => res.json()).catch(() => ({ people: [] })),
        fetch(`/api/clients/${clientId}/dbas`).then((res) => res.json()).catch(() => ({ dbas: [] })),
      ])
        .then(([onboardingData, peopleData, dbasData]) => {
          if (onboardingData.client) {
            setBranches(onboardingData.client.branches || [])
            const allTeams = onboardingData.client.teams || []
            setDbaTeams(allTeams.filter((t: any) => t.team_type === 'DBA Team' || t.teamType === 'DBA Team'))
            setCorporateTeams(allTeams.filter((t: any) => t.team_type === 'Corporate Team' || t.teamType === 'Corporate Team'))
            setNoBranch(onboardingData.client.noBranch || false)
            setNoDBATeam(onboardingData.client.noDBATeam || false)
            setNoCorporateTeam(onboardingData.client.noCorporateTeam || false)
            onChange({
              branches: onboardingData.client.branches || [],
              teams: allTeams,
              noBranch: onboardingData.client.noBranch || false,
              noDBATeam: onboardingData.client.noDBATeam || false,
              noCorporateTeam: onboardingData.client.noCorporateTeam || false,
            })
          }
          if (peopleData.people) {
            setPeople(peopleData.people)
          }
          if (dbasData.dbas) {
            setDbas(dbasData.dbas)
          }
          setHasLoadedInitialData(true)
        })
        .catch(console.error)
    } else if (data && !hasLoadedInitialData) {
      setBranches(data.branches || [])
      const allTeams = data.teams || []
      setDbaTeams(allTeams.filter((t: any) => t.teamType === 'DBA Team' || t.team_type === 'DBA Team'))
      setCorporateTeams(allTeams.filter((t: any) => t.teamType === 'Corporate Team' || t.team_type === 'Corporate Team'))
      setNoBranch(data.noBranch || false)
      setNoDBATeam(data.noDBATeam || false)
      setNoCorporateTeam(data.noCorporateTeam || false)
      setHasLoadedInitialData(true)
    }
  }, [clientId])

  useEffect(() => {
    const allTeams = [...dbaTeams.map(t => ({ ...t, teamType: 'DBA Team' })), ...corporateTeams.map(t => ({ ...t, teamType: 'Corporate Team' }))]
    onChange({ branches, teams: allTeams, noBranch, noDBATeam, noCorporateTeam })
  }, [branches, dbaTeams, corporateTeams, noBranch, noDBATeam, noCorporateTeam, onChange])

  const handleAddBranch = (branch: any) => {
    if (editingBranch) {
      setBranches(branches.map(b => b.id === editingBranch.id ? { ...branch, id: editingBranch.id } : b))
    } else {
      setBranches([...branches, { ...branch, id: Date.now().toString() }])
    }
    setShowBranchModal(false)
    setEditingBranch(null)
    setBranchAddressProvided(false)
  }

  const handleRemoveBranch = (id: string) => {
    setBranches(branches.filter(b => b.id !== id))
  }

  const handleAddDBATeam = (team: any) => {
    if (editingDBATeam) {
      setDbaTeams(dbaTeams.map(t => t.id === editingDBATeam.id ? { ...team, id: editingDBATeam.id } : t))
    } else {
      setDbaTeams([...dbaTeams, { ...team, id: Date.now().toString() }])
    }
    setShowDBATeamModal(false)
    setEditingDBATeam(null)
    setDbaTeamAddressProvided(false)
  }

  const handleRemoveDBATeam = (id: string) => {
    setDbaTeams(dbaTeams.filter(t => t.id !== id))
  }

  const handleAddCorporateTeam = (team: any) => {
    if (editingCorporateTeam) {
      setCorporateTeams(corporateTeams.map(t => t.id === editingCorporateTeam.id ? { ...team, id: editingCorporateTeam.id } : t))
    } else {
      setCorporateTeams([...corporateTeams, { ...team, id: Date.now().toString() }])
    }
    setShowCorporateTeamModal(false)
    setEditingCorporateTeam(null)
    setCorporateTeamAddressProvided(false)
  }

  const handleRemoveCorporateTeam = (id: string) => {
    setCorporateTeams(corporateTeams.filter(t => t.id !== id))
  }

  return (
    <div className="space-y-8">
      {/* Headquarters has its own step (OnboardingStepHeadquarters). */}

      {/* Branches Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Branches
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Add branch locations. At least one branch is required, or toggle "No Branch" if not applicable.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {!noBranch && (
              <button
                onClick={() => {
                  setEditingBranch(null)
                  setBranchAddressProvided(false)
                  setShowBranchModal(true)
                }}
                className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Branch
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNoBranch(!noBranch)
                if (!noBranch) {
                  setBranches([])
                }
              }}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#035F9E] focus:ring-offset-2 ${
                noBranch ? 'bg-[#035F9E]' : 'bg-gray-300 dark:bg-gray-600'
              }`}
              aria-label="Toggle no branch"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  noBranch ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-xs text-gray-600 dark:text-gray-400">No Branch</span>
          </div>
        </div>

        {noBranch ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No branches for this client.
          </div>
        ) : branches.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No branches added yet.
          </div>
        ) : (
          <div className="space-y-3">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {branch.name}
                      </span>
                      {branch.isPrimary && (
                        <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded">
                          Primary
                        </span>
                      )}
                      {branch.isActive !== false && (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs rounded">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {branch.branchCode && `Code: ${branch.branchCode} • `}
                      {branch.nmlsId && `NMLS: ${branch.nmlsId} • `}
                      {branch.city && branch.state ? `${branch.city}, ${branch.state}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingBranch(branch)
                        setBranchAddressProvided(branch.addressProvided || false)
                        setShowBranchModal(true)
                      }}
                      className="text-[#035F9E] hover:underline text-sm"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRemoveBranch(branch.id)}
                      className="text-red-500 hover:underline text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DBA Teams Section */}
      <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              DBA Teams
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Add DBA teams for this client.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {!noDBATeam && (
              <button
                onClick={() => {
                  setEditingDBATeam(null)
                  setDbaTeamAddressProvided(false)
                  setShowDBATeamModal(true)
                }}
                className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add DBA Team
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNoDBATeam(!noDBATeam)
                if (!noDBATeam) {
                  setDbaTeams([])
                }
              }}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#035F9E] focus:ring-offset-2 ${
                noDBATeam ? 'bg-[#035F9E]' : 'bg-gray-300 dark:bg-gray-600'
              }`}
              aria-label="Toggle no DBA team"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  noDBATeam ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-xs text-gray-600 dark:text-gray-400">No DBA Team</span>
          </div>
        </div>

        {noDBATeam ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No DBA teams for this client.
          </div>
        ) : dbaTeams.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No DBA teams added yet.
          </div>
        ) : (
          <div className="space-y-3">
            {dbaTeams.map((team) => (
              <div
                key={team.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {team.name}
                      </span>
                      {team.isActive !== false && (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs rounded">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {team.dba && `DBA: ${team.dba} • `}
                      {team.primaryBranch && `Branch: ${team.primaryBranch}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingDBATeam(team)
                        setDbaTeamAddressProvided(team.addressProvided || false)
                        setShowDBATeamModal(true)
                      }}
                      className="text-[#035F9E] hover:underline text-sm"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRemoveDBATeam(team.id)}
                      className="text-red-500 hover:underline text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Corporate Teams Section */}
      <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Corporate Teams
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Add corporate teams and departments for this client.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {!noCorporateTeam && (
              <button
                onClick={() => {
                  setEditingCorporateTeam(null)
                  setCorporateTeamAddressProvided(false)
                  setShowCorporateTeamModal(true)
                }}
                className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Corporate Team
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNoCorporateTeam(!noCorporateTeam)
                if (!noCorporateTeam) {
                  setCorporateTeams([])
                }
              }}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#035F9E] focus:ring-offset-2 ${
                noCorporateTeam ? 'bg-[#035F9E]' : 'bg-gray-300 dark:bg-gray-600'
              }`}
              aria-label="Toggle no corporate team"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  noCorporateTeam ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-xs text-gray-600 dark:text-gray-400">No Corporate Team</span>
          </div>
        </div>

        {noCorporateTeam ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No corporate teams for this client.
          </div>
        ) : corporateTeams.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No corporate teams added yet.
          </div>
        ) : (
          <div className="space-y-3">
            {corporateTeams.map((team) => (
              <div
                key={team.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {team.name}
                      </span>
                      {team.isActive !== false && (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs rounded">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {team.department && `Department: ${team.department}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingCorporateTeam(team)
                        setCorporateTeamAddressProvided(team.addressProvided || false)
                        setShowCorporateTeamModal(true)
                      }}
                      className="text-[#035F9E] hover:underline text-sm"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRemoveCorporateTeam(team.id)}
                      className="text-red-500 hover:underline text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Branch Modal */}
      {showBranchModal && (
        <BranchModal
          branch={editingBranch}
          branches={branches}
          people={people}
          addressProvided={branchAddressProvided}
          onAddressProvidedChange={setBranchAddressProvided}
          onSave={handleAddBranch}
          onClose={() => {
            setShowBranchModal(false)
            setEditingBranch(null)
            setBranchAddressProvided(false)
          }}
        />
      )}

      {/* DBA Team Modal */}
      {showDBATeamModal && (
        <DBATeamModal
          team={editingDBATeam}
          branches={branches}
          dbas={dbas}
          people={people}
          addressProvided={dbaTeamAddressProvided}
          onAddressProvidedChange={setDbaTeamAddressProvided}
          onSave={handleAddDBATeam}
          onClose={() => {
            setShowDBATeamModal(false)
            setEditingDBATeam(null)
            setDbaTeamAddressProvided(false)
          }}
        />
      )}

      {/* Corporate Team Modal */}
      {showCorporateTeamModal && (
        <CorporateTeamModal
          team={editingCorporateTeam}
          people={people}
          addressProvided={corporateTeamAddressProvided}
          onAddressProvidedChange={setCorporateTeamAddressProvided}
          onSave={handleAddCorporateTeam}
          onClose={() => {
            setShowCorporateTeamModal(false)
            setEditingCorporateTeam(null)
            setCorporateTeamAddressProvided(false)
          }}
        />
      )}
    </div>
  )
}

// Branch Modal Component
function BranchModal({
  branch,
  branches,
  people,
  addressProvided,
  onAddressProvidedChange,
  onSave,
  onClose,
}: {
  branch: any
  branches: any[]
  people: any[]
  addressProvided: boolean
  onAddressProvidedChange: (value: boolean) => void
  onSave: (branch: any) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState({
    name: branch?.name || '',
    branchCode: branch?.branchCode || branch?.branch_code || '',
    nmlsId: branch?.nmlsId || branch?.nmls_id || branch?.nmlsBranchId || branch?.nmls_branch_id || '',
    city: branch?.city || '',
    state: branch?.state || '',
    website: branch?.website || '',
    managerId: branch?.managerId || branch?.manager_id || '',
    address: branch?.address || '',
    isPrimary: branch?.isPrimary || branch?.is_primary || false,
    isActive: branch?.isActive !== undefined ? branch.isActive : (branch?.is_active !== undefined ? branch.is_active : true),
  })

  useEffect(() => {
    if (branch) {
      onAddressProvidedChange(branch.addressProvided || false)
    }
  }, [branch])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // If setting as primary, unset others
    if (formData.isPrimary) {
      branches.forEach((b) => {
        if (b.isPrimary) {
          b.isPrimary = false
        }
      })
    }
    onSave({
      ...formData,
      addressProvided,
      nmlsBranchId: formData.nmlsId,
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {branch ? 'Edit Branch' : 'Add Branch'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Branch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Branch Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.branchCode}
                onChange={(e) => setFormData({ ...formData, branchCode: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                NMLS ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nmlsId}
                onChange={(e) => setFormData({ ...formData, nmlsId: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Website
              </label>
              <input
                type="url"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                State <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Branch Manager
            </label>
            <select
              value={formData.managerId}
              onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select a manager</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name || person.fullName} {person.role ? `(${person.role})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 mb-2">
              <input
                type="checkbox"
                checked={addressProvided}
                onChange={(e) => onAddressProvidedChange(e.target.checked)}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Do you have a branch address?
              </span>
            </label>
            {addressProvided && (
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Enter branch address..."
                rows={3}
                className="w-full mt-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Lease Document
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isPrimary}
                onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Primary Branch</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
            >
              {branch ? 'Update Branch' : 'Add Branch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// DBA Team Modal Component
function DBATeamModal({
  team,
  branches,
  dbas,
  people,
  addressProvided,
  onAddressProvidedChange,
  onSave,
  onClose,
}: {
  team: any
  branches: any[]
  dbas: any[]
  people: any[]
  addressProvided: boolean
  onAddressProvidedChange: (value: boolean) => void
  onSave: (team: any) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState({
    name: team?.name || '',
    dba: team?.dba || team?.dbaName || '',
    primaryBranch: team?.primaryBranch || team?.primary_branch || '',
    website: team?.website || '',
    managerId: team?.managerId || team?.manager_id || '',
    address: team?.address || '',
    notes: team?.notes || '',
    isActive: team?.isActive !== undefined ? team.isActive : (team?.is_active !== undefined ? team.is_active : true),
  })

  useEffect(() => {
    if (team) {
      onAddressProvidedChange(team.addressProvided || false)
    }
  }, [team])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...formData,
      teamType: 'DBA Team',
      addressProvided,
      dbaId: dbas.find(d => d.dba_name === formData.dba || d.dbaName === formData.dba)?.id || null,
      branchId: branches.find(b => b.name === formData.primaryBranch)?.id || null,
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {team ? 'Edit DBA Team' : 'Add DBA Team'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                DBA Team Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                DBA Name
              </label>
              <select
                value={formData.dba}
                onChange={(e) => setFormData({ ...formData, dba: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="">Select a DBA</option>
                {dbas.map((dba) => (
                  <option key={dba.id} value={dba.dba_name || dba.dbaName}>
                    {dba.dba_name || dba.dbaName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Primary Branch
              </label>
              <select
                value={formData.primaryBranch}
                onChange={(e) => setFormData({ ...formData, primaryBranch: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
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
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              DBA Team Manager
            </label>
            <select
              value={formData.managerId}
              onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select a manager</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name || person.fullName} {person.role ? `(${person.role})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 mb-2">
              <input
                type="checkbox"
                checked={addressProvided}
                onChange={(e) => onAddressProvidedChange(e.target.checked)}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Do you have a DBA team address?
              </span>
            </label>
            {addressProvided && (
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Enter DBA team address..."
                rows={3}
                className="w-full mt-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Lease Document
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
            >
              {team ? 'Update DBA Team' : 'Add DBA Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Corporate Team Modal Component
function CorporateTeamModal({
  team,
  people,
  addressProvided,
  onAddressProvidedChange,
  onSave,
  onClose,
}: {
  team: any
  people: any[]
  addressProvided: boolean
  onAddressProvidedChange: (value: boolean) => void
  onSave: (team: any) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState({
    name: team?.name || '',
    department: team?.department || '',
    website: team?.website || '',
    managerId: team?.managerId || team?.manager_id || '',
    address: team?.address || '',
    notes: team?.notes || '',
    isActive: team?.isActive !== undefined ? team.isActive : (team?.is_active !== undefined ? team.is_active : true),
  })

  useEffect(() => {
    if (team) {
      onAddressProvidedChange(team.addressProvided || false)
    }
  }, [team])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...formData,
      teamType: 'Corporate Team',
      addressProvided,
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {team ? 'Edit Corporate Team' : 'Add Corporate Team'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Corporate Team Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Department / Role <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Website
            </label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Corporate Team Manager
            </label>
            <select
              value={formData.managerId}
              onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select a manager</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name || person.fullName} {person.role ? `(${person.role})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 mb-2">
              <input
                type="checkbox"
                checked={addressProvided}
                onChange={(e) => onAddressProvidedChange(e.target.checked)}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Corporate Team Address?
              </span>
            </label>
            {addressProvided && (
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Enter corporate team address..."
                rows={3}
                className="w-full mt-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Lease Document
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
            >
              {team ? 'Update Corporate Team' : 'Add Corporate Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

