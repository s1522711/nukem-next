import { prisma } from '@/lib/prisma'
import { requireApiSession } from '@/lib/api'
import { serializeOrder } from './serialize'

// The signed-in user's orders, newest first.
export async function GET(request: Request) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const orders = await prisma.order.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  })
  return Response.json({ orders: orders.map(serializeOrder) })
}
