export const dynamic = 'force-dynamic'

import { serverApi } from '@/lib/api-client'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const data = await serverApi.post('/nmls/upload/presign', body)
    return Response.json(data)
  } catch (err: any) {
    return Response.json(
      { error: err.message || 'Failed to get presigned URL' },
      { status: err.status || 500 }
    )
  }
}
