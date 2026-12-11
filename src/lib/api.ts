// Helpers for the JSON API used by the Android app (src/app/api/v1).
import type { Item } from '@prisma/client'
import { getSessionFromRequest, type SessionPayload } from '@/lib/session'

// Same hex values the web pages use for the Tailwind flair classes.
const FLAIR_BG: Record<string, string> = {
  'bg-blue-500': '#3b82f6',
  'bg-red-500': '#ef4444',
  'bg-green-500': '#22c55e',
  'bg-yellow-500': '#eab308',
  'bg-purple-500': '#a855f7',
  'bg-pink-500': '#ec4899',
  'bg-gray-500': '#6b7280',
  'bg-white': '#ffffff',
  'bg-black': '#000000',
}
const FLAIR_TEXT: Record<string, string> = {
  'text-white': '#ffffff',
  'text-black': '#000000',
  'text-blue-500': '#3b82f6',
  'text-red-500': '#ef4444',
}

export function apiError(status: number, error: string) {
  return Response.json({ error }, { status })
}

export const unauthorized = () => apiError(401, 'You must be signed in')

// The app keeps the Konami-code clearance on the phone and sends it as a header,
// the same way the web keeps it in a cookie.
export function hasApiClearance(request: Request) {
  return request.headers.get('x-nukem-clearance') === 'granted'
}

export async function requireApiSession(request: Request): Promise<SessionPayload | Response> {
  return (await getSessionFromRequest(request)) ?? unauthorized()
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json()
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}

// Image paths like /img/x.webp are relative to the site; the app needs a full URL.
export function absoluteUrl(request: Request, location: string | null) {
  if (!location) return null
  try {
    return new URL(location, request.url).toString()
  } catch {
    return null
  }
}

export function serializeItem(request: Request, item: Item) {
  const hasFlairLink = item.flairLink && item.flairLink !== '#' && item.flairLink !== 'n/a'
  return {
    id: item.id,
    itemCode: item.itemCode,
    itemName: item.itemName,
    price: item.price,
    imageUrl: absoluteUrl(request, item.imageLocation),
    highYield: item.highYield,
    classified: item.classified,
    flair: item.flairText
      ? {
          text: item.flairText,
          background: FLAIR_BG[item.flairColorClass ?? ''] ?? '#3b82f6',
          foreground: FLAIR_TEXT[item.flairTextColorClass ?? ''] ?? '#ffffff',
          link: hasFlairLink ? absoluteUrl(request, item.flairLink) : null,
        }
      : null,
  }
}
