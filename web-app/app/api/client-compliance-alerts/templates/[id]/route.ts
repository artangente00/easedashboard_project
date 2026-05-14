export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import {
  getAlertTemplate,
  updateAlertTemplate,
  deleteAlertTemplate,
} from '@/lib/server/alertTemplates'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const template = await getAlertTemplate(id)
    
    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(template)
  } catch (error) {
    console.error('Error in GET /api/client-compliance-alerts/templates/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to fetch template' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    const template = await updateAlertTemplate(id, {
      name: body.name,
      description: body.description,
      subject: body.subject,
      bodyText: body.bodyText,
      bodyHtml: body.bodyHtml,
    })
    
    return NextResponse.json(template)
  } catch (error) {
    console.error('Error in PATCH /api/client-compliance-alerts/templates/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to update template' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await deleteAlertTemplate(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in DELETE /api/client-compliance-alerts/templates/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to delete template' },
      { status: 500 }
    )
  }
}





