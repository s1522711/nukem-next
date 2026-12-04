'use server'

import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/requireAdmin'
import { COUPON_CODE_PATTERN, normalizeCouponCode } from '@/lib/coupons'

export type CouponFormState = { error?: string; success?: string } | undefined

export async function createCoupon(_prev: CouponFormState, formData: FormData): Promise<CouponFormState> {
  await requireAdmin()

  const code = normalizeCouponCode((formData.get('code') as string) ?? '')
  const kind = formData.get('kind') as string
  const description = ((formData.get('description') as string) ?? '').trim()
  const rawValue = formData.get('value') as string
  const freeItemCode = (formData.get('freeItemCode') as string) || null
  const rawMaxUses = formData.get('maxUses') as string
  const rawExpiresAt = formData.get('expiresAt') as string

  if (!COUPON_CODE_PATTERN.test(code)) {
    return { error: 'Code must be 3-20 characters: letters, numbers, - or _' }
  }
  if (kind !== 'PERCENT' && kind !== 'FIXED' && kind !== 'FREE_ITEM') {
    return { error: 'Choose a coupon type' }
  }
  if (description.length > 100) {
    return { error: 'Description is too long (100 characters max)' }
  }

  let value = 0
  if (kind === 'PERCENT' || kind === 'FIXED') {
    value = Number(rawValue)
    if (!Number.isFinite(value) || value <= 0) return { error: 'Enter a positive value' }
    if (kind === 'PERCENT' && value > 100) return { error: 'Percent off cannot exceed 100' }
  }
  if (kind === 'FREE_ITEM') {
    if (!freeItemCode || !(await prisma.item.findUnique({ where: { itemCode: freeItemCode }, select: { id: true } }))) {
      return { error: 'Choose the free item' }
    }
  }

  let maxUses: number | null = null
  if (rawMaxUses) {
    maxUses = Number(rawMaxUses)
    if (!Number.isInteger(maxUses) || maxUses < 1) return { error: 'Max uses must be a whole number of at least 1' }
  }

  let expiresAt: Date | null = null
  if (rawExpiresAt) {
    expiresAt = new Date(rawExpiresAt)
    if (Number.isNaN(expiresAt.getTime())) return { error: 'Invalid expiry date' }
  }

  try {
    await prisma.coupon.create({
      data: {
        code,
        kind,
        description: description || null,
        value,
        freeItemCode: kind === 'FREE_ITEM' ? freeItemCode : null,
        maxUses,
        expiresAt,
      },
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { error: `A coupon called ${code} already exists` }
    }
    throw e
  }

  revalidatePath('/admin')
  return { success: `Coupon ${code} created` }
}

export async function setCouponActive(couponId: number, active: boolean) {
  await requireAdmin()
  await prisma.coupon.update({ where: { id: couponId }, data: { active } })
  revalidatePath('/admin')
}

export async function deleteCoupon(couponId: number) {
  await requireAdmin()
  // Orders keep their own copy of the code and discount, so deleting is safe.
  await prisma.coupon.delete({ where: { id: couponId } })
  revalidatePath('/admin')
}
