// Pure money math shared by the cart (client) and checkout (server).
// No database or Next.js imports here, so it is safe to use anywhere and easy to test.

export const SHIPPING_FEE = 100 // $100 Logistics/Shipping Fee

// Quantities come from the browser, so the server only accepts whole numbers in this range.
export const MAX_QUANTITY = 99

export type PricedLine = { price: number; quantity: number }
export type CouponKind = 'PERCENT' | 'FIXED' | 'FREE_ITEM'

export function roundCents(n: number) {
  return Math.round(n * 100) / 100
}

export function cartSubtotal(lines: readonly PricedLine[]) {
  return lines.reduce((acc, l) => acc + l.price * l.quantity, 0)
}

// Shipping is only charged when there is something to ship.
export function shippingFeeFor(lineCount: number) {
  return lineCount > 0 ? SHIPPING_FEE : 0
}

// Discount a coupon gives on a subtotal (before shipping). FREE_ITEM adds an item instead.
export function couponDiscount(kind: CouponKind, value: number, subtotal: number) {
  switch (kind) {
    case 'PERCENT':
      return roundCents((subtotal * value) / 100)
    case 'FIXED':
      return roundCents(Math.min(value, subtotal))
    case 'FREE_ITEM':
      return 0
  }
}

export function orderTotal(subtotal: number, discount: number, shippingFee: number = SHIPPING_FEE) {
  return subtotal - discount + shippingFee
}

export function isValidCartLine(ci: unknown): ci is { itemCode: string; quantity: number } {
  if (typeof ci !== 'object' || ci === null) return false
  const { itemCode, quantity } = ci as { itemCode?: unknown; quantity?: unknown }
  return (
    typeof itemCode === 'string' &&
    typeof quantity === 'number' &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= MAX_QUANTITY
  )
}
