import { requireApiSession } from '@/lib/api'
import { syncAchievements } from '@/lib/achievementStore'

// The signed-in user's profile and achievements.
export async function GET(request: Request) {
  const session = await requireApiSession(request)
  if (session instanceof Response) return session

  const achievements = await syncAchievements(session.userId)
  return Response.json({
    user: { id: session.userId, username: session.username, admin: session.admin },
    achievements: achievements.map(a => ({
      id: a.id,
      name: a.name,
      description: a.description,
      unlocked: a.unlocked,
      unlockedAt: a.unlockedAt?.toISOString() ?? null,
    })),
  })
}
