'use client'

import React from 'react'
import { Folder, ChevronRight } from 'lucide-react'
import { FormsResourceCategory, CATEGORY_LABELS, INTERNAL_DOCUMENT_TAGS, FormsResourceDocument } from '@/lib/types/forms-resources'
import { FolderType } from '../hooks/useFolderNavigation'

interface FolderNavigationProps {
  resources: FormsResourceDocument[]
  selectedFolderType: FolderType | null
  selectedFolderId: string | null
  expandedFolders: Set<string>
  onSelectFolder: (type: FolderType, id: string) => void
  onToggleFolder: (id: string) => void
  getFolderCount: (type: FolderType, id: string) => number
  isEaseTeam: boolean
  isCollapsed?: boolean
  onToggleCollapse?: () => void
  showInternalFolders?: boolean
}

function FolderItem({
  label,
  isSelected,
  count,
  onClick,
}: {
  label: string
  isSelected: boolean
  count: number
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 transition-colors text-left ${
        isSelected ? 'bg-[#EFF6FF] text-[#035F9E] font-semibold' : 'text-[#4B5563] font-medium hover:bg-[#F9FAFB]'
      }`}
      style={{
        fontSize: 13,
        padding: '6px 12px',
        borderRadius: 6,
        borderLeft: isSelected ? '3px solid #035F9E' : '3px solid transparent',
      }}
    >
      <Folder
        className="flex-shrink-0"
        style={{ width: 16, height: 16, color: isSelected ? '#035F9E' : '#6B7280' }}
      />
      <span className="flex-1 truncate">{label}</span>
      {count > 0 && (
        <span style={{ fontSize: 11, color: isSelected ? '#035F9E' : '#9CA3AF' }}>{count}</span>
      )}
    </button>
  )
}

export default function FolderNavigation({
  resources,
  selectedFolderType,
  selectedFolderId,
  expandedFolders,
  onSelectFolder,
  onToggleFolder,
  getFolderCount,
  isEaseTeam,
  isCollapsed = false,
  onToggleCollapse,
  showInternalFolders = true,
}: FolderNavigationProps) {
  const allCategories = Object.values(FormsResourceCategory)

  if (isCollapsed) {
    return (
      <div
        className="flex flex-col items-center py-4"
        style={{ width: 44, background: 'white', borderRight: '1px solid #E5E7EB', flexShrink: 0 }}
      >
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded hover:bg-[#F9FAFB]"
          title="Expand folder navigation"
        >
          <ChevronRight style={{ width: 16, height: 16, color: '#9CA3AF' }} />
        </button>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col h-full overflow-y-auto"
      style={{ width: 220, minWidth: 220, background: 'white', borderRight: '1px solid #E5E7EB' }}
    >
      {/* Client Resource Folders */}
      <div className="pt-3 pb-2">
        <div
          className="px-4 pb-1"
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#9CA3AF',
            paddingTop: 10,
            paddingBottom: 3,
          }}
        >
          Client Resource Folders
        </div>
        <div>
          {allCategories.map((category) => (
            <FolderItem
              key={category}
              label={CATEGORY_LABELS[category]}
              isSelected={selectedFolderType === 'client' && selectedFolderId === category}
              count={getFolderCount('client', category)}
              onClick={() => onSelectFolder('client', category)}
            />
          ))}
        </div>
      </div>

      {/* Internal EASE Document Folders */}
      {isEaseTeam && showInternalFolders && (
        <div className="pb-2">
          <div
            className="px-4"
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#9CA3AF',
              paddingTop: 10,
              paddingBottom: 3,
            }}
          >
            Ease Documents
          </div>
          <div>
            {INTERNAL_DOCUMENT_TAGS.map((tag) => (
              <FolderItem
                key={tag}
                label={tag}
                isSelected={selectedFolderType === 'internal' && selectedFolderId === tag}
                count={getFolderCount('internal', tag)}
                onClick={() => onSelectFolder('internal', tag)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
