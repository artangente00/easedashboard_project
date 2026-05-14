import { Suspense } from 'react'
import Layout from '@/components/Layout'
import ProjectDetailPageClient from './ProjectDetailPageClient'

export default function ProjectDetailPage() {
  return (
    <Layout>
      <Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>}>
        <ProjectDetailPageClient />
      </Suspense>
    </Layout>
  )
}
