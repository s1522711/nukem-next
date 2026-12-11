import { prisma } from '@/lib/prisma'

// The app's version of the Konami code: it calls this once the secret is entered,
// then sends `X-Nukem-Clearance: granted` with later requests.
export async function POST() {
  const item = await prisma.item.findFirst({
    where: { classified: true },
    orderBy: { id: 'asc' },
    select: { itemCode: true },
  })
  return Response.json({ itemCode: item?.itemCode ?? null })
}
