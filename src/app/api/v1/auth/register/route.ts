import { createAccount } from '@/lib/accounts'
import { apiError, readJson } from '@/lib/api'
import { issueAppToken } from '@/lib/session'

export async function POST(request: Request) {
  const body = await readJson(request)
  if (!body) return apiError(400, 'Invalid request')

  const result = await createAccount(body.username, body.password, body.confirmPassword)
  if (!result.ok) return apiError(400, result.error)

  const user = result.value
  return Response.json(
    {
      token: await issueAppToken(user),
      user: { id: user.id, username: user.username, admin: user.admin },
    },
    { status: 201 },
  )
}
