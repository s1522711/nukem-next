'use server'

import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import { evaluateCoupon } from '@/lib/coupons'
import { hasClassifiedClearance } from '@/lib/classified'
import { syncAchievements } from '@/lib/achievementStore'
import { revalidatePath } from 'next/cache'
import { placeOrder } from '@/lib/checkout'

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
  if (!session) {
    redirect(`/checkout?error=You+must+be+logged+in`)
  }

  let cartItems: unknown
  try {
    cartItems = JSON.parse(formData.get('cartItems') as string)
  } catch {
    redirect(`/checkout?error=Invalid+cart+data`)
  }

  const result = await placeOrder(
    {
      cartItems,
      firstName: formData.get('firstName'),
      lastName: formData.get('lastName'),
      email: formData.get('email'),
      country: formData.get('country'),
      address: formData.get('address'),
      zip: formData.get('zip'),
      paymentMethod: formData.get('paymentMethod'),
      ccNumber: formData.get('cc-number'),
      cryptoWallet: formData.get('crypto-wallet'),
      cryptoTx: formData.get('crypto-tx'),
      couponCode: formData.get('couponCode'),
      keyA: formData.get('keyA'),
      keyB: formData.get('keyB'),
    },
    session.userId,
    await hasClassifiedClearance(),
  )

  if (!result.ok) {
    const page = result.stage === 'cart' ? '/checkout' : '/checkout/payment'
    redirect(`${page}?error=${encodeURIComponent(result.error)}`)
  }

  // Save any achievements this order earned; the layout shows a toast for each new one.
  await syncAchievements(session.userId)
  revalidatePath('/', 'layout')

  // `new=1` tells the confirmation page to clear the cart (it is also used to view old orders).
  redirect(`/checkout/confirmed?orderId=${result.orderId}&new=1`)
}
