'use client'

import { ComplianceTool } from './ComplianceHubView'
import * as Icons from 'lucide-react'

interface ToolCardProps {
  tool: ComplianceTool
  onClick: () => void
}

const iconMap: { [key: string]: any } = {
  Shield: Icons.Shield,
  FileText: Icons.FileText,
  ClipboardCheck: Icons.ClipboardCheck,
  GraduationCap: Icons.GraduationCap,
  AlertTriangle: Icons.AlertTriangle,
  Building2: Icons.Building2,
  Folder: Icons.Folder,
  BarChart: Icons.BarChart,
  Globe: Icons.Globe,
}

const colorMap: { [key: string]: string } = {
  blue: 'text-blue-600 dark:text-blue-400',
  green: 'text-green-600 dark:text-green-400',
  orange: 'text-orange-600 dark:text-orange-400',
  purple: 'text-purple-600 dark:text-purple-400',
  red: 'text-red-600 dark:text-red-400',
  teal: 'text-teal-600 dark:text-teal-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
  pink: 'text-pink-600 dark:text-pink-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
}

export default function ToolCard({ tool, onClick }: ToolCardProps) {
  const IconComponent = iconMap[tool.icon] || Icons.Circle
  const colorClass = colorMap[tool.color] || 'text-gray-600'

  return (
    <button
      onClick={onClick}
      className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 text-left group"
    >
      <div className="flex flex-col items-center text-center space-y-4">
        <div className={`${colorClass} transition-transform group-hover:scale-110`}>
          <IconComponent className="w-12 h-12" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {tool.name}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
            {tool.description}
          </p>
        </div>
      </div>
    </button>
  )
}












