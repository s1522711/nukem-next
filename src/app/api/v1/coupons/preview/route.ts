import { apiError, readJson, requireApiSession } from '@/lib/api'
import { evaluateCoupon } from '@/lib/coupons'

// Previews a coupon against a subtotal. Checkout checks it again.
export async function POST(request: Request) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const body = await readJson(request)
  const subtotal = Number(body?.subtotal)
  if (!body || typeof body.code !== 'string' || !Number.isFinite(subtotal) || subtotal < 0) {
    return apiError(400, 'Invalid request')
  }

  const result = await evaluateCoupon(body.code, subtotal)
  if (!result.ok) return apiError(400, result.error)
  return Response.json({
    code: result.coupon.code,
    label: result.label,
    discount: result.discount,
    freeItemName: result.freeItem?.itemName ?? null,
  })
}
