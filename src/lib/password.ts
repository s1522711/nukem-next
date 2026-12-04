import crypto from 'crypto'
import { promisify } from 'util'

const scrypt = promisify(crypto.scrypt) as (
  password: crypto.BinaryLike,
  salt: crypto.BinaryLike,
  keylen: number,
  options: crypto.ScryptOptions,
) => Promise<Buffer>

// N=2^15, r=8, p=1 is OWASP's recommended scrypt setting. maxmem must be raised
// above Node's 32 MiB default because this setting needs ~32 MiB.
const SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1 }
const SCRYPT_MAXMEM = 64 * 1024 * 1024
const KEY_LENGTH = 64
const SALT_LENGTH = 16

// Stored format: scrypt$N$r$p$<salt base64>$<hash base64>
export async function hashPassword(rawPassword: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_LENGTH)
  const { N, r, p } = SCRYPT_PARAMS
  const hash = await scrypt(rawPassword, salt, KEY_LENGTH, { N, r, p, maxmem: SCRYPT_MAXMEM })
  return ['scrypt', N, r, p, salt.toString('base64'), hash.toString('base64')].join('$')
}

// Accounts created before the switch to scrypt store an unsalted SHA-256 hex digest.
function isLegacySha256(stored: string) {
  return /^[0-9a-f]{64}$/.test(stored)
}

export async function verifyPassword(rawPassword: string, stored: string): Promise<boolean> {
  if (isLegacySha256(stored)) {
    const candidate = crypto.createHash('sha256').update(rawPassword).digest()
    return crypto.timingSafeEqual(candidate, Buffer.from(stored, 'hex'))
  }

  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, N, r, p, saltB64, hashB64] = parts
  const expected = Buffer.from(hashB64, 'base64')
  const candidate = await scrypt(rawPassword, Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: SCRYPT_MAXMEM,
  })
  return crypto.timingSafeEqual(candidate, expected)
}

// True when a stored hash should be replaced with a fresh scrypt hash after a successful login.
export function needsRehash(stored: string) {
  if (isLegacySha256(stored)) return true
  const [scheme, N, r, p] = stored.split('$')
  return (
    scheme !== 'scrypt' ||
    Number(N) !== SCRYPT_PARAMS.N ||
    Number(r) !== SCRYPT_PARAMS.r ||
    Number(p) !== SCRYPT_PARAMS.p
  )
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
