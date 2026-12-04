import type { Coupon, Item, Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export const COUPON_CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/

export function normalizeCouponCode(code: string) {
  return code.trim().toUpperCase()
}

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number; freeItem: Item | null; label: string }
  | { ok: false; error: string }

function roundCents(n: number) {
  return Math.round(n * 100) / 100
}

// Checks a coupon against a cart subtotal (before shipping). Does not use it up.
export async function evaluateCoupon(
  rawCode: string,
  subtotal: number,
  db: Prisma.TransactionClient = prisma,
): Promise<CouponResult> {
  const code = normalizeCouponCode(rawCode)
  if (!code) return { ok: false, error: 'Enter a coupon code' }

  const coupon = await db.coupon.findUnique({ where: { code } })
  if (!coupon || !coupon.active) return { ok: false, error: 'Unknown or inactive coupon' }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return { ok: false, error: 'This coupon has expired' }
  if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses) return { ok: false, error: 'This coupon has been fully redeemed' }

  switch (coupon.kind) {
    case 'PERCENT': {
      const discount = roundCents((subtotal * coupon.value) / 100)
      return { ok: true, coupon, discount, freeItem: null, label: `${coupon.value}% off` }
    }
    case 'FIXED': {
      const discount = roundCents(Math.min(coupon.value, subtotal))
      return { ok: true, coupon, discount, freeItem: null, label: `$${coupon.value.toLocaleString()} off` }
    }
    case 'FREE_ITEM': {
      const freeItem = coupon.freeItemCode
        ? await db.item.findUnique({ where: { itemCode: coupon.freeItemCode } })
        : null
      if (!freeItem) return { ok: false, error: 'The free item for this coupon is no longer available' }
      return { ok: true, coupon, discount: 0, freeItem, label: `Free ${freeItem.itemName}` }
    }
  }
}

// Atomically counts one use. Returns false if the coupon ran out in the meantime.
export async function redeemCoupon(couponId: number, db: Prisma.TransactionClient) {
  const coupon = await db.coupon.findUnique({ where: { id: couponId }, select: { maxUses: true } })
  if (!coupon) return false
  const result = await db.coupon.updateMany({
    where: coupon.maxUses === null ? { id: couponId } : { id: couponId, uses: { lt: coupon.maxUses } },
    data: { uses: { increment: 1 } },
  })
  return result.count === 1
}
