import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { apiError, hasApiClearance, readJson, requireApiSession } from '@/lib/api'
import { placeOrder } from '@/lib/checkout'
import { getUnseenAchievements, syncAchievements } from '@/lib/achievementStore'

// Places an order. Body: cartItems [{itemCode, quantity}], shipping and payment fields,
// optional couponCode, and keyA/keyB launch-key timestamps (ms) for high-yield items.
export async function POST(request: Request) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const body = await readJson(request)
  if (!body) return apiError(400, 'Invalid request')

  const result = await placeOrder(body, session.userId, hasApiClearance(request))
  if (!result.ok) {
    return Response.json({ error: result.error, stage: result.stage }, { status: 400 })
  }

  // The app announces new achievements itself, so mark them seen for the web toaster too.
  await syncAchievements(session.userId)
  const unlocked = await getUnseenAchievements(session.userId)
  if (unlocked.length > 0) {
    await prisma.userAchievement.updateMany({
      where: { id: { in: unlocked.map(a => a.id) }, userId: session.userId },
      data: { seen: true },
    })
  }
  revalidatePath('/', 'layout')

  return Response.json(
    { orderId: result.orderId, unlockedAchievements: unlocked.map(a => ({ name: a.name, description: a.description })) },
    { status: 201 },
  )
}
