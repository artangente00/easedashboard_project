'use client'

import React from 'react'

interface FolderIconProps {
  isOpen?: boolean
  isSelected?: boolean
  className?: string
}

export default function FolderIcon({ isOpen = false, isSelected = false, className = '' }: FolderIconProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <img 
        src="/icons8-mac-folder-48.png" 
        alt="Folder" 
        className={`w-full h-full object-contain transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-90'
        }`}
      />
    </div>
  )
}


