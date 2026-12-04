'use server'

import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { CLEARANCE_COOKIE } from '@/lib/classified'

// Called by the Konami code easter egg. Returns where to send the user.
export async function grantClassifiedClearance(): Promise<{ itemCode: string | null }> {
  const cookieStore = await cookies()
  cookieStore.set(CLEARANCE_COOKIE, 'granted', {
    httpOnly: true,
    secure: process.env.SECURE_COOKIES === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  })

  const item = await prisma.item.findFirst({
    where: { classified: true },
    orderBy: { id: 'asc' },
    select: { itemCode: true },
  })
  return { itemCode: item?.itemCode ?? null }
}
