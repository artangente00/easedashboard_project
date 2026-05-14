'use client'

import React from 'react'
import { FileText, FileImage, FileSpreadsheet } from 'lucide-react'

// Custom file type icon components - using actual logo image files
const WordIcon = ({ className = "w-full h-full" }: { className?: string }) => (
  <div className={`${className} rounded overflow-hidden shadow-sm`}>
    <img 
      src="/icons8-microsoft-word-2025-48.png" 
      alt="Microsoft Word" 
      className="w-full h-full object-cover"
      onError={(e) => {
        const target = e.target as HTMLImageElement;
        target.style.display = 'none';
        if (target.parentElement) {
          target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-blue-600 rounded"><span class="text-white font-bold text-lg">W</span></div>';
        }
      }}
    />
  </div>
)

const PowerPointIcon = ({ className = "w-full h-full" }: { className?: string }) => (
  <div className={`${className} rounded overflow-hidden shadow-sm`}>
    <img 
      src="/icons8-microsoft-powerpoint-2025-48.png" 
      alt="Microsoft PowerPoint" 
      className="w-full h-full object-cover"
      onError={(e) => {
        const target = e.target as HTMLImageElement;
        target.style.display = 'none';
        if (target.parentElement) {
          target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-orange-600 rounded"><span class="text-white font-bold text-lg">P</span></div>';
        }
      }}
    />
  </div>
)

const PDFIcon = ({ className = "w-full h-full" }: { className?: string }) => (
  <div className={`${className} rounded overflow-hidden shadow-sm`}>
    <img 
      src="/icons8-adobe-acrobat-reader-48.png" 
      alt="Adobe PDF" 
      className="w-full h-full object-cover"
      onError={(e) => {
        const target = e.target as HTMLImageElement;
        target.style.display = 'none';
        if (target.parentElement) {
          target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-red-600 rounded"><span class="text-white font-bold text-lg">PDF</span></div>';
        }
      }}
    />
  </div>
)

const ExcelIcon = ({ className = "w-full h-full" }: { className?: string }) => (
  <div className={`${className} rounded overflow-hidden shadow-sm`}>
    <img 
      src="/icons8-microsoft-excel-2025-48.png" 
      alt="Microsoft Excel" 
      className="w-full h-full object-cover"
      onError={(e) => {
        const target = e.target as HTMLImageElement;
        target.style.display = 'none';
        if (target.parentElement) {
          target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-green-600 rounded"><span class="text-white font-bold text-lg">X</span></div>';
        }
      }}
    />
  </div>
)

/**
 * Returns the appropriate icon component based on file extension
 * @param fileName - The name of the file (e.g., "document.pdf")
 * @param className - Optional className for the icon container
 * @returns React component or null
 */
export function getFileTypeIconComponent(fileName: string | null | undefined, className?: string) {
  if (!fileName) return null
  
  const ext = fileName.split('.').pop()?.toLowerCase()
  
  switch (ext) {
    case 'pdf':
      return <PDFIcon className={className} />
    case 'doc':
    case 'docx':
      return <WordIcon className={className} />
    case 'ppt':
    case 'pptx':
      return <PowerPointIcon className={className} />
    case 'xls':
    case 'xlsx':
      return <ExcelIcon className={className} />
    default:
      return null
  }
}

/**
 * Returns a fallback icon (Lucide icon) for file types that don't have custom logos
 * @param fileName - The name of the file
 * @returns Lucide icon component
 */
export function getFileTypeFallbackIcon(fileName: string | null | undefined) {
  if (!fileName) return FileText
  
  const ext = fileName.split('.').pop()?.toLowerCase()
  
  switch (ext) {
    case 'csv':
      return FileSpreadsheet
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'svg':
      return FileImage
    default:
      return FileText
  }
}

/**
 * Main component to display file type icons
 * Automatically shows brand logo if available, otherwise shows fallback icon
 */
export default function FileTypeIcon({ 
  fileName, 
  className = "w-10 h-10",
  showFallback = true 
}: { 
  fileName: string | null | undefined
  className?: string
  showFallback?: boolean
}) {
  const customIcon = getFileTypeIconComponent(fileName, className)
  
  if (customIcon) {
    return <>{customIcon}</>
  }
  
  if (showFallback) {
    const FallbackIcon = getFileTypeFallbackIcon(fileName)
    return (
      <div className={`${className} rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center`}>
        <FallbackIcon className="w-5 h-5 text-gray-400" />
      </div>
    )
  }
  
  return null
}


