'use server'

import { revalidatePath } from 'next/cache'
import { removeReview, upsertReview } from '@/lib/reviews'
import { getSession } from '@/lib/session'
import { hasClassifiedClearance } from '@/lib/classified'

export type ReviewFormState = { error?: string; success?: string } | undefined

export async function saveReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const session = await getSession()
  if (!session) return { error: 'You must be logged in to file a report' }

  const result = await upsertReview(
    session.userId,
    {
      itemCode: formData.get('itemCode'),
      blastRadius: formData.get('blastRadius'),
      subtlety: formData.get('subtlety'),
      body: formData.get('body'),
    },
    await hasClassifiedClearance(),
  )
  if (!result.ok) return { error: result.error }

  revalidatePath('/productPage')
  return { success: 'Field report filed' }
}

export async function deleteReview(reviewId: number) {
  const session = await getSession()
  if (!session) throw new Error('Unauthorized')
  if (!(await removeReview(reviewId, session))) throw new Error('Unauthorized')

  revalidatePath('/productPage')
  revalidatePath('/admin')
}
