import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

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

export type SessionPayload = {
  userId: number
  username: string
  admin: boolean
  expiresAt: Date
}

export async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getKey())
}

export async function decrypt(session: string | undefined = '') {
  try {
    const { payload } = await jwtVerify(session, getKey(), {
      algorithms: ['HS256'],
    })
    return payload as SessionPayload
  } catch (error) {
    return null
  }
}

export async function createSession(userId: number, username: string, admin: boolean) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const session = await encrypt({ userId, username, admin, expiresAt })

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

export async function getSession() {
  const cookieStore = await cookies()
  const session = cookieStore.get('session')?.value
  if (!session) return null
  return await decrypt(session)
}
