import { prisma } from './prisma'
import { computeAchievements, type Achievement } from './achievements'

export type UnlockedAchievement = Achievement & { unlockedAt: Date | null }

// Works out which achievements a user's orders earn and saves any new ones.
// Once saved an achievement stays unlocked until an admin resets them.
// Only orders placed after the user's last reset count.
export async function syncAchievements(userId: number): Promise<UnlockedAchievement[]> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { achievementsResetAt: true } })
  if (!user) return []

  const [orders, classified, stored] = await Promise.all([
    prisma.order.findMany({
      where: { userId, ...(user.achievementsResetAt && { createdAt: { gt: user.achievementsResetAt } }) },
      select: { total: true, couponCode: true, items: { select: { itemCode: true, quantity: true, price: true } } },
    }),
    prisma.item.findMany({ where: { classified: true }, select: { itemCode: true } }),
    prisma.userAchievement.findMany({ where: { userId }, select: { achievementId: true, unlockedAt: true } }),
  ])

  const computed = computeAchievements(orders, new Set(classified.map(i => i.itemCode)))
  const storedAt = new Map(stored.map(s => [s.achievementId, s.unlockedAt]))
  const fresh = computed.filter(a => a.unlocked && !storedAt.has(a.id))

  if (fresh.length > 0) {
    await prisma.userAchievement.createMany({
      data: fresh.map(a => ({ userId, achievementId: a.id })),
      skipDuplicates: true,
    })
    const now = new Date()
    for (const a of fresh) storedAt.set(a.id, now)
  }

  return computed.map(a => ({ ...a, unlocked: storedAt.has(a.id), unlockedAt: storedAt.get(a.id) ?? null }))
}

// Achievements unlocked but not yet announced, oldest first, with their display names.
export async function getUnseenAchievements(userId: number) {
  const rows = await prisma.userAchievement.findMany({
    where: { userId, seen: false },
    orderBy: { unlockedAt: 'asc' },
    select: { id: true, achievementId: true },
  })
  if (rows.length === 0) return []
  const defs = new Map(computeAchievements([], new Set()).map(a => [a.id, a]))
  return rows.flatMap(r => {
    const def = defs.get(r.achievementId)
    return def ? [{ id: r.id, name: def.name, description: def.description }] : []
  })
}

export async function countUnlockedAchievements() {
  const rows = await prisma.userAchievement.groupBy({ by: ['userId'], _count: { _all: true } })
  return new Map(rows.map(r => [r.userId, r._count._all]))
}
