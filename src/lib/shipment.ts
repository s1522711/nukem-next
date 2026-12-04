import { COUNTRY_COORDS } from './countryCoords'

export const DELIVERY_HOURS = 24

// The depot sits somewhere in the middle of the Pacific. That's all you need to know.
export const DEPOT: [number, number] = [878, 330]

const STAGES: { afterMinutes: number; code: string; message: string }[] = [
  { afterMinutes: 0, code: 'ORDER_RECEIVED', message: 'Order received. Warehouse staff notified (they were asleep).' },
  { afterMinutes: 10, code: 'PACKING', message: 'Asset wrapped in bubble wrap. Lots of bubble wrap.' },
  { afterMinutes: 60, code: 'DEPARTED_DEPOT', message: 'Departed [REDACTED] depot.' },
  { afterMinutes: 3 * 60, code: 'IN_TRANSIT', message: 'Package is ticking. This is normal.' },
  { afterMinutes: 6 * 60, code: 'CUSTOMS_HOLD', message: 'Customs is asking questions.' },
  { afterMinutes: 12 * 60, code: 'CUSTOMS_CLEARED', message: 'Customs has stopped asking questions.' },
  { afterMinutes: 20 * 60, code: 'OUT_FOR_DELIVERY', message: 'Delivery driver has gone dark.' },
  { afterMinutes: DELIVERY_HOURS * 60, code: 'DELIVERED', message: 'Delivered. Please do not drop.' },
]

export type ShipmentStatus = {
  progress: number // 0..1
  delivered: boolean
  current: (typeof STAGES)[number]
  history: ((typeof STAGES)[number] & { at: Date })[]
  destination: [number, number] | null
}

export function getShipmentStatus(createdAt: Date, country: string, now: number = Date.now()): ShipmentStatus {
  const elapsedMinutes = Math.max(0, (now - createdAt.getTime()) / 60_000)
  const reached = STAGES.filter(s => elapsedMinutes >= s.afterMinutes)
  return {
    progress: Math.min(1, elapsedMinutes / (DELIVERY_HOURS * 60)),
    delivered: elapsedMinutes >= DELIVERY_HOURS * 60,
    current: reached[reached.length - 1],
    history: reached.map(s => ({ ...s, at: new Date(createdAt.getTime() + s.afterMinutes * 60_000) })).reverse(),
    destination: COUNTRY_COORDS[country.toUpperCase()] ?? null,
  }
}

// A quadratic curve from the depot to the destination, bowed upward like a flight path.
export function routeControlPoint(from: [number, number], to: [number, number]): [number, number] {
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1])
  return [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - dist * 0.25]
}

export function pointOnRoute(from: [number, number], control: [number, number], to: [number, number], t: number): [number, number] {
  const u = 1 - t
  return [
    u * u * from[0] + 2 * u * t * control[0] + t * t * to[0],
    u * u * from[1] + 2 * u * t * control[1] + t * t * to[1],
  ]
}
