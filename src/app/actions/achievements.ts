'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { requireAdmin } from '@/lib/requireAdmin'

// Called once the unlock toast has been shown, so it isn't shown again.
export async function markAchievementsSeen(ids: number[]) {
  const session = await getSession()
  if (!session || !Array.isArray(ids) || ids.length === 0 || ids.length > 50 || !ids.every(Number.isInteger)) return
  await prisma.userAchievement.updateMany({
    where: { id: { in: ids }, userId: session.userId },
    data: { seen: true },
  })
}

// Clears a user's achievements. Orders placed before now no longer count towards them.
export async function resetAchievements(userId: number) {
  await requireAdmin()
  if (!Number.isInteger(userId)) throw new Error('Invalid user')
  await prisma.$transaction([
    prisma.userAchievement.deleteMany({ where: { userId } }),
    prisma.user.update({ where: { id: userId }, data: { achievementsResetAt: new Date() } }),
  ])
  revalidatePath('/admin')
}
