export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { CATEGORY_LABELS } from '@/lib/types/forms-resources'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/clients/[id]/forms-resources/activities
 * Get all activities for a client's Forms & Resources Library
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const typeFilter = searchParams.get('type') // 'Document', 'Folder', 'All'
    const userFilter = searchParams.get('user')
    const dateRange = searchParams.get('dateRange') || 'Last 30 Days'

    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isClientUser = authResult && !authResult.isEaseTeam

    // Calculate date cutoff
    const now = new Date()
    const rangeMap: Record<string, number> = {
      'Last 7 Days': 7,
      'Last 30 Days': 30,
      'Last 90 Days': 90,
      'All Time': Infinity,
    }
    const days = rangeMap[dateRange] || 30
    const cutoffDate = days !== Infinity ? new Date(now.getTime() - days * 24 * 60 * 60 * 1000) : null

    const activities: any[] = []

    // Build query params for FastAPI
    const queryParams: Record<string, any> = {}
    if (isClientUser) queryParams.is_internal = false
    if (cutoffDate) queryParams.updated_since = cutoffDate.toISOString()

    // Get all forms resources for this client from FastAPI
    const allResources = await serverApi.get(`/clients/${clientId}/forms-resources`, queryParams)
    const resources = Array.isArray(allResources) ? allResources : (allResources.items || [])

    // Create activities from resources
    for (const resource of resources) {
      const categoryName = CATEGORY_LABELS[resource.category as keyof typeof CATEGORY_LABELS] || resource.category
      const folderName = resource.is_internal && resource.internal_document_tags && Array.isArray(resource.internal_document_tags) && resource.internal_document_tags.length > 0
        ? resource.internal_document_tags[0]
        : categoryName

      const createdAt = new Date(resource.created_at)
      const updatedAt = new Date(resource.updated_at)

      // Creation activity
      if (!cutoffDate || createdAt >= cutoffDate) {
        if (typeFilter && typeFilter !== 'All' && typeFilter !== 'Document') {
          continue
        }

        activities.push({
          id: `create-${resource.id}`,
          timestamp: resource.created_at,
          user: authResult ? `${authResult.email || 'Unknown User'}` : 'System',
          userType: authResult ? (!authResult.isEaseTeam ? 'User' : 'Client (Portal)') : 'System',
          type: 'Document',
          action: 'Document uploaded',
          description: `Document "${resource.title}" uploaded`,
          documentTitle: resource.title,
          folderName: folderName,
        })
      }

      // Update activity (if updated after creation)
      if (resource.updated_at && updatedAt.getTime() !== createdAt.getTime()) {
        if (!cutoffDate || updatedAt >= cutoffDate) {
          if (typeFilter && typeFilter !== 'All' && typeFilter !== 'Document') {
            continue
          }

          activities.push({
            id: `update-${resource.id}-${updatedAt.getTime()}`,
            timestamp: resource.updated_at,
            user: authResult ? `${authResult.email || 'Unknown User'}` : 'System',
            userType: authResult ? (!authResult.isEaseTeam ? 'User' : 'Client (Portal)') : 'System',
            type: 'Document',
            action: 'Document updated',
            description: `Document "${resource.title}" updated`,
            documentTitle: resource.title,
            folderName: folderName,
          })
        }
      }

      // Archive/Delete activity (if resource is archived)
      if (resource.status_tag === 'ARCHIVED') {
        if (!cutoffDate || updatedAt >= cutoffDate) {
          if (typeFilter && typeFilter !== 'All' && typeFilter !== 'Document') {
            continue
          }

          activities.push({
            id: `archive-${resource.id}-${updatedAt.getTime()}`,
            timestamp: resource.updated_at,
            user: authResult ? `${authResult.email || 'Unknown User'}` : 'System',
            userType: authResult ? (!authResult.isEaseTeam ? 'User' : 'Client (Portal)') : 'System',
            type: 'Document',
            action: 'Document archived',
            description: `Document "${resource.title}" archived`,
            documentTitle: resource.title,
            folderName: folderName,
          })
        }
      }
    }

    // Filter by user if specified
    let filteredActivities = activities
    if (userFilter && userFilter !== 'All') {
      filteredActivities = filteredActivities.filter(a => a.user === userFilter)
    }

    // Sort by timestamp (newest first)
    filteredActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    return NextResponse.json({
      activities: filteredActivities,
    })
  } catch (error: any) {
    console.error('Error fetching forms resources activities:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch activities' },
      { status: error.status || 500 }
    )
  }
}
