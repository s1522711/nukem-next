import { changePassword } from '@/lib/accounts'
import { apiError, readJson, requireApiSession } from '@/lib/api'
import { issueAppToken } from '@/lib/session'

// Signs out every other device and returns a fresh token for this one.
export async function POST(request: Request) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const body = await readJson(request)
  if (!body) return apiError(400, 'Invalid request')

  const result = await changePassword(session.userId, body.currentPassword, body.newPassword, body.confirmPassword)
  if (!result.ok) return apiError(400, result.error)

  return Response.json({ token: await issueAppToken(result.value) })
}
