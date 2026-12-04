import { COUNTRY_COORDS } from './countryCoords'

// Express shipping: the whole trip takes two minutes.
export const DELIVERY_SECONDS = 120

// The depot sits somewhere in the middle of the Pacific. That's all you need to know.
export const DEPOT: [number, number] = [878, 330]

const STAGES: { afterSeconds: number; code: string; message: string }[] = [
  { afterSeconds: 0, code: 'ORDER_RECEIVED', message: 'Order received. Warehouse staff notified (they were asleep).' },
  { afterSeconds: 10, code: 'PACKING', message: 'Asset wrapped in bubble wrap. Lots of bubble wrap.' },
  { afterSeconds: 20, code: 'DEPARTED_DEPOT', message: 'Departed [REDACTED] depot.' },
  { afterSeconds: 35, code: 'IN_TRANSIT', message: 'Package is ticking. This is normal.' },
  { afterSeconds: 55, code: 'CUSTOMS_HOLD', message: 'Customs is asking questions.' },
  { afterSeconds: 75, code: 'CUSTOMS_CLEARED', message: 'Customs has stopped asking questions.' },
  { afterSeconds: 100, code: 'OUT_FOR_DELIVERY', message: 'Delivery driver has gone dark.' },
  { afterSeconds: DELIVERY_SECONDS, code: 'DELIVERED', message: 'Delivered. Please do not drop.' },
]

export type ShipmentStage = (typeof STAGES)[number] & { at: number }

export type ShipmentStatus = {
  progress: number // 0..1
  delivered: boolean
  current: ShipmentStage
  history: ShipmentStage[] // newest first
}

export function getShipmentStatus(createdAtMs: number, now: number): ShipmentStatus {
  const elapsed = Math.max(0, (now - createdAtMs) / 1000)
  const history = STAGES.filter(s => elapsed >= s.afterSeconds)
    .map(s => ({ ...s, at: createdAtMs + s.afterSeconds * 1000 }))
    .reverse()
  return {
    progress: Math.min(1, elapsed / DELIVERY_SECONDS),
    delivered: elapsed >= DELIVERY_SECONDS,
    current: history[0],
    history,
  }
}

// Kept outside components so render code doesn't call Date.now() directly.
export const currentTime = () => Date.now()

export function destinationFor(country: string): [number, number] | null {
  return COUNTRY_COORDS[country.toUpperCase()] ?? null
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
