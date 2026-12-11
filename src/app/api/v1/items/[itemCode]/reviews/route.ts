import { apiError, hasApiClearance, readJson, requireApiSession } from '@/lib/api'
import { upsertReview } from '@/lib/reviews'

// Files (or replaces) the signed-in user's field report for this item.
export async function PUT(request: Request, { params }: { params: Promise<{ itemCode: string }> }) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const body = await readJson(request)
  if (!body) return apiError(400, 'Invalid request')

  const { itemCode } = await params
  const result = await upsertReview(
    session.userId,
    { itemCode, blastRadius: body.blastRadius, subtlety: body.subtlety, body: body.body },
    hasApiClearance(request),
  )
  if (!result.ok) return apiError(400, result.error)
  return Response.json({ ok: true })
}
