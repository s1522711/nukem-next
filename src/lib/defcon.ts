import { prisma } from '@/lib/prisma'

export type Defcon = { level: 1 | 2 | 3 | 4 | 5; ordersLast24h: number }

// More orders in the last 24 hours = higher alert (lower DEFCON number).
export async function getDefcon(): Promise<Defcon> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const ordersLast24h = await prisma.order.count({ where: { createdAt: { gte: since } } })
  const level =
    ordersLast24h >= 10 ? 1 :
    ordersLast24h >= 6 ? 2 :
    ordersLast24h >= 3 ? 3 :
    ordersLast24h >= 1 ? 4 : 5
  return { level, ordersLast24h }
}
