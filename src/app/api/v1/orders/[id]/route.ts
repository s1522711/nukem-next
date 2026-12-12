import { prisma } from '@/lib/prisma'
import { apiError, requireApiSession } from '@/lib/api'
import { serializeOrder } from '../serialize'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const id = Number((await params).id)
  const order = Number.isInteger(id)
    ? await prisma.order.findUnique({ where: { id }, include: { items: true } })
    : null
  if (!order || (order.userId !== session.userId && !session.admin)) return apiError(404, 'Unknown order')

  return Response.json({ order: serializeOrder(order) })
}
