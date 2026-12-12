import { authenticate } from '@/lib/accounts'
import { apiError, readJson } from '@/lib/api'
import { issueAppToken } from '@/lib/session'

export async function POST(request: Request) {
  const body = await readJson(request)
  if (!body) return apiError(400, 'Invalid request')

  const result = await authenticate(body.username, body.password)
  if (!result.ok) return apiError(401, result.error)

  const user = result.value
  return Response.json({
    token: await issueAppToken(user),
    user: { id: user.id, username: user.username, admin: user.admin },
  })
}
