import type { Coupon, Item, Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The default client is never used: every call below passes a fake db.
vi.mock('@/lib/prisma', () => ({ prisma: {} }))

import { evaluateCoupon, normalizeCouponCode, redeemCoupon, COUPON_CODE_PATTERN } from './coupons'
import { orderTotal } from './pricing'

const DAY = 24 * 60 * 60 * 1000

function coupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: 1,
    code: 'SAVE10',
    description: null,
    kind: 'PERCENT',
    value: 10,
    freeItemCode: null,
    active: true,
    maxUses: null,
    uses: 0,
    expiresAt: null,
    createdAt: new Date('2026-01-01'),
    ...overrides,
  }
}

const freeItem: Item = {
  id: 7,
  itemCode: 'DAVY',
  itemName: 'Davy Crockett',
  price: 4200,
  imageLocation: null,
  flairColorClass: null,
  flairTextColorClass: null,
  flairText: null,
  flairLink: null,
  highYield: false,
  classified: false,
}

// A tiny in-memory stand-in for the parts of the Prisma client the coupon code uses.
function fakeDb({ coupons = [] as Coupon[], items = [] as Item[] } = {}) {
  const store = coupons.map((c) => ({ ...c }))
  const db = {
    coupon: {
      findUnique: vi.fn(async ({ where }: { where: { code?: string; id?: number } }) =>
        store.find((c) => (where.code !== undefined ? c.code === where.code : c.id === where.id)) ?? null,
      ),
      updateMany: vi.fn(async ({ where }: { where: { id: number; uses?: { lt: number } } }) => {
        const c = store.find((x) => x.id === where.id && (where.uses === undefined || x.uses < where.uses.lt))
        if (!c) return { count: 0 }
        c.uses += 1
        return { count: 1 }
      }),
    },
    item: {
      findUnique: vi.fn(async ({ where }: { where: { itemCode: string } }) =>
        items.find((i) => i.itemCode === where.itemCode) ?? null,
      ),
    },
  }
  return { db: db as unknown as Prisma.TransactionClient, store, spies: db }
}

describe('normalizeCouponCode', () => {
  it('trims and uppercases', () => {
    expect(normalizeCouponCode('  save10 ')).toBe('SAVE10')
  })

  it('produces codes the admin form pattern accepts', () => {
    expect(COUPON_CODE_PATTERN.test(normalizeCouponCode(' black-friday_26 '))).toBe(true)
    expect(COUPON_CODE_PATTERN.test('AB')).toBe(false)
    expect(COUPON_CODE_PATTERN.test('HAS SPACE')).toBe(false)
  })
})

describe('evaluateCoupon', () => {
  let now: number
  beforeEach(() => {
    now = Date.now()
  })

  it('asks for a code when given only whitespace, without hitting the db', async () => {
    const { db, spies } = fakeDb()
    expect(await evaluateCoupon('   ', 100, db)).toEqual({ ok: false, error: 'Enter a coupon code' })
    expect(spies.coupon.findUnique).not.toHaveBeenCalled()
  })

  it('looks the code up case-insensitively', async () => {
    const { db } = fakeDb({ coupons: [coupon()] })
    const result = await evaluateCoupon(' save10 ', 1000, db)
    expect(result).toMatchObject({ ok: true, discount: 100, label: '10% off', freeItem: null })
  })

  it('rejects unknown codes', async () => {
    const { db } = fakeDb({ coupons: [coupon()] })
    expect(await evaluateCoupon('NOPE', 1000, db)).toEqual({ ok: false, error: 'Unknown or inactive coupon' })
  })

  it('rejects inactive coupons the same way as unknown ones', async () => {
    const { db } = fakeDb({ coupons: [coupon({ active: false })] })
    expect(await evaluateCoupon('SAVE10', 1000, db)).toEqual({ ok: false, error: 'Unknown or inactive coupon' })
  })

  it('rejects expired coupons but accepts ones expiring later', async () => {
    const expired = fakeDb({ coupons: [coupon({ expiresAt: new Date(now - DAY) })] })
    expect(await evaluateCoupon('SAVE10', 1000, expired.db)).toEqual({ ok: false, error: 'This coupon has expired' })

    const valid = fakeDb({ coupons: [coupon({ expiresAt: new Date(now + DAY) })] })
    expect(await evaluateCoupon('SAVE10', 1000, valid.db)).toMatchObject({ ok: true })
  })

  it('rejects coupons that are used up, and allows the last remaining use', async () => {
    const usedUp = fakeDb({ coupons: [coupon({ maxUses: 3, uses: 3 })] })
    expect(await evaluateCoupon('SAVE10', 1000, usedUp.db)).toEqual({
      ok: false,
      error: 'This coupon has been fully redeemed',
    })

    const lastUse = fakeDb({ coupons: [coupon({ maxUses: 3, uses: 2 })] })
    expect(await evaluateCoupon('SAVE10', 1000, lastUse.db)).toMatchObject({ ok: true })
  })

  it('computes a rounded PERCENT discount', async () => {
    const { db } = fakeDb({ coupons: [coupon({ value: 15 })] })
    expect(await evaluateCoupon('SAVE10', 33.33, db)).toMatchObject({ ok: true, discount: 5, label: '15% off' })
  })

  it('caps a FIXED discount at the subtotal', async () => {
    const { db } = fakeDb({ coupons: [coupon({ code: 'BIG', kind: 'FIXED', value: 5000 })] })
    const result = await evaluateCoupon('BIG', 1200, db)
    expect(result).toMatchObject({ ok: true, discount: 1200, label: '$5,000 off' })
    // Shipping is still owed after a coupon that covers the whole cart.
    if (result.ok) expect(orderTotal(1200, result.discount)).toBe(100)
  })

  it('gives a FREE_ITEM coupon its item and no money off', async () => {
    const { db } = fakeDb({
      coupons: [coupon({ code: 'FREEBIE', kind: 'FREE_ITEM', value: 0, freeItemCode: 'DAVY' })],
      items: [freeItem],
    })
    const result = await evaluateCoupon('FREEBIE', 1000, db)
    expect(result).toMatchObject({ ok: true, discount: 0, label: 'Free Davy Crockett' })
    if (result.ok) expect(result.freeItem?.itemCode).toBe('DAVY')
  })

  it('rejects a FREE_ITEM coupon whose item no longer exists', async () => {
    const { db } = fakeDb({
      coupons: [coupon({ code: 'FREEBIE', kind: 'FREE_ITEM', value: 0, freeItemCode: 'GONE' })],
    })
    expect(await evaluateCoupon('FREEBIE', 1000, db)).toEqual({
      ok: false,
      error: 'The free item for this coupon is no longer available',
    })
  })

  it('does not use the coupon up', async () => {
    const { db, store } = fakeDb({ coupons: [coupon({ maxUses: 1 })] })
    await evaluateCoupon('SAVE10', 1000, db)
    await evaluateCoupon('SAVE10', 1000, db)
    expect(store[0].uses).toBe(0)
  })
})

describe('redeemCoupon', () => {
  it('counts a use on an unlimited coupon every time', async () => {
    const { db, store } = fakeDb({ coupons: [coupon()] })
    expect(await redeemCoupon(1, db)).toBe(true)
    expect(await redeemCoupon(1, db)).toBe(true)
    expect(store[0].uses).toBe(2)
  })

  it('stops at maxUses', async () => {
    const { db, store } = fakeDb({ coupons: [coupon({ maxUses: 2, uses: 1 })] })
    expect(await redeemCoupon(1, db)).toBe(true)
    expect(await redeemCoupon(1, db)).toBe(false)
    expect(store[0].uses).toBe(2)
  })

  it('guards the increment with uses < maxUses so concurrent checkouts cannot overshoot', async () => {
    const { db, spies } = fakeDb({ coupons: [coupon({ maxUses: 5 })] })
    await redeemCoupon(1, db)
    expect(spies.coupon.updateMany).toHaveBeenCalledWith({
      where: { id: 1, uses: { lt: 5 } },
      data: { uses: { increment: 1 } },
    })
  })

  it('returns false for a coupon that no longer exists', async () => {
    const { db } = fakeDb()
    expect(await redeemCoupon(99, db)).toBe(false)
  })
})
