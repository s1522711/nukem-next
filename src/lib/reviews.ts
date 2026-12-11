// Field report (review) rules shared by the web server actions and the app API.
import { prisma } from '@/lib/prisma'

export const MAX_REVIEW_BODY = 500

function parseRating(raw: unknown) {
  const n = Number(raw)
  return raw !== null && raw !== '' && Number.isInteger(n) && n >= 1 && n <= 5 ? n : null
}

export async function upsertReview(
  userId: number,
  input: { itemCode: unknown; blastRadius: unknown; subtlety: unknown; body: unknown },
  hasClearance: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { itemCode } = input
  const blastRadius = parseRating(input.blastRadius)
  const subtlety = parseRating(input.subtlety)
  const body = (typeof input.body === 'string' ? input.body : '').trim()

  if (typeof itemCode !== 'string') return { ok: false, error: 'Unknown asset' }
  if (blastRadius === null || subtlety === null) return { ok: false, error: 'Rate both blast radius and subtlety (1-5)' }
  if (body.length < 3) return { ok: false, error: 'Write at least a few words' }
  if (body.length > MAX_REVIEW_BODY) return { ok: false, error: `Keep it under ${MAX_REVIEW_BODY} characters` }

  const item = await prisma.item.findUnique({ where: { itemCode }, select: { id: true, classified: true } })
  if (!item || (item.classified && !hasClearance)) return { ok: false, error: 'Unknown asset' }

  await prisma.review.upsert({
    where: { itemId_userId: { itemId: item.id, userId } },
    create: { itemId: item.id, userId, blastRadius, subtlety, body },
    update: { blastRadius, subtlety, body },
  })
  return { ok: true }
}

// Returns false if the review is someone else's and the user is not an admin.
export async function removeReview(reviewId: number, session: { userId: number; admin: boolean }) {
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true } })
  if (!review) return true
  if (review.userId !== session.userId && !session.admin) return false
  await prisma.review.delete({ where: { id: reviewId } })
  return true
}

// Reviews for one item, newest first. "Verified" means the reviewer has ordered the item at least once.
export async function listReviews(itemId: number, itemCode: string) {
  const reviews = await prisma.review.findMany({
    where: { itemId },
    orderBy: { updatedAt: 'desc' },
    include: { user: { select: { username: true } } },
  })
  const buyers = reviews.length
    ? await prisma.order.findMany({
        where: { userId: { in: reviews.map(r => r.userId) }, items: { some: { itemCode } } },
        select: { userId: true },
        distinct: ['userId'],
      })
    : []
  const verified = new Set(buyers.map(b => b.userId))
  return reviews.map(r => ({ ...r, verified: verified.has(r.userId) }))
}
