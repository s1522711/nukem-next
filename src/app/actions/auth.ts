'use server'

import { createSession, deleteSession, getSession } from '@/lib/session'
import { type PasswordFormState } from '@/lib/password'
import { authenticate, changePassword as changeAccountPassword, createAccount } from '@/lib/accounts'
import { redirect } from 'next/navigation'

export async function login(formData: FormData) {
  const result = await authenticate(formData.get('username'), formData.get('password'))
  if (!result.ok) {
    redirect(`/login?error=${encodeURIComponent(result.error)}`)
  }

  await createSession(result.value)
  redirect('/')
}

export async function register(formData: FormData) {
  const result = await createAccount(
    formData.get('username'),
    formData.get('password'),
    formData.get('confirm-password'),
  )
  if (!result.ok) {
    redirect(`/register?error=${encodeURIComponent(result.error)}`)
  }

  await createSession(result.value)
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

  const result = await changeAccountPassword(
    session.userId,
    formData.get('currentPassword'),
    formData.get('newPassword'),
    formData.get('confirmPassword'),
  )
  if (!result.ok) {
    return { error: result.error }
  }

  // Other devices are now signed out; re-issue this browser's cookie so the
  // user who just changed it stays signed in.
  await createSession(result.value)

  return { success: 'Password updated. Other devices have been signed out.' }
}
