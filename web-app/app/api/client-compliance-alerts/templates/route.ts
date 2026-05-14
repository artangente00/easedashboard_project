export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import {
  listAlertTemplates,
  createAlertTemplate,
} from '@/lib/server/alertTemplates'

export async function GET(request: NextRequest) {
  try {
    const templates = await listAlertTemplates()
    return NextResponse.json(templates)
  } catch (error: any) {
    console.error('Error in GET /api/client-compliance-alerts/templates:', error)
    console.error('Error details:', error.message, error.stack)
    // Return empty array if table doesn't exist yet
    if (error.message?.includes('does not exist') || error.message?.includes('AlertTemplate')) {
      return NextResponse.json([])
    }
    return NextResponse.json(
      { 
        error: 'Failed to fetch templates',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const template = await createAlertTemplate({
      name: body.name,
      description: body.description,
      subject: body.subject,
      bodyText: body.bodyText,
      bodyHtml: body.bodyHtml,
      createdByUserId: body.createdByUserId,
    })
    return NextResponse.json(template)
  } catch (error) {
    console.error('Error in POST /api/client-compliance-alerts/templates:', error)
    return NextResponse.json(
      { error: 'Failed to create template' },
      { status: 500 }
    )
  }
}

