import { prisma } from '@/lib/prisma'
import { levelForOrders, type DefconLevel } from './defconLevels'

export type Defcon = {
  level: DefconLevel
  ordersLast24h: number
  // True when an admin has pinned the level; it then ignores order volume.
  override: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

export function isDefconLevel(n: unknown): n is DefconLevel {
  return n === 1 || n === 2 || n === 3 || n === 4 || n === 5
}

// Orders count from 24 hours ago, or from the last admin reset if that is more recent.
async function getWindow(now: number) {
  const control = await prisma.defconControl.findUnique({ where: { id: 1 } })
  const dayAgo = now - DAY_MS
  const resetAt = control?.countSince?.getTime() ?? 0
  return {
    since: new Date(Math.max(dayAgo, resetAt)),
    overrideLevel: isDefconLevel(control?.overrideLevel) ? control.overrideLevel : null,
  }
}

// More orders in the window = higher alert (lower DEFCON number), unless an admin pinned it.
export async function getDefcon(): Promise<Defcon> {
  const { since, overrideLevel } = await getWindow(Date.now())
  const ordersLast24h = await prisma.order.count({ where: { createdAt: { gte: since } } })
  return {
    level: overrideLevel ?? levelForOrders(ordersLast24h),
    ordersLast24h,
    override: overrideLevel !== null,
  }
}

export type DefconReport = Defcon & {
  // The level order volume alone would give (differs from `level` under an override).
  automaticLevel: DefconLevel
  // When the count was last reset, if within the last 24 hours.
  resetAt: number | null
  // 24 buckets, oldest first; the last one is the current hour.
  hourly: { start: number; orders: number }[]
  topAssets: { itemName: string; quantity: number }[]
  // When the oldest counted order drops out, the level may fall. Null when nothing is counted or the level is pinned.
  nextDeescalationAt: number | null
}

// Everything the /defcon page needs. Anonymous totals only.
export async function getDefconReport(): Promise<DefconReport> {
  const now = Date.now()
  const { since, overrideLevel } = await getWindow(now)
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

  const automaticLevel = levelForOrders(orders.length)
  return {
    level: overrideLevel ?? automaticLevel,
    automaticLevel,
    override: overrideLevel !== null,
    ordersLast24h: orders.length,
    resetAt: since.getTime() > now - DAY_MS ? since.getTime() : null,
    hourly,
    topAssets,
    nextDeescalationAt: overrideLevel === null && orders.length > 0 ? orders[0].createdAt.getTime() + DAY_MS : null,
  }
}
