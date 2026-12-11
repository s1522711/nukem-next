import { apiError, requireApiSession } from '@/lib/api'
import { removeReview } from '@/lib/reviews'

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const id = Number((await params).id)
  if (!Number.isInteger(id)) return apiError(404, 'Unknown report')
  if (!(await removeReview(id, session))) return apiError(403, 'Not your report')
  return Response.json({ ok: true })
}
