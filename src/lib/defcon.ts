import { prisma } from '@/lib/prisma'
import { levelForOrders, type DefconLevel } from './defconLevels'

export type Defcon = { level: DefconLevel; ordersLast24h: number }

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

// More orders in the last 24 hours = higher alert (lower DEFCON number).
export async function getDefcon(): Promise<Defcon> {
  const since = new Date(Date.now() - DAY_MS)
  const ordersLast24h = await prisma.order.count({ where: { createdAt: { gte: since } } })
  return { level: levelForOrders(ordersLast24h), ordersLast24h }
}

export type DefconReport = Defcon & {
  // 24 buckets, oldest first; the last one is the current hour.
  hourly: { start: number; orders: number }[]
  topAssets: { itemName: string; quantity: number }[]
  // When the oldest order in the window drops out, the level may fall. Null when nothing is in the window.
  nextDeescalationAt: number | null
}

// Everything the /defcon page needs. Anonymous totals only.
export async function getDefconReport(): Promise<DefconReport> {
  const now = Date.now()
  const since = new Date(now - DAY_MS)
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since } },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true, items: { select: { itemCode: true, itemName: true, quantity: true, price: true } } },
  })

  const classified = new Set(
    (await prisma.item.findMany({ where: { classified: true }, select: { itemCode: true } })).map(i => i.itemCode),
  )

  const currentHour = Math.floor(now / HOUR_MS) * HOUR_MS
  const hourly = Array.from({ length: 24 }, (_, i) => ({ start: currentHour - (23 - i) * HOUR_MS, orders: 0 }))
  for (const o of orders) {
    const index = 23 - Math.floor((currentHour - Math.floor(o.createdAt.getTime() / HOUR_MS) * HOUR_MS) / HOUR_MS)
    if (index >= 0 && index < 24) hourly[index].orders++
  }

  const totals = new Map<string, number>()
  for (const line of orders.flatMap(o => o.items)) {
    if (line.price === 0) continue // free coupon items
    const name = classified.has(line.itemCode) ? '[REDACTED]' : line.itemName
    totals.set(name, (totals.get(name) ?? 0) + line.quantity)
  }
  const topAssets = [...totals.entries()]
    .map(([itemName, quantity]) => ({ itemName, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)

  return {
    level: levelForOrders(orders.length),
    ordersLast24h: orders.length,
    hourly,
    topAssets,
    nextDeescalationAt: orders.length > 0 ? orders[0].createdAt.getTime() + DAY_MS : null,
  }
}
