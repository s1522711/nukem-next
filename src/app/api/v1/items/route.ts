import { prisma } from '@/lib/prisma'
import { hasApiClearance, serializeItem } from '@/lib/api'

// The catalogue. Classified items are only listed for clients that have clearance.
export async function GET(request: Request) {
  const items = await prisma.item.findMany({
    where: hasApiClearance(request) ? {} : { classified: false },
    orderBy: { id: 'asc' },
  })
  return Response.json({ items: items.map(item => serializeItem(request, item)) })
}
