import crypto from 'crypto'

export function hashPassword(rawPassword: string) {
  return crypto.createHash('sha256').update(rawPassword).digest('hex')
}

// Same rules as registration. Returns an error message, or null if valid.
export function validateNewPassword(password: string, confirmPassword: string): string | null {
  if (!password || !confirmPassword) return 'All fields are required'
  if (password !== confirmPassword) return 'Passwords do not match'
  if (password.length < 3) return 'Password is too short'
  if (password.length > 50) return 'Password is too long'
  return null
}

export type PasswordFormState = { error?: string; success?: string } | undefined
