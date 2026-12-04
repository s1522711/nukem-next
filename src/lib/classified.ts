import { cookies } from 'next/headers'

// Set by entering the Konami code. Grants access to classified products.
export const CLEARANCE_COOKIE = 'classified_clearance'

export async function hasClassifiedClearance() {
  const cookieStore = await cookies()
  return cookieStore.get(CLEARANCE_COOKIE)?.value === 'granted'
}
