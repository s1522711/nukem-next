import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'

function getKey() {
  const secretKey = process.env.SESSION_SECRET
  if (!secretKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET is not set')
    }
    return new TextEncoder().encode('nukem-secret-key-development')
  }
  return new TextEncoder().encode(secretKey)
}

// What is stored in the signed cookie. Only identifies the user and which
// "generation" of login it belongs to; everything else is read from the database.
type CookiePayload = {
  userId: number
  sessionVersion?: number // missing in cookies issued before session versioning
  expiresAt: Date
}

export type SessionPayload = {
  userId: number
  username: string
  admin: boolean
}

async function encrypt(payload: CookiePayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getKey())
}

async function decrypt(session: string | undefined = '') {
  try {
    const { payload } = await jwtVerify(session, getKey(), {
      algorithms: ['HS256'],
    })
    return payload as CookiePayload
  } catch {
    return null
  }
}

export async function createSession(user: { id: number; sessionVersion: number }) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const session = await encrypt({ userId: user.id, sessionVersion: user.sessionVersion, expiresAt })

  const cookieStore = await cookies()
  cookieStore.set('session', session, {
    httpOnly: true,
    secure: process.env.SECURE_COOKIES === 'true',
    expires: expiresAt,
    sameSite: 'lax',
    path: '/',
  })
}

export async function deleteSession() {
  const cookieStore = await cookies()
  cookieStore.delete('session')
}

// Verifies the cookie and checks it against the database, so deleted users,
// demoted admins and sessions revoked by a password change take effect at once.
// cache() dedupes the lookup within a single request (layout + page).
export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies()
  const payload = await decrypt(cookieStore.get('session')?.value)
  if (!payload) return null

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, username: true, admin: true, sessionVersion: true },
  })
  if (!user || user.sessionVersion !== (payload.sessionVersion ?? 0)) return null

  return { userId: user.id, username: user.username, admin: user.admin }
})
