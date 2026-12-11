import { prisma } from '@/lib/prisma'
import { apiError, hasApiClearance, serializeItem } from '@/lib/api'
import { getSessionFromRequest } from '@/lib/session'
import { listReviews } from '@/lib/reviews'

function pickRandom<T>(items: T[], n: number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

// One item with its field reports and a few related items.
export async function GET(request: Request, { params }: { params: Promise<{ itemCode: string }> }) {
  const { itemCode } = await params
  const item = await prisma.item.findUnique({ where: { itemCode } })
  if (!item || (item.classified && !hasApiClearance(request))) return apiError(404, 'Unknown asset')

  const [session, reviews, others] = await Promise.all([
    getSessionFromRequest(request),
    listReviews(item.id, item.itemCode),
    prisma.item.findMany({ where: { itemCode: { not: itemCode }, classified: false } }),
  ])

  const avg = (key: 'blastRadius' | 'subtlety') =>
    reviews.length ? reviews.reduce((sum, r) => sum + r[key], 0) / reviews.length : null

  return Response.json({
    item: serializeItem(request, item),
    ratings: { count: reviews.length, blastRadius: avg('blastRadius'), subtlety: avg('subtlety') },
    reviews: reviews.map(r => ({
      id: r.id,
      username: r.user.username,
      blastRadius: r.blastRadius,
      subtlety: r.subtlety,
      body: r.body,
      verified: r.verified,
      mine: session?.userId === r.userId,
      canDelete: !!session && (session.userId === r.userId || session.admin),
      updatedAt: r.updatedAt.toISOString(),
    })),
    related: pickRandom(others, 3).map(other => serializeItem(request, other)),
  })
}
