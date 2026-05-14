'use client'

import React, { useState, useEffect, useRef } from 'react'
import { 
  X, Download, Plus, Calendar, FileText, AlertCircle, CheckCircle2, TrendingUp, Edit,
  ChevronDown, ChevronUp, Link as LinkIcon, Mail, Phone, MapPin, Globe, 
  Linkedin, Facebook, Twitter, Instagram, Youtube, ExternalLink, Upload, Eye
} from 'lucide-react'
import NewRunModal from './NewRunModal'
import UpdateRunStatusModal from './UpdateRunStatusModal'
import FindingDetailDrawer from './FindingDetailDrawer'
import RemediationKanban from './RemediationKanban'
import RunDetailView from './RunDetailView'

interface EntityCompliancePassportV2Props {
  clientId: string
  entityId: string
  onClose: () => void
  isInternalUser?: boolean
}

export default function EntityCompliancePassportV2({ clientId, entityId, onClose, isInternalUser = false }: EntityCompliancePassportV2Props) {
  const [passportData, setPassportData] = useState<any>(null)
  const [profileData, setProfileData] = useState<any>(null)
  const [notes, setNotes] = useState<any[]>([])
  const [attachments, setAttachments] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showProfileDetails, setShowProfileDetails] = useState(false)
  const [showNewRunModal, setShowNewRunModal] = useState(false)
  const [selectedRunForUpdate, setSelectedRunForUpdate] = useState<any>(null)
  const [selectedRunForView, setSelectedRunForView] = useState<string | null>(null)
  const [selectedFinding, setSelectedFinding] = useState<any>(null)
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table')
  const [newNote, setNewNote] = useState('')
  const runsSectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadAllData()
  }, [clientId, entityId])

  const loadAllData = async () => {
    try {
      setIsLoading(true)
      const [passportRes, profileRes, notesRes, attachmentsRes] = await Promise.all([
        fetch(`/api/clients/${clientId}/audit-hound/entities/${entityId}/passport`),
        fetch(`/api/clients/${clientId}/audit-hound/entities/${entityId}/profile`),
        fetch(`/api/clients/${clientId}/audit-hound/entities/${entityId}/notes`),
        fetch(`/api/clients/${clientId}/audit-hound/entities/${entityId}/attachments`),
      ])
      
      if (passportRes.ok) {
        const data = await passportRes.json()
        setPassportData(data)
      }
      
      if (profileRes.ok) {
        const data = await profileRes.json()
        setProfileData(data.profileData)
      }
      
      if (notesRes.ok) {
        const data = await notesRes.json()
        setNotes(data.notes || [])
      }
      
      if (attachmentsRes.ok) {
        const data = await attachmentsRes.json()
        setAttachments(data.attachments || [])
      }
    } catch (err: any) {
      console.error('Error loading passport data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddNote = async () => {
    if (!newNote.trim()) return
    
    try {
      const userId = 'current-user-id' // TODO: Get from auth context
      const response = await fetch(`/api/clients/${clientId}/audit-hound/entities/${entityId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: newNote,
          authorId: userId,
        }),
      })
      
      if (response.ok) {
        setNewNote('')
        loadAllData()
      }
    } catch (err) {
      console.error('Error adding note:', err)
    }
  }

  const getSocialIcon = (platform: string) => {
    const icons: Record<string, any> = {
      linkedin: Linkedin,
      facebook: Facebook,
      twitter: Twitter,
      instagram: Instagram,
      youtube: Youtube,
    }
    return icons[platform.toLowerCase()] || LinkIcon
  }

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500 dark:text-gray-400">Loading entity passport...</div>
  }

  if (!passportData) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-400">Failed to load entity passport</p>
      </div>
    )
  }

  const { entity, summary, runs, reports, findings, riskScores } = passportData
  const profile = profileData

  return (
    <div className="space-y-6">
      {/* Enhanced Header with Profile Info */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {profile?.fullName || entity.name}
              </h2>
              <span className="px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 capitalize">
                {entity.entity_type === 'person' ? 'Person' : 
                 entity.entity_type === 'branch' ? 'Branch' :
                 entity.entity_type === 'dba' ? 'DBA Team' :
                 entity.entity_type === 'team' ? 'Corporate Team' : entity.entity_type}
              </span>
              {profile?.role && (
                <span className="px-2 py-1 text-sm text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded">
                  {profile.role}
                </span>
              )}
            </div>

            {/* Key Identifiers Row */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
              {profile?.nmlsId && (
                <span className="flex items-center gap-1">
                  <span className="font-medium">NMLS:</span> {profile.nmlsId}
                </span>
              )}
              {profile?.branchCode && (
                <span className="flex items-center gap-1">
                  <span className="font-medium">Branch Code:</span> {profile.branchCode}
                </span>
              )}
              {profile?.dbaName && (
                <span className="flex items-center gap-1">
                  <span className="font-medium">DBA:</span> {profile.dbaName}
                </span>
              )}
              {profile?.companyName && (
                <span className="flex items-center gap-1">
                  <span className="font-medium">Company:</span> {profile.companyName}
                </span>
              )}
            </div>

            {/* Acceptable Variations (for People) */}
            {profile?.acceptableVariations && profile.acceptableVariations.length > 0 && (
              <div className="mb-3">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Acceptable Name Variations: </span>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {profile.acceptableVariations.join(', ')}
                </span>
              </div>
            )}

            {/* State Licenses (for People) */}
            {profile?.stateLicenses && profile.stateLicenses.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {profile.stateLicenses.map((state: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                  >
                    {state}
                  </span>
                ))}
              </div>
            )}

            {/* Social Media URLs */}
            {profile?.socialUrls && (
              <div className="flex flex-wrap gap-2 mb-3">
                {Object.entries(profile.socialUrls).map(([platform, url]: [string, any]) => {
                  if (!url) return null
                  const Icon = getSocialIcon(platform)
                  return (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                      title={platform}
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  )
                })}
              </div>
            )}

            {/* Website URL */}
            {profile?.websiteUrl && (
              <div className="mb-3">
                <a
                  href={profile.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <Globe className="w-4 h-4" />
                  {profile.websiteUrl}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
            {!profile?.websiteUrl && (
              <div className="mb-3">
                <span className="px-2 py-1 text-xs font-medium rounded bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                  No official website on file
                </span>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Risk Score</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.latestRiskScore?.score ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Runs</p>
            <button
              onClick={() => runsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="text-2xl font-bold text-gray-900 dark:text-white mt-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              {summary.totalRuns}
            </button>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Open Findings</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.openFindings}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Remediated</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.remediatedPercentage}%
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Runs / Review History - MOVED TO TOP */}
      <div ref={runsSectionRef} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Runs / Review History</h3>
          {isInternalUser && (
            <button
              onClick={() => setShowNewRunModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              New Run
            </button>
          )}
        </div>
        {runs.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            {isInternalUser 
              ? "No runs yet for this entity. Click 'New Run' to track your first AuditHound scan."
              : "No runs yet for this entity."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Run Label</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Cycle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Run Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Findings</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reports</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Open Findings</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Last Updated</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {runs.map((run: any) => {
                  const openFindingsCount = findings.filter((f: any) => f.run_id === run.id && f.status !== 'remediated' && f.status !== 'waived').length
                  return (
                    <tr 
                      key={run.id} 
                      className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {run.run_label}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {run.cycle?.label || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">
                        {run.run_type.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          run.status === 'validated' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                          run.status === 'completed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                          run.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                          run.status === 'queued' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                        }`}>
                          {run.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {run.run_date ? new Date(run.run_date).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {run._count.findings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {run._count.reports}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {openFindingsCount}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {new Date(run.updated_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <button
                          onClick={() => setSelectedRunForView(run.id)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium inline-flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          View Details
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 2: Profile Details */}
      {profile && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setShowProfileDetails(!showProfileDetails)}
            className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Profile Details</h3>
            {showProfileDetails ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </button>
          
          {showProfileDetails && (
            <div className="px-6 pb-6 border-t border-gray-200 dark:border-gray-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
                {/* Person-specific fields */}
                {profile.type === 'person' && (
                  <>
                    {profile.workerClassification && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Worker Classification</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.workerClassification}</p>
                      </div>
                    )}
                    {profile.employmentStatus && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Employment Status</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.employmentStatus}</p>
                      </div>
                    )}
                    {profile.isRemoteWorker !== undefined && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Remote Worker</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">
                          {profile.isRemoteWorker ? 'Yes' : 'No'}
                        </p>
                      </div>
                    )}
                    {profile.isOwnerExecutive !== undefined && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Owner/Executive</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">
                          {profile.isOwnerExecutive ? 'Yes' : 'No'}
                        </p>
                      </div>
                    )}
                    {profile.isRegisteredBranchTeam !== undefined && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Registered Branch/Team</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">
                          {profile.isRegisteredBranchTeam ? 'Yes' : 'No'}
                        </p>
                      </div>
                    )}
                    {profile.email && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</p>
                        <a href={`mailto:${profile.email}`} className="text-sm text-blue-600 dark:text-blue-400 hover:underline mt-1 inline-flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          {profile.email}
                        </a>
                      </div>
                    )}
                    {profile.phone && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</p>
                        <a href={`tel:${profile.phone}`} className="text-sm text-blue-600 dark:text-blue-400 hover:underline mt-1 inline-flex items-center gap-1">
                          <Phone className="w-4 h-4" />
                          {profile.phone}
                        </a>
                      </div>
                    )}
                    {profile.address && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Address</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1 inline-flex items-start gap-1">
                          <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          {profile.address}
                        </p>
                      </div>
                    )}
                    {profile.experience && profile.experience.length > 0 && (
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Experience</p>
                        <div className="space-y-1">
                          {profile.experience.map((exp: string, idx: number) => (
                            <p key={idx} className="text-sm text-gray-900 dark:text-white">{exp}</p>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Branch-specific fields */}
                {profile.type === 'branch' && (
                  <>
                    {profile.branchCode && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Branch Code</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.branchCode}</p>
                      </div>
                    )}
                    {profile.city && profile.state && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.city}, {profile.state}</p>
                      </div>
                    )}
                    {profile.branchManager && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Branch Manager</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.branchManager}</p>
                      </div>
                    )}
                    {profile.isPrimaryBranch !== undefined && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Primary Branch</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">
                          {profile.isPrimaryBranch ? 'Yes' : 'No'}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* DBA Team-specific fields */}
                {profile.type === 'dba' && (
                  <>
                    {profile.dbaTeamName && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">DBA Team Name</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.dbaTeamName}</p>
                      </div>
                    )}
                    {profile.dbaTeamManager && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">DBA Team Manager</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.dbaTeamManager}</p>
                      </div>
                    )}
                    {profile.primaryBranch && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Primary Branch</p>
                        <p className="text-sm text-gray-900 dark:text-white mt-1">{profile.primaryBranch}</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Section 3: Findings */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Findings for This Entity</h3>
          {findings.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 text-sm rounded-lg ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Table
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-3 py-1 text-sm rounded-lg ${
                  viewMode === 'kanban'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Kanban
              </button>
            </div>
          )}
        </div>
        {findings.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            No findings for this period — no non-compliant items identified in the selected range.
          </p>
        ) : viewMode === 'kanban' ? (
          <RemediationKanban
            findings={findings}
            onFindingClick={setSelectedFinding}
            isInternalUser={isInternalUser}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Severity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Platform</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Due Date</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {findings.map((finding: any) => (
                  <tr key={finding.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${
                        finding.severity === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                        finding.severity === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' :
                        finding.severity === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                        'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      }`}>
                        {finding.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {finding.category}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white max-w-md truncate">
                      {finding.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 capitalize">
                      {finding.platform || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${
                        finding.status === 'remediated' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                        finding.status === 'in_progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                        finding.status === 'awaiting_validation' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400' :
                        'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {finding.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {finding.remediation_due_date ? new Date(finding.remediation_due_date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => setSelectedFinding(finding)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                      >
                        Open Finding
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 5: Remediation Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Remediation Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['open', 'in_progress', 'awaiting_validation', 'remediated', 'waived'].map((status) => {
            const count = findings.filter((f: any) => f.status === status).length
            return (
              <div key={status} className="text-center">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{count}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 capitalize mt-1">
                  {status.replace('_', ' ')}
                </p>
              </div>
            )
          })}
        </div>
        {findings.length > 0 && (
          <div className="mt-4">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${summary.remediatedPercentage}%` }}
              />
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {summary.remediatedFindings} of {summary.totalFindings} findings remediated ({summary.remediatedPercentage}%)
            </p>
          </div>
        )}
      </div>

      {/* Section 6: Risk Trend */}
      {riskScores && riskScores.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Risk Trend</h3>
          <div className="h-64 flex items-end justify-between gap-2">
            {riskScores.slice(0, 12).reverse().map((score: any, idx: number) => {
              const height = (score.score / 100) * 100
              return (
                <div key={score.id} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-blue-600 dark:bg-blue-500 rounded-t transition-all hover:bg-blue-700 dark:hover:bg-blue-400"
                    style={{ height: `${height}%` }}
                    title={`Score: ${score.score} (${new Date(score.calculated_at).toLocaleDateString()})`}
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 transform -rotate-45 origin-top-left whitespace-nowrap">
                    {score.cycle?.label || new Date(score.calculated_at).toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Section 7: Notes & Attachments (Internal Only) */}
      {isInternalUser && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notes & Attachments</h3>
          
          {/* Add Note */}
          <div className="mb-6">
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add a note about this entity..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
            <button
              onClick={handleAddNote}
              disabled={!newNote.trim()}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              Add Note
            </button>
          </div>

          {/* Notes List */}
          <div className="space-y-4 mb-6">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Notes</h4>
            {notes.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No notes yet.</p>
            ) : (
              notes.map((note) => (
                <div key={note.id} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {note.author?.first_name && note.author?.last_name
                        ? `${note.author.first_name} ${note.author.last_name}`
                        : note.author?.email || 'Unknown'}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(note.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{note.body}</p>
                </div>
              ))
            )}
          </div>

          {/* Attachments */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Attachments</h4>
              <button className="inline-flex items-center gap-1 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600">
                <Upload className="w-4 h-4" />
                Upload
              </button>
            </div>
            {attachments.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No attachments yet.</p>
            ) : (
              <div className="space-y-2">
                {attachments.map((attachment) => (
                  <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{attachment.file_name}</p>
                        {attachment.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">{attachment.description}</p>
                        )}
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Uploaded by {attachment.uploaded_by?.first_name && attachment.uploaded_by?.last_name
                            ? `${attachment.uploaded_by.first_name} ${attachment.uploaded_by.last_name}`
                            : attachment.uploaded_by?.email || 'Unknown'} on {new Date(attachment.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <a
                      href={attachment.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      {showNewRunModal && (
        <NewRunModal
          isOpen={showNewRunModal}
          onClose={() => setShowNewRunModal(false)}
          clientId={clientId}
          entityId={entityId}
          entityName={entity.name}
          onSuccess={loadAllData}
        />
      )}

      {selectedRunForUpdate && (
        <UpdateRunStatusModal
          isOpen={!!selectedRunForUpdate}
          onClose={() => setSelectedRunForUpdate(null)}
          clientId={clientId}
          runId={selectedRunForUpdate.id}
          currentStatus={selectedRunForUpdate.status}
          onSuccess={() => {
            loadAllData()
            setSelectedRunForUpdate(null)
          }}
        />
      )}

      {selectedFinding && (
        <FindingDetailDrawer
          isOpen={!!selectedFinding}
          onClose={() => setSelectedFinding(null)}
          clientId={clientId}
          findingId={selectedFinding.id}
          isInternalUser={isInternalUser}
          onUpdate={loadAllData}
        />
      )}

      {selectedRunForView && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <RunDetailView
              clientId={clientId}
              runId={selectedRunForView}
              onClose={() => setSelectedRunForView(null)}
              isInternalUser={isInternalUser}
            />
          </div>
        </div>
      )}
    </div>
  )
}

