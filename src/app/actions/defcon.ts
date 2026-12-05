'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/requireAdmin'
import { isDefconLevel } from '@/lib/defcon'

// Pins the DEFCON level, or with `null` hands control back to order volume.
export async function setDefconLevel(level: number | null) {
  await requireAdmin()
  if (level !== null && !isDefconLevel(level)) throw new Error('Invalid DEFCON level')
  await prisma.defconControl.upsert({
    where: { id: 1 },
    create: { id: 1, overrideLevel: level },
    update: { overrideLevel: level },
  })
  revalidatePath('/', 'layout') // header meter, /defcon and /admin
}

// Stand down: clears any pinned level and starts the order count again from now,
// which brings the meter back to DEFCON 5. Orders themselves are untouched.
export async function resetDefcon() {
  await requireAdmin()
  const now = new Date()
  await prisma.defconControl.upsert({
    where: { id: 1 },
    create: { id: 1, overrideLevel: null, countSince: now },
    update: { overrideLevel: null, countSince: now },
  })
  revalidatePath('/', 'layout')
}
