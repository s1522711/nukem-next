'use server'

import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import { evaluateCoupon, redeemCoupon } from '@/lib/coupons'
import { hasClassifiedClearance } from '@/lib/classified'
import { syncAchievements } from '@/lib/achievementStore'
import { revalidatePath } from 'next/cache'

// Lets the payment page preview a coupon. The real check happens again in processCheckout.
export async function previewCoupon(code: string, subtotal: number): Promise<{ error?: string; label?: string; discount?: number; freeItemName?: string }> {
  if (!(await getSession())) return { error: 'You must be logged in' }
  if (typeof code !== 'string' || !Number.isFinite(subtotal) || subtotal < 0) return { error: 'Invalid request' }
  const result = await evaluateCoupon(code, subtotal)
  if (!result.ok) return { error: result.error }
  return { label: result.label, discount: result.discount, freeItemName: result.freeItem?.itemName }
}

export async function processCheckout(formData: FormData) {
  const session = await getSession()
  const cartItemsStr = formData.get('cartItems') as string

  if (!session) {
    redirect(`/checkout?error=You+must+be+logged+in`)
  }

  let cartItems: { itemCode: string, quantity: number }[] = []
  try {
    cartItems = JSON.parse(cartItemsStr)
  } catch {
    redirect(`/checkout?error=Invalid+cart+data`)
  }

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    redirect(`/checkout?error=Cart+is+empty`)
  }

  // Quantities come from the browser: only allow whole numbers in a sane range,
  // otherwise negative or fractional quantities could lower the order total.
  const MAX_QUANTITY = 99
  const validCart = cartItems.every(
    (ci) =>
      typeof ci?.itemCode === 'string' &&
      Number.isInteger(ci.quantity) &&
      ci.quantity >= 1 &&
      ci.quantity <= MAX_QUANTITY,
  )
  if (!validCart) {
    redirect(`/checkout?error=Invalid+item+quantity`)
  }

  const firstName = formData.get('firstName') as string
  const lastName = formData.get('lastName') as string
  const email = formData.get('email') as string
  const country = formData.get('country') as string
  const address = formData.get('address') as string
  const zip = formData.get('zip') as string
  const paymentMethod = formData.get('paymentMethod') as string
  const ccNumber = formData.get('cc-number') as string
  const cryptoWallet = formData.get('crypto-wallet') as string
  const cryptoTx = formData.get('crypto-tx') as string

  // Validations matching original ASP.NET code
  if (!firstName || firstName.length < 3 || firstName.length > 50) redirect(`/checkout/payment?error=Invalid+first+name`)
  if (!lastName || lastName.length < 3 || lastName.length > 50) redirect(`/checkout/payment?error=Invalid+last+name`)
  if (!email || email.length < 3 || email.length > 50 || !email.includes('@') || !email.includes('.')) redirect(`/checkout/payment?error=Invalid+email`)
  if (!country) redirect(`/checkout/payment?error=Please+select+your+country`)

  const bannedCountries = ['FR', 'GF', 'PF', 'TF', 'DE', 'GI', 'PT', 'ES', 'GB']
  if (bannedCountries.includes(country)) redirect(`/checkout/payment?error=Shipping+to+this+country+is+banned+by+company+policy.`)

  if (!address || address.length < 3 || address.length > 50) redirect(`/checkout/payment?error=Invalid+address`)
  if (!zip || zip.length < 3 || zip.length > 50) redirect(`/checkout/payment?error=Invalid+zip`)

  let last4cc = ''
  if (paymentMethod === 'crypto') {
    if (!cryptoWallet || cryptoWallet.length < 5) redirect(`/checkout/payment?error=Invalid+crypto+wallet`)
    if (!cryptoTx || cryptoTx.length < 10) redirect(`/checkout/payment?error=Invalid+transaction+hash`)
    last4cc = cryptoWallet.substring(cryptoWallet.length - 4)
  } else {
    if (!ccNumber || ccNumber.replace(/\D/g, '').length < 15) redirect(`/checkout/payment?error=Invalid+credit+card`)
    const rawCc = ccNumber.replace(/\D/g, '')
    last4cc = rawCc.substring(rawCc.length - 4)
  }

  // Fetch real items to calculate total and prevent client spoofing
  let subtotal = 0
  let needsTwoKeys = false
  let needsClearance = false
  const orderItemsData: { itemCode: string; itemName: string; price: number; quantity: number }[] = []

  for (const ci of cartItems) {
    const item = await prisma.item.findUnique({ where: { itemCode: ci.itemCode } })
    if (!item) {
      redirect(`/checkout?error=Item+not+found`)
    }
    subtotal += item.price * ci.quantity
    needsTwoKeys ||= item.highYield
    needsClearance ||= item.classified
    orderItemsData.push({
      itemCode: item.itemCode,
      itemName: item.itemName,
      price: item.price,
      quantity: ci.quantity
    })
  }

  if (needsClearance && !(await hasClassifiedClearance())) {
    redirect(`/checkout?error=Item+not+found`)
  }

  // Two-person rule: high-yield orders need both launch keys turned within a second of each other.
  if (needsTwoKeys && !launchKeysValid(formData.get('keyA'), formData.get('keyB'))) {
    redirect(`/checkout/payment?error=Two-person+rule+violated.+Turn+both+launch+keys+within+one+second.`)
  }

  const couponCode = ((formData.get('couponCode') as string | null) ?? '').trim()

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

    const total = subtotal - discount + SHIPPING_FEE
    const order = await tx.order.create({
      data: {
        name: `${firstName} ${lastName}`,
        email,
        country,
        address,
        zip,
        last4cc,
        userId: session.userId,
        total,
        couponCode: appliedCode,
        discount,
        items: {
          create: lines
        }
      }
    })
    return { orderId: order.id }
  })

  if ('error' in outcome) {
    redirect(`/checkout/payment?error=${encodeURIComponent(outcome.error ?? 'Coupon error')}`)
  }

  // Save any achievements this order earned; the layout shows a toast for each new one.
  await syncAchievements(session.userId)
  revalidatePath('/', 'layout')

  // `new=1` tells the confirmation page to clear the cart (it is also used to view old orders).
  redirect(`/checkout/confirmed?orderId=${outcome.orderId}&new=1`)
}

const SHIPPING_FEE = 100 // $100 Logistics/Shipping Fee

function launchKeysValid(rawA: FormDataEntryValue | null, rawB: FormDataEntryValue | null) {
  const a = Number(rawA)
  const b = Number(rawB)
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return false
  const now = Date.now()
  const latest = Math.max(a, b)
  // Keys must be turned within 1s of each other, recently, and not in the future.
  return Math.abs(a - b) <= 1000 && latest <= now + 60_000 && now - latest <= 30 * 60_000
}
