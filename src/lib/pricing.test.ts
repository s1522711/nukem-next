import { describe, expect, it } from 'vitest'
import {
  MAX_QUANTITY,
  SHIPPING_FEE,
  cartSubtotal,
  couponDiscount,
  isValidCartLine,
  orderTotal,
  roundCents,
  shippingFeeFor,
} from './pricing'

describe('cartSubtotal', () => {
  it('is 0 for an empty cart', () => {
    expect(cartSubtotal([])).toBe(0)
  })

  it('sums price × quantity across lines', () => {
    expect(
      cartSubtotal([
        { price: 1_000_000, quantity: 2 },
        { price: 250, quantity: 3 },
      ]),
    ).toBe(2_000_750)
  })
})

describe('shippingFeeFor', () => {
  it('charges nothing for an empty cart', () => {
    expect(shippingFeeFor(0)).toBe(0)
  })

  it('charges the flat fee once, however many lines', () => {
    expect(shippingFeeFor(1)).toBe(SHIPPING_FEE)
    expect(shippingFeeFor(7)).toBe(SHIPPING_FEE)
  })
})

describe('orderTotal', () => {
  it('adds the $100 shipping fee by default', () => {
    expect(SHIPPING_FEE).toBe(100)
    expect(orderTotal(500, 0)).toBe(600)
  })

  it('subtracts the discount before adding shipping', () => {
    expect(orderTotal(500, 125)).toBe(475)
  })

  it('never discounts the shipping fee: a full discount still pays shipping', () => {
    const subtotal = 999
    expect(orderTotal(subtotal, couponDiscount('FIXED', 5000, subtotal))).toBe(SHIPPING_FEE)
    expect(orderTotal(subtotal, couponDiscount('PERCENT', 100, subtotal))).toBe(SHIPPING_FEE)
  })

  it('accepts an explicit shipping fee (the cart passes 0 when empty)', () => {
    expect(orderTotal(0, 0, shippingFeeFor(0))).toBe(0)
  })
})

describe('couponDiscount', () => {
  describe('PERCENT', () => {
    it('takes the percentage of the subtotal', () => {
      expect(couponDiscount('PERCENT', 10, 1000)).toBe(100)
      expect(couponDiscount('PERCENT', 25, 2_000_000)).toBe(500_000)
    })

    it('rounds to whole cents', () => {
      // 15% of 33.33 = 4.9995
      expect(couponDiscount('PERCENT', 15, 33.33)).toBe(5)
      // 33% of 10 = 3.3
      expect(couponDiscount('PERCENT', 33, 10)).toBe(3.3)
      // 12.5% of 0.99 = 0.12375
      expect(couponDiscount('PERCENT', 12.5, 0.99)).toBe(0.12)
    })

    it('gives the whole subtotal at 100%', () => {
      expect(couponDiscount('PERCENT', 100, 1234.56)).toBe(1234.56)
    })

    it('is 0 on an empty subtotal', () => {
      expect(couponDiscount('PERCENT', 50, 0)).toBe(0)
    })
  })

  describe('FIXED', () => {
    it('takes the fixed amount off', () => {
      expect(couponDiscount('FIXED', 250, 1000)).toBe(250)
    })

    it('is capped at the subtotal so the order never goes below shipping', () => {
      expect(couponDiscount('FIXED', 5000, 1200)).toBe(1200)
    })

    it('rounds fractional amounts to cents', () => {
      expect(couponDiscount('FIXED', 10.004, 100)).toBe(10)
      expect(couponDiscount('FIXED', 10.006, 100)).toBe(10.01)
    })
  })

  describe('FREE_ITEM', () => {
    it('gives no money off (it adds an item instead)', () => {
      expect(couponDiscount('FREE_ITEM', 0, 1000)).toBe(0)
      expect(couponDiscount('FREE_ITEM', 99, 1000)).toBe(0)
    })
  })
})

describe('roundCents', () => {
  it('rounds to two decimals', () => {
    expect(roundCents(2.345)).toBe(2.35)
    expect(roundCents(7)).toBe(7)
  })
})

describe('isValidCartLine', () => {
  it('accepts whole quantities from 1 to MAX_QUANTITY', () => {
    expect(isValidCartLine({ itemCode: 'TSAR', quantity: 1 })).toBe(true)
    expect(isValidCartLine({ itemCode: 'TSAR', quantity: MAX_QUANTITY })).toBe(true)
  })

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['fractional', 1.5],
    ['over the max', MAX_QUANTITY + 1],
    ['a numeric string', '2'],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('rejects a %s quantity', (_label, quantity) => {
    expect(isValidCartLine({ itemCode: 'TSAR', quantity })).toBe(false)
  })

  it('rejects lines without a string itemCode, and non-objects', () => {
    expect(isValidCartLine({ itemCode: 42, quantity: 1 })).toBe(false)
    expect(isValidCartLine({ quantity: 1 })).toBe(false)
    expect(isValidCartLine(null)).toBe(false)
    expect(isValidCartLine('TSAR')).toBe(false)
  })
})
