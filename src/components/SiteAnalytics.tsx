'use client'

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'

// Query parameters worth keeping in analytics. Everything else (order IDs, error
// messages, launch parameters) is dropped before the page view is sent.
const KEEP_PARAMS = new Set(['itemCode'])

function stripQuery(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url)
  for (const key of [...url.searchParams.keys()]) {
    if (!KEEP_PARAMS.has(key)) url.searchParams.delete(key)
  }
  return { ...event, url: url.toString() }
}

export function SiteAnalytics() {
  return <Analytics beforeSend={stripQuery} />
}
