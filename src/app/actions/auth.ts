'use server'

import { prisma } from '@/lib/prisma'
import { createSession, deleteSession, getSession } from '@/lib/session'
import { hashPassword, needsRehash, validateNewPassword, verifyPassword, type PasswordFormState } from '@/lib/password'
import { redirect } from 'next/navigation'

export async function login(formData: FormData) {
  const username = formData.get('username') as string
  const password = formData.get('password') as string

  if (!username || !password) {
    redirect('/login?error=Username+and+password+are+required')
  }

  const user = await prisma.user.findUnique({ where: { username } })

  if (!user || !(await verifyPassword(password, user.password))) {
    redirect('/login?error=Invalid+username+or+password')
  }

  // Upgrade legacy SHA-256 (or outdated scrypt) hashes now that we have the plaintext.
  if (needsRehash(user.password)) {
    await prisma.user.update({
      where: { id: user.id },
      data: { password: await hashPassword(password) },
    })
  }

  await createSession(user)
  redirect('/')
}

export async function register(formData: FormData) {
  const username = formData.get('username') as string
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirm-password') as string

  if (!username || !password || !confirmPassword) {
    redirect('/register?error=All+fields+are+required')
  }

  if (password !== confirmPassword) {
    redirect('/register?error=Passwords+do+not+match')
  }

  if (username.length < 3) {
    redirect('/register?error=Username+is+too+short')
  }
  if (username.length > 50) {
    redirect('/register?error=Username+is+too+long')
  }
  if (password.length < 3) {
    redirect('/register?error=Password+is+too+short')
  }
  if (password.length > 50) {
    redirect('/register?error=Password+is+too+long')
  }

  const existingUser = await prisma.user.findUnique({
    where: { username },
  })

  if (existingUser) {
    redirect('/register?error=Username+already+exists')
  }

  const hashedPassword = await hashPassword(password)

  const user = await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
    },
  })

  await createSession(user)
  redirect('/')
}

export async function logout() {
  await deleteSession()
  redirect('/')
}

export async function changePassword(_prev: PasswordFormState, formData: FormData): Promise<PasswordFormState> {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }

  const currentPassword = formData.get('currentPassword') as string
  const newPassword = formData.get('newPassword') as string
  const confirmPassword = formData.get('confirmPassword') as string

  if (!currentPassword) {
    return { error: 'Current password is required' }
  }
  const validationError = validateNewPassword(newPassword, confirmPassword)
  if (validationError) {
    return { error: validationError }
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user || !(await verifyPassword(currentPassword, user.password))) {
    return { error: 'Current password is incorrect' }
  }

  // Bumping sessionVersion logs out every other device; then re-issue this
  // browser's cookie so the user who just changed it stays signed in.
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(newPassword), sessionVersion: { increment: 1 } },
  })
  await createSession(updated)

  return { success: 'Password updated. Other devices have been signed out.' }
}
