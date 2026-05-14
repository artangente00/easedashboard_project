export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server';
import { serverApi } from '@/lib/api-client';
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/compliance-feed-items
 * List compliance feed items with filtering
 */
export async function GET(request: NextRequest) {
  try {

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const state = searchParams.get('state');
    const regulator = searchParams.get('regulator');
    const itemType = searchParams.get('type');
    const search = searchParams.get('search');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Build query params for FastAPI
    const params: Record<string, string> = {
      page: String(page),
      page_size: String(limit),
    };
    if (status) params.status = status;
    if (state) params.state_code = state;
    if (regulator) params.regulator = regulator;
    if (itemType) params.item_type = itemType;
    if (search) params.search = search;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;

    const result = await serverApi.get('/compliance-feed-items', params);

    return NextResponse.json({
      items: result.items || result,
      pagination: {
        page,
        limit,
        total: result.total || 0,
        totalPages: result.pages || Math.ceil((result.total || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('Error fetching feed items:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch feed items' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/compliance-feed-items
 * Update feed item status (mark as reviewed, etc.)
 */
export async function PATCH(request: NextRequest) {
  try {

  
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId } = authResult;
    const { id, status } = await request.json();

    if (!id || !status) {
      return NextResponse.json(
        { error: 'id and status are required' },
        { status: 400 }
      );
    }

    // Get user from database to get the UUID
    const user = await serverApi.get(`/users/by-clerk-id/${userId}`);

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const item = await serverApi.patch(`/compliance-feed-items/${id}`, {
      status,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    console.error('Error updating feed item:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update feed item' },
      { status: 500 }
    );
  }
}
