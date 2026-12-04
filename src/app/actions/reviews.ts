'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { hasClassifiedClearance } from '@/lib/classified'

export type ReviewFormState = { error?: string; success?: string } | undefined

const MAX_BODY = 500

function parseRating(raw: FormDataEntryValue | null) {
  const n = Number(raw)
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null
}

export async function saveReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const session = await getSession()
  if (!session) return { error: 'You must be logged in to file a report' }

  const itemCode = formData.get('itemCode')
  const blastRadius = parseRating(formData.get('blastRadius'))
  const subtlety = parseRating(formData.get('subtlety'))
  const body = ((formData.get('body') as string | null) ?? '').trim()

  if (typeof itemCode !== 'string') return { error: 'Unknown asset' }
  if (blastRadius === null || subtlety === null) return { error: 'Rate both blast radius and subtlety (1-5)' }
  if (body.length < 3) return { error: 'Write at least a few words' }
  if (body.length > MAX_BODY) return { error: `Keep it under ${MAX_BODY} characters` }

  const item = await prisma.item.findUnique({ where: { itemCode }, select: { id: true, classified: true } })
  if (!item || (item.classified && !(await hasClassifiedClearance()))) return { error: 'Unknown asset' }

  await prisma.review.upsert({
    where: { itemId_userId: { itemId: item.id, userId: session.userId } },
    create: { itemId: item.id, userId: session.userId, blastRadius, subtlety, body },
    update: { blastRadius, subtlety, body },
  })

  revalidatePath('/productPage')
  return { success: 'Field report filed' }
}

export async function deleteReview(reviewId: number) {
  const session = await getSession()
  if (!session) throw new Error('Unauthorized')

  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true } })
  if (!review) return
  if (review.userId !== session.userId && !session.admin) throw new Error('Unauthorized')

  await prisma.review.delete({ where: { id: reviewId } })
  revalidatePath('/productPage')
  revalidatePath('/admin')
}
