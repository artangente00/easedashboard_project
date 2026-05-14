'use client'

import { useState, useMemo, useCallback } from 'react'
import { FormsResourceDocument, FormsResourceCategory, INTERNAL_DOCUMENT_TAGS } from '@/lib/types/forms-resources'

export type FolderType = 'client' | 'internal'

interface FolderState {
  selectedFolderType: FolderType | null
  selectedFolderId: string | null
  expandedFolders: Set<string>
}

export function useFolderNavigation(resources: FormsResourceDocument[]) {
  const [state, setState] = useState<FolderState>({
    selectedFolderType: null,
    selectedFolderId: null,
    expandedFolders: new Set(),
  })

  const selectFolder = useCallback((type: FolderType, id: string) => {
    setState(prev => ({
      ...prev,
      selectedFolderType: type,
      selectedFolderId: id,
    }))
  }, [])

  const clearSelection = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedFolderType: null,
      selectedFolderId: null,
    }))
  }, [])

  const toggleFolder = useCallback((id: string) => {
    setState(prev => {
      const newExpanded = new Set(prev.expandedFolders)
      if (newExpanded.has(id)) {
        newExpanded.delete(id)
      } else {
        newExpanded.add(id)
      }
      return {
        ...prev,
        expandedFolders: newExpanded,
      }
    })
  }, [])

  const getFolderDocuments = useCallback((folderType: FolderType | null, folderId: string | null): FormsResourceDocument[] => {
    if (!folderType || !folderId) {
      return resources
    }

    if (folderType === 'client') {
      return resources.filter(
        doc => doc.category === folderId && !doc.is_internal
      )
    } else {
      // Internal folder - filter by internal_document_tags
      return resources.filter(
        doc => doc.is_internal && 
               doc.internal_document_tags && 
               Array.isArray(doc.internal_document_tags) &&
               doc.internal_document_tags.includes(folderId)
      )
    }
  }, [resources])

  const getFolderCount = useCallback((folderType: FolderType, folderId: string): number => {
    if (folderType === 'client') {
      return resources.filter(
        doc => doc.category === folderId && !doc.is_internal
      ).length
    } else {
      return resources.filter(
        doc => doc.is_internal && 
               doc.internal_document_tags && 
               Array.isArray(doc.internal_document_tags) &&
               doc.internal_document_tags.includes(folderId)
      ).length
    }
  }, [resources])

  const filteredDocuments = useMemo(() => {
    return getFolderDocuments(state.selectedFolderType, state.selectedFolderId)
  }, [state.selectedFolderType, state.selectedFolderId, getFolderDocuments])

  return {
    ...state,
    selectFolder,
    clearSelection,
    toggleFolder,
    getFolderDocuments,
    getFolderCount,
    filteredDocuments,
  }
}


