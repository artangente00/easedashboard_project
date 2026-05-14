'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/Header'
import { ArrowLeft } from 'lucide-react'

// ✅ Use your EXISTING add project page (this is what you actually have in your repo)
import AddProjectPage from '../../components/AddProjectPage'

export default function EditProjectPageClient() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string
  const [loading, setLoading] = useState(true)
  const [project, setProject] = useState<any | null>(null)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (!projectId) return

    const fetchProject = async () => {
      try {
        setLoading(true)
        setError('')

        const res = await fetch(`/api/projects/${projectId}`, { cache: 'no-store' })
        if (!res.ok) {
          const txt = await res.text()
          throw new Error(txt || `Failed to load project (${res.status})`)
        }

        const data = await res.json()
        // depending on your API shape, it might return {project: {...}} or directly {...}
        const p = data?.project ?? data
        setProject(p)
      } catch (e: any) {
        console.error('Error loading project:', e)
        setError(e?.message || 'Failed to load project')
        setProject(null)
      } finally {
        setLoading(false)
      }
    }

    fetchProject()
  }, [projectId])

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header title="Edit Project" subtitle="Update project details and assignments" />

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mb-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3" />
              <p className="text-gray-600 dark:text-gray-400">Loading project...</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <p className="text-red-600 dark:text-red-400 font-medium mb-2">Couldn't load project</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{error}</p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => location.reload()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
              >
                Retry
              </button>
              <button
                onClick={() => router.push('/projects')}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Go to Projects
              </button>
            </div>
          </div>
        ) : !project ? (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <p className="text-gray-700 dark:text-gray-300">Project not found.</p>
          </div>
        ) : (
          // ✅ Reuse the existing AddProjectPage component in "edit mode" via initialData
          <AddProjectPage
            initialData={project}
            canEdit={true}
          />
        )}
      </div>
    </div>
  )
}
