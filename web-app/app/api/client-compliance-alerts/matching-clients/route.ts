export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { getMatchingClientsForAlert } from '@/lib/server/clientComplianceAlerts'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const clients = await getMatchingClientsForAlert(body)
    
    return NextResponse.json({ clients })
  } catch (error: any) {
    console.error('Error in matching-clients API:', error)
    console.error('Error details:', error.message, error.stack)
    return NextResponse.json(
      { 
        error: 'Failed to get matching clients',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}

