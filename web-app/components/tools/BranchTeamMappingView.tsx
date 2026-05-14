'use client'

import { useState } from 'react'
import { MapPinned, Building2, Users, Flag, Globe2, Filter, Search, AlertTriangle, UploadCloud, Map as MapIcon } from 'lucide-react'

type TabId =
  | 'overview'
  | 'branches'
  | 'branch-detail'
  | 'teams'
  | 'team-detail'
  | 'los'
  | 'issues'
  | 'import'

const mockBranches = [
  {
    id: '1',
    name: 'Downtown Branch',
    city: 'Austin',
    state: 'TX',
    lat: 30.2672,
    lng: -97.7431,
    nmls: '123456',
    manager: 'Jane Doe',
    teams: 3,
    los: 12,
    status: 'Compliant',
    flags: 0,
    lastReviewed: '2025-02-10',
  },
  {
    id: '2',
    name: 'Northside Branch',
    city: 'Dallas',
    state: 'TX',
    lat: 32.7767,
    lng: -96.797,
    nmls: '234567',
    manager: 'John Smith',
    teams: 2,
    los: 7,
    status: 'Needs Review',
    flags: 3,
    lastReviewed: '2025-01-28',
  },
  {
    id: '3',
    name: 'Denver Branch',
    city: 'Denver',
    state: 'CO',
    lat: 39.7392,
    lng: -104.9903,
    nmls: '345678',
    manager: 'Alex Martinez',
    teams: 4,
    los: 18,
    status: 'High Risk',
    flags: 5,
    lastReviewed: '2025-01-15',
  },
]

export default function BranchTeamMappingView() {
  const [activeTab, setActiveTab] = useState<TabId>('overview')

  const totalBranches = mockBranches.length
  const totalTeams = mockBranches.reduce((sum, b) => sum + b.teams, 0)
  const totalLOs = mockBranches.reduce((sum, b) => sum + b.los, 0)
  const statesCovered = new Set(mockBranches.map(b => b.state)).size

  const compliant = mockBranches.filter(b => b.status === 'Compliant').length
  const needsReview = mockBranches.filter(b => b.status === 'Needs Review').length
  const highRisk = mockBranches.filter(b => b.status === 'High Risk').length

  const renderOverview = () => (
    <div className="space-y-8">
      {/* Filters row */}
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <div className="flex flex-wrap gap-3">
          {/* Client selector placeholder (single client for now) */}
          <button className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200">
            <Building2 className="w-4 h-4 text-[#035F9E]" />
            <span>Current Client</span>
          </button>
          {/* State filter */}
          <button className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200">
            <Filter className="w-4 h-4" />
            <span>State: All</span>
          </button>
          {/* Status filter */}
          <button className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200">
            <Filter className="w-4 h-4" />
            <span>Status: All</span>
          </button>
        </div>
      </div>
      {/* Prominent U.S. map */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <MapIcon className="w-5 h-5 text-[#035F9E]" />
              U.S. Branch &amp; Team Map
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Visualize branches, teams, and LO home locations across the country. Zoom in to see detail down to ZIP code.
            </p>
          </div>
          <div className="flex flex-col md:flex-row items-start md:items-center gap-2 text-xs">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 bg-white/70 dark:bg-gray-800/60 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors whitespace-nowrap w-full md:w-auto"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              <span className="font-medium tracking-tight">Branch</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-green-200 dark:border-green-700 text-green-700 dark:text-green-300 bg-white/70 dark:bg-gray-800/60 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors whitespace-nowrap w-full md:w-auto"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              <span className="font-medium tracking-tight">Team / DBA</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-purple-200 dark:border-purple-700 text-purple-700 dark:text-purple-300 bg-white/70 dark:bg-gray-800/60 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors whitespace-nowrap w-full md:w-auto"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
              <span className="font-medium tracking-tight">LO Home of Record</span>
            </button>
          </div>
        </div>
        <div className="h-80 lg:h-[420px] rounded-xl bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800 border border-dashed border-blue-200 dark:border-gray-700 flex flex-col items-center justify-center text-center px-4">
          <MapPinned className="w-12 h-12 text-[#035F9E] mb-3" />
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">
            Map temporarily disabled
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-2xl">
            To keep your preview stable while we sort out environment permissions, the interactive map layer is turned off.
            You can continue using the Branch &amp; Team Mapping layout, branch list, and summary cards. When your
            environment is ready for a mapping library, we&apos;ll plug that in here.
          </p>
        </div>
      </div>

      {/* 2-column layout under the map */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left: Branch list */}
        <div className="xl:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Branches</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search branches..."
                  className="pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {mockBranches.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {b.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {b.city}, {b.state} • Manager: {b.manager}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        b.status === 'Compliant'
                          ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                          : b.status === 'Needs Review'
                          ? 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                          : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {b.los} LOs • {b.teams} Teams
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Summary cards in a compact grid so they fit without scrolling */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:grid-cols-1">
          {/* Footprint Summary */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              Footprint Summary
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <p className="text-gray-500 dark:text-gray-400">Total Branches</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{totalBranches}</p>
              </div>
              <div className="space-y-1">
                <p className="text-gray-500 dark:text-gray-400">Total Teams / DBAs</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{totalTeams}</p>
              </div>
              <div className="space-y-1">
                <p className="text-gray-500 dark:text-gray-400">Total LOs</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{totalLOs}</p>
              </div>
              <div className="space-y-1">
                <p className="text-gray-500 dark:text-gray-400">States Covered</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{statesCovered}</p>
              </div>
            </div>
          </div>

          {/* Compliance Status */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              Compliance Status
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  <span className="text-gray-600 dark:text-gray-300">Compliant</span>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {compliant} branches
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-yellow-400" />
                  <span className="text-gray-600 dark:text-gray-300">Needs Review</span>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {needsReview} branches
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-gray-600 dark:text-gray-300">High Risk</span>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {highRisk} branches
                </span>
              </div>
            </div>
            <button className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#035F9E] hover:text-blue-700">
              <Flag className="w-4 h-4" />
              View flagged issues
            </button>
          </div>

          {/* Branding / DBA Health */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              Branding / DBA Health
            </h3>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Approved DBAs</span>
                <span className="font-semibold text-gray-900 dark:text-white">24</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Unapproved / Unregistered</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">5</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Unknown / Needs Review</span>
                <span className="font-semibold text-red-600 dark:text-red-400">3</span>
              </div>
            </div>
            <button className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#035F9E] hover:text-blue-700">
              <Users className="w-4 h-4" />
              View DBAs &amp; Teams
            </button>
          </div>

          {/* Web & Social Coverage */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              Web &amp; Social Coverage
            </h3>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Branches with verified website</span>
                <span className="font-semibold text-gray-900 dark:text-white">82%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">Branches with verified social profiles</span>
                <span className="font-semibold text-gray-900 dark:text-white">64%</span>
              </div>
            </div>
            <button className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#035F9E] hover:text-blue-700">
              <Globe2 className="w-4 h-4" />
              View LO &amp; URL Mapping
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const renderStubTable = (title: string, description: string, columns: string[]) => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
        <p className="text-gray-600 dark:text-gray-400">{description}</p>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800">
              <Filter className="w-3 h-3" />
              Filters
            </button>
          </div>
        </div>
        <div className="border border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-6 text-center text-sm text-gray-500 dark:text-gray-400">
          <p className="mb-1">Structured table view coming soon.</p>
          <p className="text-xs">
            This will include columns for: {columns.join(', ')}.
          </p>
        </div>
      </div>
    </div>
  )

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview()
      case 'branches':
        return renderStubTable('Branches', 'Admin-style view of all branches with filters and quick access to details.', [
          'Branch Name',
          'City/State',
          'Branch NMLS',
          'Manager',
          '# Teams / DBAs',
          '# LOs',
          'Compliance Status',
          'Flags',
          'Last Reviewed',
        ])
      case 'branch-detail':
        return renderStubTable('Branch Detail', '360° view of a single branch: structure, teams, LOs, issues, and URLs.', [
          'Branch Info',
          'Teams / DBAs',
          'Loan Officers',
          'URLs & Branding',
          'Issues & Notes',
        ])
      case 'teams':
        return renderStubTable('Team & DBA Directory', 'Manage DBA/team naming, authorization, and branding status.', [
          'Team / DBA Name',
          'Branch',
          'Manager / Lead LO',
          'Authorized DBA',
          'Registered in NMLS',
          '"Powered By" correct',
          'URLs using this name',
          'Branding Status',
          'Last Reviewed',
        ])
      case 'team-detail':
        return renderStubTable('Team / DBA Detail', 'Detailed view of one team/DBA, with associated LOs, URLs, and issues.', [
          'Team Info',
          'Associated Branch',
          'LOs under this Team',
          'Web & Social Usage',
          'Issues / Recommendations',
        ])
      case 'los':
        return renderStubTable('Loan Officer Directory', 'Connect each LO to branches, teams, URLs, and compliance status.', [
          'LO Name',
          'NMLS ID',
          'Role',
          'Branch',
          'Team / DBA',
          'URLs mapped',
          'URL Compliance Status',
          'Issues',
        ])
      case 'issues':
        return renderStubTable('Branch & Branding Issues', 'Single place to triage everything that is off.', [
          'Severity',
          'Category',
          'Summary',
          'Entity',
          'Assigned To',
          'Due Date',
          'Status',
        ])
      case 'import':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Data Admin / Import Center</h2>
              <p className="text-gray-600 dark:text-gray-400">
                Onboard new clients and keep branch, team, LO, and URL mapping data up to date.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  key: 'branches',
                  label: 'Branches',
                  templatePath: '/templates/branches-template.csv',
                  description: 'Upload a branches CSV using the standard template so fields map cleanly to this module.',
                },
                {
                  key: 'teams',
                  label: 'Teams / DBAs',
                  templatePath: '/templates/teams-template.csv',
                  description: 'Import teams and DBAs, including authorization and NMLS registration details.',
                },
                {
                  key: 'los',
                  label: 'Loan Officers',
                  templatePath: '/templates/los-template.csv',
                  description: 'Bring in loan officer records and link them to branches and teams.',
                },
                {
                  key: 'urls',
                  label: 'URLs (Phase 2)',
                  templatePath: '/templates/urls-template.csv',
                  description: 'Stage web and social URLs for future automated crawling and branding checks.',
                },
              ].map((section) => (
                <div key={section.key} className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <UploadCloud className="w-5 h-5 text-[#035F9E]" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      Import {section.label}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {section.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={section.templatePath}
                      download
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
                    >
                      <UploadCloud className="w-4 h-4" />
                      Download CSV Template
                    </a>
                    <button className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                      <UploadCloud className="w-4 h-4" />
                      Upload CSV
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      default:
        return renderOverview()
    }
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'branches', label: 'Branches' },
    { id: 'branch-detail', label: 'Branch Detail' },
    { id: 'teams', label: 'Teams / DBAs' },
    { id: 'team-detail', label: 'Team / DBA Detail' },
    { id: 'los', label: 'LO Directory' },
    { id: 'issues', label: 'Issues / Flags' },
    { id: 'import', label: 'Import Center' },
  ]

  return (
    <div className="space-y-6">
      {/* Tool heading */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Branch &amp; Team Mapping
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Map your branches, teams/DBAs, and loan officers to understand footprint and branding risk.
        </p>
      </div>

      {/* Internal tabs just for this tool */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex flex-wrap gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm border-b-2 ${
                activeTab === tab.id
                  ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-medium'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {renderActiveTab()}
    </div>
  )
}


