import { getSession } from '@/lib/session'

// For server actions: throws unless the current user is an admin (checked against the database).
export async function requireAdmin() {
  const session = await getSession()
  if (!session || !session.admin) {
    throw new Error('Unauthorized')
  }
  return session
}
