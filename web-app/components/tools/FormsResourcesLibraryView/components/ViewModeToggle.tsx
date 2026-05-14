'use client'

import React from 'react'
import { List, Grid, Folder } from 'lucide-react'

export type ViewMode = 'list' | 'grid' | 'folder'

interface ViewModeToggleProps {
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
}

const MODES: { mode: ViewMode; icon: React.ReactNode; label: string }[] = [
  { mode: 'list', icon: <List style={{ width: 16, height: 16 }} />, label: 'List' },
  { mode: 'grid', icon: <Grid style={{ width: 16, height: 16 }} />, label: 'Grid' },
  { mode: 'folder', icon: <Folder style={{ width: 16, height: 16 }} />, label: 'Folder' },
]

export default function ViewModeToggle({ viewMode, onViewModeChange }: ViewModeToggleProps) {
  return (
    <div
      className="flex items-center overflow-hidden"
      style={{ border: '1px solid #E5E7EB', borderRadius: 6 }}
    >
      {MODES.map(({ mode, icon, label }, idx) => {
        const isActive = viewMode === mode
        return (
          <button
            key={mode}
            onClick={() => onViewModeChange(mode)}
            className="flex items-center gap-1.5 transition-colors"
            style={{
              padding: '5px 10px',
              fontSize: 13,
              fontWeight: 500,
              background: isActive ? '#EFF6FF' : 'white',
              color: isActive ? '#035F9E' : '#374151',
              borderLeft: idx > 0 ? '1px solid #E5E7EB' : undefined,
              cursor: 'pointer',
            }}
            title={label}
          >
            {icon}
            <span className="hidden sm:inline">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
