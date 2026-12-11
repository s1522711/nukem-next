// Sign-in, sign-up and password-change rules shared by the web server actions and the app API.
import type { User } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { hashPassword, needsRehash, validateNewPassword, verifyPassword } from '@/lib/password'

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export async function authenticate(username: unknown, password: unknown): Promise<Result<User>> {
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return { ok: false, error: 'Username and password are required' }
  }

  const user = await prisma.user.findUnique({ where: { username } })
  if (!user || !(await verifyPassword(password, user.password))) {
    return { ok: false, error: 'Invalid username or password' }
  }

  // Upgrade legacy SHA-256 (or outdated scrypt) hashes now that we have the plaintext.
  if (needsRehash(user.password)) {
    await prisma.user.update({
      where: { id: user.id },
      data: { password: await hashPassword(password) },
    })
  }
  return { ok: true, value: user }
}

export async function createAccount(username: unknown, password: unknown, confirmPassword: unknown): Promise<Result<User>> {
  if (typeof username !== 'string' || typeof password !== 'string' || typeof confirmPassword !== 'string') {
    return { ok: false, error: 'All fields are required' }
  }
  if (!username || !password || !confirmPassword) return { ok: false, error: 'All fields are required' }
  if (password !== confirmPassword) return { ok: false, error: 'Passwords do not match' }
  if (username.length < 3) return { ok: false, error: 'Username is too short' }
  if (username.length > 50) return { ok: false, error: 'Username is too long' }
  if (password.length < 3) return { ok: false, error: 'Password is too short' }
  if (password.length > 50) return { ok: false, error: 'Password is too long' }

  const existingUser = await prisma.user.findUnique({ where: { username } })
  if (existingUser) return { ok: false, error: 'Username already exists' }

  const user = await prisma.user.create({
    data: { username, password: await hashPassword(password) },
  })
  return { ok: true, value: user }
}

// Bumps sessionVersion, which signs out every other browser and phone.
export async function changePassword(
  userId: number,
  currentPassword: unknown,
  newPassword: unknown,
  confirmPassword: unknown,
): Promise<Result<User>> {
  if (typeof currentPassword !== 'string' || !currentPassword) {
    return { ok: false, error: 'Current password is required' }
  }
  const validationError = validateNewPassword(
    typeof newPassword === 'string' ? newPassword : '',
    typeof confirmPassword === 'string' ? confirmPassword : '',
  )
  if (validationError) return { ok: false, error: validationError }

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user || !(await verifyPassword(currentPassword, user.password))) {
    return { ok: false, error: 'Current password is incorrect' }
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(newPassword as string), sessionVersion: { increment: 1 } },
  })
  return { ok: true, value: updated }
}
