'use client'

type Status = 'Compliant' | 'Needs Review' | 'High Risk'

export interface BranchLocation {
  id: string
  name: string
  city: string
  state: string
  lat: number
  lng: number
  los: number
  teams: number
  status: Status
}

interface USBranchMapProps {
  branches: BranchLocation[]
}

export default function USBranchMap({ branches }: USBranchMapProps) {
  return (
    <div className="h-80 lg:h-[420px] rounded-xl bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800 border border-dashed border-blue-200 dark:border-gray-700 flex flex-col items-center justify-center text-center px-4">
      <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">
        Interactive U.S. map is temporarily disabled
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400 max-w-2xl">
        Your environment doesn&apos;t yet have the map libraries installed, so this placeholder keeps the page working.
        Once <code>react-leaflet</code> and <code>leaflet</code> are installed locally, we can switch this component
        back to the fully interactive map without changing the rest of the Branch &amp; Team Mapping tool.
      </p>
    </div>
  )
}



