export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createAlertAndRecipients, listAlerts } from '@/lib/server/clientComplianceAlerts'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    console.log('Creating alert with data:', {
      type: body.type,
      fromAddress: body.fromAddress,
      subject: body.subject,
      recipientsCount: body.recipients?.length || 0,
      sendAt: body.sendAt,
    })
    
    const alert = await createAlertAndRecipients({
      type: body.type,
      fromAddress: body.fromAddress,
      subject: body.subject,
      bodyText: body.bodyText,
      bodyHtml: body.bodyHtml,
      filters: body.filters,
      sendAt: body.sendAt ? new Date(body.sendAt) : null,
      createdByUserId: body.createdByUserId,
      recipients: body.recipients,
      ccInternalTeam: body.ccInternalTeam || [],
    })
    
    console.log('Alert created successfully:', alert.id)
    
    return NextResponse.json(alert)
  } catch (error: any) {
    console.error('Error in create alert API:', error)
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      meta: error.meta,
      stack: error.stack,
    })
    return NextResponse.json(
      { 
        error: 'Failed to create alert',
        details: error.message || 'Unknown error',
        code: error.code,
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const params = {
      search: searchParams.get('search') || undefined,
      alertType: searchParams.get('alertType') || undefined,
      status: searchParams.get('status') || undefined,
      dateRangeStart: searchParams.get('dateRangeStart')
        ? new Date(searchParams.get('dateRangeStart')!)
        : undefined,
      dateRangeEnd: searchParams.get('dateRangeEnd')
        ? new Date(searchParams.get('dateRangeEnd')!)
        : undefined,
    }
    
    const alerts = await listAlerts(params)
    
    return NextResponse.json(alerts)
  } catch (error) {
    console.error('Error in list alerts API:', error)
    return NextResponse.json(
      { error: 'Failed to list alerts' },
      { status: 500 }
    )
  }
}





