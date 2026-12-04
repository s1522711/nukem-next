import { useSyncExternalStore } from 'react'

const noopSubscribe = () => () => {}

// false during server rendering and hydration, true once running in the browser.
// Use instead of a `mounted` state flag set in useEffect.
export function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false)
}
