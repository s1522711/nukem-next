// Order placement shared by the web checkout (server action) and the app API.
import { prisma } from '@/lib/prisma'
import { evaluateCoupon, redeemCoupon } from '@/lib/coupons'
import { cartSubtotal, isValidCartLine, orderTotal } from '@/lib/pricing'

export const BANNED_COUNTRIES = ['FR', 'GF', 'PF', 'TF', 'DE', 'GI', 'PT', 'ES', 'GB']

export type CheckoutInput = {
  cartItems?: unknown
  firstName?: unknown
  lastName?: unknown
  email?: unknown
  country?: unknown
  address?: unknown
  zip?: unknown
  paymentMethod?: unknown
  ccNumber?: unknown
  cryptoWallet?: unknown
  cryptoTx?: unknown
  couponCode?: unknown
  keyA?: unknown
  keyB?: unknown
}

// `stage` says which step the customer has to go back to: the cart or the payment form.
export type CheckoutResult = { ok: true; orderId: number } | { ok: false; stage: 'cart' | 'payment'; error: string }

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const lengthOk = (v: string) => v.length >= 3 && v.length <= 50

export async function placeOrder(input: CheckoutInput, userId: number, hasClearance: boolean): Promise<CheckoutResult> {
  const cart = (stageError: string): CheckoutResult => ({ ok: false, stage: 'cart', error: stageError })
  const payment = (stageError: string): CheckoutResult => ({ ok: false, stage: 'payment', error: stageError })

  const cartItems = input.cartItems
  if (!Array.isArray(cartItems) || cartItems.length === 0) return cart('Cart is empty')

  // Quantities come from the client: only allow whole numbers in a sane range,
  // otherwise negative or fractional quantities could lower the order total.
  if (!cartItems.every(isValidCartLine)) return cart('Invalid item quantity')

  const firstName = str(input.firstName)
  const lastName = str(input.lastName)
  const email = str(input.email)
  const country = str(input.country)
  const address = str(input.address)
  const zip = str(input.zip)

  // Validations matching original ASP.NET code
  if (!lengthOk(firstName)) return payment('Invalid first name')
  if (!lengthOk(lastName)) return payment('Invalid last name')
  if (!lengthOk(email) || !email.includes('@') || !email.includes('.')) return payment('Invalid email')
  if (!country) return payment('Please select your country')
  if (BANNED_COUNTRIES.includes(country)) return payment('Shipping to this country is banned by company policy.')
  if (!lengthOk(address)) return payment('Invalid address')
  if (!lengthOk(zip)) return payment('Invalid zip')

  let last4cc = ''
  if (input.paymentMethod === 'crypto') {
    const wallet = str(input.cryptoWallet)
    if (wallet.length < 5) return payment('Invalid crypto wallet')
    if (str(input.cryptoTx).length < 10) return payment('Invalid transaction hash')
    last4cc = wallet.substring(wallet.length - 4)
  } else {
    const rawCc = str(input.ccNumber).replace(/\D/g, '')
    if (rawCc.length < 15) return payment('Invalid credit card')
    last4cc = rawCc.substring(rawCc.length - 4)
  }

  // Fetch real items to calculate total and prevent client spoofing
  let needsTwoKeys = false
  let needsClearance = false
  const orderItemsData: { itemCode: string; itemName: string; price: number; quantity: number }[] = []

  for (const ci of cartItems) {
    const item = await prisma.item.findUnique({ where: { itemCode: ci.itemCode } })
    if (!item) return cart('Item not found')
    needsTwoKeys ||= item.highYield
    needsClearance ||= item.classified
    orderItemsData.push({ itemCode: item.itemCode, itemName: item.itemName, price: item.price, quantity: ci.quantity })
  }

  if (needsClearance && !hasClearance) return cart('Item not found')

  // Two-person rule: high-yield orders need both launch keys turned within a second of each other.
  if (needsTwoKeys && !launchKeysValid(input.keyA, input.keyB)) {
    return payment('Two-person rule violated. Turn both launch keys within one second.')
  }

  const subtotal = cartSubtotal(orderItemsData)
  const couponCode = str(input.couponCode).trim()

  const outcome = await prisma.$transaction(async (tx) => {
    let discount = 0
    let appliedCode: string | null = null
    const lines = [...orderItemsData]

    if (couponCode) {
      const result = await evaluateCoupon(couponCode, subtotal, tx)
      if (!result.ok) return { error: result.error }
      if (!(await redeemCoupon(result.coupon.id, tx))) return { error: 'This coupon has been fully redeemed' }
      discount = result.discount
      appliedCode = result.coupon.code
      if (result.freeItem) {
        lines.push({ itemCode: result.freeItem.itemCode, itemName: result.freeItem.itemName, price: 0, quantity: 1 })
      }
    }

    const order = await tx.order.create({
      data: {
        name: `${firstName} ${lastName}`,
        email,
        country,
        address,
        zip,
        last4cc,
        userId,
        total: orderTotal(subtotal, discount),
        couponCode: appliedCode,
        discount,
        items: { create: lines },
      },
    })
    return { orderId: order.id }
  })

  if ('error' in outcome) return payment(outcome.error ?? 'Coupon error')
  return { ok: true, orderId: outcome.orderId }
}

export function launchKeysValid(rawA: unknown, rawB: unknown) {
  const a = Number(rawA)
  const b = Number(rawB)
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return false
  const now = Date.now()
  const latest = Math.max(a, b)
  // Keys must be turned within 1s of each other, recently, and not in the future.
  return Math.abs(a - b) <= 1000 && latest <= now + 60_000 && now - latest <= 30 * 60_000
}
